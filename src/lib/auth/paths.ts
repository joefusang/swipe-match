/** Where people land when they need to sign in. */
export const SIGN_IN_PATH = "/sign-in";

/** Where signed-in people go until they have set their name (profiles.onboarded_at is null). */
export const ONBOARDING_PATH = "/onboarding";

/**
 * Routes anyone can open without signing in. Everything else is private by default, so a new
 * page is protected unless it is deliberately added here.
 *
 * "/" is public because it shows a landing page when signed out and the home screen when signed in.
 */
const PUBLIC_PATHS = new Set(["/", SIGN_IN_PATH]);

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.has(pathname);
}

/**
 * Returns `value` if it is a safe place to send someone after signing in, otherwise "/".
 *
 * Only same-site paths are allowed. Without this check a link like
 * /sign-in?next=https://evil.example would bounce a freshly signed-in user to another site
 * (an "open redirect"). "//evil.example" and "/\evil.example" are rejected because browsers
 * treat both as links to another host.
 */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string") return "/";
  if (!value.startsWith("/")) return "/";
  if (value.startsWith("//") || value.startsWith("/\\")) return "/";
  if (value.startsWith(SIGN_IN_PATH)) return "/";
  return value;
}
