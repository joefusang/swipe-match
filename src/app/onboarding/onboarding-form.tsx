"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useInstallPlatform } from "@/hooks/use-install-platform";
import { saveName, type OnboardingState } from "./actions";

const initialState: OnboardingState = { displayName: "" };

export function OnboardingForm() {
  const [state, formAction, pending] = useActionState(saveName, initialState);
  const platform = useInstallPlatform();

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="installed" value={platform === "installed" ? "true" : "false"} />

      <div className="flex flex-col gap-2">
        <Label htmlFor="displayName">Your name</Label>
        <Input
          id="displayName"
          name="displayName"
          type="text"
          // given-name lets iOS suggest the first name from your contact card.
          autoComplete="given-name"
          autoCapitalize="words"
          autoFocus
          required
          defaultValue={state.displayName}
          aria-invalid={Boolean(state.error)}
          aria-describedby={state.error ? "onboarding-error" : undefined}
          className="h-12 text-base md:text-base"
        />
      </div>

      {state.error ? (
        <p id="onboarding-error" role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" disabled={pending} className="h-12 text-base">
        {pending ? "Saving…" : "Continue"}
      </Button>
    </form>
  );
}
