import Link from "next/link";
import { redirect } from "next/navigation";
import { InstallHint } from "@/components/install-hint";
import { Button } from "@/components/ui/button";
import { ONBOARDING_PATH } from "@/lib/auth/paths";
import { getProfile, isOnboarded } from "@/lib/profiles/queries";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./sign-in/actions";

export default async function Home() {
  const supabase = await createClient();
  // getClaims() verifies the signed token. Never trust getSession() on the server: it reads the
  // cookie without checking it, and cookies can be forged.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-12">
        <div className="flex flex-col gap-3">
          <h1 className="text-4xl font-semibold tracking-tight">Swipe Match</h1>
          <p className="text-lg text-muted-foreground">
            Swipe through recipes together. When you all like the same one, it&apos;s a match.
          </p>
        </div>
        {/* Install first, then sign in inside the installed app (it has its own cookies). */}
        <InstallHint />
        <Button asChild className="h-12 text-base">
          <Link href="/sign-in">Sign in</Link>
        </Button>
      </main>
    );
  }

  // New users choose a name before anything else. Private pages get this check from
  // requireOnboardedUser(); home does it here because it also has a signed-out version.
  const profile = await getProfile(supabase, claims.sub);
  if (!isOnboarded(profile)) redirect(ONBOARDING_PATH);

  // Placeholder home screen. Groups, sessions and lists arrive in later phases.
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Hi, {profile.display_name}</h1>
        <p className="text-muted-foreground">Signed in as {claims.email}</p>
      </div>
      <InstallHint />
      <Button asChild className="h-12 text-base">
        <Link href="/recipes">Recipes</Link>
      </Button>
      <form action={signOut}>
        <Button type="submit" variant="outline" className="h-12 w-full text-base">
          Sign out
        </Button>
      </form>
    </main>
  );
}
