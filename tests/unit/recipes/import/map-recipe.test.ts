import { describe, expect, it } from "vitest";
import { extractRecipe } from "@/lib/recipes/import/extract-jsonld";
import { mapRecipe, minutesFrom, servingsFrom, stepsFrom } from "@/lib/recipes/import/map-recipe";
import { draftInput } from "@/lib/recipes/form";
import { recipeDraftSchema } from "@/lib/recipes/schemas";
import { fixture } from "./fixtures";

function map(file: string, sourceUrl = "https://www.example.com/recipe") {
  const page = extractRecipe(fixture(file));
  return mapRecipe({ ...page, recipe: page.recipe! }, { sourceUrl, pageUrl: sourceUrl });
}

describe("minutesFrom", () => {
  it.each([
    ["PT15M", 15],
    ["PT1H20M", 80],
    ["PT1H", 60],
    ["P0DT0H25M", 25],
    ["P0Y0M0DT0H15M0.000S", 15],
    ["PT90M", 90],
    ["PT0.5H", 30],
    ["PT1H15M30S", 76],
    ["1 hr 15 mins", 75],
    ["45 minutes", 45],
    [30, 30],
  ] as const)("%j is %d minutes", (value, minutes) => {
    expect(minutesFrom(value)).toBe(minutes);
  });

  it.each(["PT0M", "P", "PT", "P1M", "P2D", "soon", "", null, undefined, {}])(
    "%j is unknown",
    (value) => {
      expect(minutesFrom(value)).toBeNull();
    },
  );
});

describe("servingsFrom", () => {
  it.each([
    [4, 4],
    ["4", 4],
    ["Serves 4", 4],
    ["4 to 6", 4],
    ["4-6 people", 4],
    ["Makes 12", 12],
    [["12", "12 muffins"], 12],
    [["one tray", "8 slices"], 8],
  ] as const)("%j serves %d", (value, servings) => {
    expect(servingsFrom(value)).toBe(servings);
  });

  it.each(["a few", 0, 500, null, []])("%j is unknown", (value) => {
    expect(servingsFrom(value)).toBeNull();
  });
});

describe("stepsFrom", () => {
  it("reads all four shapes of method", () => {
    expect(stepsFrom("<p>One.</p><p>Two.</p>")).toEqual(["One.", "Two."]);
    expect(stepsFrom(["One.", "Two."])).toEqual(["One.", "Two."]);
    expect(stepsFrom([{ "@type": "HowToStep", text: "One." }, { name: "Two." }])).toEqual([
      "One.",
      "Two.",
    ]);
    expect(
      stepsFrom([
        { "@type": "HowToSection", name: "Sauce", itemListElement: [{ text: "One." }] },
        { "@type": "HowToSection", name: "Pasta", itemListElement: [{ text: "Two." }] },
      ]),
    ).toEqual(["One.", "Two."]);
  });
});

describe("mapRecipe", () => {
  it("maps a top-level recipe completely", () => {
    const { values, missing } = map("top-level.html", "https://kitchen.example/roast");
    expect(values).toMatchObject({
      title: "Lemon and herb roast chicken",
      description: "A simple Sunday roast.",
      servings: "4",
      prep_minutes: "15",
      cook_minutes: "80",
      total_minutes: "95",
      cuisine: "british",
      main_protein: "chicken",
      diet_tags: [],
      image_url: "https://images.example.com/roast-chicken.jpg",
      source_url: "https://kitchen.example/roast",
      source_name: "Example Kitchen",
    });
    expect(values.ingredients.split("\n")).toHaveLength(5);
    expect(values.instructions.split("\n")[0]).toBe("Heat the oven to 200C/180C fan/gas 6.");
    expect(missing).toEqual([]);
  });

  it("follows @id references for the image and publisher", () => {
    const { values, missing } = map("graph.html");
    expect(values).toMatchObject({
      image_url: "https://pantry.example/img/curry.jpg",
      source_name: "The Test Pantry",
      servings: "4",
      total_minutes: "", // worked out from prep and cook when saved
      cuisine: "indian",
      main_protein: "beans_legumes",
      diet_tags: ["vegan"],
    });
    expect(missing).toEqual([]);
  });

  it("flattens sections, resolves a relative image and tags from keywords", () => {
    const { values } = map("how-to-section.html", "https://tarts.example/leek");
    expect(values).toMatchObject({
      servings: "6",
      image_url: "https://tarts.example/images/tart.jpg",
      main_protein: "cheese",
      diet_tags: ["vegetarian"],
      source_name: "Tart Club",
    });
    expect(values.instructions.split("\n")).toHaveLength(4);
  });

  it("decodes entities and strips tags", () => {
    const { values } = map("plain-string.html");
    expect(values.title).toBe("Mum's tomato & basil pasta");
    expect(values.description).toBe("Ready in 20 minutes.");
    expect(values.ingredients).toBe("200g spaghetti\n½ tsp chilli flakes\nBasil, torn");
    expect(values.instructions.split("\n")).toHaveLength(3);
    expect(values.cuisine).toBe("italian");
  });

  it("lists what the page didn't give, and names the source from the link", () => {
    const { values, missing } = map("missing-times.html", "https://www.salads.example/green");
    expect(missing).toEqual(["servings", "total_minutes", "cuisine", "main_protein"]);
    expect(values.source_name).toBe("salads.example");
    expect(values.instructions).toBe(
      "Slice the cucumber.\nToss everything with the oil and a pinch of salt.",
    );
  });

  it("reads an array yield, long ISO durations and a schema.org diet", () => {
    const { values } = map("yield-array.html");
    expect(values).toMatchObject({
      servings: "12",
      prep_minutes: "15",
      cook_minutes: "25",
      cuisine: "american",
      diet_tags: ["vegetarian"],
    });
    // The step's own text, not its short name.
    expect(values.instructions.split("\n")[0]).toBe("Mix everything together.");
  });

  it.each([
    "top-level.html",
    "graph.html",
    "how-to-section.html",
    "plain-string.html",
    "yield-array.html",
  ])("produces a draft from %s that saves without changes", (file) => {
    expect(recipeDraftSchema.safeParse(draftInput(map(file).values)).success).toBe(true);
  });

  it("keeps a guessed vegan tag as the most specific diet", () => {
    const page = extractRecipe(
      `<script type="application/ld+json">{"@type": "Recipe", "name": "Vegan vegetarian dairy-free chilli", "keywords": "gluten-free"}</script>`,
    );
    const { values } = mapRecipe(
      { ...page, recipe: page.recipe! },
      {
        sourceUrl: "https://x.example/",
        pageUrl: "https://x.example/",
      },
    );
    expect(values.diet_tags.sort()).toEqual(["gluten_free", "vegan"]);
  });

  it.each([
    ["Thai green chicken curry", "thai", "chicken"],
    ["Black bean tacos", "", "beans_legumes"],
    ["Green bean salad", "", ""],
    ["Vegan sausage rolls", "", ""],
    ["Salmon with Latin American salsa", "", "fish"],
    ["Prawn and chorizo paella", "", "seafood"],
    ["Moroccan lamb tagine", "north_african", "lamb"],
  ])("guesses tags from the title %j", (name, cuisine, protein) => {
    const page = extractRecipe(
      `<script type="application/ld+json">${JSON.stringify({ "@type": "Recipe", name })}</script>`,
    );
    const { values } = mapRecipe(
      { ...page, recipe: page.recipe! },
      {
        sourceUrl: "https://x.example/",
        pageUrl: "https://x.example/",
      },
    );
    expect([values.cuisine, values.main_protein]).toEqual([cuisine, protein]);
  });
});
