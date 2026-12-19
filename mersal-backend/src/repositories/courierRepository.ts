import { prisma } from '../db/prisma';
import { newId } from '../lib/ids';
import { HttpError } from '../middleware/error';
import { CourierProfileRecord } from '../types';
import { toCourierRecord } from './mappers';

export interface RegisterCourierInput {
  fullName: string;
  nationalId: string;
  vehicleType: CourierProfileRecord['vehicleType'];
  vehicleModel: string;
  plateNumber: string;
  idFrontUrl?: string;
  idBackUrl?: string;
  licenseUrl?: string;
  vehiclePhotoUrl?: string;
}

export interface AdminCourierPatch {
  registrationStatus?: CourierProfileRecord['registrationStatus'];
  subscriptionState?: CourierProfileRecord['subscriptionState'];
  isOnline?: boolean;
  extendDays?: number;
  rejectionReason?: string;
}

export interface AdminCourierDetail extends CourierProfileRecord {
  nationalId?: string;
  idFrontUrl?: string;
  idBackUrl?: string;
  licenseUrl?: string;
  vehiclePhotoUrl?: string;
  rejectionReason?: string;
  reviewedAt?: string;
  userPhone?: string;
  userName?: string;
}

export const courierRepository = {
  async findById(id: string): Promise<CourierProfileRecord | null> {
    const row = await prisma.courierProfile.findUnique({ where: { id } });
    return row ? toCourierRecord(row) : null;
  },

  async findByUserId(userId: string): Promise<CourierProfileRecord | null> {
    const row = await prisma.courierProfile.findUnique({ where: { userId } });
    return row ? toCourierRecord(row) : null;
  },

  async findApprovedById(id: string): Promise<CourierProfileRecord | null> {
    const row = await prisma.courierProfile.findFirst({
      where: { id, registrationStatus: 'approved' },
    });
    return row ? toCourierRecord(row) : null;
  },

  async listAll(): Promise<CourierProfileRecord[]> {
    const rows = await prisma.courierProfile.findMany();
    return rows.map(toCourierRecord);
  },

  async listAllForAdmin(): Promise<AdminCourierDetail[]> {
    const rows = await prisma.courierProfile.findMany({
      include: { user: { select: { name: true, phone: true } } },
      orderBy: { reviewedAt: 'asc' },
    });
    return rows.map((c) => ({
      ...toCourierRecord(c),
      ...(c.nationalId ? { nationalId: c.nationalId } : {}),
      ...(c.idFrontUrl ? { idFrontUrl: c.idFrontUrl } : {}),
      ...(c.idBackUrl ? { idBackUrl: c.idBackUrl } : {}),
      ...(c.licenseUrl ? { licenseUrl: c.licenseUrl } : {}),
      ...(c.vehiclePhotoUrl ? { vehiclePhotoUrl: c.vehiclePhotoUrl } : {}),
      ...(c.rejectionReason ? { rejectionReason: c.rejectionReason } : {}),
      ...(c.reviewedAt ? { reviewedAt: c.reviewedAt.toISOString() } : {}),
      userPhone: c.user.phone,
      userName: c.user.name,
    }));
  },

  async countStats(): Promise<{
    totalCouriers: number;
    onlineCouriers: number;
    pendingCouriers: number;
  }> {
    const [totalCouriers, onlineCouriers, pendingCouriers] = await Promise.all([
      prisma.courierProfile.count(),
      prisma.courierProfile.count({ where: { isOnline: true } }),
      prisma.courierProfile.count({ where: { registrationStatus: 'underReview' } }),
    ]);
    return { totalCouriers, onlineCouriers, pendingCouriers };
  },

  async upsertRegistration(
    userId: string,
    input: RegisterCourierInput
  ): Promise<CourierProfileRecord> {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.courierProfile.findUnique({ where: { userId } });
      if (existing?.registrationStatus === 'approved') {
        throw new HttpError(409, 'حسابك معتمد مسبقاً، تواصل مع الدعم لتعديل البيانات');
      }

      if (!existing) {
        const created = await tx.courierProfile.create({
          data: {
            id: newId('c'),
            userId,
            name: input.fullName,
            nationalId: input.nationalId,
            idFrontUrl: input.idFrontUrl,
            idBackUrl: input.idBackUrl,
            licenseUrl: input.licenseUrl,
            vehiclePhotoUrl: input.vehiclePhotoUrl,
            rating: 5.0,
            ratingCount: 0,
            completedDeliveries: 0,
            vehicleType: input.vehicleType,
            vehicleModel: input.vehicleModel,
            plateNumber: input.plateNumber,
            isOnline: false,
            coverageRadiusKm: 5,
            registrationStatus: 'underReview',
            subscriptionPlan: 'monthly',
            subscriptionState: 'trial',
            subscriptionExpiresAt: new Date(Date.now() + 7 * 86400 * 1000),
          },
        });
        return toCourierRecord(created);
      }

      const updated = await tx.courierProfile.update({
        where: { userId },
        data: {
          name: input.fullName,
          nationalId: input.nationalId,
          ...(input.idFrontUrl !== undefined ? { idFrontUrl: input.idFrontUrl } : {}),
          ...(input.idBackUrl !== undefined ? { idBackUrl: input.idBackUrl } : {}),
          ...(input.licenseUrl !== undefined ? { licenseUrl: input.licenseUrl } : {}),
          ...(input.vehiclePhotoUrl !== undefined
            ? { vehiclePhotoUrl: input.vehiclePhotoUrl }
            : {}),
          rejectionReason: null,
          vehicleType: input.vehicleType,
          vehicleModel: input.vehicleModel,
          plateNumber: input.plateNumber,
          registrationStatus: 'underReview',
        },
      });
      return toCourierRecord(updated);
    });
  },

  async setOnline(courierId: string, isOnline: boolean): Promise<boolean> {
    const updated = await prisma.courierProfile.update({
      where: { id: courierId },
      data: { isOnline },
      select: { isOnline: true },
    });
    return updated.isOnline;
  },

  async setCoverage(courierId: string, coverageRadiusKm: number): Promise<number> {
    const updated = await prisma.courierProfile.update({
      where: { id: courierId },
      data: { coverageRadiusKm },
      select: { coverageRadiusKm: true },
    });
    return updated.coverageRadiusKm;
  },

  async setLocation(
    courierId: string,
    latitude: number,
    longitude: number
  ): Promise<{ latitude: number; longitude: number; locationUpdatedAt: string }> {
    const now = new Date();
    await prisma.courierProfile.update({
      where: { id: courierId },
      data: { latitude, longitude, locationUpdatedAt: now },
    });
    return { latitude, longitude, locationUpdatedAt: now.toISOString() };
  },

  async saveDocuments(
    userId: string,
    docs: {
      idFrontUrl?: string;
      idBackUrl?: string;
      licenseUrl?: string;
      vehiclePhotoUrl?: string;
    }
  ): Promise<CourierProfileRecord> {
    const existing = await prisma.courierProfile.findUnique({ where: { userId } });
    if (!existing) throw new HttpError(404, 'لا يوجد طلب تسجيل');
    if (existing.registrationStatus === 'approved') {
      throw new HttpError(409, 'حسابك معتمد مسبقاً، تواصل مع الدعم لتعديل الوثائق');
    }
    const updated = await prisma.courierProfile.update({
      where: { userId },
      data: {
        ...(docs.idFrontUrl !== undefined ? { idFrontUrl: docs.idFrontUrl } : {}),
        ...(docs.idBackUrl !== undefined ? { idBackUrl: docs.idBackUrl } : {}),
        ...(docs.licenseUrl !== undefined ? { licenseUrl: docs.licenseUrl } : {}),
        ...(docs.vehiclePhotoUrl !== undefined ? { vehiclePhotoUrl: docs.vehiclePhotoUrl } : {}),
      },
    });
    return toCourierRecord(updated);
  },

  async getFavoriteIds(userId: string): Promise<string[]> {
    const rows = await prisma.favorite.findMany({
      where: { userId },
      select: { courierId: true },
    });
    return rows.map((r) => r.courierId);
  },

  async listFavoriteCouriers(userId: string): Promise<CourierProfileRecord[]> {
    const rows = await prisma.courierProfile.findMany({
      where: {
        registrationStatus: 'approved',
        favoritedBy: { some: { userId } },
      },
    });
    return rows.map(toCourierRecord);
  },

  async toggleFavorite(
    userId: string,
    courierId: string
  ): Promise<{ isFavorite: boolean; favorites: string[] }> {
    return prisma.$transaction(async (tx) => {
      const courier = await tx.courierProfile.findFirst({
        where: { id: courierId, registrationStatus: 'approved' },
        select: { id: true },
      });
      if (!courier) throw new HttpError(404, 'المندوب غير موجود');

      const existing = await tx.favorite.findUnique({
        where: { userId_courierId: { userId, courierId } },
      });

      if (existing) {
        await tx.favorite.delete({
          where: { userId_courierId: { userId, courierId } },
        });
      } else {
        await tx.favorite.create({
          data: { userId, courierId },
        });
      }

      const allFavs = await tx.favorite.findMany({
        where: { userId },
        select: { courierId: true },
      });
      return {
        isFavorite: !existing,
        favorites: allFavs.map((f) => f.courierId),
      };
    });
  },

  async adminUpdateCourier(
    id: string,
    patch: AdminCourierPatch
  ): Promise<AdminCourierDetail> {
    return prisma.$transaction(async (tx) => {
      const courier = await tx.courierProfile.findUnique({ where: { id } });
      if (!courier) throw new HttpError(404, 'المندوب غير موجود');

      const { extendDays, rejectionReason, ...fields } = patch;
      const nextStatus = fields.registrationStatus ?? courier.registrationStatus;

      let nextExpiresAt = courier.subscriptionExpiresAt;
      let nextSubState = fields.subscriptionState ?? courier.subscriptionState;
      if (extendDays) {
        const base = Math.max(Date.now(), courier.subscriptionExpiresAt.getTime());
        nextExpiresAt = new Date(base + extendDays * 86400 * 1000);
        nextSubState = 'active';
      }

      let nextIsOnline = fields.isOnline ?? courier.isOnline;
      if (fields.registrationStatus && fields.registrationStatus !== 'approved') {
        nextIsOnline = false;
      }
      if (fields.isOnline && nextStatus !== 'approved') {
        nextIsOnline = false;
      }

      const updated = await tx.courierProfile.update({
        where: { id },
        data: {
          ...(fields.registrationStatus !== undefined
            ? {
                registrationStatus: fields.registrationStatus,
                reviewedAt: new Date(),
                rejectionReason:
                  fields.registrationStatus === 'rejected'
                    ? (rejectionReason ?? 'لم تستوفِ الوثائق الشروط المطلوبة')
                    : null,
              }
            : {}),
          subscriptionState: nextSubState,
          subscriptionExpiresAt: nextExpiresAt,
          isOnline: nextIsOnline,
        },
        include: { user: { select: { name: true, phone: true } } },
      });

      if (fields.registrationStatus) {
        await tx.user.update({
          where: { id: courier.userId },
          data: {
            role: fields.registrationStatus === 'approved' ? 'courier' : 'customer',
          },
        });

        if (fields.registrationStatus === 'approved' || fields.registrationStatus === 'rejected') {
          await tx.notification.create({
            data: {
              id: newId('notif'),
              userId: courier.userId,
              type: 'document',
              title:
                fields.registrationStatus === 'approved'
                  ? 'تم اعتماد حسابك كمندوب'
                  : 'تم رفض طلب التسجيل كمندوب',
              body:
                fields.registrationStatus === 'approved'
                  ? 'يمكنك الآن تفعيل وضع الاتصال والبدء باستلام الطلبات.'
                  : updated.rejectionReason ?? 'يرجى مراجعة الوثائق وإعادة الإرسال.',
            },
          });
        }
      }

      return {
        ...toCourierRecord(updated),
        ...(updated.nationalId ? { nationalId: updated.nationalId } : {}),
        ...(updated.idFrontUrl ? { idFrontUrl: updated.idFrontUrl } : {}),
        ...(updated.idBackUrl ? { idBackUrl: updated.idBackUrl } : {}),
        ...(updated.licenseUrl ? { licenseUrl: updated.licenseUrl } : {}),
        ...(updated.vehiclePhotoUrl ? { vehiclePhotoUrl: updated.vehiclePhotoUrl } : {}),
        ...(updated.rejectionReason ? { rejectionReason: updated.rejectionReason } : {}),
        ...(updated.reviewedAt ? { reviewedAt: updated.reviewedAt.toISOString() } : {}),
        userPhone: updated.user.phone,
        userName: updated.user.name,
      };
    });
  },
};
