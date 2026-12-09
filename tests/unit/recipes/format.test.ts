import { describe, expect, it } from "vitest";
import { formatAmount, formatMinutes, formatQuantity } from "@/lib/recipes/format";

describe("formatMinutes", () => {
  it.each([
    [0, "0 min"],
    [15, "15 min"],
    [59, "59 min"],
    [60, "1 hr"],
    [75, "1 hr 15 min"],
    [120, "2 hr"],
    [150, "2 hr 30 min"],
  ])("%i minutes is %s", (minutes, text) => {
    expect(formatMinutes(minutes)).toBe(text);
  });
});

describe("formatQuantity", () => {
  it.each([
    [2, "2"],
    [0.5, "½"],
    [1.5, "1½"],
    [0.25, "¼"],
    [0.75, "¾"],
    [0.333, "⅓"],
    [2.667, "2⅔"],
    [0.125, "0.13"],
    [1.2, "1.2"],
  ])("%d is %s", (quantity, text) => {
    expect(formatQuantity(quantity)).toBe(text);
  });
});

describe("formatAmount", () => {
  it.each([
    [400, null, "g", "400g"],
    [1.5, null, "l", "1½l"],
    [2, null, "tbsp", "2 tbsp"],
    [1, null, "tin", "1 tin"],
    [2, null, "tin", "2 tins"],
    [1, null, "bunch", "1 bunch"],
    [2, null, "pinch", "2 pinches"],
    [2, 3, "clove", "2 to 3 cloves"],
    [3, null, null, "3"],
    [null, null, null, ""],
  ] as const)("%s, %s, %s reads %s", (quantity, max, unit, text) => {
    expect(formatAmount(quantity, max, unit)).toBe(text);
  });
});
