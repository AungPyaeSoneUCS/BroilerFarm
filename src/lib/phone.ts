import { z } from "zod";
import { toLatinDigits, toMyanmarDigits } from "./myanmar-numerals";

// Exact parity with src/main/java/.../util/PhoneNumbers.java.
export const PHONE_REQUIRED_PREFIX = "09";
export const PHONE_SHORT_LENGTH = 9;
export const PHONE_LONG_LENGTH = 11;
export const PHONE_MIN_FORBIDDEN_RUN = 6;

const VIOLATION = {
  REQUIRED: "ဖုန်းနံပါတ် ဖြည့်စွက်ပါ။",
  NOT_DIGITS: "ဖုန်းနံပါတ်တွင် ဂဏန်းများသာ ပါဝင်ရပါမည်။",
  BAD_PREFIX: "ဖုန်းနံပါတ်သည် ၀၉ ဖြင့် စတင်ရပါမည်။",
  BAD_LENGTH: `ဖုန်းနံပါတ်သည် ဂဏန်း ${toMyanmarDigits(PHONE_SHORT_LENGTH)} လုံး (သို့မဟုတ်) ${toMyanmarDigits(PHONE_LONG_LENGTH)} လုံး အတိအကျ ဖြစ်ရပါမည်။`,
  SEQUENTIAL: "ဖုန်းနံပါတ်တွင် ဆက်တိုက်ဂဏန်းစဉ် (ဥပမာ ၁၂၃၄၅၆ သို့မဟုတ် ၁၁၁၁၁၁) ပါဝင်၍ မရပါ။",
} as const;

export function normalizePhone(raw: string | null | undefined): string {
  if (!raw) return "";
  return toLatinDigits(raw)!.replace(/[ \-.()\u00a0\t]/g, "");
}

function hasForbiddenRun(digits: string, minRun: number): boolean {
  if (digits.length < minRun) return false;
  let runLength = 1;
  let runStep = Number.MIN_SAFE_INTEGER;
  for (let i = 1; i < digits.length; i++) {
    const step = Number(digits[i]) - Number(digits[i - 1]);
    if (step !== 0 && step !== 1 && step !== -1) {
      runStep = Number.MIN_SAFE_INTEGER;
      runLength = 1;
    } else if (step === runStep) {
      runLength++;
    } else {
      runStep = step;
      runLength = 2;
    }
    if (runLength >= minRun) return true;
  }
  return false;
}

export function validatePhone(raw: string | null | undefined): string | null {
  const value = normalizePhone(raw);
  if (value.length === 0) return VIOLATION.REQUIRED;
  if (!/^[0-9]+$/.test(value)) return VIOLATION.NOT_DIGITS;
  if (!value.startsWith(PHONE_REQUIRED_PREFIX)) return VIOLATION.BAD_PREFIX;
  if (value.length !== PHONE_SHORT_LENGTH && value.length !== PHONE_LONG_LENGTH) return VIOLATION.BAD_LENGTH;
  if (hasForbiddenRun(value.slice(PHONE_REQUIRED_PREFIX.length), PHONE_MIN_FORBIDDEN_RUN)) {
    return VIOLATION.SEQUENTIAL;
  }
  return null;
}

export const phoneSchema = z
  .string()
  .max(20)
  .superRefine((v, ctx) => {
    const violation = validatePhone(v);
    if (violation) ctx.addIssue({ code: z.ZodIssueCode.custom, message: violation });
  })
  .transform((v) => normalizePhone(v));
