import { expect, type Page } from "@playwright/test";
import { getSignInCode } from "./mailpit";

/** Fills in the email step and waits for the "we've emailed a code" notice. */
export async function requestCode(page: Page, email: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByText(`We've emailed a 6-digit code to ${email}`)).toBeVisible();
}

/** Signs in through the real form, reading the code from Mailpit. A new email makes a new user. */
export async function signIn(page: Page, email: string) {
  await page.goto("/sign-in");
  await requestCode(page, email);
  await page.getByLabel("Code").fill(await getSignInCode(email));
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).not.toHaveURL(/\/sign-in/);
}
