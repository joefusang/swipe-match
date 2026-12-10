import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { mentionsPeanuts } from "@/lib/recipes/allergens";

// supabase/seed.sql is the recipe library everyone starts with. These checks read the file itself.
// Anything the database already enforces (vocabularies, valid amounts, real recipe ids) is left
// to the database: CI loads the seed, so a bad value fails there.

const seed = readFileSync(join(process.cwd(), "supabase", "seed.sql"), "utf8");

// The comments explain the rules, so they mention peanuts. Only the SQL is checked.
const sqlLines = seed.split("\n").map((line) => line.replace(/--.*$/, ""));

/** Seed recipe ids, from the first line of each recipe row: '5eed0000-...', null, 'public', */
const recipeIds = new Set(
  [...seed.matchAll(/^\s*'(5eed0000-[0-9a-f-]{27})', null, 'public',$/gm)].map((m) => m[1]),
);

/** Recipe ids that have ingredient rows: ('5eed0000-...', 1, '1 tbsp olive oil', ... */
const idsWithIngredients = new Set(
  [...seed.matchAll(/^\s*\('(5eed0000-[0-9a-f-]{27})', \d+, '/gm)].map((m) => m[1]),
);

describe("seed recipes", () => {
  it("never mention peanuts in any form", () => {
    expect(sqlLines.filter((line) => mentionsPeanuts(line))).toEqual([]);
  });

  it("are enough to swipe through", () => {
    // Also guards the next test, which would pass with no recipes found at all.
    expect(recipeIds.size).toBeGreaterThanOrEqual(15);
  });

  it("each have ingredients", () => {
    expect([...recipeIds].filter((id) => !idsWithIngredients.has(id))).toEqual([]);
  });

  it("is checked properly: the peanut check would catch a peanut line", () => {
    // Guards the test above: if the comment stripping ever swallowed real SQL, this would fail.
    expect(mentionsPeanuts("    ('5eed0000-0000-4000-8000-000000000001', 1, '50g peanuts', ")).toBe(
      true,
    );
    expect(sqlLines.some((line) => line.includes("'1 tbsp olive oil'"))).toBe(true);
  });
});
