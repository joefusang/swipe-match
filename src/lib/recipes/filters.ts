import {
  CUISINES,
  DIET_TAGS,
  MAIN_PROTEINS,
  isOneOf,
  type Cuisine,
  type DietTag,
  type MainProtein,
} from "@/lib/vocab";

/**
 * The library's search and filters. They live in the URL (/recipes?diet=vegan&time=30), so
 * they work without JavaScript, survive a refresh, and a filtered list can be shared as a link.
 * One value per group keeps the chips simple: tapping a chip selects it, tapping it again clears it.
 */
export type RecipeFilters = {
  q: string | null;
  cuisine: Cuisine | null;
  protein: MainProtein | null;
  diet: DietTag | null;
  time: MaxMinutes | null;
};

export const MAX_MINUTES = [30, 60] as const;
export type MaxMinutes = (typeof MAX_MINUTES)[number];

export const NO_FILTERS: RecipeFilters = {
  q: null,
  cuisine: null,
  protein: null,
  diet: null,
  time: null,
};

const LIBRARY_PATH = "/recipes";
const MAX_SEARCH_LENGTH = 100;

/** Next.js hands pages their query string in this shape. */
type SearchParams = Record<string, string | string[] | undefined>;

/** Reads the filters from the query string. Anything unknown or malformed is ignored. */
export function parseFilters(params: SearchParams): RecipeFilters {
  const first = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const q = first("q")?.replace(/\s+/g, " ").trim().slice(0, MAX_SEARCH_LENGTH) || null;
  const cuisine = first("cuisine");
  const protein = first("protein");
  const diet = first("diet");
  const time = Number(first("time"));

  return {
    q,
    cuisine: isOneOf(CUISINES, cuisine) ? cuisine : null,
    protein: isOneOf(MAIN_PROTEINS, protein) ? protein : null,
    diet: isOneOf(DIET_TAGS, diet) ? diet : null,
    time: (MAX_MINUTES as readonly number[]).includes(time) ? (time as MaxMinutes) : null,
  };
}

/** The library URL for a set of filters, with the parameters in a fixed order. */
export function recipesHref(filters: RecipeFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.time) params.set("time", String(filters.time));
  if (filters.diet) params.set("diet", filters.diet);
  if (filters.cuisine) params.set("cuisine", filters.cuisine);
  if (filters.protein) params.set("protein", filters.protein);
  const query = params.toString();
  return query ? `${LIBRARY_PATH}?${query}` : LIBRARY_PATH;
}

/** What tapping a chip does: select its value, or clear it if it is already selected. */
export function toggleFilter<K extends Exclude<keyof RecipeFilters, "q">>(
  filters: RecipeFilters,
  key: K,
  value: NonNullable<RecipeFilters[K]>,
): RecipeFilters {
  return { ...filters, [key]: filters[key] === value ? null : value };
}

export function hasFilters(filters: RecipeFilters): boolean {
  return Object.values(filters).some((value) => value !== null);
}

/**
 * Recipes are tagged with the most specific diet that fits (supabase/seed.sql explains why), so a
 * filter also matches stricter diets: vegan food is vegetarian and dairy-free too.
 */
const ALSO_SUITABLE: Record<DietTag, DietTag[]> = {
  vegetarian: ["vegan"],
  vegan: [],
  pescatarian: ["vegetarian", "vegan"],
  gluten_free: [],
  dairy_free: ["vegan"],
};

/** The tags a recipe can have to show up under this diet filter. */
export function dietTagsMatching(diet: DietTag): DietTag[] {
  return [diet, ...ALSO_SUITABLE[diet]];
}

/**
 * Turns search text into a pattern for ILIKE, which treats % and _ as wildcards. Escaping them
 * means a search for "50%" looks for those characters rather than matching everything.
 */
export function titleSearchPattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;
}
