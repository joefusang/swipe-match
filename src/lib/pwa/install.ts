/**
 * Facts about the current browser that decide whether to show "Add to Home Screen" help.
 * Passed in rather than read from `window` directly, so the logic can be unit tested in Node.
 */
export type InstallContext = {
  /** `matchMedia("(display-mode: standalone)").matches`: the standard check. */
  displayModeStandalone: boolean;
  /** `navigator.standalone`: Apple's older, iOS-only flag. */
  navigatorStandalone?: boolean;
  userAgent: string;
  maxTouchPoints: number;
};

/** "installed": opened from the home screen. Otherwise, which instructions to show. */
export type InstallPlatform = "installed" | "ios" | "other";

export function isStandalone(context: InstallContext): boolean {
  return context.displayModeStandalone || context.navigatorStandalone === true;
}

export function installPlatform(context: InstallContext): InstallPlatform {
  if (isStandalone(context)) return "installed";

  // iPadOS reports itself as a Mac, so a "Mac" with a touch screen is really an iPad.
  const isIos =
    /iPhone|iPad|iPod/.test(context.userAgent) ||
    (/Macintosh/.test(context.userAgent) && context.maxTouchPoints > 1);

  return isIos ? "ios" : "other";
}

/** Browser-only: reads the real values. Call from client code after the page has loaded. */
export function readInstallContext(): InstallContext {
  return {
    displayModeStandalone: window.matchMedia("(display-mode: standalone)").matches,
    navigatorStandalone: (navigator as Navigator & { standalone?: boolean }).standalone,
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
  };
}
