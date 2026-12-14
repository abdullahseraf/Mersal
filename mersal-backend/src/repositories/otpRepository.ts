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
