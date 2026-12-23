import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { connectDatabase, disconnectDatabase, prisma } from '../src/db/prisma';

const overwrite = process.argv.includes('--overwrite');

const userSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  phone: z.string().min(1),
  role: z.enum(['customer', 'courier']),
  createdAt: z.string().datetime({ offset: true }).or(z.string().min(1)),
});

const courierSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  name: z.string().min(1),
  rating: z.number(),
  ratingCount: z.number().int().nonnegative(),
  completedDeliveries: z.number().int().nonnegative(),
  vehicleType: z.enum(['motorcycle', 'car', 'bicycle']),
  vehicleModel: z.string(),
  plateNumber: z.string(),
  isOnline: z.boolean(),
  coverageRadiusKm: z.number(),
  registrationStatus: z.enum(['underReview', 'approved', 'rejected']),
  subscriptionPlan: z.enum(['weekly', 'monthly']),
  subscriptionState: z.enum(['trial', 'active', 'expired']),
  subscriptionExpiresAt: z.string().min(1),
});

const addressSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  label: z.string().min(1),
  area: z.string().min(1),
  details: z.string().min(1),
  latitude: z.number(),
  longitude: z.number(),
  isDefault: z.boolean(),
});

const orderSchema = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  courierId: z.string().optional(),
  status: z.enum([
    'searching',
    'accepted',
    'picked_up',
    'in_transit',
    'delivered',
    'cancelled',
    'failed',
  ]),
  pickupAddress: z.string(),
  dropoffAddress: z.string(),
  recipientName: z.string(),
  recipientPhone: z.string(),
  itemType: z.string(),
  itemSize: z.enum(['small', 'medium', 'large']),
  notes: z.string().optional(),
  fragile: z.boolean(),
  payer: z.enum(['sender', 'recipient']),
  baseFareSyp: z.number(),
  fragileFeeSyp: z.number(),
  totalPriceSyp: z.number(),
  deliveryCode: z.string(),
  deliveryCodeAttempts: z.number().int().nonnegative().optional(),
  etaMinutes: z.number().int(),
  rating: z.number().int().min(1).max(5).optional(),
  ratingReasons: z.array(z.string()).optional(),
  cancelReason: z.string().optional(),
  issueReport: z.string().optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

const notificationSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  title: z.string(),
  body: z.string(),
  type: z.enum(['order', 'subscription', 'document']),
  unread: z.boolean(),
  createdAt: z.string().min(1),
});

const complaintSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  category: z.string(),
  message: z.string(),
  createdAt: z.string().min(1),
});

const otpSchema = z.object({
  phone: z.string().min(1),
  codeHash: z.string().min(1),
  expiresAt: z.number(),
  attempts: z.number().int().nonnegative(),
  lastSentAt: z.number(),
  windowStart: z.number(),
  sendCount: z.number().int().nonnegative(),
});

const dbSchema = z.object({
  users: z.array(z.unknown()).default([]),
  couriers: z.array(z.unknown()).default([]),
  addresses: z.array(z.unknown()).default([]),
  orders: z.array(z.unknown()).default([]),
  notifications: z.array(z.unknown()).default([]),
  complaints: z.array(z.unknown()).default([]),
  otps: z.array(z.unknown()).default([]),
  favoritesByUser: z.record(z.string(), z.array(z.string())).default({}),
});

interface EntityStats {
  imported: number;
  skipped: number;
  failed: number;
}

function emptyStats(): EntityStats {
  return { imported: 0, skipped: 0, failed: 0 };
}

async function migrate() {
  const dataDir = process.env.DATA_DIR ?? path.join(process.cwd(), 'data');
  const sourcePath = path.join(dataDir, 'db.json');
  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Source JSON database not found at ${sourcePath}`);
  }

  // 1. Create a timestamped backup before touching PostgreSQL; never modify db.json.
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(dataDir, `db.backup.${stamp}.json`);
  fs.copyFileSync(sourcePath, backupPath);
  console.log(`Backup created: ${backupPath}`);

  const rawJson = JSON.parse(fs.readFileSync(sourcePath, 'utf-8'));
  const source = dbSchema.parse(rawJson);

  await connectDatabase();

  const summary: Record<string, EntityStats> = {
    users: emptyStats(),
    couriers: emptyStats(),
    addresses: emptyStats(),
    orders: emptyStats(),
    notifications: emptyStats(),
    complaints: emptyStats(),
    otps: emptyStats(),
    favorites: emptyStats(),
  };

  // 2. Users
  for (const raw of source.users) {
    const parsed = userSchema.safeParse(raw);
    if (!parsed.success) {
      summary.users.failed++;
      continue;
    }
    const u = parsed.data;
    try {
      const existing = await prisma.user.findUnique({ where: { id: u.id } });
      if (existing && !overwrite) {
        summary.users.skipped++;
        continue;
      }
      await prisma.user.upsert({
        where: { id: u.id },
        create: {
          id: u.id,
          name: u.name,
          phone: u.phone,
          role: u.role,
          createdAt: new Date(u.createdAt),
        },
        update: overwrite
          ? { name: u.name, phone: u.phone, role: u.role }
          : {},
      });
      summary.users.imported++;
    } catch (err) {
      summary.users.failed++;
      console.error(`Failed user ${u.id}:`, err);
    }
  }

  // 3. Couriers
  for (const raw of source.couriers) {
    const parsed = courierSchema.safeParse(raw);
    if (!parsed.success) {
      summary.couriers.failed++;
      continue;
    }
    const c = parsed.data;
    try {
      const existing = await prisma.courierProfile.findUnique({ where: { id: c.id } });
      if (existing && !overwrite) {
        summary.couriers.skipped++;
        continue;
      }
      await prisma.courierProfile.upsert({
        where: { id: c.id },
        create: {
          id: c.id,
          userId: c.userId,
          name: c.name,
          rating: c.rating,
          ratingCount: c.ratingCount,
          completedDeliveries: c.completedDeliveries,
          vehicleType: c.vehicleType,
          vehicleModel: c.vehicleModel,
          plateNumber: c.plateNumber,
          isOnline: c.isOnline,
          coverageRadiusKm: c.coverageRadiusKm,
          registrationStatus: c.registrationStatus,
          subscriptionPlan: c.subscriptionPlan,
          subscriptionState: c.subscriptionState,
          subscriptionExpiresAt: new Date(c.subscriptionExpiresAt),
        },
        update: overwrite
          ? {
              name: c.name,
              rating: c.rating,
              ratingCount: c.ratingCount,
              completedDeliveries: c.completedDeliveries,
              vehicleType: c.vehicleType,
              vehicleModel: c.vehicleModel,
              plateNumber: c.plateNumber,
              isOnline: c.isOnline,
              coverageRadiusKm: c.coverageRadiusKm,
              registrationStatus: c.registrationStatus,
              subscriptionPlan: c.subscriptionPlan,
              subscriptionState: c.subscriptionState,
              subscriptionExpiresAt: new Date(c.subscriptionExpiresAt),
            }
          : {},
      });
      summary.couriers.imported++;
    } catch (err) {
      summary.couriers.failed++;
      console.error(`Failed courier ${c.id}:`, err);
    }
  }

  // 4. Addresses
  for (const raw of source.addresses) {
    const parsed = addressSchema.safeParse(raw);
    if (!parsed.success) {
      summary.addresses.failed++;
      continue;
    }
    const a = parsed.data;
    try {
      const existing = await prisma.address.findUnique({ where: { id: a.id } });
      if (existing && !overwrite) {
        summary.addresses.skipped++;
        continue;
      }
      await prisma.address.upsert({
        where: { id: a.id },
        create: a,
        update: overwrite ? a : {},
      });
      summary.addresses.imported++;
    } catch (err) {
      summary.addresses.failed++;
      console.error(`Failed address ${a.id}:`, err);
    }
  }

  // 5. Orders
  for (const raw of source.orders) {
    const parsed = orderSchema.safeParse(raw);
    if (!parsed.success) {
      summary.orders.failed++;
      continue;
    }
    const o = parsed.data;
    try {
      const existing = await prisma.order.findUnique({ where: { id: o.id } });
      if (existing && !overwrite) {
        summary.orders.skipped++;
        continue;
      }
      const customerExists = await prisma.user.findUnique({
        where: { id: o.customerId },
        select: { id: true },
      });
      const courierExists = o.courierId
        ? await prisma.courierProfile.findUnique({
            where: { id: o.courierId },
            select: { id: true },
          })
        : null;

      await prisma.order.upsert({
        where: { id: o.id },
        create: {
          id: o.id,
          customerId: customerExists ? o.customerId : null,
          courierId: courierExists ? o.courierId : null,
          status: o.status,
          pickupAddress: o.pickupAddress,
          dropoffAddress: o.dropoffAddress,
          recipientName: o.recipientName,
          recipientPhone: o.recipientPhone,
          itemType: o.itemType,
          itemSize: o.itemSize,
          notes: o.notes ?? null,
          fragile: o.fragile,
          payer: o.payer,
          baseFareSyp: o.baseFareSyp,
          fragileFeeSyp: o.fragileFeeSyp,
          totalPriceSyp: o.totalPriceSyp,
          deliveryCode: o.deliveryCode,
          deliveryCodeAttempts: o.deliveryCodeAttempts ?? 0,
          etaMinutes: o.etaMinutes,
          rating: o.rating ?? null,
          ratingReasons: o.ratingReasons ?? [],
          cancelReason: o.cancelReason ?? null,
          issueReport: o.issueReport ?? null,
          createdAt: new Date(o.createdAt),
          updatedAt: new Date(o.updatedAt),
        },
        update: overwrite
          ? {
              status: o.status,
              rating: o.rating ?? null,
              ratingReasons: o.ratingReasons ?? [],
              cancelReason: o.cancelReason ?? null,
              issueReport: o.issueReport ?? null,
            }
          : {},
      });
      summary.orders.imported++;
    } catch (err) {
      summary.orders.failed++;
      console.error(`Failed order ${o.id}:`, err);
    }
  }

  // 6. Notifications
  for (const raw of source.notifications) {
    const parsed = notificationSchema.safeParse(raw);
    if (!parsed.success) {
      summary.notifications.failed++;
      continue;
    }
    const n = parsed.data;
    try {
      const existing = await prisma.notification.findUnique({ where: { id: n.id } });
      if (existing && !overwrite) {
        summary.notifications.skipped++;
        continue;
      }
      await prisma.notification.upsert({
        where: { id: n.id },
        create: { ...n, createdAt: new Date(n.createdAt) },
        update: overwrite ? { unread: n.unread } : {},
      });
      summary.notifications.imported++;
    } catch (err) {
      summary.notifications.failed++;
      console.error(`Failed notification ${n.id}:`, err);
    }
  }

  // 7. Complaints
  for (const raw of source.complaints) {
    const parsed = complaintSchema.safeParse(raw);
    if (!parsed.success) {
      summary.complaints.failed++;
      continue;
    }
    const c = parsed.data;
    try {
      const existing = await prisma.complaint.findUnique({ where: { id: c.id } });
      if (existing && !overwrite) {
        summary.complaints.skipped++;
        continue;
      }
      await prisma.complaint.upsert({
        where: { id: c.id },
        create: { ...c, createdAt: new Date(c.createdAt) },
        update: {},
      });
      summary.complaints.imported++;
    } catch (err) {
      summary.complaints.failed++;
      console.error(`Failed complaint ${c.id}:`, err);
    }
  }

  // 8. OTPs (only non-expired)
  const now = Date.now();
  for (const raw of source.otps) {
    const parsed = otpSchema.safeParse(raw);
    if (!parsed.success || parsed.data.expiresAt < now) {
      if (!parsed.success) summary.otps.failed++;
      else summary.otps.skipped++;
      continue;
    }
    const o = parsed.data;
    try {
      const existing = await prisma.otpCode.findUnique({ where: { phone: o.phone } });
      if (existing && !overwrite) {
        summary.otps.skipped++;
        continue;
      }
      await prisma.otpCode.upsert({
        where: { phone: o.phone },
        create: {
          phone: o.phone,
          codeHash: o.codeHash,
          expiresAt: new Date(o.expiresAt),
          attempts: o.attempts,
          lastSentAt: new Date(o.lastSentAt),
          windowStart: new Date(o.windowStart),
          sendCount: o.sendCount,
        },
        update: overwrite
          ? {
              codeHash: o.codeHash,
              expiresAt: new Date(o.expiresAt),
              attempts: o.attempts,
            }
          : {},
      });
      summary.otps.imported++;
    } catch (err) {
      summary.otps.failed++;
      console.error(`Failed otp ${o.phone}:`, err);
    }
  }

  // 9. Favorites
  for (const [userId, courierIds] of Object.entries(source.favoritesByUser)) {
    for (const courierId of courierIds) {
      try {
        const existing = await prisma.favorite.findUnique({
          where: { userId_courierId: { userId, courierId } },
        });
        if (existing) {
          summary.favorites.skipped++;
          continue;
        }
        await prisma.favorite.create({ data: { userId, courierId } });
        summary.favorites.imported++;
      } catch (err) {
        summary.favorites.failed++;
        console.error(`Failed favorite (${userId}, ${courierId}):`, err);
      }
    }
  }

  console.log('\n=== MERSAL JSON -> PostgreSQL Migration Summary ===');
  console.table(summary);
}

migrate()
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
