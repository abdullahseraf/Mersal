import { Router } from 'express';
import { z } from 'zod';
import {
  AuthenticatedRequest,
  requireApprovedCourier,
  requireAuth,
} from '../middleware/auth';
import { HttpError } from '../middleware/error';
import { courierRepository } from '../repositories/courierRepository';
import { orderRepository } from '../repositories/orderRepository';
import { CourierProfileRecord } from '../types';

const router = Router();
router.use(requireAuth);

/** Public view of a courier: no userId, no plate number. */
export function publicCourier(c: CourierProfileRecord, opts: { withPlate?: boolean } = {}) {
  return {
    id: c.id,
    name: c.name,
    rating: c.rating,
    ratingCount: c.ratingCount,
    completedDeliveries: c.completedDeliveries,
    vehicleType: c.vehicleType,
    vehicleModel: c.vehicleModel,
    isOnline: c.isOnline,
    ...(c.latitude !== undefined && c.longitude !== undefined
      ? { latitude: c.latitude, longitude: c.longitude }
      : {}),
    ...(c.locationUpdatedAt ? { locationUpdatedAt: c.locationUpdatedAt } : {}),
    ...(opts.withPlate ? { plateNumber: c.plateNumber } : {}),
  };
}

router.get('/favorites', async (req: AuthenticatedRequest, res, next) => {
  try {
    const favCouriers = await courierRepository.listFavoriteCouriers(req.user!.id);
    const couriers = favCouriers.map((c) => ({ ...publicCourier(c), isFavorite: true }));
    res.json({ couriers });
  } catch (err) {
    next(err);
  }
});

// ---- courier self-service (/me/...) -- declared before /:id ----

const registerCourierSchema = z.object({
  fullName: z.string().trim().min(2).max(60),
  nationalId: z.string().trim().min(5).max(30),
  vehicleType: z.enum(['motorcycle', 'car', 'bicycle']),
  vehicleModel: z.string().trim().min(2).max(60).default('هونداي 150cc'),
  plateNumber: z.string().trim().min(3).max(30),
  idFrontUrl: z.string().trim().max(500).optional(),
  idBackUrl: z.string().trim().max(500).optional(),
  licenseUrl: z.string().trim().max(500).optional(),
  vehiclePhotoUrl: z.string().trim().max(500).optional(),
});

router.post('/me/register', async (req: AuthenticatedRequest, res, next) => {
  try {
    const input = registerCourierSchema.parse(req.body);
    const courier = await courierRepository.upsertRegistration(req.user!.id, input);
    res.status(201).json({ courier });
  } catch (err) {
    next(err);
  }
});

router.get('/me/registration', async (req: AuthenticatedRequest, res, next) => {
  try {
    const courier = await courierRepository.findByUserId(req.user!.id);
    if (!courier) throw new HttpError(404, 'لا يوجد طلب تسجيل');
    res.json({ registrationStatus: courier.registrationStatus, isOnline: courier.isOnline });
  } catch (err) {
    next(err);
  }
});

router.patch('/me/online', requireApprovedCourier, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { isOnline } = z.object({ isOnline: z.boolean() }).parse(req.body);
    const courier = req.courier!;
    if (isOnline && courier.subscriptionState === 'expired') {
      throw new HttpError(402, 'اشتراكك منتهٍ، جدّده للعمل');
    }
    const updatedOnline = await courierRepository.setOnline(courier.id, isOnline);
    res.json({ isOnline: updatedOnline });
  } catch (err) {
    next(err);
  }
});

router.patch('/me/coverage', requireApprovedCourier, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { radiusKm } = z.object({ radiusKm: z.number().min(1).max(50) }).parse(req.body);
    const coverageRadiusKm = await courierRepository.setCoverage(req.courier!.id, radiusKm);
    res.json({ coverageRadiusKm });
  } catch (err) {
    next(err);
  }
});

router.patch('/me/location', requireApprovedCourier, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { latitude, longitude } = z
      .object({
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
      })
      .parse(req.body);
    const location = await courierRepository.setLocation(req.courier!.id, latitude, longitude);
    res.json(location);
  } catch (err) {
    next(err);
  }
});

const docDataUrl = z
  .string()
  .trim()
  .max(400_000)
  .refine(
    (v) => v.startsWith('data:image/') || v.startsWith('https://'),
    'صيغة رابط الوثيقة غير صالحة'
  )
  .optional();

router.post('/me/documents', async (req: AuthenticatedRequest, res, next) => {
  try {
    const docs = z
      .object({
        idFrontUrl: docDataUrl,
        idBackUrl: docDataUrl,
        licenseUrl: docDataUrl,
        vehiclePhotoUrl: docDataUrl,
      })
      .strict()
      .parse(req.body);
    const courier = await courierRepository.saveDocuments(req.user!.id, docs);
    res.json({ courier });
  } catch (err) {
    next(err);
  }
});

router.get('/me/earnings', requireApprovedCourier, async (req: AuthenticatedRequest, res, next) => {
  try {
    const courier = req.courier!;
    const delivered = (await orderRepository.listDeliveredForCourier(courier.id)).map(
      ({ deliveryCode: _code, deliveryCodeAttempts: _a, ...rest }) => rest
    );
    const totalSyp = delivered.reduce((sum, o) => sum + o.totalPriceSyp, 0);
    res.json({ totalSyp, completedCount: courier.completedDeliveries, entries: delivered });
  } catch (err) {
    next(err);
  }
});

router.get('/me/subscription', requireApprovedCourier, (req: AuthenticatedRequest, res) => {
  const courier = req.courier!;
  res.json({
    plan: courier.subscriptionPlan,
    state: courier.subscriptionState,
    expiresAt: courier.subscriptionExpiresAt,
  });
});

// Renewal used to be free for anyone. Until a payment provider is integrated,
// subscriptions can only be activated by an admin (PATCH /admin/couriers/:id).
router.post('/me/subscription/renew', requireApprovedCourier, (_req, res) => {
  res.status(501).json({ error: 'تجديد الاشتراك عبر الدفع غير متاح بعد' });
});

// ---- public lookups ----

router.post('/:id/favorite', async (req: AuthenticatedRequest, res, next) => {
  try {
    const result = await courierRepository.toggleFavorite(
      req.user!.id,
      String(req.params.id)
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const courier = await courierRepository.findApprovedById(String(req.params.id));
    if (!courier) throw new HttpError(404, 'المندوب غير موجود');
    const favIds = await courierRepository.getFavoriteIds(req.user!.id);
    res.json({ courier: { ...publicCourier(courier), isFavorite: favIds.includes(courier.id) } });
  } catch (err) {
    next(err);
  }
});

export default router;
