import { Router } from 'express';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import { z } from 'zod';
import { env } from '../config/env';
import { db } from '../db/store';
import { newId } from '../lib/ids';
import { normalizePhone } from '../lib/phone';
import { signToken } from '../middleware/auth';
import { HttpError } from '../middleware/error';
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

const sendSchema = z.object({ phone: phoneField });

router.post('/send-otp', async (req, res, next) => {
  try {
    const { phone } = sendSchema.parse(req.body);
    const data = db.read();
    const now = Date.now();

    const prev = data.otps.find((o) => o.phone === phone);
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

    data.otps = data.otps.filter((o) => o.phone !== phone);
    data.otps.push({
      phone,
      codeHash: hashOtp(phone, code).toString('hex'),
      expiresAt: now + OTP_TTL_MS,
      attempts: 0,
      lastSentAt: now,
      windowStart,
      sendCount: sendCount + 1,
    });
    db.save();

    // Identical response whether or not the number is registered (no account enumeration).
    res.json({ sent: true });
  } catch (err) {
    next(err);
  }
});

const verifySchema = z.object({
  phone: phoneField,
  code: z.string().regex(/^\d{6}$/),
  // Only used when this verification creates a new account.
  name: z.string().trim().min(2).max(60).optional(),
});

router.post('/verify-otp', (req, res, next) => {
  try {
    const { phone, code, name } = verifySchema.parse(req.body);
    const data = db.read();
    const invalid = new HttpError(400, 'رمز التحقق غير صحيح أو منتهي الصلاحية');

    const otp = data.otps.find((o) => o.phone === phone);
    if (!otp || otp.expiresAt < Date.now()) throw invalid;

    if (otp.attempts >= MAX_VERIFY_ATTEMPTS) {
      data.otps = data.otps.filter((o) => o !== otp);
      db.save();
      throw new HttpError(429, 'تجاوزت عدد المحاولات، اطلب رمزاً جديداً');
    }

    const expected = Buffer.from(otp.codeHash, 'hex');
    if (!timingSafeEqual(expected, hashOtp(phone, code))) {
      otp.attempts += 1;
      db.save();
      throw invalid;
    }

    data.otps = data.otps.filter((o) => o !== otp);
    let user = data.users.find((u) => u.phone === phone);
    if (!user) {
      user = {
        id: newId('u'),
        name: name ?? 'مستخدم مرسال',
        phone,
        role: 'customer',
        createdAt: new Date().toISOString(),
      };
      data.users.push(user);
    }
    db.save();

    res.json({ token: signToken(user.id), user });
  } catch (err) {
    next(err);
  }
});

// NOTE: POST /register and PATCH /role were removed on purpose.
// - Accounts are created only after OTP verification (verify-otp).
// - A user becomes a courier only through POST /couriers/me/register + admin approval.

export default router;
