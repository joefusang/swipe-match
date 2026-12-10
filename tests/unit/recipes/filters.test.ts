import { describe, expect, it } from "vitest";
import {
  NO_FILTERS,
  dietTagsMatching,
  hasFilters,
  parseFilters,
  recipesHref,
  titleSearchPattern,
  toggleFilter,
} from "@/lib/recipes/filters";

describe("parseFilters", () => {
  it("reads every filter from the query string", () => {
    expect(
      parseFilters({ q: "pie", cuisine: "british", protein: "beef", diet: "vegan", time: "30" }),
    ).toEqual({ q: "pie", cuisine: "british", protein: "beef", diet: "vegan", time: 30 });
  });

  it("treats an empty query string as no filters", () => {
    expect(parseFilters({})).toEqual(NO_FILTERS);
    expect(parseFilters({ q: "   " })).toEqual(NO_FILTERS);
  });

  it("ignores values that are not in the vocabularies", () => {
    expect(
      parseFilters({ cuisine: "martian", protein: "unicorn", diet: "keto", time: "45" }),
    ).toEqual(NO_FILTERS);
  });

  it("takes the first value when a parameter is repeated", () => {
    expect(parseFilters({ diet: ["vegan", "vegetarian"] }).diet).toBe("vegan");
  });

  it("tidies the search text and caps its length", () => {
    expect(parseFilters({ q: "  fish   pie " }).q).toBe("fish pie");
    expect(parseFilters({ q: "a".repeat(500) }).q).toHaveLength(100);
  });
});

describe("recipesHref", () => {
  it("is the bare library path with no filters", () => {
    expect(recipesHref(NO_FILTERS)).toBe("/recipes");
  });

  it("writes the filters in a fixed order and encodes the search text", () => {
    expect(
      recipesHref({ ...NO_FILTERS, protein: "beef", q: "fish & chips", time: 60, diet: "vegan" }),
    ).toBe("/recipes?q=fish+%26+chips&time=60&diet=vegan&protein=beef");
  });

  it("round-trips through parseFilters", () => {
    const filters = {
      q: "dal",
      cuisine: "indian",
      protein: null,
      diet: "vegan",
      time: 30,
    } as const;
    const query = Object.fromEntries(new URL(recipesHref(filters), "http://x").searchParams);
    expect(parseFilters(query)).toEqual(filters);
  });
});

describe("toggleFilter", () => {
  it("selects a value, replacing any other in the same group", () => {
    const filters = toggleFilter({ ...NO_FILTERS, diet: "vegan" }, "diet", "vegetarian");
    expect(filters.diet).toBe("vegetarian");
  });

  it("clears a value that is already selected", () => {
    expect(toggleFilter({ ...NO_FILTERS, time: 30 }, "time", 30).time).toBeNull();
  });

  it("leaves the other filters alone", () => {
    const filters = toggleFilter({ ...NO_FILTERS, q: "pie", time: 30 }, "diet", "vegan");
    expect(filters).toEqual({ ...NO_FILTERS, q: "pie", time: 30, diet: "vegan" });
  });
});

describe("hasFilters", () => {
  it("is true when anything is set", () => {
    expect(hasFilters(NO_FILTERS)).toBe(false);
    expect(hasFilters({ ...NO_FILTERS, q: "pie" })).toBe(true);
  });
});

describe("dietTagsMatching", () => {
  it.each([
    ["vegetarian", ["vegetarian", "vegan"]],
    ["vegan", ["vegan"]],
    ["pescatarian", ["pescatarian", "vegetarian", "vegan"]],
    ["gluten_free", ["gluten_free"]],
    ["dairy_free", ["dairy_free", "vegan"]],
  ] as const)("a %s filter also shows stricter diets", (diet, tags) => {
    expect(dietTagsMatching(diet)).toEqual(tags);
  });
});

describe("titleSearchPattern", () => {
  it("wraps the text in wildcards", () => {
    expect(titleSearchPattern("pie")).toBe("%pie%");
  });

  it("escapes the characters ILIKE treats as wildcards", () => {
    expect(titleSearchPattern("50%_off\\")).toBe("%50\\%\\_off\\\\%");
  });
});
