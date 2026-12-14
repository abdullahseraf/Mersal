import { prisma } from '../db/prisma';
import { HttpError } from '../middleware/error';
import { NotificationRecord } from '../types';
import { toNotificationRecord } from './mappers';

export const notificationRepository = {
  async listByUser(userId: string): Promise<NotificationRecord[]> {
    const rows = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toNotificationRecord);
  },

  async markRead(id: string, userId: string): Promise<NotificationRecord> {
    const updated = await prisma.notification.updateMany({
      where: { id, userId },
      data: { unread: false },
    });
    if (updated.count === 0) {
      throw new HttpError(404, 'الإشعار غير موجود');
    }
    const row = await prisma.notification.findUniqueOrThrow({ where: { id } });
    return toNotificationRecord(row);
  },
};
