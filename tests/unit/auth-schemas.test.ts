import { describe, expect, it } from "vitest";
import { emailSchema, otpCodeSchema, verifyCodeSchema } from "@/lib/auth/schemas";

describe("emailSchema", () => {
  it("trims and lower-cases so the same person always gets the same account", () => {
    expect(emailSchema.parse("  Joe@Example.COM ")).toBe("joe@example.com");
  });

  it("rejects things that are not email addresses", () => {
    for (const bad of ["", "joe", "joe@", "@example.com", "joe example.com"]) {
      expect(emailSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe("otpCodeSchema", () => {
  it("accepts six digits", () => {
    expect(otpCodeSchema.parse("123456")).toBe("123456");
  });

  it("strips spaces from a pasted code", () => {
    expect(otpCodeSchema.parse(" 123 456 ")).toBe("123456");
  });

  it("keeps leading zeros (the code is text, not a number)", () => {
    expect(otpCodeSchema.parse("012345")).toBe("012345");
  });

  it("rejects the wrong length or non-digits", () => {
    for (const bad of ["", "12345", "1234567", "12a456", "12-456"]) {
      expect(otpCodeSchema.safeParse(bad).success).toBe(false);
    }
  });

  it("explains what went wrong in plain English", () => {
    const result = otpCodeSchema.safeParse("123");
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Enter the 6-digit code.");
  });
});

describe("verifyCodeSchema", () => {
  it("normalises both fields together", () => {
    expect(verifyCodeSchema.parse({ email: " A@B.co ", code: "000 111" })).toEqual({
      email: "a@b.co",
      code: "000111",
    });
  });
});
