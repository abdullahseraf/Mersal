import { z } from 'zod';

/**
 * Allows Arabic letters (+ tashkeel), Latin letters and spaces only — no digits or symbols.
 * Not the whole U+0600–U+06FF block: it also holds Arabic-Indic digits (٠-٩) and Arabic punctuation.
 */
export const LETTERS_ONLY_REGEX = /^[\u0621-\u063A\u0641-\u064A\u064B-\u0652\u0670a-zA-Z\s]+$/;

export const lettersOnlyName = z
  .string()
  .trim()
  .min(2, 'الاسم يجب أن يكون حرفين على الأقل')
  .max(60, 'الاسم طويل جداً')
  .refine((v) => LETTERS_ONLY_REGEX.test(v), 'يُسمح بإدخال الأحرف فقط بدون أرقام أو رموز');

export const imageDataUrl = z
  .string()
  .trim()
  .max(450_000, 'حجم الصورة كبير جداً')
  .refine(
    (v) => v.startsWith('data:image/') || v.startsWith('https://'),
    'صيغة رابط الصورة غير صالحة'
  );
