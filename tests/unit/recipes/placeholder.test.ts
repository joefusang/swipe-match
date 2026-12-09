import { describe, expect, it } from "vitest";
import { placeholderFor } from "@/lib/recipes/placeholder";
import { CUISINES } from "@/lib/vocab";

describe("placeholderFor", () => {
  it.each(CUISINES)("has an emoji and light and dark colours for %s", (cuisine) => {
    const { emoji, className } = placeholderFor(cuisine);
    expect(emoji).not.toBe("");
    expect(className).toMatch(/\bfrom-\S+ to-\S+ dark:from-\S+ dark:to-\S+$/);
  });

  it("uses the 'other' placeholder when there is no cuisine", () => {
    expect(placeholderFor(null)).toEqual(placeholderFor("other"));
  });
});
