import { prisma } from '../db/prisma';
import { newId } from '../lib/ids';
import { HttpError } from '../middleware/error';
import { ACTIVE_STATUSES } from '../services/orderStateMachine';
import { UserRecord } from '../types';
import { toUserRecord } from './mappers';

export const userRepository = {
  async findById(id: string): Promise<UserRecord | null> {
    const user = await prisma.user.findUnique({ where: { id } });
    return user ? toUserRecord(user) : null;
  },

  async findByPhone(phone: string): Promise<UserRecord | null> {
    const user = await prisma.user.findUnique({ where: { phone } });
    return user ? toUserRecord(user) : null;
  },

  async findOrCreateByPhone(
    phone: string,
    name?: string,
    avatarUrl?: string
  ): Promise<UserRecord> {
    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) return toUserRecord(existing);

    const created = await prisma.user.create({
      data: {
        id: newId('u'),
        name: name ?? 'مستخدم مرسال',
        phone,
        ...(avatarUrl ? { avatarUrl } : {}),
        role: 'customer',
      },
    });
    return toUserRecord(created);
  },

  async updateProfile(
    id: string,
    patch: { name?: string; avatarUrl?: string | null }
  ): Promise<UserRecord> {
    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.avatarUrl !== undefined ? { avatarUrl: patch.avatarUrl } : {}),
      },
    });
    return toUserRecord(updated);
  },

  async updatePhone(id: string, phone: string): Promise<UserRecord> {
    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing && existing.id !== id) {
      throw new HttpError(409, 'رقم الهاتف مستخدم في حساب آخر');
    }
    const updated = await prisma.user.update({
      where: { id },
      data: { phone },
    });
    return toUserRecord(updated);
  },

  async listAll(): Promise<UserRecord[]> {
    const users = await prisma.user.findMany({ orderBy: { createdAt: 'desc' } });
    return users.map(toUserRecord);
  },

  async listAllForAdmin(): Promise<(UserRecord & { ordersCount: number })[]> {
    const users = await prisma.user.findMany({
      include: { _count: { select: { orders: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return users.map((u) => ({
      ...toUserRecord(u),
      ordersCount: u._count.orders,
    }));
  },

  async countAll(): Promise<number> {
    return prisma.user.count();
  },

  async deleteAccountWithAnonymization(userId: string, phone: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const courier = await tx.courierProfile.findUnique({ where: { userId } });

      const activeOrder = await tx.order.findFirst({
        where: {
          status: { in: ACTIVE_STATUSES },
          OR: [
            { customerId: userId },
            ...(courier ? [{ courierId: courier.id }] : []),
          ],
        },
        select: { id: true },
      });

      if (activeOrder) {
        throw new HttpError(409, 'لا يمكن حذف الحساب أثناء وجود طلبات نشطة');
      }

      // Personal data is removed; finished orders stay (anonymized) for accounting.
      await tx.order.updateMany({
        where: { customerId: userId },
        data: {
          recipientName: '[محذوف]',
          recipientPhone: '',
          pickupAddress: '[محذوف]',
          dropoffAddress: '[محذوف]',
          notes: null,
        },
      });

      await tx.otpCode.deleteMany({ where: { phone } });
      await tx.user.delete({ where: { id: userId } });
    });
  },
};
