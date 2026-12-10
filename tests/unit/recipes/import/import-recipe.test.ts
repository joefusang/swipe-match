import { describe, expect, it, vi } from "vitest";
import {
  importRecipe,
  IMPORTS_PER_HOUR,
  type ImportDependencies,
} from "@/lib/recipes/import/import-recipe";
import { SafeFetchError } from "@/lib/recipes/import/safe-fetch";
import { fixture } from "./fixtures";

function deps(overrides: Partial<ImportDependencies> = {}): ImportDependencies {
  return {
    fetchPage: vi.fn(async (url: string) => ({ url, html: fixture("top-level.html") })),
    findSaved: vi.fn(async () => null),
    countImportsSince: vi.fn(async () => 0),
    now: () => new Date("2026-12-10T12:00:00Z"),
    ...overrides,
  };
}

describe("importRecipe", () => {
  it("returns a draft, with the tidied link as the source", async () => {
    const result = await importRecipe(
      "Try this https://kitchen.example/roast?utm_source=x",
      deps(),
    );
    expect(result).toMatchObject({
      status: "draft",
      values: {
        title: "Lemon and herb roast chicken",
        source_url: "https://kitchen.example/roast",
      },
      missing: [],
    });
  });

  it("opens a recipe you already saved from the link, without fetching", async () => {
    const d = deps({ findSaved: async () => ({ id: "abc", title: "Roast" }) });
    expect(await importRecipe("https://kitchen.example/roast", d)).toEqual({
      status: "existing",
      id: "abc",
      title: "Roast",
    });
    expect(d.fetchPage).not.toHaveBeenCalled();
  });

  it("stops after too many imports in an hour, without fetching", async () => {
    const countImportsSince = vi.fn(async () => IMPORTS_PER_HOUR);
    const d = deps({ countImportsSince });
    expect(await importRecipe("https://kitchen.example/roast", d)).toMatchObject({
      status: "error",
      code: "rate_limited",
    });
    expect(countImportsSince).toHaveBeenCalledWith(new Date("2026-12-10T11:00:00Z"));
    expect(d.fetchPage).not.toHaveBeenCalled();
  });

  it.each([
    ["no link here", "bad_url"],
    ["ftp://example.com/x", "bad_url"],
    ["http://169.254.169.254/latest/meta-data/", "blocked"],
  ])("refuses %j (%s) before looking anything up", async (text, code) => {
    const d = deps();
    expect(await importRecipe(text, d)).toMatchObject({ status: "error", code });
    expect(d.findSaved).not.toHaveBeenCalled();
  });

  it.each([
    [new SafeFetchError("http_status", "", 403), "site_refused"],
    [new SafeFetchError("http_status", "", 404), "fetch_failed"],
    [new SafeFetchError("timeout", ""), "fetch_failed"],
    [new SafeFetchError("not_html", ""), "not_a_page"],
    [new SafeFetchError("blocked_address", ""), "blocked"],
  ])("explains a failed fetch (%s)", async (error, code) => {
    const d = deps({ fetchPage: async () => Promise.reject(error) });
    expect(await importRecipe("https://kitchen.example/roast", d)).toMatchObject({
      status: "error",
      code,
    });
  });

  it("offers typing it in, with the link, when there's no recipe on the page", async () => {
    const d = deps({ fetchPage: async (url) => ({ url, html: "<html><body>Hi</body></html>" }) });
    expect(await importRecipe("https://kitchen.example/about", d)).toMatchObject({
      status: "error",
      code: "no_recipe",
      url: "https://kitchen.example/about",
    });
  });

  it("lets unexpected errors (such as a database failure) through to the route", async () => {
    const d = deps({ findSaved: async () => Promise.reject(new Error("database down")) });
    await expect(importRecipe("https://kitchen.example/roast", d)).rejects.toThrow("database down");
  });
});
