"use client";

import { useSyncExternalStore } from "react";
import { installPlatform, readInstallContext, type InstallPlatform } from "@/lib/pwa/install";

// Whether the app is installed is only knowable in the browser. useSyncExternalStore lets the
// server render with null (getServerSnapshot) and the browser fill in the real answer, without a
// hydration mismatch and without a setState-in-useEffect.

const STANDALONE_QUERY = "(display-mode: standalone)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(STANDALONE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getSnapshot(): InstallPlatform | null {
  return installPlatform(readInstallContext());
}

function getServerSnapshot(): InstallPlatform | null {
  return null;
}

/** "installed", "ios" or "other" in the browser; null during server rendering. */
export function useInstallPlatform(): InstallPlatform | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
