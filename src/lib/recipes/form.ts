import { z } from "zod";
import type { RecipeDetail } from "@/lib/recipes/queries";
import { ingredientsFromText, stepsFromText } from "@/lib/recipes/schemas";

/**
 * The recipe form's contents as typed, before any checking. Everything is text (a number box
 * still sends "30"), except the diet tags, which are a list of ticked boxes. Ingredients and
 * method are one item per line.
 *
 * The server sends these back when a save fails, so the form can show exactly what was typed.
 */
export type RecipeFormValues = {
  /** Blank for a new recipe. */
  id: string;
  title: string;
  description: string;
  servings: string;
  prep_minutes: string;
  cook_minutes: string;
  total_minutes: string;
  cuisine: string;
  main_protein: string;
  diet_tags: string[];
  ingredients: string;
  instructions: string;
  image_url: string;
  source_url: string;
  source_name: string;
};

export type RecipeFormField = Exclude<keyof RecipeFormValues, "id">;

/** What the save action reports back to the form. */
export type RecipeFormState = {
  values: RecipeFormValues;
  /** A problem with the save as a whole, such as the database being unreachable. */
  error?: string;
  /** One message per field that needs fixing. */
  fieldErrors?: Partial<Record<RecipeFormField, string>>;
};

export const EMPTY_RECIPE_FORM: RecipeFormValues = {
  id: "",
  title: "",
  description: "",
  servings: "4",
  prep_minutes: "",
  cook_minutes: "",
  total_minutes: "",
  cuisine: "",
  main_protein: "",
  diet_tags: [],
  ingredients: "",
  instructions: "",
  image_url: "",
  source_url: "",
  source_name: "",
};

const TEXT_FIELDS = Object.keys(EMPTY_RECIPE_FORM).filter((key) => key !== "diet_tags") as Exclude<
  keyof RecipeFormValues,
  "diet_tags"
>[];

/** Reads the form's fields from a submission. Missing fields count as blank. */
export function formValuesFrom(formData: FormData): RecipeFormValues {
  const values = { ...EMPTY_RECIPE_FORM };
  for (const key of TEXT_FIELDS) {
    const value = formData.get(key);
    values[key] = typeof value === "string" ? value : "";
  }
  values.diet_tags = formData.getAll("diet_tags").filter((tag) => typeof tag === "string");
  return values;
}

/** A saved recipe, laid out for the edit form. */
export function formValuesFromRecipe(recipe: RecipeDetail): RecipeFormValues {
  const text = (value: string | number | null) => (value === null ? "" : String(value));
  return {
    id: recipe.id,
    title: recipe.title,
    description: text(recipe.description),
    servings: text(recipe.servings),
    prep_minutes: text(recipe.prep_minutes),
    cook_minutes: text(recipe.cook_minutes),
    total_minutes: text(recipe.total_minutes),
    cuisine: text(recipe.cuisine),
    main_protein: text(recipe.main_protein),
    diet_tags: recipe.diet_tags,
    ingredients: recipe.ingredients.join("\n"),
    instructions: recipe.instructions.join("\n"),
    image_url: text(recipe.image_url),
    source_url: text(recipe.source_url),
    source_name: text(recipe.source_name),
  };
}

/**
 * The form's values in the shape recipeDraftSchema checks. The ingredient lines are parsed here,
 * on the server, rather than trusting the preview the browser showed: what is saved is always
 * what the server understood.
 */
export function draftInput(values: RecipeFormValues) {
  return {
    title: values.title,
    description: values.description,
    image_url: values.image_url,
    source_url: values.source_url,
    source_name: values.source_name,
    servings: values.servings,
    prep_minutes: values.prep_minutes,
    cook_minutes: values.cook_minutes,
    total_minutes: values.total_minutes,
    cuisine: values.cuisine,
    main_protein: values.main_protein,
    diet_tags: values.diet_tags,
    instructions: stepsFromText(values.instructions),
    ingredients: ingredientsFromText(values.ingredients),
  };
}

/** The first problem with each field, keyed by field. Problems inside a list belong to the list. */
export function fieldErrorsFrom(error: z.ZodError): Partial<Record<RecipeFormField, string>> {
  const errors: Partial<Record<RecipeFormField, string>> = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as RecipeFormField;
    errors[field] ??= issue.message;
  }
  return errors;
}

/** Every field, in the order the form shows them. */
export const RECIPE_FORM_FIELDS = [
  "title",
  "description",
  "servings",
  "prep_minutes",
  "cook_minutes",
  "total_minutes",
  "cuisine",
  "main_protein",
  "diet_tags",
  "ingredients",
  "instructions",
  "image_url",
  "source_url",
  "source_name",
] as const satisfies readonly RecipeFormField[];

/**
 * The form's values as they cross a boundary (the import route's answer, read in the browser).
 * Only the shape is checked here; the save action checks the content.
 */
export const recipeFormValuesSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  servings: z.string(),
  prep_minutes: z.string(),
  cook_minutes: z.string(),
  total_minutes: z.string(),
  cuisine: z.string(),
  main_protein: z.string(),
  diet_tags: z.array(z.string()),
  ingredients: z.string(),
  instructions: z.string(),
  image_url: z.string(),
  source_url: z.string(),
  source_name: z.string(),
}) satisfies z.ZodType<RecipeFormValues>;
