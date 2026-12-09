"use client";

import { Share } from "lucide-react";
import { useInstallPlatform } from "@/hooks/use-install-platform";

/** "Add to Home Screen" instructions. Renders nothing once the app is installed. */
export function InstallHint() {
  const platform = useInstallPlatform();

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
