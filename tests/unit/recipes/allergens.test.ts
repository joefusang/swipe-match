import { describe, expect, it } from "vitest";
import { mentionsPeanuts } from "@/lib/recipes/allergens";

describe("mentionsPeanuts", () => {
  it.each([
    "50g roasted peanuts",
    "2 tbsp peanut butter",
    "1 tbsp groundnut oil",
    "Satay sauce",
    "a handful of monkey nuts",
    "arachis oil",
    "PEANUTS, chopped",
  ])("flags %s", (text) => {
    expect(mentionsPeanuts(text)).toBe(true);
  });

  it.each([
    "1 tsp nutmeg",
    "1 butternut squash",
    "400ml coconut milk",
    "50g pine nuts",
    "doughnuts",
  ])("does not flag %s", (text) => {
    expect(mentionsPeanuts(text)).toBe(false);
  });
});
