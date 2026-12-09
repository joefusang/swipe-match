"use server";

// Server actions: these functions run on the server, but forms can call them directly.
// Supabase sets the session cookies here because server actions, unlike Server Components,
// are allowed to write cookies.

import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/auth/paths";
import { OTP_LENGTH, sendCodeSchema, verifyCodeSchema } from "@/lib/auth/schemas";
import { createClient } from "@/lib/supabase/server";

export type SignInState = {
  step: "email" | "code";
  email: string;
  error?: string;
  notice?: string;
};

/**
 * One action for the whole sign-in form. The button pressed sets `intent`:
 * "send" emails a code, "verify" checks it, "change-email" goes back to step one.
 */
export async function signIn(previous: SignInState, formData: FormData): Promise<SignInState> {
  switch (formData.get("intent")) {
    case "verify":
      return verifyCode(previous, formData);
    case "change-email":
      return { step: "email", email: previous.email };
    default:
      return sendCode(previous, formData);
  }
}

async function sendCode(previous: SignInState, formData: FormData): Promise<SignInState> {
  const parsed = sendCodeSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return {
      step: "email",
      email: String(formData.get("email") ?? ""),
      error: parsed.error.issues[0]?.message,
    };
  }
  const { email } = parsed.data;

  const supabase = await createClient();
  // shouldCreateUser: the first sign-in also creates the account, so there is no separate sign-up.
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });

  if (error) {
    // Logged without the email address, which is personal data.
    console.error("signInWithOtp failed", { code: error.code, status: error.status });
    return {
      step: previous.step,
      email,
      error:
        error.code === "over_email_send_rate_limit"
          ? "You've asked for a few codes in a row. Wait a minute, then try again."
          : "We couldn't send a code just now. Try again in a minute.",
    };
  }

  return {
    step: "code",
    email,
    notice: `We've emailed a ${OTP_LENGTH}-digit code to ${email}. It expires in one hour.`,
  };
}

async function verifyCode(previous: SignInState, formData: FormData): Promise<SignInState> {
  const parsed = verifyCodeSchema.safeParse({
    email: formData.get("email"),
    code: formData.get("code"),
  });
  if (!parsed.success) {
    return { step: "code", email: previous.email, error: parsed.error.issues[0]?.message };
  }
  const { email, code } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });

  if (error) {
    console.error("verifyOtp failed", { code: error.code, status: error.status });
    return {
      step: "code",
      email,
      error: "That code is wrong or has expired. Check the latest email, or send a new code.",
    };
  }

  // redirect() works by throwing, so it must stay outside any try/catch.
  redirect(safeNextPath(formData.get("next")));
}

export async function signOut() {
  const supabase = await createClient();
  // "local" signs out this device only. The default ("global") would also sign the user out
  // of the app on every other phone and browser.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
