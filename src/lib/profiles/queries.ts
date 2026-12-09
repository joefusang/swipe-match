import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

// Reads and writes for public.profiles. They take a Supabase client rather than creating one, so
// the same code works from server actions, Server Components or (later) a native app. Row Level
// Security limits every query to the signed-in user's own row; the `.eq("id", ...)` filters say
// which row we mean and let Postgres use the primary key.

type Client = SupabaseClient<Database>;

export type Profile = Pick<
  Database["public"]["Tables"]["profiles"]["Row"],
  "display_name" | "onboarded_at"
>;

/**
 * The user's profile, or null if there is none. The signup trigger always creates one, so null
 * only happens for an account made before the profiles migration ran.
 */
export async function getProfile(supabase: Client, userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("display_name, onboarded_at")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw new Error(`Could not load profile: ${error.code} ${error.message}`);
  return data;
}

/**
 * True once the user has chosen a name. Written as a type guard (`profile is ...`), so after
 * `if (!isOnboarded(profile)) redirect(...)` TypeScript knows the profile exists.
 */
export function isOnboarded(
  profile: Profile | null,
): profile is Profile & { onboarded_at: string } {
  return profile?.onboarded_at != null;
}

/**
 * Saves the user's chosen name and marks onboarding as done. `displayName` must already have
 * passed displayNameSchema. Returns false if nothing was saved.
 */
export async function completeOnboarding(
  supabase: Client,
  userId: string,
  displayName: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("profiles")
    .update({ display_name: displayName, onboarded_at: new Date().toISOString() })
    .eq("id", userId)
    // Ask for the updated row back. An update that matches no rows is not an error in
    // Postgres, so this is how we notice a missing profile.
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("completeOnboarding failed", { code: error.code });
    return false;
  }
  return data !== null;
}
