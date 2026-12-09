import { describe, expect, it } from "vitest";
import {
  AISLE_LABELS,
  AISLES,
  CUISINE_LABELS,
  CUISINES,
  DIET_TAG_LABELS,
  DIET_TAGS,
  isOneOf,
  MAIN_PROTEIN_LABELS,
  MAIN_PROTEINS,
  UNITS,
} from "@/lib/vocab";

const LISTS = { CUISINES, MAIN_PROTEINS, DIET_TAGS, AISLES, UNITS };

describe("vocabularies", () => {
  it.each(Object.entries(LISTS))("%s has no duplicates", (_name, list) => {
    expect(new Set(list).size).toBe(list.length);
  });

  // The values are stored in the database and used in URLs, so keep them plain.
  it.each(Object.entries(LISTS))("%s values are lower-case snake_case", (_name, list) => {
    for (const value of list) expect(value).toMatch(/^[a-z]+(_[a-z]+)*$/);
  });

  it("has a label for every value and nothing else", () => {
    expect(Object.keys(CUISINE_LABELS).sort()).toEqual([...CUISINES].sort());
    expect(Object.keys(MAIN_PROTEIN_LABELS).sort()).toEqual([...MAIN_PROTEINS].sort());
    expect(Object.keys(DIET_TAG_LABELS).sort()).toEqual([...DIET_TAGS].sort());
    expect(Object.keys(AISLE_LABELS).sort()).toEqual([...AISLES].sort());
  });
});

describe("isOneOf", () => {
  it("accepts list members and rejects everything else", () => {
    expect(isOneOf(CUISINES, "thai")).toBe(true);
    expect(isOneOf(CUISINES, "Thai")).toBe(false);
    expect(isOneOf(CUISINES, "martian")).toBe(false);
    expect(isOneOf(CUISINES, null)).toBe(false);
  });
});
