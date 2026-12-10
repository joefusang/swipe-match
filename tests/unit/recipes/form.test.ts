import { describe, expect, it } from "vitest";
import {
  EMPTY_RECIPE_FORM,
  draftInput,
  fieldErrorsFrom,
  formValuesFrom,
  formValuesFromRecipe,
} from "@/lib/recipes/form";
import type { RecipeDetail } from "@/lib/recipes/queries";
import { recipeDraftSchema } from "@/lib/recipes/schemas";

function formData(fields: Record<string, string | string[]>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    for (const item of Array.isArray(value) ? value : [value]) data.append(key, item);
  }
  return data;
}

const filledIn = {
  id: "",
  title: "Weeknight dal",
  servings: "4",
  total_minutes: "35",
  cuisine: "indian",
  main_protein: "beans_legumes",
  diet_tags: ["vegan", "gluten_free"],
  ingredients: "250g red lentils\n\n1 tsp ground turmeric",
  instructions: "1. Rinse the lentils.\n2. Simmer for 20 minutes.",
};

describe("formValuesFrom", () => {
  it("reads every field, with ticked diet boxes as a list", () => {
    expect(formValuesFrom(formData(filledIn))).toEqual({ ...EMPTY_RECIPE_FORM, ...filledIn });
  });

  it("treats missing fields as blank", () => {
    expect(formValuesFrom(formData({}))).toEqual({
      ...EMPTY_RECIPE_FORM,
      servings: "",
      diet_tags: [],
    });
  });
});

describe("draftInput", () => {
  it("turns a filled-in form into a valid draft, parsing lines on the way", () => {
    const draft = recipeDraftSchema.parse(draftInput(formValuesFrom(formData(filledIn))));
    expect(draft).toMatchObject({
      title: "Weeknight dal",
      servings: 4,
      total_minutes: 35,
      prep_minutes: null,
      diet_tags: ["vegan", "gluten_free"],
      instructions: ["Rinse the lentils.", "Simmer for 20 minutes."],
    });
    expect(draft.ingredients.map((ingredient) => ingredient.name)).toEqual([
      "red lentils",
      "ground turmeric",
    ]);
  });

  it("never passes the id on as part of the recipe", () => {
    expect(draftInput({ ...EMPTY_RECIPE_FORM, id: "abc" })).not.toHaveProperty("id");
  });
});

describe("fieldErrorsFrom", () => {
  it("gives one message per field, in plain English", () => {
    const result = recipeDraftSchema.safeParse(
      draftInput({ ...EMPTY_RECIPE_FORM, servings: "0", total_minutes: "abc" }),
    );
    expect(result.success).toBe(false);
    expect(fieldErrorsFrom(result.error!)).toEqual({
      title: "Give the recipe a title.",
      servings: "It needs to serve at least 1.",
      total_minutes: "Total time must be a number of minutes.",
      instructions: "Add at least one step.",
      ingredients: "Add at least one ingredient.",
    });
  });

  it("files a problem with one ingredient line under the ingredients box", () => {
    const result = recipeDraftSchema.safeParse(
      draftInput({
        ...filledIn,
        ...EMPTY_RECIPE_FORM,
        title: "x",
        instructions: "Cook.",
        ingredients: `1 ${"a".repeat(600)}`,
      }),
    );
    expect(fieldErrorsFrom(result.error!).ingredients).toBe(
      "Keep each ingredient line to 500 characters or fewer.",
    );
  });
});

describe("formValuesFromRecipe", () => {
  it("lays a saved recipe out as the form shows it, and survives a round trip", () => {
    const recipe: RecipeDetail = {
      id: "a1111111-1111-1111-1111-111111111111",
      title: "Weeknight dal",
      description: null,
      image_url: null,
      source_url: "https://example.com/dal",
      source_name: "Example",
      servings: 4,
      prep_minutes: null,
      cook_minutes: 30,
      total_minutes: 35,
      cuisine: "indian",
      main_protein: null,
      diet_tags: ["vegan"],
      instructions: ["Rinse the lentils.", "Simmer."],
      ingredients: ["250g red lentils", "1 tsp ground turmeric"],
      is_yours: true,
      contains_peanuts: false,
    };
    const values = formValuesFromRecipe(recipe);
    expect(values).toMatchObject({
      description: "",
      cook_minutes: "30",
      prep_minutes: "",
      main_protein: "",
      ingredients: "250g red lentils\n1 tsp ground turmeric",
      instructions: "Rinse the lentils.\nSimmer.",
    });
    const draft = recipeDraftSchema.parse(draftInput(values));
    expect(draft).toMatchObject({
      instructions: recipe.instructions,
      source_url: recipe.source_url,
      source_name: recipe.source_name,
      cook_minutes: 30,
    });
  });
});
