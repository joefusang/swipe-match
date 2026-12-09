"use server";

import { redirect } from "next/navigation";
import { SIGN_IN_PATH } from "@/lib/auth/paths";
import { completeOnboarding } from "@/lib/profiles/queries";
import { displayNameSchema } from "@/lib/profiles/schemas";
import { createClient } from "@/lib/supabase/server";

export type OnboardingState = {
  displayName: string;
  error?: string;
};

/** Saves the name from the onboarding form, then moves on to the install step or home. */
export async function saveName(
  _previous: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const submitted = String(formData.get("displayName") ?? "");
  const parsed = displayNameSchema.safeParse(submitted);
  if (!parsed.success) {
    return { displayName: submitted, error: parsed.error.issues[0]?.message };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect(SIGN_IN_PATH);

  const saved = await completeOnboarding(supabase, data.claims.sub, parsed.data);
  if (!saved) {
    return { displayName: parsed.data, error: "We couldn't save your name. Try again." };
  }

  // The form says whether it is running as the installed app (only the browser can tell).
  // If it is, there is nothing to install, so skip that step.
  redirect(formData.get("installed") === "true" ? "/" : "/onboarding/install");
}
