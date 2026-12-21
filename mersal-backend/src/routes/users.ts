import { Router } from 'express';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import { z } from 'zod';
import { env } from '../config/env';
import { normalizePhone } from '../lib/phone';
import { imageDataUrl, lettersOnlyName } from '../lib/validation';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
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
  return createHmac('sha256', env.jwtSecret).update(`phone-change:${phone}:${code}`).digest();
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

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

const updateMeSchema = z
  .object({
    name: lettersOnlyName.optional(),
    avatarUrl: imageDataUrl.nullable().optional(),
  })
  .strict()
  .refine((v) => v.name !== undefined || v.avatarUrl !== undefined, 'يرجى تحديد حقل للتعديل');

router.patch('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const patch = updateMeSchema.parse(req.body);
    const user = await userRepository.updateProfile(req.user!.id, patch);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.post('/me/phone/send-otp', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { phone } = z.object({ phone: phoneField }).parse(req.body);
    if (phone === req.user!.phone) {
      throw new HttpError(400, 'هذا هو رقم هاتفك الحالي بالفعل');
    }
    const taken = await userRepository.findByPhone(phone);
    if (taken && taken.id !== req.user!.id) {
      throw new HttpError(409, 'رقم الهاتف مستخدم في حساب آخر');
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
    await sendSms(phone, `رمز تأكيد تغيير رقم الهاتف في مرسال: ${code}`);
    await otpRepository.upsert({
      phone,
      codeHash: hashOtp(phone, code).toString('hex'),
      expiresAt: now + OTP_TTL_MS,
      attempts: 0,
      lastSentAt: now,
      windowStart,
      sendCount: sendCount + 1,
    });

    res.json({ sent: true });
  } catch (err) {
    next(err);
  }
});

router.post('/me/phone/verify-otp', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { phone, code } = z
      .object({
        phone: phoneField,
        code: z.string().regex(/^\d{6}$/),
      })
      .parse(req.body);
    const invalid = new HttpError(400, 'رمز التحقق غير صحيح أو منتهي الصلاحية');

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

    const consumed = await otpRepository.consumeIfValid(phone, otp.codeHash, new Date());
    if (!consumed) throw invalid;

    const user = await userRepository.updatePhone(req.user!.id, phone);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.delete('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    await userRepository.deleteAccountWithAnonymization(req.user!.id, req.user!.phone);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;
