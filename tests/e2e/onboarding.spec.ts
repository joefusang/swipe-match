import { expect, test } from "@playwright/test";
import { signIn } from "./helpers/auth";
import { uniqueEmail } from "./helpers/mailpit";

// Needs the local Supabase stack running (`pnpm db:start`). Each test signs up a new user.

test("a new user sets their name, sees install help, then reaches home", async ({ page }) => {
  await signIn(page, uniqueEmail());

  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByLabel("Your name").fill("  Alice   Smith ");
  await page.getByRole("button", { name: "Continue" }).click();

  // Playwright's WebKit is a browser tab, not the installed app, so the install step appears.
  await expect(page).toHaveURL(/\/onboarding\/install$/);
  await expect(page.getByRole("heading", { name: "Nice to meet you, Alice Smith" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Add Swipe Match to your Home Screen" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Hi, Alice Smith" })).toBeVisible();

  // Onboarding happens once: coming back to it goes home.
  await page.goto("/onboarding");
  await expect(page.getByRole("heading", { name: "Hi, Alice Smith" })).toBeVisible();
});

test("in the installed app, saving the name goes straight home", async ({ page }) => {
  // Pretend to be opened from the Home Screen: iOS sets navigator.standalone to true there.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "standalone", { value: true, configurable: true });
  });
  await signIn(page, uniqueEmail());

  await page.getByLabel("Your name").fill("Bob");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByRole("heading", { name: "Hi, Bob" })).toBeVisible();
});

test("a name of only spaces is refused", async ({ page }) => {
  await signIn(page, uniqueEmail());

  await page.getByLabel("Your name").fill("   ");
  await page.getByRole("button", { name: "Continue" }).click();

  // Filtered by text because Next.js adds its own (empty) role="alert" route announcer.
  await expect(page.getByRole("alert").filter({ hasText: "Enter your name." })).toBeVisible();
  await expect(page).toHaveURL(/\/onboarding$/);
});
