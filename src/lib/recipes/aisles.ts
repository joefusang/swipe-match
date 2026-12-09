import type { Aisle } from "@/lib/vocab";

/**
 * Guesses which shop section an ingredient is in, and whether it is a pantry staple (something
 * most kitchens already have, listed separately on the shopping list).
 *
 * A keyword list rather than anything clever: it is easy to read, easy to extend, and wrong in
 * predictable ways. The longest matching keyword wins, so "coconut milk" (tins and jars) beats
 * "milk" (dairy), and "black pepper" (spices) beats "pepper".
 */

type Rule = { aisle: Aisle; pantry?: boolean };

const KEYWORDS: Record<string, Rule> = {
  // Fruit and veg. Fresh herbs are sold here in UK shops.
  onion: { aisle: "fruit_veg" },
  "spring onion": { aisle: "fruit_veg" },
  shallot: { aisle: "fruit_veg" },
  garlic: { aisle: "fruit_veg" },
  ginger: { aisle: "fruit_veg" },
  carrot: { aisle: "fruit_veg" },
  potato: { aisle: "fruit_veg" },
  "sweet potato": { aisle: "fruit_veg" },
  tomato: { aisle: "fruit_veg" },
  "cherry tomato": { aisle: "fruit_veg" },
  "red pepper": { aisle: "fruit_veg" },
  "green pepper": { aisle: "fruit_veg" },
  "yellow pepper": { aisle: "fruit_veg" },
  "bell pepper": { aisle: "fruit_veg" },
  peppers: { aisle: "fruit_veg" },
  chilli: { aisle: "fruit_veg" },
  courgette: { aisle: "fruit_veg" },
  aubergine: { aisle: "fruit_veg" },
  mushroom: { aisle: "fruit_veg" },
  broccoli: { aisle: "fruit_veg" },
  "tenderstem broccoli": { aisle: "fruit_veg" },
  cauliflower: { aisle: "fruit_veg" },
  cabbage: { aisle: "fruit_veg" },
  "pak choi": { aisle: "fruit_veg" },
  leek: { aisle: "fruit_veg" },
  celery: { aisle: "fruit_veg" },
  spinach: { aisle: "fruit_veg" },
  kale: { aisle: "fruit_veg" },
  lettuce: { aisle: "fruit_veg" },
  rocket: { aisle: "fruit_veg" },
  cucumber: { aisle: "fruit_veg" },
  avocado: { aisle: "fruit_veg" },
  "butternut squash": { aisle: "fruit_veg" },
  "green bean": { aisle: "fruit_veg" },
  "sugar snap pea": { aisle: "fruit_veg" },
  beansprout: { aisle: "fruit_veg" },
  lemon: { aisle: "fruit_veg" },
  lime: { aisle: "fruit_veg" },
  orange: { aisle: "fruit_veg" },
  apple: { aisle: "fruit_veg" },
  banana: { aisle: "fruit_veg" },
  coriander: { aisle: "fruit_veg" },
  parsley: { aisle: "fruit_veg" },
  basil: { aisle: "fruit_veg" },
  mint: { aisle: "fruit_veg" },
  dill: { aisle: "fruit_veg" },
  chive: { aisle: "fruit_veg" },
  thyme: { aisle: "fruit_veg" },
  rosemary: { aisle: "fruit_veg" },
  lemongrass: { aisle: "fruit_veg" },

  // Meat and fish
  chicken: { aisle: "meat_fish" },
  beef: { aisle: "meat_fish" },
  mince: { aisle: "meat_fish" },
  steak: { aisle: "meat_fish" },
  pork: { aisle: "meat_fish" },
  bacon: { aisle: "meat_fish" },
  sausage: { aisle: "meat_fish" },
  chorizo: { aisle: "meat_fish" },
  lamb: { aisle: "meat_fish" },
  fish: { aisle: "meat_fish" },
  salmon: { aisle: "meat_fish" },
  cod: { aisle: "meat_fish" },
  haddock: { aisle: "meat_fish" },
  mackerel: { aisle: "meat_fish" },
  prawn: { aisle: "meat_fish" },
  "tuna steak": { aisle: "meat_fish" },

  // Dairy and eggs
  milk: { aisle: "dairy_eggs" },
  butter: { aisle: "dairy_eggs" },
  cheese: { aisle: "dairy_eggs" },
  cheddar: { aisle: "dairy_eggs" },
  parmesan: { aisle: "dairy_eggs" },
  mozzarella: { aisle: "dairy_eggs" },
  feta: { aisle: "dairy_eggs" },
  halloumi: { aisle: "dairy_eggs" },
  cream: { aisle: "dairy_eggs" },
  "creme fraiche": { aisle: "dairy_eggs" },
  "soured cream": { aisle: "dairy_eggs" },
  yoghurt: { aisle: "dairy_eggs" },
  yogurt: { aisle: "dairy_eggs" },
  egg: { aisle: "dairy_eggs" },

  // Chilled
  tofu: { aisle: "chilled" },
  tempeh: { aisle: "chilled" },
  seitan: { aisle: "chilled" },
  hummus: { aisle: "chilled" },
  "puff pastry": { aisle: "chilled" },
  "shortcrust pastry": { aisle: "chilled" },
  "fresh pasta": { aisle: "chilled" },
  gnocchi: { aisle: "chilled" },

  // Bakery
  bread: { aisle: "bakery" },
  baguette: { aisle: "bakery" },
  tortilla: { aisle: "bakery" },
  wrap: { aisle: "bakery" },
  pitta: { aisle: "bakery" },
  naan: { aisle: "bakery" },
  "burger bun": { aisle: "bakery" },
  "brioche bun": { aisle: "bakery" },

  // Tins and jars
  "chopped tomato": { aisle: "tins_jars" },
  "plum tomato": { aisle: "tins_jars" },
  "tinned tomato": { aisle: "tins_jars" },
  "sun-dried tomato": { aisle: "tins_jars" },
  "tomato puree": { aisle: "tins_jars" },
  passata: { aisle: "tins_jars" },
  "coconut milk": { aisle: "tins_jars" },
  "coconut cream": { aisle: "tins_jars" },
  chickpea: { aisle: "tins_jars" },
  "kidney bean": { aisle: "tins_jars" },
  "black bean": { aisle: "tins_jars" },
  "butter bean": { aisle: "tins_jars" },
  "cannellini bean": { aisle: "tins_jars" },
  "baked bean": { aisle: "tins_jars" },
  sweetcorn: { aisle: "tins_jars" },
  tuna: { aisle: "tins_jars" },
  olive: { aisle: "tins_jars" },
  caper: { aisle: "tins_jars" },
  pesto: { aisle: "tins_jars" },
  "curry paste": { aisle: "tins_jars" },
  harissa: { aisle: "tins_jars" },
  tahini: { aisle: "tins_jars" },
  "peanut butter": { aisle: "tins_jars" },
  honey: { aisle: "tins_jars" },
  jam: { aisle: "tins_jars" },

  // Dry goods
  rice: { aisle: "dry_goods" },
  pasta: { aisle: "dry_goods" },
  spaghetti: { aisle: "dry_goods" },
  penne: { aisle: "dry_goods" },
  fusilli: { aisle: "dry_goods" },
  linguine: { aisle: "dry_goods" },
  noodle: { aisle: "dry_goods" },
  "egg noodle": { aisle: "dry_goods" },
  "rice noodle": { aisle: "dry_goods" },
  couscous: { aisle: "dry_goods" },
  bulgur: { aisle: "dry_goods" },
  quinoa: { aisle: "dry_goods" },
  lentil: { aisle: "dry_goods" },
  oats: { aisle: "dry_goods" },
  flour: { aisle: "dry_goods" },
  "plain flour": { aisle: "dry_goods", pantry: true },
  cornflour: { aisle: "dry_goods" },
  sugar: { aisle: "dry_goods", pantry: true },
  "brown sugar": { aisle: "dry_goods" },
  "icing sugar": { aisle: "dry_goods" },
  "baking powder": { aisle: "dry_goods" },
  breadcrumbs: { aisle: "dry_goods" },
  panko: { aisle: "dry_goods" },
  stock: { aisle: "dry_goods" },
  "stock cube": { aisle: "dry_goods" },
  "chicken stock": { aisle: "dry_goods" },
  "beef stock": { aisle: "dry_goods" },
  "vegetable stock": { aisle: "dry_goods" },
  "fish stock": { aisle: "dry_goods" },
  "tortilla chip": { aisle: "dry_goods" },
  "sesame seed": { aisle: "dry_goods" },
  almond: { aisle: "dry_goods" },
  cashew: { aisle: "dry_goods" },
  walnut: { aisle: "dry_goods" },
  "pine nut": { aisle: "dry_goods" },
  raisin: { aisle: "dry_goods" },
  chocolate: { aisle: "dry_goods" },

  // Herbs and spices (dried)
  salt: { aisle: "herbs_spices", pantry: true },
  pepper: { aisle: "herbs_spices", pantry: true },
  "black pepper": { aisle: "herbs_spices", pantry: true },
  cumin: { aisle: "herbs_spices" },
  paprika: { aisle: "herbs_spices" },
  turmeric: { aisle: "herbs_spices" },
  "garam masala": { aisle: "herbs_spices" },
  "curry powder": { aisle: "herbs_spices" },
  "chilli flakes": { aisle: "herbs_spices" },
  "chilli powder": { aisle: "herbs_spices" },
  cinnamon: { aisle: "herbs_spices" },
  nutmeg: { aisle: "herbs_spices" },
  oregano: { aisle: "herbs_spices" },
  "dried thyme": { aisle: "herbs_spices" },
  "mixed herbs": { aisle: "herbs_spices" },
  "bay leaf": { aisle: "herbs_spices" },
  "bay leaves": { aisle: "herbs_spices" },
  cardamom: { aisle: "herbs_spices" },
  "star anise": { aisle: "herbs_spices" },
  "five spice": { aisle: "herbs_spices" },
  "ground ginger": { aisle: "herbs_spices" },
  "ground coriander": { aisle: "herbs_spices" },
  "coriander seed": { aisle: "herbs_spices" },
  "garlic powder": { aisle: "herbs_spices" },

  // Oils and sauces
  oil: { aisle: "oils_sauces", pantry: true },
  "olive oil": { aisle: "oils_sauces", pantry: true },
  "vegetable oil": { aisle: "oils_sauces", pantry: true },
  "sunflower oil": { aisle: "oils_sauces", pantry: true },
  "rapeseed oil": { aisle: "oils_sauces", pantry: true },
  "sesame oil": { aisle: "oils_sauces" },
  "soy sauce": { aisle: "oils_sauces" },
  "fish sauce": { aisle: "oils_sauces" },
  "oyster sauce": { aisle: "oils_sauces" },
  "hoisin sauce": { aisle: "oils_sauces" },
  "sweet chilli sauce": { aisle: "oils_sauces" },
  sriracha: { aisle: "oils_sauces" },
  "hot sauce": { aisle: "oils_sauces" },
  "worcestershire sauce": { aisle: "oils_sauces" },
  vinegar: { aisle: "oils_sauces" },
  "rice vinegar": { aisle: "oils_sauces" },
  ketchup: { aisle: "oils_sauces" },
  mayonnaise: { aisle: "oils_sauces" },
  mustard: { aisle: "oils_sauces" },
  "maple syrup": { aisle: "oils_sauces" },
  mirin: { aisle: "oils_sauces" },
  miso: { aisle: "oils_sauces" },
  gochujang: { aisle: "oils_sauces" },

  // Frozen
  peas: { aisle: "frozen" },
  "frozen pea": { aisle: "frozen" },
  edamame: { aisle: "frozen" },

  // Drinks
  wine: { aisle: "drinks" },
  beer: { aisle: "drinks" },

  // Not bought at all
  water: { aisle: "other", pantry: true },
};

const NOT_FOUND = { aisle: "other", is_pantry_staple: false } as const;

/**
 * One regular expression per keyword, longest keyword first. `\b` is a word boundary, so "oil"
 * does not match "boil", and the optional "s"/"es" also catches plurals ("tomatoes").
 */
const MATCHERS = Object.entries(KEYWORDS)
  .sort(([a], [b]) => b.length - a.length)
  .map(([keyword, rule]) => ({
    pattern: new RegExp(`\\b${keyword.replace(/[-]/g, "[- ]?")}(?:e?s)?\\b`),
    aisle: rule.aisle,
    is_pantry_staple: rule.pantry ?? false,
  }));

export function guessAisle(name: string): { aisle: Aisle; is_pantry_staple: boolean } {
  // Lower case, and accents removed so "crème fraîche" matches "creme fraiche".
  const normalised = name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  const match = MATCHERS.find((matcher) => matcher.pattern.test(normalised));
  return match ? { aisle: match.aisle, is_pantry_staple: match.is_pantry_staple } : NOT_FOUND;
}
