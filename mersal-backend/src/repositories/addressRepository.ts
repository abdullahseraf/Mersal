import { prisma } from '../db/prisma';
import { newId } from '../lib/ids';
import { HttpError } from '../middleware/error';
import { AddressRecord } from '../types';
import { toAddressRecord } from './mappers';

const MAX_ADDRESSES_PER_USER = 20;

export interface AddressInput {
  label: string;
  area: string;
  details: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
}

export const addressRepository = {
  async listByUser(userId: string): Promise<AddressRecord[]> {
    const rows = await prisma.address.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toAddressRecord);
  },

  async createForUser(userId: string, input: AddressInput): Promise<AddressRecord> {
    return prisma.$transaction(async (tx) => {
      const count = await tx.address.count({ where: { userId } });
      if (count >= MAX_ADDRESSES_PER_USER) {
        throw new HttpError(409, 'وصلت للحد الأقصى من العناوين');
      }

      if (input.isDefault) {
        await tx.address.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
      }

      const created = await tx.address.create({
        data: {
          id: newId('addr'),
          userId,
          ...input,
        },
      });
      return toAddressRecord(created);
    });
  },

  async updateForUser(
    id: string,
    userId: string,
    patch: Partial<AddressInput>
  ): Promise<AddressRecord> {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.address.findFirst({ where: { id, userId } });
      if (!existing) throw new HttpError(404, 'العنوان غير موجود');

      if (patch.isDefault) {
        await tx.address.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
      }

      const updated = await tx.address.update({
        where: { id },
        data: patch,
      });
      return toAddressRecord(updated);
    });
  },

  async deleteForUser(id: string, userId: string): Promise<void> {
    const deleted = await prisma.address.deleteMany({ where: { id, userId } });
    if (deleted.count === 0) throw new HttpError(404, 'العنوان غير موجود');
  },
};
