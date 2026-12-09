import { describe, expect, it } from "vitest";
import { guessAisle } from "@/lib/recipes/aisles";

describe("guessAisle", () => {
  it.each([
    ["red onion", "fruit_veg"],
    ["cherry tomatoes", "fruit_veg"],
    ["potatoes", "fruit_veg"],
    ["fresh coriander", "fruit_veg"],
    ["chicken thighs", "meat_fish"],
    ["salmon fillets", "meat_fish"],
    ["double cream", "dairy_eggs"],
    ["eggs", "dairy_eggs"],
    ["crème fraîche", "dairy_eggs"],
    ["firm tofu", "chilled"],
    ["tortillas", "bakery"],
    ["passata", "tins_jars"],
    ["basmati rice", "dry_goods"],
    ["dried red lentils", "dry_goods"],
    ["ground cumin", "herbs_spices"],
    ["soy sauce", "oils_sauces"],
    ["frozen peas", "frozen"],
    ["white wine", "drinks"],
    ["orzo", "dry_goods"],
    ["paneer", "dairy_eggs"],
    ["ground allspice", "herbs_spices"],
    ["cocoa powder", "dry_goods"],
    ["something unheard of", "other"],
  ] as const)("%s is in %s", (name, aisle) => {
    expect(guessAisle(name).aisle).toBe(aisle);
  });

  it.each([
    // The longer, more specific keyword wins over the shorter one inside it.
    ["coconut milk", "tins_jars"],
    ["black pepper", "herbs_spices"],
    ["red pepper", "fruit_veg"],
    ["chicken stock", "dry_goods"],
    ["chopped tomatoes", "tins_jars"],
    ["butter beans", "tins_jars"],
    ["fish sauce", "oils_sauces"],
    ["egg noodles", "dry_goods"],
    ["rice vinegar", "oils_sauces"],
    ["ground ginger", "herbs_spices"],
    ["olive oil", "oils_sauces"],
    ["sun-dried tomatoes", "tins_jars"],
    ["dried apricots", "dry_goods"],
    ["apricots", "fruit_veg"],
    ["mustard seeds", "herbs_spices"],
    ["jerk paste", "tins_jars"],
    ["jerk seasoning", "herbs_spices"],
  ] as const)("the more specific match wins: %s is in %s", (name, aisle) => {
    expect(guessAisle(name).aisle).toBe(aisle);
  });

  it("matches whole words only", () => {
    expect(guessAisle("breadcrumbs").aisle).toBe("dry_goods"); // not "bread"
    expect(guessAisle("kitchen foil").aisle).toBe("other"); // not "oil"
  });

  it.each([
    "salt",
    "sea salt",
    "black pepper",
    "olive oil",
    "vegetable oil",
    "plain flour",
    "sugar",
  ])("%s is a pantry staple", (name) => {
    expect(guessAisle(name).is_pantry_staple).toBe(true);
  });

  it.each(["self-raising flour", "sesame oil", "brown sugar", "red onion", "chicken"])(
    "%s is not a pantry staple",
    (name) => {
      expect(guessAisle(name).is_pantry_staple).toBe(false);
    },
  );
});
