import { describe, expect, it } from "vitest";
import { DISPLAY_NAME_MAX_LENGTH, displayNameSchema } from "@/lib/profiles/schemas";
import { isOnboarded } from "@/lib/profiles/queries";

describe("displayNameSchema", () => {
  it("trims the ends and squashes runs of spaces", () => {
    expect(displayNameSchema.parse("  Joe   F ")).toBe("Joe F");
  });

  it("treats tabs and other whitespace like spaces", () => {
    expect(displayNameSchema.parse("\tJoe F\n")).toBe("Joe F");
  });

  it("rejects an empty name, or one that is only spaces", () => {
    for (const blank of ["", "   ", "\t"]) {
      const result = displayNameSchema.safeParse(blank);
      expect(result.success).toBe(false);
      expect(result.error?.issues[0]?.message).toBe("Enter your name.");
    }
  });

  it(`accepts ${DISPLAY_NAME_MAX_LENGTH} characters and rejects one more`, () => {
    expect(displayNameSchema.safeParse("x".repeat(DISPLAY_NAME_MAX_LENGTH)).success).toBe(true);

    const result = displayNameSchema.safeParse("x".repeat(DISPLAY_NAME_MAX_LENGTH + 1));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Keep it to 40 characters or fewer.");
  });

  it("counts an emoji as one character, as Postgres does", () => {
    const name = "x".repeat(DISPLAY_NAME_MAX_LENGTH - 1) + "🍕";
    expect(name.length).toBe(DISPLAY_NAME_MAX_LENGTH + 1); // JavaScript counts 🍕 as 2
    expect(displayNameSchema.safeParse(name).success).toBe(true);
  });
});

describe("isOnboarded", () => {
  it("is true only once onboarded_at is set", () => {
    expect(isOnboarded(null)).toBe(false);
    expect(isOnboarded({ display_name: "joe", onboarded_at: null })).toBe(false);
    expect(isOnboarded({ display_name: "Joe", onboarded_at: "2026-12-09T20:00:00Z" })).toBe(true);
  });
});
