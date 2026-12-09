import { describe, expect, it } from "vitest";
import { ingredientsFromText, recipeDraftSchema, stepsFromText } from "@/lib/recipes/schemas";

const validForm = {
  title: "  Weeknight dal ",
  description: "",
  image_url: "",
  source_url: "",
  source_name: "",
  servings: "4",
  prep_minutes: "10",
  cook_minutes: "",
  total_minutes: "35",
  cuisine: "indian",
  main_protein: "",
  diet_tags: ["vegan", "vegan"],
  instructions: ["Rinse the lentils."],
  ingredients: ingredientsFromText("200g red lentils"),
};

describe("recipeDraftSchema", () => {
  it("tidies form input into the shape the database wants", () => {
    const draft = recipeDraftSchema.parse(validForm);
    expect(draft).toMatchObject({
      title: "Weeknight dal",
      description: null,
      image_url: null,
      servings: 4,
      prep_minutes: 10,
      cook_minutes: null,
      total_minutes: 35,
      cuisine: "indian",
      main_protein: null,
      diet_tags: ["vegan"],
    });
  });

  it.each([
    ["title", "   ", "Give the recipe a title."],
    ["servings", "0", "It needs to serve at least 1."],
    ["total_minutes", "-5", "Total time can't be negative."],
    ["total_minutes", "1.5", "Total time must be a whole number of minutes."],
    ["cuisine", "martian", undefined],
    ["source_url", "javascript:alert(1)", "The source link must start with http:// or https://"],
    ["instructions", [], "Add at least one step."],
    ["ingredients", [], "Add at least one ingredient."],
  ] as const)("refuses a bad %s", (field, value, message) => {
    const result = recipeDraftSchema.safeParse({ ...validForm, [field]: value });
    expect(result.success).toBe(false);
    if (message) expect(result.error?.issues[0]?.message).toBe(message);
  });
});

describe("total time", () => {
  const draft = (times: Record<string, string>) =>
    recipeDraftSchema.parse({
      ...validForm,
      prep_minutes: "",
      cook_minutes: "",
      total_minutes: "",
      ...times,
    }).total_minutes;

  it("is worked out from prep and cook when left blank", () => {
    expect(draft({ prep_minutes: "10", cook_minutes: "25" })).toBe(35);
    expect(draft({ cook_minutes: "25" })).toBe(25);
  });

  it("keeps a total that was given, even if it differs", () => {
    expect(draft({ prep_minutes: "10", cook_minutes: "25", total_minutes: "60" })).toBe(60);
  });

  it("stays blank when there is nothing to work it out from, or the sum is over a day", () => {
    expect(draft({})).toBeNull();
    expect(draft({ prep_minutes: "1000", cook_minutes: "1000" })).toBeNull();
  });
});

describe("ingredientsFromText", () => {
  it("parses each line, guesses its aisle and skips blanks and headings", () => {
    const ingredients = ingredientsFromText("For the dal:\n200g red lentils\n\n1 tsp salt\r\n");
    expect(ingredients).toHaveLength(2);
    expect(ingredients[0]).toMatchObject({ name: "red lentils", aisle: "dry_goods" });
    expect(ingredients[1]).toMatchObject({ name: "salt", is_pantry_staple: true });
  });
});

describe("stepsFromText", () => {
  it("splits lines, drops blanks and removes typed numbering", () => {
    expect(stepsFromText("1. Chop the onion.\n\nStep 2: Fry it.\n3) Serve.")).toEqual([
      "Chop the onion.",
      "Fry it.",
      "Serve.",
    ]);
  });

  it("keeps numbers that are part of the step", () => {
    expect(stepsFromText("10 minutes before serving, add the herbs.")).toEqual([
      "10 minutes before serving, add the herbs.",
    ]);
  });
});
