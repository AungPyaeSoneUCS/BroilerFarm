import { z } from "zod";
import { toMyanmarDigits } from "./myanmar-numerals";

// Exact parity with src/main/java/.../util/PasswordPolicy.java.
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 15;

const VIOLATION = {
  REQUIRED: "စကားဝှက် ဖြည့်စွက်ပါ။",
  BAD_LENGTH: `စကားဝှက်သည် အက္ခရာ ${toMyanmarDigits(PASSWORD_MIN_LENGTH)} လုံးမှ ${toMyanmarDigits(PASSWORD_MAX_LENGTH)} လုံးအထိ ဖြစ်ရပါမည်။`,
  MISSING_UPPERCASE: "စကားဝှက်တွင် အင်္ဂလိပ်စာလုံးအကြီး (A-Z) အနည်းဆုံး တစ်လုံး ပါဝင်ရပါမည်။",
  MISSING_LOWERCASE: "စကားဝှက်တွင် အင်္ဂလိပ်စာလုံးအသေး (a-z) အနည်းဆုံး တစ်လုံး ပါဝင်ရပါမည်။",
  MISSING_DIGIT: "စကားဝှက်တွင် ဂဏန်း (0-9) အနည်းဆုံး တစ်လုံး ပါဝင်ရပါမည်။",
  MISSING_SPECIAL: "စကားဝှက်တွင် အထူးအက္ခရာ (!@#$%... စသည်) အနည်းဆုံး တစ်လုံး ပါဝင်ရပါမည်။",
} as const;

export function validatePassword(raw: string | null | undefined): string | null {
  if (!raw || raw.length === 0) return VIOLATION.REQUIRED;
  if (raw.length < PASSWORD_MIN_LENGTH || raw.length > PASSWORD_MAX_LENGTH) return VIOLATION.BAD_LENGTH;
  let hasUpper = false;
  let hasLower = false;
  let hasDigit = false;
  let hasSpecial = false;
  for (const c of raw) {
    if (c >= "A" && c <= "Z") hasUpper = true;
    else if (c >= "a" && c <= "z") hasLower = true;
    else if (c >= "0" && c <= "9") hasDigit = true;
    else hasSpecial = true;
  }
  if (!hasUpper) return VIOLATION.MISSING_UPPERCASE;
  if (!hasLower) return VIOLATION.MISSING_LOWERCASE;
  if (!hasDigit) return VIOLATION.MISSING_DIGIT;
  if (!hasSpecial) return VIOLATION.MISSING_SPECIAL;
  return null;
}

export const passwordSchema = z.string().superRefine((v, ctx) => {
  const violation = validatePassword(v);
  if (violation) ctx.addIssue({ code: z.ZodIssueCode.custom, message: violation });
});
