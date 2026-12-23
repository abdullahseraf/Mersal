import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { env } from '../config/env';

const globalForPrisma = globalThis as unknown as {
  prismaPool?: Pool;
  prismaClient?: PrismaClient;
};

function createPrismaClient(): { prisma: PrismaClient; pool: Pool } {
  const pool = new Pool({
    connectionString: env.databaseUrl,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({
    adapter,
    log: env.isProduction ? ['error', 'warn'] : ['error'],
  });
  return { prisma, pool };
}

const instance =
  globalForPrisma.prismaClient && globalForPrisma.prismaPool
    ? { prisma: globalForPrisma.prismaClient, pool: globalForPrisma.prismaPool }
    : createPrismaClient();

if (!env.isProduction) {
  globalForPrisma.prismaClient = instance.prisma;
  globalForPrisma.prismaPool = instance.pool;
}

export const prisma = instance.prisma;

export async function connectDatabase(): Promise<void> {
  await prisma.$connect();
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
  await instance.pool.end();
}
