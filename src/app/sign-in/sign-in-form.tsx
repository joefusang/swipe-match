"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn, type SignInState } from "./actions";

const initialState: SignInState = { step: "email", email: "" };

export function SignInForm({ next }: { next: string }) {
  // useActionState keeps the state the server action returns (which step, any error) and
  // gives `pending` while the action runs, so the buttons can show progress.
  const [state, formAction, pending] = useActionState(signIn, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />

      {state.step === "email" ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            // These attributes stop iOS capitalising or "correcting" the address and bring up
            // the email keyboard. Inputs stay at 16px or more so Safari does not zoom in on focus.
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            defaultValue={state.email}
            aria-invalid={Boolean(state.error)}
            aria-describedby={state.error ? "sign-in-error" : undefined}
            className="h-12 text-base md:text-base"
          />
        </div>
      ) : (
        <>
          <input type="hidden" name="email" value={state.email} />
          {state.notice ? <p className="text-muted-foreground">{state.notice}</p> : null}
          <div className="flex flex-col gap-2">
            <Label htmlFor="code">Code</Label>
            <Input
              id="code"
              name="code"
              type="text"
              // one-time-code lets iOS offer the code from Mail above the keyboard.
              autoComplete="one-time-code"
              inputMode="numeric"
              autoFocus
              required
              aria-invalid={Boolean(state.error)}
              aria-describedby={state.error ? "sign-in-error" : undefined}
              className="h-12 text-center font-mono text-2xl tracking-[0.4em] md:text-2xl"
            />
          </div>
        </>
      )}

      {state.error ? (
        <p id="sign-in-error" role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      {/* The first submit button is the one the Return key presses, so the main action comes first. */}
      {state.step === "email" ? (
        <Button
          type="submit"
          name="intent"
          value="send"
          disabled={pending}
          className="h-12 text-base"
        >
          {pending ? "Sending…" : "Send code"}
        </Button>
      ) : (
        <>
          <Button
            type="submit"
            name="intent"
            value="verify"
            disabled={pending}
            className="h-12 text-base"
          >
            {pending ? "Checking…" : "Sign in"}
          </Button>
          <div className="flex justify-between gap-2">
            <Button
              type="submit"
              name="intent"
              value="send"
              variant="ghost"
              formNoValidate
              disabled={pending}
            >
              Send a new code
            </Button>
            <Button
              type="submit"
              name="intent"
              value="change-email"
              variant="ghost"
              formNoValidate
              disabled={pending}
            >
              Use a different email
            </Button>
          </div>
        </>
      )}
    </form>
  );
}
