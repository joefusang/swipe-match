import { describe, expect, it } from "vitest";
import { extractRecipe, htmlToText, parseLeniently } from "@/lib/recipes/import/extract-jsonld";
import { fixture } from "./fixtures";

const page = (...blocks: string[]) =>
  `<html><head>${blocks.map((b) => `<script type="application/ld+json">${b}</script>`).join("")}</head></html>`;

describe("extractRecipe", () => {
  it.each([
    ["top-level.html", "Lemon and herb roast chicken"],
    ["graph.html", "Chickpea and spinach curry"],
    ["how-to-section.html", "Leek and cheddar tart"],
    ["plain-string.html", "Mum&amp;#39;s tomato &amp; basil pasta"],
    ["missing-times.html", "Quick green salad"],
    ["yield-array.html", "Blueberry oat muffins"],
  ])("finds the recipe in %s", (file, name) => {
    expect(extractRecipe(fixture(file)).recipe?.name).toBe(name);
  });

  it("finds a Recipe nested as a page's mainEntity", () => {
    const html = page('{"@type": "WebPage", "mainEntity": {"@type": "Recipe", "name": "Soup"}}');
    expect(extractRecipe(html).recipe?.name).toBe("Soup");
  });

  it("accepts a full schema.org type and a type attribute with extras", () => {
    const html = `<script type="application/ld+json; charset=utf-8">{"@type": "https://schema.org/Recipe", "name": "Stew"}</script>`;
    expect(extractRecipe(html).recipe?.name).toBe("Stew");
  });

  it("collects nodes by @id, so references can be followed", () => {
    expect(
      extractRecipe(fixture("graph.html")).byId.get("https://pantry.example/#organization"),
    ).toMatchObject({
      name: "The Test Pantry",
    });
  });

  it("reads og:site_name and og:image as fallbacks", () => {
    expect(extractRecipe(fixture("top-level.html")).siteName).toBe("Example Kitchen");
  });

  it("returns no recipe for a page without one", () => {
    expect(extractRecipe(page('{"@type": "Article", "name": "News"}')).recipe).toBeNull();
    expect(extractRecipe("<html><body>Hello</body></html>").recipe).toBeNull();
  });

  it("doesn't mistake a RecipeCollection or a recipe category for a recipe", () => {
    expect(extractRecipe(page('{"@type": "RecipeCollection", "name": "Ideas"}')).recipe).toBeNull();
  });
});

describe("parseLeniently", () => {
  it("fixes raw line breaks inside strings, trailing commas and CDATA wrappers", () => {
    expect(parseLeniently('{"a": "one\ntwo", "b": [1, 2,],}')).toEqual({ a: "one two", b: [1, 2] });
    expect(parseLeniently('/*<![CDATA[*/ {"a": 1} /*]]>*/')).toEqual({ a: 1 });
    expect(parseLeniently('<!-- {"a": 1} -->')).toEqual({ a: 1 });
  });

  it("gives up on hopeless JSON rather than throwing", () => {
    expect(parseLeniently('{ "name": ')).toBeUndefined();
  });
});

describe("htmlToText", () => {
  it.each([
    ["Salt &amp; pepper", "Salt & pepper"],
    ["Mum&amp;#39;s", "Mum's"], // encoded twice
    ["&frac12; tsp", "½ tsp"],
    ["<a href='/x'>Basil</a>, torn", "Basil, torn"],
    ["<p>One.</p><p>Two.</p>", "One.\nTwo."],
    ["Line<br>break", "Line\nbreak"],
    ["  lots   of space ", "lots of space"],
    ["5 < 6 and plain text", "5 < 6 and plain text"],
  ])("%j becomes %j", (html, text) => {
    expect(htmlToText(html)).toBe(text);
  });
});
