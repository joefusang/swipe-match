import { z } from "zod";
import { guessAisle } from "@/lib/recipes/aisles";
import { parseIngredientLine } from "@/lib/recipes/ingredients";
import { AISLES, CUISINES, DIET_TAGS, MAIN_PROTEINS, UNITS } from "@/lib/vocab";

// One shape for a recipe that is about to be saved, whichever way it arrived: typed into the
// form, or imported from a link and reviewed. The same rules apply on the server before saving,
// so a hand-crafted request cannot skip them. The database checks the important ones again.

/** Text that may be left blank: blank becomes null, so the database gets "no value". */
function optionalText(max: number, tooLong: string) {
  return z
    .union([z.string(), z.null(), z.undefined()])
    .transform((value) => {
      const trimmed = value?.trim() ?? "";
      return trimmed === "" ? null : trimmed;
    })
    .pipe(z.string().max(max, { error: tooLong }).nullable());
}

/** A web address that may be left blank. Only http(s), so "javascript:" links never get saved. */
function optionalUrl(label: string) {
  return optionalText(2000, `${label} is too long.`).pipe(
    z
      .string()
      .regex(/^https?:\/\/\S+$/i, { error: `${label} must start with http:// or https://` })
      .nullable(),
  );
}

/** Minutes from a form field ("" or "30") or from code (30, null). */
function optionalMinutes(label: string) {
  return z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? null : Number(value)),
    z
      .number({ error: `${label} must be a number of minutes.` })
      .int({ error: `${label} must be a whole number of minutes.` })
      .min(0, { error: `${label} can't be negative.` })
      .max(1440, { error: `${label} must be under 24 hours.` })
      .nullable(),
  );
}

/** "" from an unset <select> means "not set". */
function optionalChoice<const T extends readonly [string, ...string[]]>(values: T) {
  return z.preprocess(
    (value) => (value === "" || value === undefined ? null : value),
    z.enum(values).nullable(),
  );
}

// The messages here are shown against the whole ingredients box, so they describe the line.
export const ingredientSchema = z.object({
  raw_text: z
    .string()
    .trim()
    .min(1)
    .max(500, { error: "Keep each ingredient line to 500 characters or fewer." }),
  quantity: z.number().min(0).nullable(),
  quantity_max: z.number().min(0).nullable(),
  unit: z.enum(UNITS).nullable(),
  name: z
    .string()
    .trim()
    .min(1)
    .max(200, { error: "One of the ingredient names is too long. Try splitting the line." }),
  note: z
    .string()
    .trim()
    .max(500, { error: "Keep each ingredient line to 500 characters or fewer." })
    .nullable(),
  aisle: z.enum(AISLES),
  is_pantry_staple: z.boolean(),
});
export type Ingredient = z.infer<typeof ingredientSchema>;

export const recipeDraftSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, { error: "Give the recipe a title." })
      .max(200, { error: "Keep the title to 200 characters or fewer." }),
    description: optionalText(2000, "Keep the description to 2,000 characters or fewer."),
    image_url: optionalUrl("The image link"),
    source_url: optionalUrl("The source link"),
    source_name: optionalText(200, "The source name is too long."),
    servings: z.preprocess(
      (value) => (value === "" || value === null ? undefined : Number(value)),
      z
        .number({ error: "Enter how many people it serves." })
        .int({ error: "Servings must be a whole number." })
        .min(1, { error: "It needs to serve at least 1." })
        .max(100, { error: "Servings must be 100 or fewer." }),
    ),
    prep_minutes: optionalMinutes("Prep time"),
    cook_minutes: optionalMinutes("Cooking time"),
    total_minutes: optionalMinutes("Total time"),
    cuisine: optionalChoice(CUISINES),
    main_protein: optionalChoice(MAIN_PROTEINS),
    // A Set removes duplicates if the same tag arrives twice.
    diet_tags: z.array(z.enum(DIET_TAGS)).transform((tags) => [...new Set(tags)]),
    instructions: z
      .array(z.string().trim().min(1).max(2000, { error: "One of the steps is very long." }))
      .min(1, { error: "Add at least one step." })
      .max(100, { error: "That's more than 100 steps." }),
    ingredients: z
      .array(ingredientSchema)
      .min(1, { error: "Add at least one ingredient." })
      .max(100, { error: "That's more than 100 ingredients." }),
  })
  // Recipes often give prep and cook times but no total. The total is what the library's time
  // filters use, so work it out rather than leave the recipe out of them.
  .transform((draft) => ({
    ...draft,
    total_minutes: draft.total_minutes ?? totalFrom(draft.prep_minutes, draft.cook_minutes),
  }));
export type RecipeDraft = z.infer<typeof recipeDraftSchema>;

/** Prep plus cook, or null if neither is known or the sum is over a day (the database's limit). */
function totalFrom(prep: number | null, cook: number | null): number | null {
  if (prep === null && cook === null) return null;
  const total = (prep ?? 0) + (cook ?? 0);
  return total <= 1440 ? total : null;
}

/**
 * An ingredient list typed or pasted one per line, understood and given a shop section.
 * Blank lines and headings ("For the sauce:") are dropped.
 */
export function ingredientsFromText(text: string): Ingredient[] {
  return text.split(/\r?\n/).flatMap((line) => {
    const parsed = parseIngredientLine(line);
    return parsed ? [{ ...parsed, ...guessAisle(parsed.name) }] : [];
  });
}

/** Steps typed one per line. Numbering people type themselves ("1.", "Step 2:") is removed. */
export function stepsFromText(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replace(/^(?:step\s*)?\d+\s*[.):]\s*/i, "")
        .trim(),
    )
    .filter((line) => line !== "");
}
