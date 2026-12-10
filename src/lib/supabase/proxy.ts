import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isPublicPath, SIGN_IN_PATH } from "@/lib/auth/paths";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Runs before every page request (called from src/proxy.ts). Two jobs:
 *
 * 1. Keep the session fresh. Supabase access tokens expire after an hour. Server Components
 *    cannot write cookies, so this is the one place where an expired token is swapped for a new
 *    one and the new cookies are sent back to the browser.
 * 2. Send signed-out visitors on private pages to /sign-in, and signed-in visitors away from it.
 *
 * This is a fast, optimistic check for redirects only. Pages still verify the user themselves,
 * and Row Level Security in Postgres is the real gatekeeper for data.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          // Put the new cookies on the incoming request, so pages rendered for this same request
          // see the refreshed session...
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          // ...then rebuild the response from that request and add the cookies to it, so the
          // browser stores them for next time.
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          // Cache-Control: private, no-store (and friends). A response carrying one person's
          // session cookie must never be cached by a CDN and served to someone else.
          for (const [key, value] of Object.entries(headers)) {
            response.headers.set(key, value);
          }
        },
      },
    },
  );

  // Nothing may run between creating the client and this call. getClaims() is what verifies the
  // token and refreshes it if it has expired; code that ran first would see stale auth state.
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims);
  const { pathname, search } = request.nextUrl;

  if (!isSignedIn && pathname.startsWith("/api/")) {
    // Code calling an API wants an answer it can read, not a redirect to the sign-in page.
    return copySession(
      response,
      NextResponse.json(
        { status: "error", code: "unauthenticated", message: "Sign in again, then try once more." },
        { status: 401 },
      ),
    );
  }
  if (!isSignedIn && !isPublicPath(pathname)) {
    // Remember where they were going so sign-in can send them back there.
    return redirectKeepingSession(request, response, SIGN_IN_PATH, { next: pathname + search });
  }

  if (isSignedIn && pathname === SIGN_IN_PATH) {
    return redirectKeepingSession(request, response, "/");
  }

  return response;
}

/**
 * A redirect is a brand-new response, so it would lose any refreshed cookies (signing the user
 * out on their next request) and the no-cache headers. Copy both across from `from`.
 */
function redirectKeepingSession(
  request: NextRequest,
  from: NextResponse,
  pathname: string,
  params: Record<string, string> = {},
) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = new URLSearchParams(params).toString();

  return copySession(from, NextResponse.redirect(url));
}

/**
 * A redirect or an error is a brand-new response, so copy across the refreshed cookies and the
 * no-cache headers from `from`.
 */
function copySession(from: NextResponse, to: NextResponse) {
  for (const cookie of from.cookies.getAll()) {
    to.cookies.set(cookie);
  }
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header);
    if (value) to.headers.set(header, value);
  }
  return to;
}
