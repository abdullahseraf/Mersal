export const LETTERS_ONLY_REGEX = /^[\u0600-\u06FFa-zA-Z\s]+$/;

export function isValidLettersOnlyName(raw: string): boolean {
  const trimmed = raw.trim();
  return trimmed.length >= 2 && trimmed.length <= 60 && LETTERS_ONLY_REGEX.test(trimmed);
}

export function stripNonLetters(raw: string): string {
  return raw.replace(/[^\u0600-\u06FFa-zA-Z\s]/g, '');
}
