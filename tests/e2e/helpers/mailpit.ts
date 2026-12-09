// The local Supabase stack sends every email to Mailpit, a fake inbox with an HTTP API.
// Tests read sign-in codes from it instead of a real mailbox.

const MAILPIT_URL = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

type MailpitSearch = { messages?: { ID: string }[] };
type MailpitMessage = { Text?: string; HTML?: string };

/** A fresh address per test, so parallel tests never read each other's codes. */
export function uniqueEmail(): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `e2e-${Date.now()}-${random}@example.com`;
}

/** Waits for the newest email sent to `email` and returns the 6-digit code in it. */
export async function getSignInCode(email: string, timeoutMs = 10_000): Promise<string> {
  const deadline = Date.now() + timeoutMs;
  const query = encodeURIComponent(`to:"${email}"`);

  while (Date.now() < deadline) {
    const search = (await (
      await fetch(`${MAILPIT_URL}/api/v1/search?query=${query}&limit=1`)
    ).json()) as MailpitSearch;
    const id = search.messages?.[0]?.ID;

    if (id) {
      const message = (await (
        await fetch(`${MAILPIT_URL}/api/v1/message/${id}`)
      ).json()) as MailpitMessage;
      const code = /\b(\d{6})\b/.exec(message.Text ?? message.HTML ?? "")?.[1];
      if (code) return code;
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`No sign-in code arrived for ${email} within ${timeoutMs}ms`);
}
