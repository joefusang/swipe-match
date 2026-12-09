import { z } from "zod";

/** Must match `otp_length` in supabase/config.jsonc and the hosted project's Auth settings. */
export const OTP_LENGTH = 6;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Enter a valid email address." }));

/**
 * The emailed code. Spaces are removed first because people often paste "123 456".
 */
export const otpCodeSchema = z
  .string()
  .transform((value) => value.replace(/\s+/g, ""))
  .pipe(
    z
      .string()
      .regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), { error: `Enter the ${OTP_LENGTH}-digit code.` }),
  );

export const sendCodeSchema = z.object({ email: emailSchema });

export const verifyCodeSchema = z.object({ email: emailSchema, code: otpCodeSchema });
