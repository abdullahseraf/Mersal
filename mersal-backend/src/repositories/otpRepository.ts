import { prisma } from '../db/prisma';
import { OtpRecord } from '../types';
import { toOtpRecord } from './mappers';

export const otpRepository = {
  async findByPhone(phone: string): Promise<OtpRecord | null> {
    const row = await prisma.otpCode.findUnique({ where: { phone } });
    return row ? toOtpRecord(row) : null;
  },

  async upsert(data: OtpRecord): Promise<OtpRecord> {
    const row = await prisma.otpCode.upsert({
      where: { phone: data.phone },
      create: {
        phone: data.phone,
        codeHash: data.codeHash,
        expiresAt: new Date(data.expiresAt),
        attempts: data.attempts,
        lastSentAt: new Date(data.lastSentAt),
        windowStart: new Date(data.windowStart),
        sendCount: data.sendCount,
      },
      update: {
        codeHash: data.codeHash,
        expiresAt: new Date(data.expiresAt),
        attempts: data.attempts,
        lastSentAt: new Date(data.lastSentAt),
        windowStart: new Date(data.windowStart),
        sendCount: data.sendCount,
      },
    });
    return toOtpRecord(row);
  },

  async incrementAttempts(phone: string): Promise<void> {
    await prisma.otpCode.updateMany({
      where: { phone },
      data: { attempts: { increment: 1 } },
    });
  },

  async deleteByPhone(phone: string): Promise<void> {
    await prisma.otpCode.deleteMany({ where: { phone } });
  },

  /**
   * Atomically reserves an OTP send slot before calling the SMS provider,
   * preventing concurrent requests from bypassing cooldown or hourly limits.
   */
  async reserveOtp(params: {
    phone: string;
    codeHash: string;
    now: number;
    ttlMs: number;
    cooldownMs: number;
    windowMs: number;
    maxSendsPerWindow: number;
  }): Promise<'ok' | 'cooldown' | 'rate_limit'> {
    const { phone, codeHash, now, ttlMs, cooldownMs, windowMs, maxSendsPerWindow } = params;
    try {
      return await prisma.$transaction(async (tx) => {
        const prev = await tx.otpCode.findUnique({ where: { phone } });
        if (!prev) {
          await tx.otpCode.create({
            data: {
              phone,
              codeHash,
              expiresAt: new Date(now + ttlMs),
              attempts: 0,
              lastSentAt: new Date(now),
              windowStart: new Date(now),
              sendCount: 1,
            },
          });
          return 'ok';
        }

        if (now - prev.lastSentAt.getTime() < cooldownMs) {
          return 'cooldown';
        }

        const inWindow = now - prev.windowStart.getTime() < windowMs;
        if (inWindow && prev.sendCount >= maxSendsPerWindow) {
          return 'rate_limit';
        }

        const updated = await tx.otpCode.updateMany({
          where: { phone, lastSentAt: prev.lastSentAt },
          data: {
            codeHash,
            expiresAt: new Date(now + ttlMs),
            attempts: 0,
            lastSentAt: new Date(now),
            windowStart: inWindow ? prev.windowStart : new Date(now),
            sendCount: inWindow ? prev.sendCount + 1 : 1,
          },
        });
        return updated.count === 1 ? 'ok' : 'cooldown';
      });
    } catch (err) {
      const code = (err as { code?: string } | null)?.code;
      if (code === 'P2002') return 'cooldown';
      throw err;
    }
  },

  /**
   * Atomically consumes a matching, unexpired OTP so concurrent verify requests
   * cannot both succeed with the same code.
   */
  async consumeIfValid(phone: string, codeHash: string, now: Date): Promise<boolean> {
    const result = await prisma.otpCode.deleteMany({
      where: {
        phone,
        codeHash,
        expiresAt: { gte: now },
      },
    });
    return result.count === 1;
  },
};
