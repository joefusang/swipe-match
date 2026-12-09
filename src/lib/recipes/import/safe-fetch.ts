import dns, { type LookupAddress } from "node:dns";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { pipeline, type Readable } from "node:stream";
import zlib from "node:zlib";

// Fetching a page whose address a user typed is the classic setup for server-side request
// forgery (SSRF): someone pastes http://169.254.169.254/... (the cloud metadata service, which
// can hand out credentials), or a name that resolves to an internal address, and our server
// fetches something only it can reach. Everything in this file exists to stop that, using only
// Node's built-in modules.
//
// The key idea: check the address at the moment of connecting, not before. Checking a hostname
// first and connecting later lets a hostile DNS server answer "public" to the check and
// "private" to the connection (DNS rebinding). Here the check runs inside the connection's own
// DNS lookup, so the address checked is the address used.

export const FETCH_LIMITS = {
  timeoutMs: 10_000,
  maxBytes: 5 * 1024 * 1024,
  maxRedirects: 5,
};

/** Says what is fetching, rather than pretending to be a browser. */
export const USER_AGENT =
  "Mozilla/5.0 (compatible; RecipeImporter/1.0; fetches one page a user asked for)";

export type FetchFailure =
  | "bad_url" // not http(s), has a username or password, or uses an unusual port
  | "blocked_address" // points at a private, loopback, link-local or reserved address
  | "too_many_redirects"
  | "timeout"
  | "too_large"
  | "http_status" // the site answered with an error, such as 403 or 404
  | "not_html" // a PDF, image or other file, not a web page
  | "network"; // DNS failure, connection refused, TLS error and so on

export class SafeFetchError extends Error {
  constructor(
    readonly reason: FetchFailure,
    message: string,
    /** The HTTP status, for http_status. */
    readonly status?: number,
  ) {
    super(message);
    this.name = "SafeFetchError";
  }
}

// Addresses that must never be fetched. IPv4 ranges are listed one by one (RFC 6890 and
// friends). For IPv6 it is simpler to allow only global unicast (2000::/3) and then remove the
// parts of it that embed or stand in for other addresses. That rules out ::1 (loopback), fc00::/7
// (private), fe80::/10 (link-local), ::ffff:0:0/96 (IPv4 addresses written as IPv6, which could
// smuggle in 127.0.0.1) and 64:ff9b::/96 (NAT64, which can reach IPv4 private ranges).
const BLOCKED = new BlockList();
const IPV4_BLOCKED: [string, number][] = [
  ["0.0.0.0", 8], // "this network"
  ["10.0.0.0", 8], // private
  ["100.64.0.0", 10], // carrier-grade NAT
  ["127.0.0.0", 8], // loopback
  ["169.254.0.0", 16], // link-local, including the cloud metadata service at 169.254.169.254
  ["172.16.0.0", 12], // private
  ["192.0.0.0", 24], // protocol assignments
  ["192.0.2.0", 24], // documentation
  ["192.88.99.0", 24], // old 6to4 relays
  ["192.168.0.0", 16], // private
  ["198.18.0.0", 15], // benchmarking
  ["198.51.100.0", 24], // documentation
  ["203.0.113.0", 24], // documentation
  ["224.0.0.0", 4], // multicast
  ["240.0.0.0", 4], // reserved, and broadcast
];
for (const [network, prefix] of IPV4_BLOCKED) BLOCKED.addSubnet(network, prefix, "ipv4");
BLOCKED.addSubnet("2001::", 32, "ipv6"); // Teredo, which embeds an IPv4 address
BLOCKED.addSubnet("2001:db8::", 32, "ipv6"); // documentation
BLOCKED.addSubnet("2002::", 16, "ipv6"); // 6to4, which embeds an IPv4 address

const GLOBAL_IPV6 = new BlockList();
GLOBAL_IPV6.addSubnet("2000::", 3, "ipv6");

/** Whether an IP address is on the public internet, and so safe for the server to fetch. */
export function isPublicAddress(address: string): boolean {
  try {
    const family = isIP(address);
    if (family === 4) return !BLOCKED.check(address, "ipv4");
    if (family === 6) return GLOBAL_IPV6.check(address, "ipv6") && !BLOCKED.check(address, "ipv6");
  } catch {
    // An address BlockList can't read (such as one with a zone, fe80::1%en0) is not public.
  }
  return false;
}

/** What may be fetched. Tests loosen it to reach a local test server; the app never does. */
export type FetchPolicy = {
  isAllowedAddress: (address: string) => boolean;
  /** Only the default ports (80 and 443) unless this is set. */
  allowAnyPort: boolean;
};

export const DEFAULT_POLICY: FetchPolicy = {
  isAllowedAddress: isPublicAddress,
  allowAnyPort: false,
};

/**
 * Checks a link before any connection is made, and returns it parsed. Runs again for every
 * redirect, because a public page can redirect to a private address.
 */
export function checkUrl(input: string | URL, policy: FetchPolicy = DEFAULT_POLICY): URL {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new SafeFetchError("bad_url", "That isn't a web address.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new SafeFetchError("bad_url", "Only http and https links can be imported.");
  }
  if (url.username || url.password) {
    throw new SafeFetchError("bad_url", "Links with a username or password can't be imported.");
  }
  // URL drops the port when it is the scheme's default, so any port here is an unusual one.
  if (url.port !== "" && !policy.allowAnyPort) {
    throw new SafeFetchError("bad_url", "Links to unusual ports can't be imported.");
  }
  // A link straight to an IP address never goes through DNS, so it is checked here instead.
  // URL has already turned odd spellings such as http://2130706433/ into 127.0.0.1.
  const host = url.hostname.replace(/^\[(.*)\]$/, "$1");
  if (isIP(host) && !policy.isAllowedAddress(host)) throw blockedAddress();
  return url;
}

function blockedAddress() {
  return new SafeFetchError("blocked_address", "That link points to a private network address.");
}

type Resolver = (
  hostname: string,
  options: dns.LookupAllOptions,
  callback: (error: NodeJS.ErrnoException | null, addresses: LookupAddress[]) => void,
) => void;

/**
 * A DNS lookup for http.request that refuses to connect if the name resolves to any address
 * the policy doesn't allow. Refusing when even one address is private (rather than skipping
 * it) is stricter, and a real recipe site never mixes the two.
 */
export function guardedLookup(
  policy: FetchPolicy,
  resolve: Resolver = dns.lookup as Resolver,
): LookupFunction {
  return (hostname, options, callback) => {
    resolve(hostname, { ...options, all: true }, (error, addresses) => {
      if (error) return callback(error, "", 0);
      if (
        addresses.length === 0 ||
        addresses.some(({ address }) => !policy.isAllowedAddress(address))
      ) {
        return callback(blockedAddress(), "", 0);
      }
      // Node asks for every address when it races IPv4 and IPv6 ("happy eyeballs"), and for one
      // otherwise.
      if (options.all) return callback(null, addresses);
      callback(null, addresses[0].address, addresses[0].family);
    });
  };
}

export type FetchedPage = {
  /** Where the page ended up, after redirects. */
  url: string;
  html: string;
};

export type FetchOptions = Partial<typeof FETCH_LIMITS> & { policy?: FetchPolicy };

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/** Fetches a web page, enforcing every rule above, the time limit and the size limit. */
export async function fetchPage(input: string, options: FetchOptions = {}): Promise<FetchedPage> {
  const {
    policy = DEFAULT_POLICY,
    timeoutMs,
    maxBytes,
    maxRedirects,
  } = {
    ...FETCH_LIMITS,
    ...options,
  };
  // One deadline for the whole fetch, redirects included.
  const signal = AbortSignal.timeout(timeoutMs);
  let url = checkUrl(input, policy);

  for (let redirects = 0; ; redirects++) {
    const response = await get(url, policy, signal);
    const status = response.statusCode ?? 0;
    const location = response.headers.location;

    if (REDIRECT_STATUSES.has(status) && location) {
      response.destroy();
      if (redirects >= maxRedirects) {
        throw new SafeFetchError("too_many_redirects", "The link redirected too many times.");
      }
      // Redirects are followed by hand, so each new address is checked like the first.
      url = checkUrl(new URL(location, url), policy);
      continue;
    }

    if (status < 200 || status >= 300) {
      response.destroy();
      throw new SafeFetchError("http_status", `The site answered with status ${status}.`, status);
    }

    const type = response.headers["content-type"] ?? "";
    if (type !== "" && !/html|xml/i.test(type)) {
      response.destroy();
      throw new SafeFetchError("not_html", "That link is a file, not a web page.");
    }

    const body = await readBody(response, maxBytes, signal);
    return { url: url.href, html: decodeText(body, type) };
  }
}

function get(url: URL, policy: FetchPolicy, signal: AbortSignal): Promise<http.IncomingMessage> {
  const client = url.protocol === "https:" ? https : http;
  return new Promise((resolve, reject) => {
    const request = client.get(
      url,
      {
        headers: {
          "user-agent": USER_AGENT,
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
          "accept-language": "en-GB,en;q=0.9",
          "accept-encoding": "gzip, deflate, br",
        },
        lookup: guardedLookup(policy),
        // A fresh connection every time: no pooled socket from an earlier request is reused.
        agent: false,
        signal,
      },
      resolve,
    );
    request.on("error", (error) => reject(asFetchError(error, signal)));
  });
}

/** Reads the body, decompressing it, and stops as soon as it passes the size limit. */
async function readBody(
  response: http.IncomingMessage,
  maxBytes: number,
  signal: AbortSignal,
): Promise<Buffer> {
  if (Number(response.headers["content-length"]) > maxBytes) {
    response.destroy();
    throw tooLarge();
  }

  const encoding = (response.headers["content-encoding"] ?? "").trim().toLowerCase();
  let stream: Readable = response;
  // pipeline (unlike pipe) passes errors and aborts along, so a dropped connection can't leave
  // the loop below waiting forever.
  const noop = () => {};
  if (encoding === "gzip" || encoding === "x-gzip" || encoding === "deflate") {
    stream = pipeline(response, zlib.createUnzip(), noop);
  } else if (encoding === "br") {
    stream = pipeline(response, zlib.createBrotliDecompress(), noop);
  } else if (encoding !== "" && encoding !== "identity") {
    response.destroy();
    throw new SafeFetchError("network", "The page came back in a format we can't read.");
  }

  // The limit counts decompressed bytes, so a small compressed "zip bomb" can't get round it.
  const chunks: Buffer[] = [];
  let size = 0;
  try {
    for await (const chunk of stream) {
      size += chunk.length;
      if (size > maxBytes) {
        response.destroy();
        throw tooLarge();
      }
      chunks.push(chunk);
    }
  } catch (error) {
    throw asFetchError(error, signal);
  }
  return Buffer.concat(chunks);
}

function tooLarge() {
  return new SafeFetchError("too_large", "The page is too big to read.");
}

/** Bytes to text, using the charset the site declared, or UTF-8. */
function decodeText(body: Buffer, contentType: string): string {
  const declared =
    /charset=["']?([\w-]+)/i.exec(contentType)?.[1] ??
    // Pages often declare it in a meta tag instead, near the top.
    /<meta[^>]+charset=["']?([\w-]+)/i.exec(body.subarray(0, 2048).toString("latin1"))?.[1];
  try {
    return new TextDecoder(declared ?? "utf-8").decode(body);
  } catch {
    return new TextDecoder("utf-8").decode(body); // an unknown charset name
  }
}

function asFetchError(error: unknown, signal: AbortSignal): SafeFetchError {
  if (error instanceof SafeFetchError) return error;
  if (signal.aborted) return new SafeFetchError("timeout", "The site took too long to answer.");
  const code = (error as NodeJS.ErrnoException)?.code;
  return new SafeFetchError("network", `We couldn't reach the site${code ? ` (${code})` : ""}.`);
}
