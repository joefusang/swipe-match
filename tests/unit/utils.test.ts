import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

// cn() is used by every UI component to combine class names. These tests pin down the
// behaviour components rely on: later Tailwind classes win over earlier conflicting ones.
describe("cn", () => {
  it("joins class names and drops falsy values", () => {
    expect(cn("p-2", false, undefined, "text-sm")).toBe("p-2 text-sm");
  });

  it("lets a later Tailwind class override a conflicting earlier one", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });
});
