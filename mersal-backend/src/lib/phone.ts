/**
 * Normalizes a Syrian mobile number to E.164 (+9639XXXXXXXX).
 * Accepts: 0944123456, 944123456, +963944123456, 00963944123456, "+963 0944 123 456".
 * Returns null for anything that is not a valid Syrian mobile number.
 */
const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function normalizePhone(raw: string): string | null {
  const converted = raw.replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC_DIGITS.indexOf(d)));
  if (!/^[+\d\s\-()]+$/.test(converted.trim())) return null;
  let digits = converted.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('963')) digits = digits.slice(3);
  if (digits.startsWith('0')) digits = digits.slice(1);
  return /^9\d{8}$/.test(digits) ? `+963${digits}` : null;
}
