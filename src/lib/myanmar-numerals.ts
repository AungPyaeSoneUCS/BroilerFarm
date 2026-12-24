// Parity with src/main/java/.../util/MyanmarNumberUtils.java and
// MyanmarNumeralModule / MyanmarDigitStringDeserializer / MyanmarNumberConverterFactory.
// Myanmar digits are normalized to ASCII on inbound API/query/form values and
// converted back only for presentation (UI / vouchers / PDFs).

export const MYANMAR_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
const MYANMAR_MONTHS = [
  "ဇန်နဝါရီ", "ဖေဖော်ဝါရီ", "မတ်", "ဧပြီ", "မေ", "ဇွန်",
  "ဇူလိုင်", "သြဂုတ်", "စက်တင်ဘာ", "အောက်တိုဘာ", "နိုဝင်ဘာ", "ဒီဇင်ဘာ",
];

export function toMyanmarDigits(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return "";
  return String(input).replace(/[0-9]/g, (d) => MYANMAR_DIGITS[Number(d)]);
}

export function containsMyanmarDigits(input: string | null | undefined): boolean {
  if (!input) return false;
  return /[၀-၉]/.test(input);
}

export function toLatinDigits(input: string | null | undefined): string | null {
  if (input === null || input === undefined) return null;
  return input.replace(/[၀-၉]/g, (d) => String(d.charCodeAt(0) - 0x1040));
}

export function normalizeNumericInput(input: string | null | undefined): string | null {
  if (input === null || input === undefined) return null;
  const normalized = toLatinDigits(input)!.trim().replace(/,/g, "");
  return normalized.length === 0 ? null : normalized;
}

function formatWith(mode: string, value: number | null | undefined): string {
  if (value === null || value === undefined) return toMyanmarDigits("0");
  return toMyanmarDigits(
    value.toLocaleString("en-US", {
      useGrouping: true,
      minimumFractionDigits: mode === "currency" ? 2 : 0,
      maximumFractionDigits: mode === "currency" ? 2 : mode === "decimal" ? 2 : 0,
    }),
  );
}

export function formatDecimal(value: number | null | undefined): string {
  return formatWith("decimal", value);
}

export function formatCurrencyMMK(value: number | null | undefined): string {
  return `${formatWith("currency", value ?? 0)} ကျပ်`;
}

export function formatCount(value: number | null | undefined): string {
  return formatWith("count", value ?? 0);
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  const day = toMyanmarDigits(d.getDate());
  const month = MYANMAR_MONTHS[d.getMonth()];
  const year = toMyanmarDigits(d.getFullYear());
  return `${year} ခုနှစ်၊ ${month}လ ${day} ရက်`;
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${formatDate(d)} ${toMyanmarDigits(`${hh}:${mm}`)} နာရီ`;
}
