/**
 * Controlled vocabularies: the only values these database columns may hold.
 *
 * Each list is mirrored as a `check` constraint in the migrations, and a unit test keeps the two
 * in step. They are `text` columns with checks rather than Postgres enums because adding a value
 * is then a one-line migration (an enum value can never be removed).
 *
 * `as const` makes TypeScript treat each list as its exact values, so `Cuisine` below is the
 * union "british" | "italian" | ... rather than plain `string`.
 */

export const CUISINES = [
  "british",
  "italian",
  "french",
  "spanish",
  "greek",
  "middle_eastern",
  "north_african",
  "indian",
  "thai",
  "chinese",
  "japanese",
  "korean",
  "vietnamese",
  "mexican",
  "caribbean",
  "american",
  "other",
] as const;
export type Cuisine = (typeof CUISINES)[number];

export const CUISINE_LABELS: Record<Cuisine, string> = {
  british: "British",
  italian: "Italian",
  french: "French",
  spanish: "Spanish",
  greek: "Greek",
  middle_eastern: "Middle Eastern",
  north_african: "North African",
  indian: "Indian",
  thai: "Thai",
  chinese: "Chinese",
  japanese: "Japanese",
  korean: "Korean",
  vietnamese: "Vietnamese",
  mexican: "Mexican",
  caribbean: "Caribbean",
  american: "American",
  other: "Other",
};

export const MAIN_PROTEINS = [
  "chicken",
  "beef",
  "pork",
  "lamb",
  "fish",
  "seafood",
  "tofu",
  "tempeh",
  "seitan",
  "beans_legumes",
  "eggs",
  "cheese",
  "mixed",
  "none",
] as const;
export type MainProtein = (typeof MAIN_PROTEINS)[number];

export const MAIN_PROTEIN_LABELS: Record<MainProtein, string> = {
  chicken: "Chicken",
  beef: "Beef",
  pork: "Pork",
  lamb: "Lamb",
  fish: "Fish",
  seafood: "Seafood",
  tofu: "Tofu",
  tempeh: "Tempeh",
  seitan: "Seitan",
  beans_legumes: "Beans and legumes",
  eggs: "Eggs",
  cheese: "Cheese",
  mixed: "Mixed",
  none: "No main protein",
};

export const DIET_TAGS = [
  "vegetarian",
  "vegan",
  "pescatarian",
  "gluten_free",
  "dairy_free",
] as const;
export type DietTag = (typeof DIET_TAGS)[number];

export const DIET_TAG_LABELS: Record<DietTag, string> = {
  vegetarian: "Vegetarian",
  vegan: "Vegan",
  pescatarian: "Pescatarian",
  gluten_free: "Gluten-free",
  dairy_free: "Dairy-free",
};

/** Shop sections, used to group the shopping list in the order you walk round a shop. */
export const AISLES = [
  "fruit_veg",
  "meat_fish",
  "dairy_eggs",
  "chilled",
  "bakery",
  "tins_jars",
  "dry_goods",
  "herbs_spices",
  "oils_sauces",
  "frozen",
  "drinks",
  "other",
] as const;
export type Aisle = (typeof AISLES)[number];

export const AISLE_LABELS: Record<Aisle, string> = {
  fruit_veg: "Fruit and veg",
  meat_fish: "Meat and fish",
  dairy_eggs: "Dairy and eggs",
  chilled: "Chilled",
  bakery: "Bakery",
  tins_jars: "Tins and jars",
  dry_goods: "Dry goods",
  herbs_spices: "Herbs and spices",
  oils_sauces: "Oils and sauces",
  frozen: "Frozen",
  drinks: "Drinks",
  other: "Other",
};

/**
 * Ingredient units after normalising ("tablespoons" becomes "tbsp", "cans" becomes "tin").
 * An ingredient whose unit is not in this list is stored with no unit.
 */
export const UNITS = [
  "g",
  "kg",
  "ml",
  "l",
  "tsp",
  "tbsp",
  "cup",
  "clove",
  "tin",
  "pinch",
  "bunch",
  "piece",
] as const;
export type Unit = (typeof UNITS)[number];

/**
 * True if `value` is one of `list`. A "type guard": after `if (isOneOf(CUISINES, x))`,
 * TypeScript knows `x` is a Cuisine, not just any string.
 */
export function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value);
}
