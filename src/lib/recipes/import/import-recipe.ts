import { extractRecipe } from "./extract-jsonld";
import { linkFromText } from "./link";
import { mapRecipe } from "./map-recipe";
import type { ImportErrorCode, ImportResponse } from "./response";
import { checkUrl, SafeFetchError, type FetchedPage } from "./safe-fetch";

/** The brief's suggestion: a simple count of recent imports is enough for a handful of users. */
export const IMPORTS_PER_HOUR = 30;

/**
 * What the import needs from the outside world. The route passes the real ones (the guarded
 * fetcher, and queries run as the signed-in user); tests pass stand-ins.
 */
export type ImportDependencies = {
  fetchPage: (url: string) => Promise<FetchedPage>;
  /** The person's recipe already saved from this link, if any. */
  findSaved: (sourceUrl: string) => Promise<{ id: string; title: string } | null>;
  /** How many recipes with a link the person has saved since then. */
  countImportsSince: (since: Date) => Promise<number>;
  now?: () => Date;
};

/** From pasted text to a draft for the review form. Never saves anything. */
export async function importRecipe(
  pasted: string,
  deps: ImportDependencies,
): Promise<ImportResponse> {
  const link = linkFromText(pasted);
  if (!link)
    return failure("bad_url", "That doesn't look like a link. Paste one starting with https://");
  try {
    checkUrl(link);
  } catch (error) {
    return fetchFailure(error, link);
  }

  // Already saved: open that instead of fetching again.
  const saved = await deps.findSaved(link);
  if (saved) return { status: "existing", ...saved };

  const now = deps.now?.() ?? new Date();
  const recent = await deps.countImportsSince(new Date(now.getTime() - 60 * 60 * 1000));
  if (recent >= IMPORTS_PER_HOUR) {
    return failure("rate_limited", "That's a lot of imports in an hour. Try again a little later.");
  }

  let page: FetchedPage;
  try {
    page = await deps.fetchPage(link);
  } catch (error) {
    return fetchFailure(error, link);
  }

  const extracted = extractRecipe(page.html);
  const draft = extracted.recipe
    ? mapRecipe({ ...extracted, recipe: extracted.recipe }, { sourceUrl: link, pageUrl: page.url })
    : null;
  if (!draft || (!draft.values.ingredients && !draft.values.instructions)) {
    return failure(
      "no_recipe",
      "We couldn't find a recipe on that page. Not every site labels its recipes in a way we can read.",
      link,
    );
  }
  return { status: "draft", ...draft };
}

function failure(code: ImportErrorCode, message: string, url?: string): ImportResponse {
  return { status: "error", code, message, ...(url ? { url } : {}) };
}

/** A fetch problem, in words that suggest what to do next. */
function fetchFailure(error: unknown, link: string): ImportResponse {
  if (!(error instanceof SafeFetchError)) throw error;
  switch (error.reason) {
    case "bad_url":
      return failure("bad_url", error.message);
    case "blocked_address":
      return failure(
        "blocked",
        "That link points to a private network address, so it can't be imported.",
      );
    case "http_status":
      if ([401, 403, 429].includes(error.status ?? 0)) {
        return failure(
          "site_refused",
          "That site wouldn't let us read the page. Some big sites block apps like this one.",
          link,
        );
      }
      if (error.status === 404 || error.status === 410) {
        return failure("fetch_failed", "That page doesn't exist. Check the link.", link);
      }
      return failure(
        "fetch_failed",
        "The site had a problem showing that page. Try again later.",
        link,
      );
    case "not_html":
      return failure("not_a_page", "That link is a file, not a web page.", link);
    case "too_large":
      return failure("fetch_failed", "That page is too big to read.", link);
    case "timeout":
      return failure("fetch_failed", "The site took too long to answer.", link);
    default:
      return failure("fetch_failed", "We couldn't reach that site. Check the link.", link);
  }
}
