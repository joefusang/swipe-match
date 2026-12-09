import type { Metadata } from "next";
import { safeNextPath } from "@/lib/auth/paths";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const { next } = await searchParams;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
        <p className="text-muted-foreground">
          We&apos;ll email you a 6-digit code. No password needed.
        </p>
      </div>
      <SignInForm next={safeNextPath(next)} />
    </main>
  );
}
