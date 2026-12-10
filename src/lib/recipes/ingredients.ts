import { parseIngredient, unitsOfMeasure, type UnitOfMeasureDefinitions } from "parse-ingredient";
import type { Unit } from "@/lib/vocab";

/**
 * One ingredient line, understood. Mirrors the parsed columns of public.recipe_ingredients.
 * `raw_text` is the line as written, kept so nothing is lost if the parsing is wrong.
 */
export type ParsedIngredient = {
  raw_text: string;
  quantity: number | null;
  /** The top of a range: "2 to 3 cloves" is quantity 2, quantity_max 3. */
  quantity_max: number | null;
  unit: Unit | null;
  name: string;
  /** Preparation or detail, such as "finely chopped" or "400g". */
  note: string | null;
};

// parse-ingredient (https://github.com/jakeboone02/parse-ingredient) does the heavy lifting:
// numbers, fractions (½, 1 1/2), ranges (2-3, 2 to 3) and a long list of units. This file adapts
// its output to our columns and adds the British habits it does not know about.

/**
 * The library knows US spellings only ("liter", "can"), so British ones are added here. Spreading
 * the built-in definition keeps everything else about the unit as the library has it.
 */
const EXTRA_UNITS: UnitOfMeasureDefinitions = {
  tin: { short: "tin", plural: "tins", alternates: [] },
  liter: withSpellings("liter", "litre", "litres"),
  milliliter: withSpellings("milliliter", "millilitre", "millilitres"),
  deciliter: withSpellings("deciliter", "decilitre", "decilitres"),
};

function withSpellings(id: keyof typeof unitsOfMeasure, ...spellings: string[]) {
  const unit = unitsOfMeasure[id];
  return { ...unit, alternates: [...(unit.alternates ?? []), ...spellings] };
}

/**
 * The library's unit ids mapped onto our list (src/lib/vocab.ts). `factor` converts imperial
 * amounts to metric, so a shopping list never mixes ounces and grams.
 */
const UNIT_MAP: Record<string, { unit: Unit; factor: number }> = {
  gram: { unit: "g", factor: 1 },
  kilogram: { unit: "kg", factor: 1 },
  milligram: { unit: "g", factor: 0.001 },
  ounce: { unit: "g", factor: 28.35 },
  pound: { unit: "g", factor: 453.6 },
  milliliter: { unit: "ml", factor: 1 },
  deciliter: { unit: "ml", factor: 100 },
  liter: { unit: "l", factor: 1 },
  "fluid ounce": { unit: "ml", factor: 29.57 },
  // A British pint. US recipes mostly use cups, so pints are usually British.
  pint: { unit: "ml", factor: 568 },
  teaspoon: { unit: "tsp", factor: 1 },
  tablespoon: { unit: "tbsp", factor: 1 },
  cup: { unit: "cup", factor: 1 },
  clove: { unit: "clove", factor: 1 },
  can: { unit: "tin", factor: 1 },
  tin: { unit: "tin", factor: 1 },
  pinch: { unit: "pinch", factor: 1 },
  bunch: { unit: "bunch", factor: 1 },
  piece: { unit: "piece", factor: 1 },
};

// "1 x 400g tin chopped tomatoes", "2 x 400ml cans coconut milk"
const MULTIPLIED_TIN =
  /^(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?\s*(?:g|kg|ml|l))\s+(?:tins?|cans?)\s+(?:of\s+)?(.+)$/i;
// "2 (400g) tins chickpeas"
const BRACKETED_TIN =
  /^(\d+(?:\.\d+)?)\s*\((\d+(?:\.\d+)?\s*(?:g|kg|ml|l))\)\s*(?:tins?|cans?)\s+(?:of\s+)?(.+)$/i;
// "400g tin chopped tomatoes"
const SIZED_TIN = /^(\d+(?:\.\d+)?\s*(?:g|kg|ml|l))\s+(?:tins?|cans?)\s+(?:of\s+)?(.+)$/i;

/**
 * Parses one line of an ingredient list. Returns null for blank lines and for section headings
 * such as "For the sauce:", which are not ingredients.
 */
export function parseIngredientLine(line: string): ParsedIngredient | null {
  const raw_text = line.replace(/\s+/g, " ").trim();
  // Bullets people paste in from websites: "- 1 onion", "• 1 onion".
  const text = raw_text.replace(/^[-•*·]\s*/, "");
  if (text === "" || text.endsWith(":")) return null;

  const tin = parseTinLine(text);
  if (tin) return { raw_text, ...tin };

  // "a pinch of salt" and "an onion" mean one. But "a few sprigs" or "a handful" are vague,
  // so they stay as words.
  const withNumber = text.replace(/^an?\s+(?!(?:few|little|couple|handful|good|large)\b)/i, "1 ");

  const [result] = parseIngredient(withNumber, { additionalUOMs: EXTRA_UNITS });
  if (!result || result.isGroupHeader) return null;

  let quantity = result.quantity;
  let quantity_max = result.quantity2;
  let unit: Unit | null = null;
  let description = result.description.replace(/^of\s+/i, "");

  const mapped = result.unitOfMeasureID ? UNIT_MAP[result.unitOfMeasureID] : undefined;
  if (mapped) {
    unit = mapped.unit;
    quantity = convert(quantity, mapped.factor);
    quantity_max = convert(quantity_max, mapped.factor);
  } else if (result.unitOfMeasureID === "dozen") {
    quantity = quantity === null ? null : quantity * 12;
    quantity_max = quantity_max === null ? null : quantity_max * 12;
  } else if (result.unitOfMeasure) {
    // A unit outside our list (sprigs, large, heads, sticks...): keep the word in the name,
    // so "2 sprigs thyme" still reads "2 sprigs thyme" on a shopping list.
    description = `${result.unitOfMeasure} ${description}`;
  }

  let { name, note } = splitNameAndNote(description);

  // "Juice of 1 lemon": the thing to buy is the lemon.
  const partOf = /^(juice|zest|zest and juice|juice and zest|grated zest)\s+of\s+(.+)$/i.exec(name);
  if (partOf) {
    name = partOf[2];
    note = joinNotes(partOf[1].toLowerCase(), note);
  }

  // "2-3 garlic cloves": the library only spots units in front, so catch "cloves" at the end.
  if (unit === null && /^garlic cloves?$/i.test(name)) {
    unit = "clove";
    name = "garlic";
  }

  return {
    raw_text,
    quantity: round(quantity),
    quantity_max: round(quantity_max),
    unit,
    name: name || text,
    note,
  };
}

/** Tins written with their size: the size becomes a note, the tin is the unit. */
function parseTinLine(text: string): Omit<ParsedIngredient, "raw_text"> | null {
  const multiplied = MULTIPLIED_TIN.exec(text) ?? BRACKETED_TIN.exec(text);
  const sized = multiplied ? null : SIZED_TIN.exec(text);
  if (!multiplied && !sized) return null;

  const count = multiplied ? Number(multiplied[1]) : 1;
  const size = (multiplied ? multiplied[2] : sized![1]).replace(/\s+/g, "");
  const { name, note } = splitNameAndNote(multiplied ? multiplied[3] : sized![2]);

  return { quantity: count, quantity_max: null, unit: "tin", name, note: joinNotes(size, note) };
}

/** "red onion, finely chopped" or "chickpeas (drained)" into a name and a note. */
function splitNameAndNote(description: string): { name: string; note: string | null } {
  const trimmed = description.trim();
  const comma = trimmed.indexOf(",");
  if (comma !== -1) {
    return { name: trimmed.slice(0, comma).trim(), note: trimmed.slice(comma + 1).trim() || null };
  }
  const bracketed = /^(.*?)\s*\(([^)]*)\)$/.exec(trimmed);
  if (bracketed && bracketed[1]) {
    return { name: bracketed[1].trim(), note: bracketed[2].trim() || null };
  }
  return { name: trimmed, note: null };
}

function joinNotes(first: string, second: string | null): string {
  return second ? `${first}, ${second}` : first;
}

/** Converted amounts are rounded to whole grams or millilitres: nobody weighs 226.8g. */
function convert(value: number | null, factor: number): number | null {
  if (value === null) return null;
  return factor === 1 ? value : Math.round(value * factor);
}

function round(value: number | null): number | null {
  return value === null ? null : Math.round(value * 1000) / 1000;
}
