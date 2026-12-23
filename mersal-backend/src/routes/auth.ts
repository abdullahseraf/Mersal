import { Router } from 'express';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import { z } from 'zod';
import { env } from '../config/env';
import { normalizePhone } from '../lib/phone';
import { imageDataUrl, lettersOnlyName } from '../lib/validation';
import { signToken } from '../middleware/auth';
import { HttpError } from '../middleware/error';
import { otpRepository } from '../repositories/otpRepository';
import { userRepository } from '../repositories/userRepository';
import { sendSms } from '../services/sms';

const router = Router();

const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const SEND_WINDOW_MS = 60 * 60 * 1000;
const MAX_SENDS_PER_WINDOW = 5;
const MAX_VERIFY_ATTEMPTS = 5;

function hashOtp(phone: string, code: string): Buffer {
  return createHmac('sha256', env.jwtSecret).update(`${phone}:${code}`).digest();
}

const phoneField = z
  .string()
  .max(24)
  .transform((raw, ctx) => {
    const normalized = normalizePhone(raw);
    if (!normalized) {
      ctx.addIssue({ code: 'custom', message: 'رقم هاتف سوري غير صالح' });
      return z.NEVER;
    }
    return normalized;
  });

const sendSchema = z.object({
  phone: phoneField,
  mode: z.enum(['login', 'register', 'auto']).default('auto'),
});

router.post('/send-otp', async (req, res, next) => {
  try {
    const { phone, mode } = sendSchema.parse(req.body);
    if (mode === 'login') {
      const existing = await userRepository.findByPhone(phone);
      if (!existing) {
        throw new HttpError(404, 'رقم الهاتف غير مسجل، يرجى إنشاء حساب جديد');
      }
    } else if (mode === 'register') {
      const existing = await userRepository.findByPhone(phone);
      if (existing) {
        throw new HttpError(409, 'رقم الهاتف مسجل مسبقاً، يرجى تسجيل الدخول');
      }
    }
    const now = Date.now();

    const prev = await otpRepository.findByPhone(phone);
    let windowStart = now;
    let sendCount = 0;
    if (prev) {
      if (now - prev.lastSentAt < RESEND_COOLDOWN_MS) {
        throw new HttpError(429, 'انتظر دقيقة قبل طلب رمز جديد');
      }
      if (now - prev.windowStart < SEND_WINDOW_MS) {
        windowStart = prev.windowStart;
        sendCount = prev.sendCount;
        if (sendCount >= MAX_SENDS_PER_WINDOW) {
          throw new HttpError(429, 'تجاوزت الحد المسموح من الرموز، حاول لاحقاً');
        }
      }
    }

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await sendSms(phone, `رمز التحقق الخاص بك في مرسال: ${code}`);

    await otpRepository.upsert({
      phone,
      codeHash: hashOtp(phone, code).toString('hex'),
      expiresAt: now + OTP_TTL_MS,
      attempts: 0,
      lastSentAt: now,
      windowStart,
      sendCount: sendCount + 1,
    });

    // Returns { sent: true } after rate-limit checks pass (404/409 above handle explicit login/register mode).
    res.json({ sent: true });
  } catch (err) {
    next(err);
  }
});

const verifySchema = z.object({
  phone: phoneField,
  code: z.string().regex(/^\d{6}$/),
  mode: z.enum(['login', 'register', 'auto']).default('auto'),
  // Only used when this verification creates a new account.
  name: lettersOnlyName.optional(),
  avatarUrl: imageDataUrl.optional(),
});

router.post('/verify-otp', async (req, res, next) => {
  try {
    const { phone, code, mode, name, avatarUrl } = verifySchema.parse(req.body);
    const invalid = new HttpError(400, 'رمز التحقق غير صحيح أو منتهي الصلاحية');

    const existingUser = await userRepository.findByPhone(phone);
    if (mode === 'login' && !existingUser) {
      throw new HttpError(404, 'رقم الهاتف غير مسجل، يرجى إنشاء حساب جديد');
    }
    if (mode === 'register' && !existingUser && !name) {
      throw new HttpError(400, 'يرجى إدخال الاسم الكامل بالأحرف فقط');
    }

    const otp = await otpRepository.findByPhone(phone);
    if (!otp || otp.expiresAt < Date.now()) throw invalid;

    if (otp.attempts >= MAX_VERIFY_ATTEMPTS) {
      await otpRepository.deleteByPhone(phone);
      throw new HttpError(429, 'تجاوزت عدد المحاولات، اطلب رمزاً جديداً');
    }

    const expected = Buffer.from(otp.codeHash, 'hex');
    const actualHash = hashOtp(phone, code);
    if (!timingSafeEqual(expected, actualHash)) {
      await otpRepository.incrementAttempts(phone);
      throw invalid;
    }

    // Atomically consume the OTP so concurrent verify requests cannot reuse it.
    const consumed = await otpRepository.consumeIfValid(phone, otp.codeHash, new Date());
    if (!consumed) throw invalid;

    const user = await userRepository.findOrCreateByPhone(phone, name, avatarUrl);
    res.json({ token: signToken(user.id), user });
  } catch (err) {
    next(err);
  }
});

// NOTE: POST /register and PATCH /role were removed on purpose.
// - Accounts are created only after OTP verification (verify-otp).
// - A user becomes a courier only through POST /couriers/me/register + admin approval.

export default router;
