/**
 * Finds the recipe link in whatever was pasted. Sharing from an app often adds text around it
 * ("Look at this! https://..."), and people sometimes leave off the https://.
 *
 * Returns the link tidied for saving, or null if there isn't one. Safe to use in the browser.
 */
export function linkFromText(text: string): string | null {
  const trimmed = text.trim();
  let candidate =
    /https?:\/\/[^\s<>"']+/i.exec(trimmed)?.[0] ??
    (/^[a-z\d-]+(\.[a-z\d-]+)+(\/\S*)?$/i.test(trimmed) ? `https://${trimmed}` : null);
  if (!candidate) return null;
  // Punctuation that ended the sentence the link was in.
  candidate = candidate.replace(/[),.;:!?]+$/, "");
  try {
    return tidyLink(new URL(candidate));
  } catch {
    return null;
  }
}

/** Query parameters that only track where a click came from. */
const TRACKING_PARAMETER = /^(utm_.*|fbclid|gclid|dclid|msclkid|mc_cid|mc_eid|igshid)$/i;

/**
 * The same recipe shared twice often differs only in tracking parameters or a #fragment.
 * Removing them means "already saved" spots it, and the saved link is the clean one.
 */
export function tidyLink(url: URL): string {
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAMETER.test(key)) url.searchParams.delete(key);
  }
  return url.href;
}
