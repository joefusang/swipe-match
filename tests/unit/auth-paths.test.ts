import { describe, expect, it } from "vitest";
import { isPublicPath, safeNextPath } from "@/lib/auth/paths";

describe("isPublicPath", () => {
  it("allows the landing page and sign-in", () => {
    expect(isPublicPath("/")).toBe(true);
    expect(isPublicPath("/sign-in")).toBe(true);
  });

  it("treats every other route as private by default", () => {
    expect(isPublicPath("/onboarding")).toBe(false);
    expect(isPublicPath("/recipes")).toBe(false);
    expect(isPublicPath("/sign-in/anything")).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("keeps same-site paths, including query strings", () => {
    expect(safeNextPath("/recipes")).toBe("/recipes");
    expect(safeNextPath("/groups/abc?tab=lists")).toBe("/groups/abc?tab=lists");
  });

  it("blocks links to other sites (open redirects)", () => {
    for (const bad of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "javascript:alert(1)",
      "evil.example",
    ]) {
      expect(safeNextPath(bad)).toBe("/");
    }
  });

  it("does not send people back to sign-in after signing in", () => {
    expect(safeNextPath("/sign-in")).toBe("/");
    expect(safeNextPath("/sign-in?next=/recipes")).toBe("/");
  });

  it("falls back to home for missing or non-string values", () => {
    expect(safeNextPath(undefined)).toBe("/");
    expect(safeNextPath(null)).toBe("/");
    expect(safeNextPath(["/recipes"])).toBe("/");
  });
});
