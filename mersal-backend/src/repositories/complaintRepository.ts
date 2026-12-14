import { prisma } from '../db/prisma';
import { newId } from '../lib/ids';
import { ComplaintRecord } from '../types';
import { toComplaintRecord } from './mappers';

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

  async listAll(): Promise<ComplaintRecord[]> {
    const rows = await prisma.complaint.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map(toComplaintRecord);
  },

  async countAll(): Promise<number> {
    return prisma.complaint.count();
  },
};
