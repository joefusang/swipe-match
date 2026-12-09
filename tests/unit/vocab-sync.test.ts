import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AISLES, CUISINES, DIET_TAGS, MAIN_PROTEINS, UNITS } from "@/lib/vocab";

// The vocabularies live twice: in src/lib/vocab.ts (for the app) and as check constraints in the
// migrations (for the database). This test reads the migrations and fails if the two disagree,
// so adding a cuisine in one place but not the other is caught before it ships.

const MIGRATIONS_DIR = join(process.cwd(), "supabase", "migrations");

/** All migration SQL, oldest first, so a later redefinition of a constraint wins. */
function allMigrationSql(): string {
  return readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort()
    .map((file) => readFileSync(join(MIGRATIONS_DIR, file), "utf8"))
    .join("\n");
}

/** The quoted values in the last definition of the named check constraint. */
function constraintValues(sql: string, constraintName: string): string[] {
  const definitions = [
    ...sql.matchAll(new RegExp(`constraint ${constraintName}\\s+check\\s*\\(([^)]*)\\)`, "g")),
  ];
  const last = definitions.at(-1);
  if (!last) throw new Error(`No check constraint named ${constraintName} in the migrations`);
  return [...last[1].matchAll(/'([a-z_]+)'/g)].map((match) => match[1]);
}

describe("vocabularies match the database check constraints", () => {
  const sql = allMigrationSql();

  it.each([
    ["recipes_cuisine_check", CUISINES],
    ["recipes_main_protein_check", MAIN_PROTEINS],
    ["recipes_diet_tags_check", DIET_TAGS],
    ["recipe_ingredients_unit_check", UNITS],
    ["recipe_ingredients_aisle_check", AISLES],
  ] as const)("%s", (constraintName, list) => {
    expect(constraintValues(sql, constraintName).sort()).toEqual([...list].sort());
  });
});
