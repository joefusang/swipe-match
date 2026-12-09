import "server-only";
import { redirect } from "next/navigation";
import { ONBOARDING_PATH, SIGN_IN_PATH } from "@/lib/auth/paths";
import { getProfile, isOnboarded } from "@/lib/profiles/queries";
import { createClient } from "@/lib/supabase/server";

/**
 * The first line of every private page: returns the signed-in user, or redirects.
 *
 * - Signed out: to /sign-in. src/proxy.ts usually catches this first, but the proxy is a fast
 *   first pass, not the security boundary, so pages check again.
 * - Signed in but no name yet: to /onboarding.
 *
 * Returns the Supabase client too, so the page can query as this user (Row Level Security
 * applies to everything it reads).
 */
export async function requireOnboardedUser() {
  const supabase = await createClient();
  // getClaims() verifies the signed token. Never trust getSession() on the server: it reads the
  // cookie without checking it, and cookies can be forged.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect(SIGN_IN_PATH);

  const profile = await getProfile(supabase, claims.sub);
  if (!isOnboarded(profile)) redirect(ONBOARDING_PATH);

  return { supabase, userId: claims.sub, email: claims.email, profile };
}
