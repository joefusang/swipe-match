import type { SupabaseClient } from "@supabase/supabase-js";
import { mentionsPeanuts } from "@/lib/recipes/allergens";
import { dietTagsMatching, titleSearchPattern, type RecipeFilters } from "@/lib/recipes/filters";
import {
  CUISINES,
  DIET_TAGS,
  MAIN_PROTEINS,
  isOneOf,
  type Cuisine,
  type DietTag,
  type MainProtein,
} from "@/lib/vocab";
import type { Database } from "@/types/database";

// Reading recipes. Row Level Security decides which recipes come back (seed recipes and your
// own), so nothing here filters by owner: a query cannot return a recipe you may not see.

type Client = SupabaseClient<Database>;

/** What a card in the library needs. */
export type RecipeSummary = {
  id: string;
  title: string;
  image_url: string | null;
  total_minutes: number | null;
  cuisine: Cuisine | null;
  main_protein: MainProtein | null;
  diet_tags: DietTag[];
  is_yours: boolean;
  contains_peanuts: boolean;
};

/** What the recipe page needs. Ingredients are the lines as written, in order. */
export type RecipeDetail = RecipeSummary & {
  description: string | null;
  servings: number;
  prep_minutes: number | null;
  cook_minutes: number | null;
  source_url: string | null;
  source_name: string | null;
  instructions: string[];
  ingredients: string[];
};

/** The shape of a row from the summary query below. */
type SummaryRow = {
  id: string;
  title: string;
  image_url: string | null;
  total_minutes: number | null;
  cuisine: string | null;
  main_protein: string | null;
  diet_tags: string[];
  owner_id: string | null;
  recipe_ingredients: { raw_text: string }[];
};

/**
 * Turns a database row into a summary. The database stores vocabulary values as plain text, so
 * they are checked against src/lib/vocab.ts here; the check constraints mean they always pass.
 */
export function summariseRecipe(row: SummaryRow, userId: string): RecipeSummary {
  return {
    id: row.id,
    title: row.title,
    image_url: row.image_url,
    total_minutes: row.total_minutes,
    cuisine: isOneOf(CUISINES, row.cuisine) ? row.cuisine : null,
    main_protein: isOneOf(MAIN_PROTEINS, row.main_protein) ? row.main_protein : null,
    diet_tags: row.diet_tags.filter((tag) => isOneOf(DIET_TAGS, tag)),
    is_yours: row.owner_id === userId,
    contains_peanuts: [row.title, ...row.recipe_ingredients.map((i) => i.raw_text)].some(
      mentionsPeanuts,
    ),
  };
}

/** The library, filtered. Your newest recipes first, then the rest by title. */
export async function listRecipes(
  supabase: Client,
  filters: RecipeFilters,
  userId: string,
): Promise<RecipeSummary[]> {
  // The embedded recipe_ingredients(raw_text) fetches each recipe's ingredient lines in the same
  // request, for the peanut check. PostgREST joins them using the foreign key.
  let query = supabase
    .from("recipes")
    .select(
      "id, title, image_url, total_minutes, cuisine, main_protein, diet_tags, owner_id, recipe_ingredients(raw_text)",
    )
    .order("created_at", { ascending: false })
    .order("title");

  if (filters.q) query = query.ilike("title", titleSearchPattern(filters.q));
  if (filters.cuisine) query = query.eq("cuisine", filters.cuisine);
  if (filters.protein) query = query.eq("main_protein", filters.protein);
  // overlaps is Postgres's && operator: the recipe has at least one of these tags.
  if (filters.diet) query = query.overlaps("diet_tags", dietTagsMatching(filters.diet));
  // A recipe with no total time is left out when filtering by time, rather than guessed at.
  if (filters.time) query = query.lte("total_minutes", filters.time);

  const { data, error } = await query;
  if (error) throw error;
  return data.map((row) => summariseRecipe(row, userId));
}

/** The cuisines and proteins present in the library, in vocabulary order, for the filter chips. */
export async function getFilterOptions(
  supabase: Client,
): Promise<{ cuisines: Cuisine[]; proteins: MainProtein[] }> {
  const { data, error } = await supabase.from("recipes").select("cuisine, main_protein");
  if (error) throw error;

  const cuisines = new Set(data.map((row) => row.cuisine));
  const proteins = new Set(data.map((row) => row.main_protein));
  return {
    cuisines: CUISINES.filter((cuisine) => cuisines.has(cuisine)),
    proteins: MAIN_PROTEINS.filter((protein) => proteins.has(protein)),
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Whether the text could be a recipe id. Postgres rejects anything else with an error. */
export function isRecipeId(id: string): boolean {
  return UUID.test(id);
}

/**
 * One recipe, or null if it does not exist or you may not see it. Those two cases look the same
 * on purpose, so the app never confirms that someone else's private recipe exists.
 */
export async function getRecipe(
  supabase: Client,
  id: string,
  userId: string,
): Promise<RecipeDetail | null> {
  // A malformed id would be an error from Postgres, so treat it as "not found" before asking.
  if (!isRecipeId(id)) return null;

  const { data, error } = await supabase
    .from("recipes")
    .select(
      "id, title, description, image_url, source_url, source_name, servings, prep_minutes, cook_minutes, total_minutes, cuisine, main_protein, diet_tags, instructions, owner_id, recipe_ingredients(position, raw_text)",
    )
    .eq("id", id)
    .order("position", { referencedTable: "recipe_ingredients" })
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const summary = summariseRecipe(data, userId);
  return {
    ...summary,
    contains_peanuts: summary.contains_peanuts || mentionsPeanuts(data.description ?? ""),
    description: data.description,
    servings: data.servings,
    prep_minutes: data.prep_minutes,
    cook_minutes: data.cook_minutes,
    source_url: data.source_url,
    source_name: data.source_name,
    instructions: data.instructions,
    ingredients: data.recipe_ingredients.map((ingredient) => ingredient.raw_text),
  };
}
