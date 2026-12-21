/**
 * Letters only: Arabic letters (+ tashkeel), Latin letters and spaces.
 * Deliberately NOT the whole U+0600–U+06FF block: it also contains Arabic-Indic digits (٠-٩)
 * and Arabic punctuation (، ؛ ؟ ٪), which must be rejected.
 */
export const LETTERS_ONLY_REGEX = /^[\u0621-\u063A\u0641-\u064A\u064B-\u0652\u0670a-zA-Z\s]+$/;

export function isValidLettersOnlyName(raw: string): boolean {
  const trimmed = raw.trim();
  return trimmed.length >= 2 && trimmed.length <= 60 && LETTERS_ONLY_REGEX.test(trimmed);
}

export function stripNonLetters(raw: string): string {
  return raw.replace(/[^\u0621-\u063A\u0641-\u064A\u064B-\u0652\u0670a-zA-Z\s]/g, '');
}
