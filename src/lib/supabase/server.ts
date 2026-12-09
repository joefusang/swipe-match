import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicEnv } from "@/lib/env";

/**
 * Supabase client for Server Components, server actions and route handlers.
 *
 * Create a new one per request (it is cheap): it is bound to that request's cookies, which is
 * how Supabase knows who the user is and applies their Row Level Security policies.
 *
 * `server-only` makes the build fail if a Client Component ever imports this file.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Components are not allowed to set cookies, so this throws there. That is
            // safe to ignore: src/proxy.ts refreshes the session and writes the cookies before
            // any page renders. Server actions (sign in, sign out) can set cookies, so it works there.
          }
        },
      },
    },
  );
}
