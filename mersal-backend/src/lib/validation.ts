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

const ALLOWED_IMAGE_DATA_URL_REGEX = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/;

function hasValidImageMagicBytes(mimeSubtype: string, base64Data: string): boolean {
  try {
    const head = Buffer.from(base64Data.slice(0, 32), 'base64');
    if (mimeSubtype === 'jpeg' || mimeSubtype === 'jpg') {
      return head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    }
    if (mimeSubtype === 'png') {
      return (
        head.length >= 8 &&
        head[0] === 0x89 &&
        head[1] === 0x50 &&
        head[2] === 0x4e &&
        head[3] === 0x47 &&
        head[4] === 0x0d &&
        head[5] === 0x0a &&
        head[6] === 0x1a &&
        head[7] === 0x0a
      );
    }
    if (mimeSubtype === 'webp') {
      return (
        head.length >= 12 &&
        head.subarray(0, 4).toString('ascii') === 'RIFF' &&
        head.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    }
    return false;
  } catch {
    return false;
  }
}

function isSafeHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export const imageDataUrl = z
  .string()
  .trim()
  .max(450_000, 'حجم الصورة كبير جداً')
  .refine((v) => {
    const match = ALLOWED_IMAGE_DATA_URL_REGEX.exec(v);
    if (match) {
      return hasValidImageMagicBytes(match[1], match[2]);
    }
    return isSafeHttpsUrl(v);
  }, 'صيغة الصورة غير صالحة (المسموح: JPEG أو PNG أو WebP أو رابط HTTPS صالح)');
