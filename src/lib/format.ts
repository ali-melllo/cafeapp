import { t as tr } from "@/lib/i18n";
// Iranian Toman formatting — numbers stay LTR-isolated inside RTL/Persian text.
export function toman(amount: number) {
  const n = Math.round(amount).toLocaleString("en-US");
  return `${n} ${tr("تومان")}`;
}

// Accepts 09xxxxxxxxx or +989xxxxxxxxx and normalizes to E.164 (+98...) for Supabase phone auth.
export function normalizeIranPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (/^09\d{9}$/.test(digits)) return `+98${digits.slice(1)}`;
  if (/^989\d{9}$/.test(digits)) return `+${digits}`;
  if (/^9\d{9}$/.test(digits)) return `+98${digits}`;
  return null;
}

export function isValidIranPhone(input: string) {
  return normalizeIranPhone(input) !== null;
}
