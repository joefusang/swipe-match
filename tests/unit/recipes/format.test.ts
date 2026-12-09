import { describe, expect, it } from "vitest";
import { formatMinutes } from "@/lib/recipes/format";

describe("formatMinutes", () => {
  it.each([
    [0, "0 min"],
    [15, "15 min"],
    [59, "59 min"],
    [60, "1 hr"],
    [75, "1 hr 15 min"],
    [120, "2 hr"],
    [150, "2 hr 30 min"],
  ])("%i minutes is %s", (minutes, text) => {
    expect(formatMinutes(minutes)).toBe(text);
  });
});
