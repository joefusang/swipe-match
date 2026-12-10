import { load } from "cheerio/slim";

// Most recipe sites describe each recipe for search engines in a JSON-LD block:
// <script type="application/ld+json">{"@type": "Recipe", ...}</script>, using the schema.org
// Recipe vocabulary. Reading that is far more reliable than scraping the visible page, whose
// layout differs on every site.

export type JsonObject = Record<string, unknown>;

export type ExtractedPage = {
  /** The schema.org Recipe node, or null if the page has none. */
  recipe: JsonObject | null;
  /** Every node with an "@id", so references such as {"@id": "#logo"} can be looked up. */
  byId: Map<string, JsonObject>;
  /** From <meta property="og:site_name">, a fallback for the source name. */
  siteName: string | null;
  /** From <meta property="og:image">, a fallback for the photo. */
  pageImage: string | null;
};

export function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Finds the Recipe in a page's JSON-LD, wherever it sits. */
export function extractRecipe(html: string): ExtractedPage {
  const $ = load(html);
  const roots: unknown[] = [];
  $("script").each((_, element) => {
    if (!/ld\+json/i.test($(element).attr("type") ?? "")) return;
    const parsed = parseLeniently($(element).text());
    if (parsed !== undefined) roots.push(parsed);
  });

  const byId = new Map<string, JsonObject>();
  let recipe: JsonObject | null = null;

  // Breadth first, so a Recipe at the top level wins over one mentioned deep inside another
  // node. Covers the shapes sites use: a lone object, an array of nodes, an "@graph" list, and
  // a Recipe nested as a page's "mainEntity".
  const queue: { value: unknown; depth: number }[] = roots.map((value) => ({ value, depth: 0 }));
  while (queue.length > 0) {
    const { value, depth } = queue.shift()!;
    if (depth > 8) continue;
    if (Array.isArray(value)) {
      queue.push(...value.map((item) => ({ value: item, depth: depth + 1 })));
      continue;
    }
    if (!isObject(value)) continue;
    if (typeof value["@id"] === "string" && Object.keys(value).length > 1) {
      byId.set(value["@id"], value);
    }
    if (!recipe && isRecipe(value)) recipe = value;
    for (const child of Object.values(value)) {
      if (typeof child === "object" && child !== null)
        queue.push({ value: child, depth: depth + 1 });
    }
  }

  const meta = (property: string) =>
    $(`meta[property="${property}"]`).attr("content")?.trim() || null;
  return { recipe, byId, siteName: meta("og:site_name"), pageImage: meta("og:image") };
}

/** "@type" may be "Recipe", ["Recipe", "NewsArticle"], or a full "https://schema.org/Recipe". */
function isRecipe(node: JsonObject): boolean {
  const types = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
  return types.some((type) => typeof type === "string" && /(^|[/:])recipe$/i.test(type.trim()));
}

/**
 * JSON.parse, with fixes for the mistakes sites commonly make. Returns undefined if the block
 * still can't be read, so one broken block doesn't stop the others being used.
 */
export function parseLeniently(text: string): unknown {
  const cleaned = text
    .trim()
    // Wrappers left over from old XHTML habits: <!-- ... --> and /*<![CDATA[*/ ... /*]]>*/.
    .replace(/^<!--|-->$/g, "")
    .replace(/^\s*(\/\*\s*)?<!\[CDATA\[(\s*\*\/)?/, "")
    .replace(/(\/\*\s*)?\]\]>(\s*\*\/)?\s*$/, "");
  const attempts = [
    (s: string) => s,
    // Raw line breaks and tabs inside strings are invalid JSON. Outside strings they are just
    // spacing, so turning every control character into a space is safe.
    (s: string) => s.replace(/[\u0000-\u001f]+/g, " "),
    // Trailing commas: {"a": 1,}
    (s: string) => s.replace(/,(\s*[}\]])/g, "$1"),
  ];
  let candidate = cleaned;
  for (const fix of attempts) {
    candidate = fix(candidate);
    try {
      return JSON.parse(candidate);
    } catch {
      // try the next fix, on top of the previous ones
    }
  }
  return undefined;
}

/**
 * HTML (or text with entities) to plain text: tags removed, entities decoded, and block
 * elements and <br> turned into line breaks. Some sites encode twice ("&amp;#39;"), so a
 * leftover entity gets a second pass.
 */
export function htmlToText(value: string): string {
  let text = decode(value);
  if (/&(#\d+|#x[\da-f]+|[a-z][a-z\d]*);/i.test(text)) text = decode(text);
  return text
    .replace(/ /g, " ")
    .split("\n")
    .map((line) => line.replace(/[ \t\r\f\v]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

function decode(value: string): string {
  if (!/[<&]/.test(value)) return value;
  const $ = load(value, null, false);
  $("br").replaceWith("\n");
  $("p, li, div, h1, h2, h3, h4, h5, h6, tr").append("\n");
  return $.root().text();
}
