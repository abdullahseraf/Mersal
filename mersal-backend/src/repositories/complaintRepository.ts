import { prisma } from '../db/prisma';
import { newId } from '../lib/ids';
import { HttpError } from '../middleware/error';
import { ComplaintRecord } from '../types';
import { toComplaintRecord } from './mappers';

export interface AdminComplaintDetail extends ComplaintRecord {
  status: 'open' | 'resolved';
  adminNote?: string;
  resolvedAt?: string;
  userName?: string;
  userPhone?: string;
}

export const complaintRepository = {
  async create(userId: string, category: string, message: string): Promise<ComplaintRecord> {
    const created = await prisma.complaint.create({
      data: {
        id: newId('cmp'),
        userId,
        category,
        message,
      },
    });
    return toComplaintRecord(created);
  },

  async listByUser(userId: string) {
    const rows = await prisma.complaint.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((c) => ({
      ...toComplaintRecord(c),
      status: c.status,
      ...(c.adminNote ? { adminNote: c.adminNote } : {}),
      ...(c.resolvedAt ? { resolvedAt: c.resolvedAt.toISOString() } : {}),
    }));
  },

  async listAllForAdmin(): Promise<AdminComplaintDetail[]> {
    const rows = await prisma.complaint.findMany({
      include: { user: { select: { name: true, phone: true } } },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });
    return rows.map((c) => ({
      ...toComplaintRecord(c),
      status: c.status,
      ...(c.adminNote ? { adminNote: c.adminNote } : {}),
      ...(c.resolvedAt ? { resolvedAt: c.resolvedAt.toISOString() } : {}),
      userName: c.user.name,
      userPhone: c.user.phone,
    }));
  },

  async updateStatus(
    id: string,
    status: 'open' | 'resolved',
    adminNote?: string
  ): Promise<AdminComplaintDetail> {
    const existing = await prisma.complaint.findUnique({ where: { id } });
    if (!existing) throw new HttpError(404, 'الشكوى غير موجودة');

    const updated = await prisma.complaint.update({
      where: { id },
      data: {
        status,
        ...(adminNote !== undefined ? { adminNote } : {}),
        resolvedAt: status === 'resolved' ? new Date() : null,
      },
      include: { user: { select: { name: true, phone: true } } },
    });

    return {
      ...toComplaintRecord(updated),
      status: updated.status,
      ...(updated.adminNote ? { adminNote: updated.adminNote } : {}),
      ...(updated.resolvedAt ? { resolvedAt: updated.resolvedAt.toISOString() } : {}),
      userName: updated.user.name,
      userPhone: updated.user.phone,
    };
  },

  async countAll(): Promise<number> {
    return prisma.complaint.count();
  },

  async countOpen(): Promise<number> {
    return prisma.complaint.count({ where: { status: 'open' } });
  },
};
