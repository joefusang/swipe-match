import { describe, expect, it } from "vitest";
import { installPlatform, isStandalone, type InstallContext } from "@/lib/pwa/install";

const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1";
const IPAD_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15";
const ANDROID_UA =
  "Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";

function context(overrides: Partial<InstallContext>): InstallContext {
  return { displayModeStandalone: false, userAgent: IPHONE_UA, maxTouchPoints: 5, ...overrides };
}

describe("isStandalone", () => {
  it("is true when the display-mode media query matches", () => {
    expect(isStandalone(context({ displayModeStandalone: true }))).toBe(true);
  });

  it("is true when only Apple's navigator.standalone flag is set", () => {
    expect(isStandalone(context({ navigatorStandalone: true }))).toBe(true);
  });

  it("is false in a normal browser tab", () => {
    expect(isStandalone(context({ navigatorStandalone: false }))).toBe(false);
  });
});

describe("installPlatform", () => {
  it("reports installed when opened from the home screen", () => {
    expect(installPlatform(context({ displayModeStandalone: true }))).toBe("installed");
  });

  it("detects iPhone Safari", () => {
    expect(installPlatform(context({ userAgent: IPHONE_UA }))).toBe("ios");
  });

  it("detects an iPad, which reports itself as a Mac with a touch screen", () => {
    expect(installPlatform(context({ userAgent: IPAD_UA, maxTouchPoints: 5 }))).toBe("ios");
  });

  it("does not mistake a real Mac (no touch screen) for an iPad", () => {
    expect(installPlatform(context({ userAgent: IPAD_UA, maxTouchPoints: 0 }))).toBe("other");
  });

  it("gives other browsers generic instructions", () => {
    expect(installPlatform(context({ userAgent: ANDROID_UA }))).toBe("other");
  });
});
