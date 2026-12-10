import { describe, expect, it } from "vitest";
import { summariseRecipe } from "@/lib/recipes/queries";

const ME = "11111111-1111-1111-1111-111111111111";

const row = {
  id: "a1111111-1111-1111-1111-111111111111",
  title: "Weeknight dal",
  image_url: null,
  total_minutes: 35,
  cuisine: "indian",
  main_protein: "beans_legumes",
  diet_tags: ["vegan", "gluten_free"],
  owner_id: null,
  recipe_ingredients: [{ raw_text: "250g red lentils" }, { raw_text: "1 tsp nutmeg" }],
};

describe("summariseRecipe", () => {
  it("keeps the card fields and narrows the vocabularies", () => {
    expect(summariseRecipe(row, ME)).toEqual({
      id: row.id,
      title: "Weeknight dal",
      image_url: null,
      total_minutes: 35,
      cuisine: "indian",
      main_protein: "beans_legumes",
      diet_tags: ["vegan", "gluten_free"],
      is_yours: false,
      contains_peanuts: false,
    });
  });

  it("drops values the app does not know, rather than trusting them", () => {
    const summary = summariseRecipe(
      { ...row, cuisine: "martian", main_protein: null, diet_tags: ["vegan", "keto"] },
      ME,
    );
    expect(summary).toMatchObject({ cuisine: null, main_protein: null, diet_tags: ["vegan"] });
  });

  it("marks your own recipes", () => {
    expect(summariseRecipe({ ...row, owner_id: ME }, ME).is_yours).toBe(true);
  });

  it("flags peanuts in an ingredient line or in the title", () => {
    const withPeanuts = [...row.recipe_ingredients, { raw_text: "2 tbsp crunchy peanut butter" }];
    expect(summariseRecipe({ ...row, recipe_ingredients: withPeanuts }, ME).contains_peanuts).toBe(
      true,
    );
    expect(summariseRecipe({ ...row, title: "Chicken satay" }, ME).contains_peanuts).toBe(true);
  });
});
