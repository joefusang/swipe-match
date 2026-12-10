import { describe, expect, it } from "vitest";
import { linkFromText } from "@/lib/recipes/import/link";

describe("linkFromText", () => {
  it.each([
    ["https://www.example.com/recipes/dal", "https://www.example.com/recipes/dal"],
    ["  https://example.com/a  ", "https://example.com/a"],
    ["Look at this! https://example.com/dal.", "https://example.com/dal"],
    ["(https://example.com/dal)", "https://example.com/dal"],
    ["example.com/recipes/dal", "https://example.com/recipes/dal"],
    [
      "https://example.com/dal?utm_source=ig&utm_medium=x&serves=4#method",
      "https://example.com/dal?serves=4",
    ],
    ["https://example.com/dal?fbclid=abc", "https://example.com/dal"],
  ])("%j gives %j", (text, link) => {
    expect(linkFromText(text)).toBe(link);
  });

  it.each(["", "dal", "not a link at all", "ftp://example.com/x"])(
    "finds no link in %j",
    (text) => {
      expect(linkFromText(text)).toBeNull();
    },
  );
});
