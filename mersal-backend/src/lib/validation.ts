import { z } from 'zod';

/**
 * Allows Arabic letters, Latin letters, and single spaces only — no digits or symbols.
 */
export const LETTERS_ONLY_REGEX = /^[\u0600-\u06FFa-zA-Z\s]+$/;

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
