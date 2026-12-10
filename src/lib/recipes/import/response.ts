import { z } from "zod";
import { RECIPE_FORM_FIELDS, recipeFormValuesSchema } from "@/lib/recipes/form";

// What POST /api/recipes/import answers, shared by the route and the page that calls it. Kept
// apart from the import code itself, which uses Node-only modules, so the browser can load it.

export const importRequestSchema = z.object({ url: z.string().trim().min(1).max(2000) });

export const IMPORT_ERROR_CODES = [
  "unauthenticated",
  "bad_request",
  "bad_url",
  "blocked",
  "rate_limited",
  "site_refused",
  "fetch_failed",
  "not_a_page",
  "no_recipe",
] as const;
export type ImportErrorCode = (typeof IMPORT_ERROR_CODES)[number];

/** Problems with the page rather than the link, where typing the recipe in is the way forward. */
export const TYPE_IT_IN_CODES: ReadonlySet<ImportErrorCode> = new Set([
  "site_refused",
  "fetch_failed",
  "not_a_page",
  "no_recipe",
]);

export const importResponseSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("draft"),
    values: recipeFormValuesSchema,
    /** Fields the page didn't provide, for the review form to point out. */
    missing: z.array(z.enum(RECIPE_FORM_FIELDS)),
  }),
  z.object({ status: z.literal("existing"), id: z.string(), title: z.string() }),
  z.object({
    status: z.literal("error"),
    code: z.enum(IMPORT_ERROR_CODES),
    message: z.string(),
    /** The link, when typing it in instead makes sense. */
    url: z.string().optional(),
  }),
]);
export type ImportResponse = z.infer<typeof importResponseSchema>;
export type ImportDraft = Extract<ImportResponse, { status: "draft" }>;

/** The HTTP status for each answer. The body always says what happened, too. */
export function httpStatusFor(response: ImportResponse): number {
  if (response.status !== "error") return 200;
  const statuses: Record<ImportErrorCode, number> = {
    unauthenticated: 401,
    bad_request: 400,
    bad_url: 400,
    blocked: 400,
    rate_limited: 429,
    site_refused: 502,
    fetch_failed: 502,
    not_a_page: 422,
    no_recipe: 422,
  };
  return statuses[response.code];
}
