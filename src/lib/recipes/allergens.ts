// Someone in the group has a peanut allergy. The seed recipes contain no peanuts (a test checks
// supabase/seed.sql), and any recipe someone adds that mentions them gets a visible warning.
//
// Word boundaries (\b) stop false alarms: "nutmeg", "butternut squash" and "coconut" are fine.
const PEANUT_WORDS = /\b(peanuts?|groundnuts?|satay|monkey ?nuts?|arachis)\b/i;

/** True if the text mentions peanuts in any of their common names. */
export function mentionsPeanuts(text: string): boolean {
  return PEANUT_WORDS.test(text);
}
