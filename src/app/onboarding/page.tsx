import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SIGN_IN_PATH } from "@/lib/auth/paths";
import { getProfile, isOnboarded } from "@/lib/profiles/queries";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../sign-in/actions";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "Welcome" };

export default async function OnboardingPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  // src/proxy.ts already sends signed-out visitors to sign in. Pages check again anyway, because
  // the proxy is a fast first pass, not the security boundary.
  if (!claims) redirect(SIGN_IN_PATH);

  // Onboarding happens once. Anyone who has finished it goes home.
  if (isOnboarded(await getProfile(supabase, claims.sub))) redirect("/");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">What should we call you?</h1>
        <p className="text-muted-foreground">This is the name the others in your group will see.</p>
      </div>
      <OnboardingForm />

      {/* A way out if they signed in with the wrong email: home would only send them back here. */}
      <form
        action={signOut}
        className="flex items-center justify-between gap-2 text-sm text-muted-foreground"
      >
        <span className="truncate">Signed in as {claims.email}</span>
        <Button type="submit" variant="ghost" size="sm">
          Sign out
        </Button>
      </form>
    </main>
  );
}
