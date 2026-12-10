# 0003: Importing recipes from a link

- Status: accepted
- Date: 2026-12-10

(The brief calls the deck ordering ADR "0003". This one came first, so that becomes 0004.)

## Context

Typing in a recipe is slow, and the "done when" for Phase 1 is pasting a link on a phone. Most recipe sites already describe each recipe for search engines as JSON-LD using the schema.org `Recipe` vocabulary, so the recipe is in the page in a structured form. The import has to run on our server (browsers can't read other sites' pages), and fetching a link a user typed is a classic route to server-side request forgery (SSRF).

## Decision

- **Read JSON-LD only.** `extract-jsonld.ts` finds every `<script type="application/ld+json">`, parses it leniently (raw line breaks, trailing commas, old CDATA wrappers), and looks for a node whose `@type` is or includes `Recipe`, at the top level, in an array, in `@graph` or nested as a page's `mainEntity`. No scraping of visible HTML and no microdata: both differ per site and break silently.
- **Map to the form, not the database.** `map-recipe.ts` turns schema.org's many shapes (image as text, object or array; yield as "Serves 4" or an array; ISO 8601 durations; the four instruction shapes) into the same values the manual form uses. Cuisine, protein and diet are guessed from `recipeCuisine`, `keywords`, `recipeCategory`, `suitableForDiet` and the title, but never from the ingredient list, which mentions chicken stock in vegetable soups and eggs in cakes.
- **Review, then save.** The route returns a draft and saves nothing. The person checks it in the normal recipe form, with fields the page didn't provide marked, and saves through the same server action as a hand-typed recipe. That action re-parses the ingredient lines and validates everything again.
- **Guard the fetch with Node's built-ins** (`safe-fetch.ts`), with no extra dependency:
  - http and https only, default ports only, no usernames or passwords in links.
  - Refuse private, loopback, link-local (including the cloud metadata service at 169.254.169.254), carrier-grade NAT, multicast, reserved and documentation addresses. For IPv6, allow only global unicast, minus the ranges that embed IPv4 addresses.
  - Check addresses inside the connection's own DNS lookup, so a hostile DNS server can't answer "public" to a check and "private" to the connection (DNS rebinding). Every redirect is followed by hand and checked again, up to 5.
  - 10 seconds for the whole fetch, 5 MB of decompressed body (so a small compressed file can't expand past it), and a User-Agent that says what it is.
- **Limits:** one link at a time. An import is refused after 30 recipes with a link saved in the last hour. A link you've already saved opens that recipe instead of fetching again. Tracking parameters and `#fragments` are removed first, so the same recipe shared twice is recognised.
- **Only JSON requests.** The route rejects anything else, which stops other websites making a signed-in browser use the importer.

## Consequences

- **Some big sites block cloud servers or non-browser User-Agents.** The app then says the site wouldn't let us read the page, and offers "Type it in" with the link filled in. Getting round that needs a headless browser, which is out of scope.
- **Sites without JSON-LD can't be imported.** The same "Type it in" fallback applies.
- **The rate limit counts saved imports, not attempts.** That's simple and is what the brief suggests. Phase 2's events table could count attempts too.
- **Instruction section headings ("For the sauce") are dropped**, because steps are a flat list. Revisit if it confuses anyone.
- **Tests never touch the internet.** The fetcher is tested against a local server, the extractor and mapper against six hand-written pages in `tests/fixtures/jsonld/`, and the browser tests answer for the route.
