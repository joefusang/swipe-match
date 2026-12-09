import { expect, test, type Page } from "@playwright/test";
import { getSignInCode, uniqueEmail } from "./helpers/mailpit";

// Needs the local Supabase stack running (`pnpm db:start`).

async function requestCode(page: Page, email: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByText(`We've emailed a 6-digit code to ${email}`)).toBeVisible();
}

test("signs in with an emailed code, then signs out", async ({ page }) => {
  const email = uniqueEmail();

  await page.goto("/");
  await page.getByRole("link", { name: "Sign in" }).click();
  await requestCode(page, email);

  await page.getByLabel("Code").fill(await getSignInCode(email));
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
});

test("a wrong code shows an error and keeps the user on the code step", async ({ page }) => {
  const email = uniqueEmail();

  await page.goto("/sign-in");
  await requestCode(page, email);
  const realCode = await getSignInCode(email);
  const wrongCode = realCode === "000000" ? "111111" : "000000";

  await page.getByLabel("Code").fill(wrongCode);
  await page.getByRole("button", { name: "Sign in" }).click();

  // Filtered by text because Next.js adds its own (empty) role="alert" route announcer.
  await expect(page.getByRole("alert").filter({ hasText: "wrong or has expired" })).toBeVisible();
  await expect(page.getByLabel("Code")).toBeVisible();
});

test("a private page sends signed-out visitors to sign in and remembers where they were going", async ({
  page,
}) => {
  await page.goto("/somewhere-private?tab=1");

  await expect(page).toHaveURL(/\/sign-in\?next=%2Fsomewhere-private%3Ftab%3D1$/);
});
