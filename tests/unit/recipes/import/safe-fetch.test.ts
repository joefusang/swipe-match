import http from "node:http";
import type { AddressInfo } from "node:net";
import zlib from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  checkUrl,
  fetchPage,
  guardedLookup,
  isPublicAddress,
  type FetchPolicy,
} from "@/lib/recipes/import/safe-fetch";

describe("isPublicAddress", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "192.168.1.1",
    "169.254.169.254", // cloud metadata
    "100.64.0.1",
    "0.0.0.0",
    "224.0.0.1",
    "255.255.255.255",
    "::1",
    "::",
    "fc00::1",
    "fe80::1",
    "::ffff:127.0.0.1", // IPv4 loopback written as IPv6
    "64:ff9b::a00:1", // NAT64 to 10.0.0.1
    "2002:7f00:1::", // 6to4 wrapping 127.0.0.1
    "not an address",
  ])("refuses %s", (address) => {
    expect(isPublicAddress(address)).toBe(false);
  });

  it.each(["93.184.215.14", "8.8.8.8", "2606:4700::6810:84e5"])("allows %s", (address) => {
    expect(isPublicAddress(address)).toBe(true);
  });
});

describe("checkUrl", () => {
  it.each([
    ["ftp://example.com/recipe", "bad_url"],
    ["javascript:alert(1)", "bad_url"],
    ["https://user:secret@example.com/", "bad_url"],
    ["https://example.com:8443/recipe", "bad_url"],
    ["not a link", "bad_url"],
    ["http://127.0.0.1/", "blocked_address"],
    ["http://2130706433/", "blocked_address"], // 127.0.0.1 as one number
    ["http://[::1]/", "blocked_address"],
    ["http://169.254.169.254/latest/meta-data/", "blocked_address"],
  ])("refuses %s (%s)", (link, reason) => {
    expect(() => checkUrl(link)).toThrow(expect.objectContaining({ reason }));
  });

  it("allows an ordinary recipe link", () => {
    expect(checkUrl("https://www.example.com/recipes/dal?x=1").hostname).toBe("www.example.com");
  });
});

describe("guardedLookup", () => {
  const lookupWith = (addresses: string[]) =>
    new Promise<unknown>((resolve) => {
      const lookup = guardedLookup(
        { isAllowedAddress: isPublicAddress, allowAnyPort: false },
        (_host, _options, callback) =>
          callback(
            null,
            addresses.map((address) => ({ address, family: address.includes(":") ? 6 : 4 })),
          ),
      );
      lookup("rebind.example", { all: true }, (error, result) => resolve(error ?? result));
    });

  it("refuses a name that resolves to a private address (DNS rebinding)", async () => {
    expect(await lookupWith(["10.0.0.1"])).toMatchObject({ reason: "blocked_address" });
  });

  it("refuses a name with any private address among public ones", async () => {
    expect(await lookupWith(["8.8.8.8", "127.0.0.1"])).toMatchObject({
      reason: "blocked_address",
    });
  });

  it("passes public addresses through", async () => {
    expect(await lookupWith(["8.8.8.8"])).toEqual([{ address: "8.8.8.8", family: 4 }]);
  });
});

describe("fetchPage", () => {
  // A real local server. The test policy lets it be reached on 127.0.0.1 and any port; every
  // other address is still checked as normal.
  const policy: FetchPolicy = {
    isAllowedAddress: (address) => address === "127.0.0.1" || isPublicAddress(address),
    allowAnyPort: true,
  };
  const page = "<html><body>Recipe</body></html>";
  let server: http.Server;
  let base: string;

  beforeAll(async () => {
    server = http.createServer((request, response) => {
      const path = request.url ?? "/";
      if (path === "/page") return response.end(page);
      if (path === "/redirect") return response.writeHead(302, { location: "/page" }).end();
      if (path.startsWith("/loop")) return response.writeHead(301, { location: "/loop" }).end();
      if (path === "/to-metadata") {
        return response.writeHead(302, { location: "http://169.254.169.254/" }).end();
      }
      if (path === "/gzip") {
        response.writeHead(200, { "content-type": "text/html", "content-encoding": "gzip" });
        return response.end(zlib.gzipSync(page));
      }
      if (path === "/brotli") {
        response.writeHead(200, { "content-type": "text/html", "content-encoding": "br" });
        return response.end(zlib.brotliCompressSync(page));
      }
      if (path === "/bomb") {
        // About 6 MB of text, compressed to a few kilobytes.
        response.writeHead(200, { "content-type": "text/html", "content-encoding": "gzip" });
        return response.end(zlib.gzipSync("a".repeat(6 * 1024 * 1024)));
      }
      if (path === "/latin1") {
        response.writeHead(200, { "content-type": "text/html; charset=iso-8859-1" });
        return response.end(Buffer.from("Cr\xe8me br\xfbl\xe9e", "latin1"));
      }
      if (path === "/pdf") {
        return response.writeHead(200, { "content-type": "application/pdf" }).end("%PDF");
      }
      if (path === "/forbidden") return response.writeHead(403).end();
      if (path === "/slow") return; // never answers
      response.writeHead(404).end();
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(() => {
    server.closeAllConnections();
    server.close();
  });

  it("fetches a page and follows a relative redirect", async () => {
    expect(await fetchPage(`${base}/redirect`, { policy })).toEqual({
      url: `${base}/page`,
      html: page,
    });
  });

  it("decompresses gzip and brotli", async () => {
    expect((await fetchPage(`${base}/gzip`, { policy })).html).toBe(page);
    expect((await fetchPage(`${base}/brotli`, { policy })).html).toBe(page);
  });

  it("uses the charset the site declares", async () => {
    expect((await fetchPage(`${base}/latin1`, { policy })).html).toBe("Crème brûlée");
  });

  it.each([
    ["/loop", "too_many_redirects"],
    ["/to-metadata", "blocked_address"], // a public page redirecting somewhere private
    ["/bomb", "too_large"], // the limit counts decompressed bytes
    ["/pdf", "not_html"],
    ["/forbidden", "http_status"],
  ])("refuses %s (%s)", async (path, reason) => {
    await expect(fetchPage(`${base}${path}`, { policy })).rejects.toMatchObject({ reason });
  });

  it("gives up after the time limit", async () => {
    await expect(fetchPage(`${base}/slow`, { policy, timeoutMs: 200 })).rejects.toMatchObject({
      reason: "timeout",
    });
  });

  it("checks the address at connection time, so a name for a private address is refused", async () => {
    // "localhost" passes the link check (it isn't an IP address) but resolves to loopback.
    const port = (server.address() as AddressInfo).port;
    await expect(
      fetchPage(`http://localhost:${port}/page`, {
        policy: { isAllowedAddress: isPublicAddress, allowAnyPort: true },
      }),
    ).rejects.toMatchObject({ reason: "blocked_address" });
  });
});
