import type { Metadata } from "next";
import Link from "next/link";
import { InstallHint } from "@/components/install-hint";
import { Button } from "@/components/ui/button";
import { requireOnboardedUser } from "@/lib/auth/require-user";

export const metadata: Metadata = { title: "Add to Home Screen" };

/** Onboarding step 2, shown only when the name was saved from a browser rather than the app. */
export default async function InstallStepPage() {
  const { profile } = await requireOnboardedUser();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          Nice to meet you, {profile.display_name}
        </h1>
        <p className="text-muted-foreground">
          One last thing: add the app to your Home Screen, so it opens full screen like any other
          app.
        </p>
      </div>
      <InstallHint />
      <Button asChild variant="outline" className="h-12 text-base">
        <Link href="/">Continue</Link>
      </Button>
    </main>
  );
}
