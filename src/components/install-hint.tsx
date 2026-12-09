"use client";

import { Share } from "lucide-react";
import { useSyncExternalStore } from "react";
import { installPlatform, readInstallContext, type InstallPlatform } from "@/lib/pwa/install";

// Whether the app is installed is only knowable in the browser. useSyncExternalStore lets the
// server render nothing (getServerSnapshot returns null) and the browser fill in the real
// answer, without a hydration mismatch and without a setState-in-useEffect.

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

/** "Add to Home Screen" instructions. Renders nothing once the app is installed. */
export function InstallHint() {
  const platform = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (platform === null || platform === "installed") return null;

  return (
    <section
      aria-labelledby="install-hint-title"
      className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground"
    >
      <h2 id="install-hint-title" className="font-medium">
        Add Swipe Match to your Home Screen
      </h2>
      {platform === "ios" ? (
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
          <li>
            In Safari, tap Share <Share aria-hidden className="inline size-4 align-text-bottom" />{" "}
            (on newer iPhones it&apos;s inside the ••• menu).
          </li>
          <li>
            Tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.
          </li>
          <li>Open Swipe Match from your Home Screen.</li>
        </ol>
      ) : (
        <p className="text-sm">
          Open your browser&apos;s menu and choose <strong>Install app</strong> or{" "}
          <strong>Add to Home screen</strong>, then open Swipe Match from there.
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        The installed app keeps its own sign-in, separate from the browser, so sign in after
        installing.
      </p>
    </section>
  );
}
