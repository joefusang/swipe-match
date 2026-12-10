import { readFileSync } from "node:fs";
import { join } from "node:path";

/** A hand-written page from tests/fixtures/jsonld. */
export function fixture(name: string): string {
  return readFileSync(join(import.meta.dirname, "../../../fixtures/jsonld", name), "utf8");
}
