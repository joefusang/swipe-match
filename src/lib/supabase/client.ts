import { createBrowserClient } from "@supabase/ssr";
import { publicEnv } from "@/lib/env";

/**
 * Supabase client for Client Components (code that runs in the browser). It reads and writes the
 * auth cookies itself and returns the same instance on every call. Used from Phase 2 onwards for
 * realtime subscriptions; Phase 0 signs in through server actions instead.
 */
export function createClient() {
  return createBrowserClient(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
