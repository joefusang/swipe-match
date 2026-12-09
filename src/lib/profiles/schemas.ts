import { z } from "zod";

/** Must match the profiles_display_name_length check in the profiles migration. */
export const DISPLAY_NAME_MAX_LENGTH = 40;

/**
 * The name other people see. Tidied before it is checked: spaces at either end are removed and
 * runs of spaces inside become one, so "  Joe   F " is saved as "Joe F". The database refuses
 * untrimmed names, so this tidying is required, not cosmetic.
 *
 * Length is counted the way Postgres counts it. JavaScript's `.length` counts an emoji such as
 * 🍕 as 2, Postgres as 1. `Array.from` splits a string the Postgres way, so both sides agree.
 */
export const displayNameSchema = z
  .string()
  .transform((value) => value.replace(/\s+/g, " ").trim())
  .pipe(
    z
      .string()
      .min(1, { error: "Enter your name." })
      .refine((value) => Array.from(value).length <= DISPLAY_NAME_MAX_LENGTH, {
        error: `Keep it to ${DISPLAY_NAME_MAX_LENGTH} characters or fewer.`,
      }),
  );
