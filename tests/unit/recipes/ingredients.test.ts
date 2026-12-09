import { describe, expect, it } from "vitest";
import { parseIngredientLine, type ParsedIngredient } from "@/lib/recipes/ingredients";

/** Shorthand: the fields we care about, without repeating raw_text in every case. */
function parsed(line: string) {
  const result = parseIngredientLine(line);
  if (!result) return null;
  const { quantity, quantity_max, unit, name, note } = result;
  return { quantity, quantity_max, unit, name, note };
}

function expected(fields: Partial<Omit<ParsedIngredient, "raw_text">>) {
  return { quantity: null, quantity_max: null, unit: null, note: null, ...fields };
}

describe("parseIngredientLine", () => {
  it("keeps the line exactly as written, apart from extra spaces", () => {
    expect(parseIngredientLine("  2   red onions, sliced ")?.raw_text).toBe("2 red onions, sliced");
  });

  it.each([
    ["200g plain flour", { quantity: 200, unit: "g", name: "plain flour" }],
    ["1kg potatoes", { quantity: 1, unit: "kg", name: "potatoes" }],
    ["200ml double cream", { quantity: 200, unit: "ml", name: "double cream" }],
    ["1.5 l vegetable stock", { quantity: 1.5, unit: "l", name: "vegetable stock" }],
    ["1 litre water", { quantity: 1, unit: "l", name: "water" }],
    ["1.2 litres hot vegetable stock", { quantity: 1.2, unit: "l", name: "hot vegetable stock" }],
    ["500 millilitres milk", { quantity: 500, unit: "ml", name: "milk" }],
    ["2 decilitres cream", { quantity: 200, unit: "ml", name: "cream" }],
    ["2 tsp ground cumin", { quantity: 2, unit: "tsp", name: "ground cumin" }],
    ["1 tbsp olive oil", { quantity: 1, unit: "tbsp", name: "olive oil" }],
    ["2 tablespoons soy sauce", { quantity: 2, unit: "tbsp", name: "soy sauce" }],
    ["1 cup rice", { quantity: 1, unit: "cup", name: "rice" }],
    ["2 cloves garlic", { quantity: 2, unit: "clove", name: "garlic" }],
    ["1 bunch coriander", { quantity: 1, unit: "bunch", name: "coriander" }],
    ["1 tin tomatoes", { quantity: 1, unit: "tin", name: "tomatoes" }],
    ["2 cans black beans", { quantity: 2, unit: "tin", name: "black beans" }],
  ] as const)("understands metric and kitchen units: %s", (line, fields) => {
    expect(parsed(line)).toEqual(expected(fields));
  });

  it.each([
    ["½ tsp salt", 0.5],
    ["¼ tsp nutmeg", 0.25],
    ["¾ cup sugar", 0.75],
    ["1 1/2 cups plain flour", 1.5],
    ["1½ tbsp honey", 1.5],
  ])("reads fractions: %s", (line, quantity) => {
    expect(parsed(line)?.quantity).toBe(quantity);
  });

  it("reads thirds to three decimal places", () => {
    expect(parsed("⅓ cup milk")?.quantity).toBe(0.333);
  });

  it.each([
    ["2-3 tbsp olive oil", 2, 3],
    ["2 to 3 tbsp olive oil", 2, 3],
    ["2–3 tbsp olive oil", 2, 3],
  ])("reads ranges: %s", (line, quantity, quantity_max) => {
    expect(parsed(line)).toMatchObject({ quantity, quantity_max, unit: "tbsp", name: "olive oil" });
  });

  it("converts ounces and pounds to grams, rounded to the gram", () => {
    expect(parsed("8 oz cheddar")).toEqual(expected({ quantity: 227, unit: "g", name: "cheddar" }));
    expect(parsed("1 lb beef mince")).toEqual(
      expected({ quantity: 454, unit: "g", name: "beef mince" }),
    );
  });

  it("converts fluid ounces and (British) pints to millilitres", () => {
    expect(parsed("4 fl oz milk")).toMatchObject({ quantity: 118, unit: "ml", name: "milk" });
    expect(parsed("1 pint milk")).toMatchObject({ quantity: 568, unit: "ml", name: "milk" });
  });

  it.each([
    ["1 x 400g tin chopped tomatoes", 1, "chopped tomatoes", "400g"],
    ["2 x 400g tins chickpeas, drained", 2, "chickpeas", "400g, drained"],
    ["2 (400g) tins chickpeas", 2, "chickpeas", "400g"],
    ["400ml can coconut milk", 1, "coconut milk", "400ml"],
    ["400g tin of cannellini beans", 1, "cannellini beans", "400g"],
  ])("treats a sized tin as a tin, with the size as a note: %s", (line, quantity, name, note) => {
    expect(parsed(line)).toEqual(expected({ quantity, unit: "tin", name, note }));
  });

  it("splits a note off after a comma", () => {
    expect(parsed("1 red onion, finely chopped")).toEqual(
      expected({ quantity: 1, name: "red onion", note: "finely chopped" }),
    );
  });

  it("splits a note off from brackets at the end", () => {
    expect(parsed("100g spinach (washed)")).toEqual(
      expected({ quantity: 100, unit: "g", name: "spinach", note: "washed" }),
    );
  });

  it("reads 'a' and 'an' as one", () => {
    expect(parsed("a pinch of chilli flakes")).toEqual(
      expected({ quantity: 1, unit: "pinch", name: "chilli flakes" }),
    );
    expect(parsed("an onion")).toEqual(expected({ quantity: 1, name: "onion" }));
  });

  it("leaves vague amounts as words", () => {
    expect(parsed("a handful of basil leaves")).toMatchObject({ quantity: null });
    expect(parsed("salt and pepper")).toEqual(expected({ name: "salt and pepper" }));
  });

  it("keeps units we do not use as part of the name", () => {
    expect(parsed("2 sprigs thyme")).toEqual(expected({ quantity: 2, name: "sprigs thyme" }));
    expect(parsed("3 large eggs")).toEqual(expected({ quantity: 3, name: "large eggs" }));
  });

  it("counts a dozen as twelve", () => {
    expect(parsed("1 dozen eggs")).toEqual(expected({ quantity: 12, name: "eggs" }));
  });

  it("buys the lemon when a recipe wants its juice", () => {
    expect(parsed("Juice of 1 lemon")).toEqual(
      expected({ quantity: 1, name: "lemon", note: "juice" }),
    );
  });

  it("spots garlic cloves written the other way round", () => {
    expect(parsed("2-3 garlic cloves, crushed")).toEqual(
      expected({ quantity: 2, quantity_max: 3, unit: "clove", name: "garlic", note: "crushed" }),
    );
  });

  it("ignores bullets pasted in from websites", () => {
    expect(parsed("- 1 onion")).toEqual(expected({ quantity: 1, name: "onion" }));
    expect(parsed("• 2 carrots")).toEqual(expected({ quantity: 2, name: "carrots" }));
  });

  it("returns null for blank lines and headings", () => {
    expect(parseIngredientLine("")).toBeNull();
    expect(parseIngredientLine("   ")).toBeNull();
    expect(parseIngredientLine("For the sauce:")).toBeNull();
  });

  it("never returns an empty name", () => {
    expect(parsed("2 tins")?.name).not.toBe("");
  });
});
