import { expect, test, type Page } from "@playwright/test";
import { signInAsNewMember } from "./helpers/auth";
import { uniqueEmail } from "./helpers/mailpit";

// Needs the local Supabase stack with the seed recipes loaded (`pnpm db:reset`).

/** A recipe card in the library. Its link text starts with the title. */
function card(page: Page, title: string) {
  return page.getByRole("link", { name: new RegExp(`^${title}`) });
}

test.beforeEach(async ({ page }) => {
  await signInAsNewMember(page, uniqueEmail());
});

test("home leads to the library, and a recipe opens with its ingredients and method", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Recipes" }).click();

  await expect(page.getByRole("heading", { name: "Recipes", level: 1 })).toBeVisible();
  await expect(page.getByText("20 recipes")).toBeVisible();

  await card(page, "Shakshuka").click();
  await expect(page.getByRole("heading", { name: "Shakshuka", level: 1 })).toBeVisible();
  await expect(page).toHaveTitle("Shakshuka | Swipe Match");
  await expect(page.getByRole("listitem").filter({ hasText: /^4 eggs$/ })).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ hasText: "crack an egg into each" }),
  ).toBeVisible();

  // The installed app has no back button, so the page has its own.
  await page.getByRole("link", { name: "Recipes" }).click();
  await expect(page).toHaveURL(/\/recipes$/);
});

test("diet chips include stricter diets, and tapping a chip again clears it", async ({ page }) => {
  await page.goto("/recipes");

  // Scoped to the chip row: recipe cards with a "Vegetarian" badge are links containing that word too.
  const vegetarian = page
    .getByRole("group", { name: "Diet" })
    .getByRole("link", { name: "Vegetarian" });
  await vegetarian.click();
  await expect(page).toHaveURL(/\/recipes\?diet=vegetarian$/);
  await expect(card(page, "Shakshuka")).toBeVisible(); // tagged vegetarian
  await expect(card(page, "Red lentil dal with spinach")).toBeVisible(); // tagged vegan
  await expect(card(page, "Cottage pie with cheddar mash")).toBeHidden();

  await expect(vegetarian).toHaveAttribute("aria-current", "true");
  await vegetarian.click();
  await expect(page).toHaveURL(/\/recipes$/);
  await expect(card(page, "Cottage pie with cheddar mash")).toBeVisible();
});

test("filters combine, and an empty result offers to clear them", async ({ page }) => {
  await page.goto("/recipes");

  await page.getByRole("link", { name: "30 min or less" }).click();
  await expect(page).toHaveURL(/time=30/);
  await expect(card(page, "Teriyaki salmon with sesame greens")).toBeVisible(); // 20 min
  await expect(card(page, "Cottage pie with cheddar mash")).toBeHidden(); // 75 min

  await page.getByRole("group", { name: "Cuisine" }).getByRole("link", { name: "British" }).click();
  await expect(page).toHaveURL(/time=30&cuisine=british/);
  await expect(page.getByText("No recipes match")).toBeVisible();

  // There are two "Clear filters" links on an empty result: next to the count, and in the
  // empty-state box. Either works; this taps the one in the box.
  await page.getByRole("link", { name: "Clear filters" }).last().click();
  await expect(page).toHaveURL(/\/recipes$/);
  await expect(page.getByText("20 recipes")).toBeVisible();
});

test("search matches titles and keeps the selected chips", async ({ page }) => {
  await page.goto("/recipes?diet=pescatarian");

  const search = page.getByRole("searchbox", { name: "Search recipes" });
  await search.fill("pie");
  await search.press("Enter");

  // Both pies contain "pie", but only the fish pie is pescatarian.
  await expect(page).toHaveURL(/q=pie&diet=pescatarian/);
  await expect(page.getByText("1 recipe", { exact: true })).toBeVisible();
  await expect(card(page, "Smoked haddock and leek fish pie")).toBeVisible();

  await page.goto("/recipes?q=pie");
  await expect(page.getByText("2 recipes")).toBeVisible();
});

test("a recipe that does not exist, or a malformed link, shows 'not found'", async ({ page }) => {
  await page.goto("/recipes/00000000-0000-4000-8000-000000000000");
  await expect(page.getByRole("heading", { name: "Recipe not found" })).toBeVisible();

  await page.goto("/recipes/not-a-recipe");
  await expect(page.getByRole("heading", { name: "Recipe not found" })).toBeVisible();
});
