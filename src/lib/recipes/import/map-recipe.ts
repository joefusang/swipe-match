import { EMPTY_RECIPE_FORM, type RecipeFormField, type RecipeFormValues } from "@/lib/recipes/form";
import type { Cuisine, DietTag, MainProtein } from "@/lib/vocab";
import { htmlToText, isObject, type ExtractedPage, type JsonObject } from "./extract-jsonld";

// schema.org Recipe → our form's values. Every field allows several shapes (a string, an
// array, an object), and sites use all of them, so each helper below accepts anything and
// returns null when it can't make sense of it. The result is a draft: the person checks it in
// the review form, and the save action validates it like anything typed by hand.

export type MappedRecipe = { values: RecipeFormValues; missing: RecipeFormField[] };

export function mapRecipe(
  page: ExtractedPage & { recipe: JsonObject },
  links: { sourceUrl: string; pageUrl: string },
): MappedRecipe {
  const { recipe } = page;
  const deref = (value: unknown) => dereference(value, page.byId);

  const title = clip(textFrom(recipe.name) ?? "", 200);
  const ingredients = linesFrom(recipe.recipeIngredient ?? recipe.ingredients).slice(0, 100);
  const instructions = stepsFrom(recipe.recipeInstructions).slice(0, 100);
  const servings = servingsFrom(recipe.recipeYield ?? recipe.yield);
  const prep = minutesFrom(recipe.prepTime);
  const cook = minutesFrom(recipe.cookTime);
  const total = minutesFrom(recipe.totalTime);

  // Where to look for tags, most reliable first.
  const keywords = [...listFrom(recipe.keywords), ...listFrom(recipe.recipeCategory)];
  const cuisine = firstMatch(
    [...listFrom(recipe.recipeCuisine), ...keywords, title],
    CUISINE_WORDS,
  );
  const protein = firstMatch([title, ...keywords], PROTEIN_WORDS);
  const dietTags = dietTagsFrom(recipe.suitableForDiet, [title, ...keywords]);

  const values: RecipeFormValues = {
    ...EMPTY_RECIPE_FORM,
    title,
    description: clip(textFrom(recipe.description) ?? "", 2000),
    servings: servings === null ? "" : String(servings),
    prep_minutes: prep === null ? "" : String(prep),
    cook_minutes: cook === null ? "" : String(cook),
    total_minutes: total === null ? "" : String(total),
    cuisine: cuisine ?? "",
    main_protein: protein ?? "",
    diet_tags: dietTags,
    ingredients: ingredients.join("\n"),
    instructions: instructions.join("\n"),
    image_url:
      imageFrom(deref(recipe.image), page.byId, links.pageUrl) ??
      webLink(page.pageImage, links.pageUrl) ??
      "",
    source_url: links.sourceUrl,
    source_name: clip(sourceNameFrom(deref(recipe.publisher), page.siteName, links.sourceUrl), 200),
  };

  const missing: RecipeFormField[] = [];
  if (!values.title) missing.push("title");
  if (!values.servings) missing.push("servings");
  if (prep === null && cook === null && total === null) missing.push("total_minutes");
  if (!values.cuisine) missing.push("cuisine");
  if (!values.main_protein) missing.push("main_protein");
  if (ingredients.length === 0) missing.push("ingredients");
  if (instructions.length === 0) missing.push("instructions");
  return { values, missing };
}

/** {"@id": "#logo"} on its own is a pointer to another node in the page; follow it. */
function dereference(value: unknown, byId: Map<string, JsonObject>): unknown {
  if (Array.isArray(value)) return value.map((item) => dereference(item, byId));
  if (isObject(value) && typeof value["@id"] === "string" && Object.keys(value).length === 1) {
    return byId.get(value["@id"]) ?? value;
  }
  return value;
}

function textFrom(value: unknown): string | null {
  if (typeof value === "number") return String(value);
  if (typeof value !== "string") return null;
  const text = htmlToText(value).replace(/\n/g, " ");
  return text === "" ? null : text;
}

/** Shortens to a limit at a word boundary, so the save doesn't fail on a long description. */
function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

/** Ingredient lines: an array of strings, or occasionally one string with a line per item. */
function linesFrom(value: unknown): string[] {
  const items = Array.isArray(value) ? value : [value];
  return items.flatMap((item) =>
    typeof item === "string" ? htmlToText(item).split("\n").filter(Boolean) : [],
  );
}

/**
 * Method steps, from any of the four shapes: one string (often HTML with a paragraph per step),
 * an array of strings, HowToStep objects ({"text": ...}), or HowToSection objects that group
 * steps under "itemListElement". Section names ("For the sauce") are dropped: they aren't steps.
 */
export function stepsFrom(value: unknown, depth = 0): string[] {
  if (depth > 6) return [];
  if (typeof value === "string") return htmlToText(value).split("\n").filter(Boolean);
  if (Array.isArray(value)) return value.flatMap((item) => stepsFrom(item, depth + 1));
  if (!isObject(value)) return [];
  if (value.itemListElement !== undefined) return stepsFrom(value.itemListElement, depth + 1);
  const text = value.text ?? value.name ?? value.description;
  return typeof text === "string" ? stepsFrom(text, depth + 1) : [];
}

/** "Serves 4", "4 to 6", 4, ["4", "4 servings"] and "Makes 12" all give the first number. */
export function servingsFrom(value: unknown): number | null {
  if (Array.isArray(value)) {
    for (const item of value) {
      const servings = servingsFrom(item);
      if (servings !== null) return servings;
    }
    return null;
  }
  const number =
    typeof value === "number"
      ? Math.round(value)
      : typeof value === "string"
        ? Number(/\d+/.exec(value)?.[0])
        : NaN;
  return Number.isInteger(number) && number >= 1 && number <= 100 ? number : null;
}

/**
 * Minutes from an ISO 8601 duration ("PT1H15M", "P0DT0H20M", "P0Y0M0DT0H35M0.000S"), or from
 * text some sites use instead ("1 hr 15 mins"). Zero counts as unknown: sites often write
 * "PT0M" when they mean "not given". Over a day is rejected, as the database would.
 */
export function minutesFrom(value: unknown): number | null {
  let minutes: number | null = null;
  if (typeof value === "number" && Number.isFinite(value)) minutes = value;
  if (typeof value === "string") {
    const text = value.trim();
    const iso =
      /^P(?:(\d+(?:[.,]\d+)?)Y)?(?:(\d+(?:[.,]\d+)?)M)?(?:(\d+(?:[.,]\d+)?)W)?(?:(\d+(?:[.,]\d+)?)D)?(?:T(?:(\d+(?:[.,]\d+)?)H)?(?:(\d+(?:[.,]\d+)?)M)?(?:(\d+(?:[.,]\d+)?)S)?)?$/i.exec(
        text,
      );
    const n = (part?: string) => (part ? Number(part.replace(",", ".")) : 0);
    if (iso && text.length > 1) {
      const [, years, months, weeks, days, hours, mins, secs] = iso;
      if (n(years) || n(months)) return null;
      minutes = n(weeks) * 10080 + n(days) * 1440 + n(hours) * 60 + n(mins) + n(secs) / 60;
    } else {
      const hours = /(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/i.exec(text);
      const mins = /(\d+)\s*(?:minutes?|mins?|m)\b/i.exec(text);
      if (hours || mins) minutes = n(hours?.[1]) * 60 + n(mins?.[1]);
    }
  }
  if (minutes === null) return null;
  const rounded = Math.round(minutes);
  return rounded > 0 && rounded <= 1440 ? rounded : null;
}

/** keywords and recipeCategory: "a, b, c", ["a", "b"], or DefinedTerm objects with a name. */
function listFrom(value: unknown): string[] {
  const items = Array.isArray(value) ? value : [value];
  return items.flatMap((item) => {
    const text = typeof item === "string" ? item : isObject(item) ? item.name : null;
    return typeof text === "string"
      ? text
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean)
      : [];
  });
}

function imageFrom(value: unknown, byId: Map<string, JsonObject>, pageUrl: string): string | null {
  if (typeof value === "string") return webLink(value, pageUrl);
  if (Array.isArray(value)) {
    for (const item of value) {
      const image = imageFrom(dereference(item, byId), byId, pageUrl);
      if (image) return image;
    }
    return null;
  }
  if (isObject(value)) return imageFrom(value.url ?? value.contentUrl, byId, pageUrl);
  return null;
}

/** An absolute http(s) link, resolving one relative to the page. */
function webLink(value: string | null, base: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim(), base);
    return /^https?:$/.test(url.protocol) && url.href.length <= 2000 ? url.href : null;
  } catch {
    return null;
  }
}

function sourceNameFrom(publisher: unknown, siteName: string | null, sourceUrl: string): string {
  const first = Array.isArray(publisher) ? publisher[0] : publisher;
  const name = typeof first === "string" ? first : isObject(first) ? first.name : null;
  if (typeof name === "string" && name.trim()) return htmlToText(name);
  if (siteName) return htmlToText(siteName);
  return new URL(sourceUrl).hostname.replace(/^www\./, "");
}

/** Of the patterns found in the first text that has any, the one that appears earliest. */
function firstMatch<T extends string>(texts: string[], words: [T, RegExp][]): T | null {
  for (const text of texts) {
    let best: { value: T; index: number } | null = null;
    for (const [value, pattern] of words) {
      const index = text.search(pattern);
      if (index !== -1 && (!best || index < best.index)) best = { value, index };
    }
    if (best) return best.value;
  }
  return null;
}

const CUISINE_WORDS: [Cuisine, RegExp][] = [
  ["british", /\b(british|english|scottish|welsh)\b/i],
  ["italian", /\bitalian\b/i],
  ["french", /\bfrench\b/i],
  ["spanish", /\bspanish\b/i],
  ["greek", /\bgreek\b/i],
  ["middle_eastern", /\b(middle[- ]eastern|lebanese|turkish|persian|israeli|syrian)\b/i],
  ["north_african", /\b(north[- ]african|moroccan|tunisian|algerian|egyptian)\b/i],
  ["indian", /\b(indian|pakistani|bangladeshi|sri lankan)\b/i],
  ["thai", /\bthai\b/i],
  ["chinese", /\b(chinese|cantonese|sichuan|szechuan)\b/i],
  ["japanese", /\bjapanese\b/i],
  ["korean", /\bkorean\b/i],
  ["vietnamese", /\bvietnamese\b/i],
  ["mexican", /\b(mexican|tex[- ]mex)\b/i],
  ["caribbean", /\b(caribbean|jamaican|trinidadian)\b/i],
  ["american", /(?<!(south|latin|central) )\bamerican\b/i],
];

// Only the title, keywords and category are searched: ingredient lists mention chicken stock in
// vegetable soups and eggs in cakes, so they mislead more than they help.
const PROTEIN_WORDS: [MainProtein, RegExp][] = [
  ["chicken", /\bchicken\b/i],
  ["beef", /\b(beef|steak|brisket|oxtail)\b/i],
  [
    "pork",
    /(?<!(veggie|vegan|vegetarian|meat[- ]free) )\b(pork|bacon|chorizo|ham|gammon|pancetta|prosciutto|sausages?)\b/i,
  ],
  ["lamb", /\b(lamb|mutton)\b/i],
  [
    "fish",
    /\b(fish|salmon|cod|haddock|tuna|mackerel|trout|sea bass|hake|pollock|sardines?|anchov(y|ies)|halibut|plaice|monkfish)\b/i,
  ],
  [
    "seafood",
    /\b(seafood|prawns?|shrimps?|mussels|clams|squid|calamari|scallops?|crab|lobster)\b/i,
  ],
  ["tofu", /\btofu\b/i],
  ["tempeh", /\btempeh\b/i],
  ["seitan", /\bseitan\b/i],
  [
    "beans_legumes",
    /\b(lentils?|dh?aa?l|chickpeas?|houmous|hummus|falafel|edamame|(?<!(green|runner|french|vanilla|coffee|jelly) )beans?)\b/i,
  ],
  ["eggs", /\b(eggs?|omelettes?|frittata|shakshuka)\b/i],
  ["cheese", /\b(cheese|cheddar|halloumi|paneer|feta|mozzarella|ricotta|parmesan|gruy[eè]re)\b/i],
];

const DIET_WORDS: [DietTag, RegExp][] = [
  ["vegan", /\bvegan\b/i],
  ["vegetarian", /(?<!non[- ])\b(vegetarian|veggie)\b/i],
  ["pescatarian", /\bpescatarian\b/i],
  ["gluten_free", /\bgluten[- ]free\b/i],
  ["dairy_free", /\bdairy[- ]free\b/i],
];

const SCHEMA_DIETS: Record<string, DietTag> = {
  vegandiet: "vegan",
  vegetariandiet: "vegetarian",
  glutenfreediet: "gluten_free",
};

/**
 * From suitableForDiet ("https://schema.org/VeganDiet") and words in the title and keywords.
 * Stored as the most specific diet, as everywhere else: vegan rather than vegan and vegetarian.
 */
function dietTagsFrom(suitableForDiet: unknown, texts: string[]): DietTag[] {
  const tags = new Set<DietTag>();
  for (const diet of Array.isArray(suitableForDiet) ? suitableForDiet : [suitableForDiet]) {
    if (typeof diet !== "string") continue;
    const tag = SCHEMA_DIETS[diet.split(/[/:]/).pop()!.toLowerCase()];
    if (tag) tags.add(tag);
  }
  for (const text of texts) {
    for (const [tag, pattern] of DIET_WORDS) if (pattern.test(text)) tags.add(tag);
  }
  if (tags.has("vegan")) {
    tags.delete("vegetarian");
    tags.delete("pescatarian");
    tags.delete("dairy_free");
  }
  if (tags.has("vegetarian")) tags.delete("pescatarian");
  return [...tags];
}
