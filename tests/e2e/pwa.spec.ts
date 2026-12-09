import { expect, test } from "@playwright/test";

test("serves a web app manifest whose icons load", async ({ request }) => {
  const response = await request.get("/manifest.webmanifest");
  expect(response.ok()).toBe(true);

  const manifest = await response.json();
  expect(manifest).toMatchObject({ name: "Swipe Match", display: "standalone", start_url: "/" });

  for (const icon of manifest.icons as { src: string }[]) {
    const image = await request.get(icon.src);
    expect(image.ok(), icon.src).toBe(true);
    expect(image.headers()["content-type"]).toBe("image/png");
  }
});

test("has the iPhone home screen tags", async ({ page, request }) => {
  await page.goto("/");

  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    "content",
    /viewport-fit=cover/,
  );
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    "href",
    "/manifest.webmanifest",
  );

  const appleIcon = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
  expect(appleIcon).toBeTruthy();
  expect((await request.get(appleIcon!)).ok()).toBe(true);
});

test("shows Add to Home Screen help in Safari", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Add Swipe Match to your Home Screen" }),
  ).toBeVisible();
});
