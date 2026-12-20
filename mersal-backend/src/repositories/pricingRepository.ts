import { prisma } from '../db/prisma';

export interface PricingConfigRecord {
  id: string;
  smallFareSyp: number;
  mediumFareSyp: number;
  largeFareSyp: number;
  fragileFeeSyp: number;
  perKmFeeSyp: number;
  updatedAt: string;
}

function toPricingRecord(row: {
  id: string;
  smallFareSyp: unknown;
  mediumFareSyp: unknown;
  largeFareSyp: unknown;
  fragileFeeSyp: unknown;
  perKmFeeSyp: unknown;
  updatedAt: Date;
}): PricingConfigRecord {
  return {
    id: row.id,
    smallFareSyp: Number(row.smallFareSyp),
    mediumFareSyp: Number(row.mediumFareSyp),
    largeFareSyp: Number(row.largeFareSyp),
    fragileFeeSyp: Number(row.fragileFeeSyp),
    perKmFeeSyp: Number(row.perKmFeeSyp),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const pricingRepository = {
  async get(): Promise<PricingConfigRecord> {
    const existing = await prisma.pricingConfig.findUnique({ where: { id: 'default' } });
    if (existing) return toPricingRecord(existing);

    const created = await prisma.pricingConfig.upsert({
      where: { id: 'default' },
      create: { id: 'default' },
      update: {},
    });
    return toPricingRecord(created);
  },

  async update(patch: {
    smallFareSyp?: number;
    mediumFareSyp?: number;
    largeFareSyp?: number;
    fragileFeeSyp?: number;
    perKmFeeSyp?: number;
  }): Promise<PricingConfigRecord> {
    const updated = await prisma.pricingConfig.upsert({
      where: { id: 'default' },
      create: { id: 'default', ...patch },
      update: patch,
    });
    return toPricingRecord(updated);
  },
};
