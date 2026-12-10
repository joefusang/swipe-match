import { expect, test, type Page } from "@playwright/test";
import { signInAsNewMember } from "./helpers/auth";
import { uniqueEmail } from "./helpers/mailpit";

// The import route fetches real websites, which tests can't rely on. So most tests here answer
// for it (page.route), and check the page around it: the review step, the fallbacks and saving.
// The route's own logic is unit tested against hand-written pages; the last tests here call the
// real route with links it must refuse without fetching anything.

test.beforeEach(async ({ page }) => {
  await signInAsNewMember(page, uniqueEmail());
});

const DRAFT = {
  status: "draft",
  values: {
    id: "",
    title: "Lemon and herb roast chicken",
    description: "A simple Sunday roast.",
    servings: "4",
    prep_minutes: "15",
    cook_minutes: "80",
    total_minutes: "95",
    cuisine: "",
    main_protein: "chicken",
    diet_tags: [],
    ingredients: "1.6kg whole chicken\n1 lemon, halved\n2 tbsp olive oil",
    instructions: "Heat the oven to 200C.\nRoast for 1 hr 20 mins.",
    image_url: "",
    source_url: "https://kitchen.example/roast-chicken",
    source_name: "Example Kitchen",
  },
  missing: ["cuisine"],
};

/** Answers the import route with `body`, and records what the page sent it. */
async function answerImport(page: Page, body: object) {
  const sent: unknown[] = [];
  await page.route("**/api/recipes/import", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ json: body });
  });
  return sent;
}

async function importLink(page: Page, text: string) {
  await page.goto("/recipes/new");
  await page.getByLabel("Recipe link", { exact: true }).fill(text);
  await page.getByRole("button", { name: "Get recipe" }).click();
}

test("importing a link: check the draft, fill in what's missing, save", async ({ page }) => {
  const sent = await answerImport(page, DRAFT);
  await importLink(page, "Look at this! https://kitchen.example/roast-chicken?utm_source=share");

  await expect(page.getByRole("heading", { name: "Check the recipe, then save it" })).toBeVisible();
  // The page sent just the link, tidied.
  expect(sent).toEqual([{ url: "https://kitchen.example/roast-chicken" }]);
  const review = page.getByRole("tabpanel", { name: "Import from a link" });
  await expect(review.getByLabel("Title")).toHaveValue("Lemon and herb roast chicken");
  await expect(review.getByLabel("Cuisine")).toHaveAccessibleName(/Not on the page/);
  await expect(review.getByLabel("Main protein")).not.toHaveAccessibleName(/Not on the page/);

  await review.getByLabel("Cuisine").selectOption({ label: "British" });
  await review.getByRole("button", { name: "Save recipe" }).click();

  await expect(
    page.getByRole("heading", { name: "Lemon and herb roast chicken", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "View the original on Example Kitchen" }),
  ).toHaveAttribute("href", "https://kitchen.example/roast-chicken");
  await page.goto("/recipes?cuisine=british&q=lemon");
  await expect(page.getByRole("link", { name: /^Lemon and herb roast chicken/ })).toBeVisible();
});

test("switching tabs keeps the recipe you're checking", async ({ page }) => {
  await answerImport(page, DRAFT);
  await importLink(page, "https://kitchen.example/roast-chicken");
  const review = page.getByRole("tabpanel", { name: "Import from a link" });
  await review.getByLabel("Title").fill("My roast chicken");

  await page.getByRole("tab", { name: "Type it in" }).click();
  await page.getByRole("tab", { name: "Import from a link" }).click();
  await expect(review.getByLabel("Title")).toHaveValue("My roast chicken");
});

test("a page with no recipe offers to type it in, with the link filled in", async ({ page }) => {
  await answerImport(page, {
    status: "error",
    code: "no_recipe",
    message: "We couldn't find a recipe on that page.",
    url: "https://blog.example/my-dinner",
  });
  await importLink(page, "https://blog.example/my-dinner");

  await expect(importPanel(page).getByRole("alert")).toContainText(
    "We couldn't find a recipe on that page.",
  );
  await page.getByRole("button", { name: "Type it in instead" }).click();

  await expect(page.getByRole("tab", { name: "Type it in" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  const manual = page.getByRole("tabpanel", { name: "Type it in" });
  await expect(manual.getByLabel("Original recipe link")).toHaveValue(
    "https://blog.example/my-dinner",
  );
});

test("a link you've already saved opens the saved recipe", async ({ page }) => {
  await answerImport(page, {
    status: "existing",
    id: "5eed0000-0000-4000-8000-000000000006",
    title: "Shakshuka",
  });
  await importLink(page, "https://kitchen.example/shakshuka");

  await expect(page.getByRole("status")).toContainText("You've already saved this recipe.");
  await page.getByRole("link", { name: "Open Shakshuka" }).click();
  await expect(page.getByRole("heading", { name: "Shakshuka", level: 1 })).toBeVisible();
});

test("text without a link is caught before anything is sent", async ({ page }) => {
  const sent = await answerImport(page, DRAFT);
  await importLink(page, "my favourite curry");
  await expect(importPanel(page).getByRole("alert")).toContainText(
    "That doesn't look like a link.",
  );
  expect(sent).toEqual([]);
});

// The real route from here on.

test("the importer refuses a private address (the cloud metadata service)", async ({ page }) => {
  await importLink(page, "http://169.254.169.254/latest/meta-data/");
  await expect(importPanel(page).getByRole("alert")).toContainText(
    "That link points to a private network address, so it can't be imported.",
  );
  await expect(page.getByRole("button", { name: "Type it in instead" })).toBeHidden();
});

test("the import route needs a signed-in user and a JSON request", async ({ page, request }) => {
  // `request` has no cookies, so it is signed out.
  const signedOut = await request.post("/api/recipes/import", {
    data: { url: "https://example.com" },
    maxRedirects: 0,
  });
  expect(signedOut.status()).toBe(401);
  expect(await signedOut.json()).toMatchObject({ status: "error", code: "unauthenticated" });

  // page.request shares the signed-in page's cookies.
  const notJson = await page.request.post("/api/recipes/import", {
    headers: { "content-type": "text/plain" },
    data: "https://example.com",
  });
  expect(notJson.status()).toBe(415);

  const local = await page.request.post("/api/recipes/import", {
    data: { url: "http://localhost/" },
  });
  expect(local.status()).toBe(400);
  expect(await local.json()).toMatchObject({ code: "blocked" });
});

/** The import tab's panel. (Next.js adds an empty role="alert" of its own outside it.) */
function importPanel(page: Page) {
  return page.getByRole("tabpanel", { name: "Import from a link" });
}
