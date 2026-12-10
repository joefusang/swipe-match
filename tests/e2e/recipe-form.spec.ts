import { expect, test, type Page } from "@playwright/test";
import { signInAsNewMember } from "./helpers/auth";
import { uniqueEmail } from "./helpers/mailpit";

// Needs the local Supabase stack running. Each test signs up a new user, whose recipes only they
// can see, so tests never trip over each other's recipes.

test.beforeEach(async ({ page }) => {
  await signInAsNewMember(page, uniqueEmail());
});

/** Opens the form from the library and fills in the minimum, with the given title and lines. */
async function startRecipe(page: Page, title: string, ingredients: string) {
  await page.goto("/recipes");
  await page.getByRole("link", { name: "Add a recipe" }).click();
  await expect(page.getByRole("heading", { name: "Add a recipe" })).toBeVisible();
  await page.getByRole("tab", { name: "Type it in" }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Total").fill("30");
  await page.getByLabel("Ingredients").fill(ingredients);
  await page.getByLabel("Method").fill("1. Fry the onion.\n2. Add everything else and simmer.");
}

test("adding a recipe by hand, with a live preview of each ingredient line", async ({ page }) => {
  await startRecipe(
    page,
    "Weeknight chickpea curry",
    "2 x 400g tins chickpeas, drained\n1 onion, chopped\nsalt",
  );
  await page.getByLabel("Cuisine").selectOption({ label: "Indian" });
  await page.getByLabel("Main protein").selectOption({ label: "Beans and legumes" });
  await page.getByText("Vegan", { exact: true }).click();

  // The preview shows how each line was understood, before saving.
  const preview = page.getByRole("region", { name: "How the app reads them" });
  await expect(preview.getByRole("listitem")).toHaveCount(3);
  await expect(preview.getByRole("listitem").first()).toContainText("2 tins");
  await expect(preview.getByRole("listitem").first()).toContainText("chickpeas, 400g, drained");
  await expect(preview.getByRole("listitem").first()).toContainText("Tins and jars");
  await expect(preview.getByRole("listitem").last()).toContainText("Cupboard");

  await page.getByRole("button", { name: "Save recipe" }).click();

  await expect(page).toHaveURL(/\/recipes\/[0-9a-f-]{36}$/);
  await expect(
    page.getByRole("heading", { name: "Weeknight chickpea curry", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("Vegan", { exact: true })).toBeVisible();
  // Lines are kept as typed; the numbers typed in front of the steps are removed.
  await expect(
    page.getByRole("listitem").filter({ hasText: /^2 x 400g tins chickpeas, drained$/ }),
  ).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: /^1Fry the onion\.$/ })).toBeVisible();

  await page.getByRole("link", { name: "Recipes" }).click();
  await expect(page.getByText("21 recipes")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^Weeknight chickpea curry.*Added by you/ }),
  ).toBeVisible();
});

test("the form warns about peanuts as you type, and the warning follows the recipe", async ({
  page,
}) => {
  await startRecipe(page, "Crunchy noodle salad", "200g rice noodles");
  const notice = page.getByRole("note").filter({ hasText: "Contains peanuts" });
  await expect(notice).toBeHidden();

  await page.getByLabel("Ingredients").fill("200g rice noodles\n50g roasted peanuts, chopped");
  await expect(notice).toBeVisible();

  // A warning, not a block: the recipe still saves.
  await page.getByRole("button", { name: "Save recipe" }).click();
  await expect(page.getByRole("heading", { name: "Crunchy noodle salad", level: 1 })).toBeVisible();
  await expect(notice).toBeVisible();

  await page.goto("/recipes?q=crunchy");
  await expect(page.getByRole("link", { name: /^Crunchy noodle salad/ })).toContainText(
    "Contains peanuts",
  );
});

test("a recipe with problems is not saved, and what you typed is kept", async ({ page }) => {
  await page.goto("/recipes/new");
  await page.getByRole("tab", { name: "Type it in" }).click();
  await page.getByLabel("Title").fill("Half a recipe");
  await page.getByLabel("Description").fill("Still thinking about this one.");
  await page.getByLabel("Total").fill("ninety");
  await page.getByText("Vegetarian", { exact: true }).click();
  await page.getByRole("button", { name: "Save recipe" }).click();

  const problems = page.getByRole("alert").filter({ hasText: "The recipe wasn't saved" });
  await expect(problems).toBeVisible();
  await expect(problems).toContainText("Total time must be a number of minutes.");
  await expect(problems).toContainText("Add at least one ingredient.");
  await expect(problems).toContainText("Add at least one step.");
  // Listed in the order of the form: ingredients come before the method.
  await expect(problems.getByRole("listitem")).toHaveText([
    "Total time must be a number of minutes.",
    "Add at least one ingredient.",
    "Add at least one step.",
  ]);
  await expect(page).toHaveURL(/\/recipes\/new$/);

  // Everything typed is still there.
  await expect(page.getByLabel("Title")).toHaveValue("Half a recipe");
  await expect(page.getByLabel("Description")).toHaveValue("Still thinking about this one.");
  await expect(page.getByLabel("Total")).toHaveValue("ninety");
  await expect(page.getByRole("checkbox", { name: "Vegetarian" })).toBeChecked();
  await expect(page.getByLabel("Total")).toHaveAttribute("aria-invalid", "true");
});

test("you can edit your own recipe, then delete it after confirming", async ({ page }) => {
  await startRecipe(page, "Tomato soup", "1 x 400g tin chopped tomatoes");
  await page.getByRole("button", { name: "Save recipe" }).click();
  await expect(page.getByRole("heading", { name: "Tomato soup", level: 1 })).toBeVisible();
  const recipeUrl = page.url();

  await page.getByRole("link", { name: "Edit" }).click();
  await expect(page.getByLabel("Title")).toHaveValue("Tomato soup");
  await expect(page.getByLabel("Method")).toHaveValue(
    "Fry the onion.\nAdd everything else and simmer.",
  );
  await page.getByLabel("Title").fill("Roasted tomato soup");
  await page.getByLabel("Ingredients").fill("1kg ripe tomatoes\n1 onion");
  await page.getByRole("button", { name: "Save changes" }).click();

  await expect(page).toHaveURL(recipeUrl);
  await expect(page.getByRole("heading", { name: "Roasted tomato soup", level: 1 })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: /^1kg ripe tomatoes$/ })).toBeVisible();
  await expect(page.getByText("1 x 400g tin chopped tomatoes")).toBeHidden();

  await page.getByRole("link", { name: "Edit" }).click();
  const deleteButton = page.getByRole("button", { name: "Yes, delete it" });
  await expect(deleteButton).toBeHidden(); // the first tap only opens the confirm step
  await page.getByText("Delete this recipe").click();
  await deleteButton.click();

  await expect(page).toHaveURL(/\/recipes$/);
  await expect(page.getByText("20 recipes")).toBeVisible();
  await page.goto(recipeUrl);
  await expect(page.getByRole("heading", { name: "Recipe not found" })).toBeVisible();
});

test("seed recipes can be read but not edited", async ({ page }) => {
  await page.goto("/recipes/5eed0000-0000-4000-8000-000000000006");
  await expect(page.getByRole("heading", { name: "Shakshuka", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit" })).toBeHidden();

  await page.goto("/recipes/5eed0000-0000-4000-8000-000000000006/edit");
  await expect(page.getByRole("heading", { name: "Recipe not found" })).toBeVisible();
});
