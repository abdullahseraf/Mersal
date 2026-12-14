import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store';
import { newId } from '../lib/ids';
import {
  AuthenticatedRequest,
  requireApprovedCourier,
  requireAuth,
} from '../middleware/auth';
import { HttpError } from '../middleware/error';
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
    ...(opts.withPlate ? { plateNumber: c.plateNumber } : {}),
  };
}

function visibleCouriers() {
  return db.read().couriers.filter((c) => c.registrationStatus === 'approved');
}

router.get('/favorites', (req: AuthenticatedRequest, res) => {
  const data = db.read();
  const favIds = data.favoritesByUser[req.user!.id] ?? [];
  // Only the user's own favorites (approved couriers), public fields only.
  const couriers = visibleCouriers()
    .filter((c) => favIds.includes(c.id))
    .map((c) => ({ ...publicCourier(c), isFavorite: true }));
  res.json({ couriers });
});

// ---- courier self-service (/me/...) -- declared before /:id ----

const registerCourierSchema = z.object({
  fullName: z.string().trim().min(2).max(60),
  nationalId: z.string().trim().min(5).max(30),
  vehicleType: z.enum(['motorcycle', 'car', 'bicycle']),
  vehicleModel: z.string().trim().min(2).max(60).default('هونداي 150cc'),
  plateNumber: z.string().trim().min(3).max(30),
});

router.post('/me/register', (req: AuthenticatedRequest, res) => {
  const input = registerCourierSchema.parse(req.body);
  const data = db.read();

  let courier = data.couriers.find((c) => c.userId === req.user!.id);
  if (courier?.registrationStatus === 'approved') {
    throw new HttpError(409, 'حسابك معتمد مسبقاً، تواصل مع الدعم لتعديل البيانات');
  }
  if (!courier) {
    courier = {
      id: newId('c'),
      userId: req.user!.id,
      name: input.fullName,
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
      subscriptionExpiresAt: new Date(Date.now() + 7 * 86400 * 1000).toISOString(),
    };
    data.couriers.push(courier);
  } else {
    courier.name = input.fullName;
    courier.vehicleType = input.vehicleType;
    courier.vehicleModel = input.vehicleModel;
    courier.plateNumber = input.plateNumber;
    courier.registrationStatus = 'underReview';
  }
  db.save();

  res.status(201).json({ courier });
});

router.get('/me/registration', (req: AuthenticatedRequest, res) => {
  const courier = db.read().couriers.find((c) => c.userId === req.user!.id);
  if (!courier) throw new HttpError(404, 'لا يوجد طلب تسجيل');
  res.json({ registrationStatus: courier.registrationStatus });
});

router.patch('/me/online', requireApprovedCourier, (req: AuthenticatedRequest, res) => {
  const { isOnline } = z.object({ isOnline: z.boolean() }).parse(req.body);
  const courier = req.courier!;
  if (isOnline && courier.subscriptionState === 'expired') {
    throw new HttpError(402, 'اشتراكك منتهٍ، جدّده للعمل');
  }
  courier.isOnline = isOnline;
  db.save();
  res.json({ isOnline: courier.isOnline });
});

router.patch('/me/coverage', requireApprovedCourier, (req: AuthenticatedRequest, res) => {
  const { radiusKm } = z.object({ radiusKm: z.number().min(1).max(50) }).parse(req.body);
  req.courier!.coverageRadiusKm = radiusKm;
  db.save();
  res.json({ coverageRadiusKm: req.courier!.coverageRadiusKm });
});

router.get('/me/earnings', requireApprovedCourier, (req: AuthenticatedRequest, res) => {
  const courier = req.courier!;
  const delivered = db
    .read()
    .orders.filter((o) => o.courierId === courier.id && o.status === 'delivered')
    .map(({ deliveryCode: _code, deliveryCodeAttempts: _a, ...rest }) => rest);
  const totalSyp = delivered.reduce((sum, o) => sum + o.totalPriceSyp, 0);
  res.json({ totalSyp, completedCount: courier.completedDeliveries, entries: delivered });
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

router.post('/:id/favorite', (req: AuthenticatedRequest, res, next) => {
  try {
    const data = db.read();
    const courier = visibleCouriers().find((c) => c.id === req.params.id);
    if (!courier) throw new HttpError(404, 'المندوب غير موجود');

    const current = data.favoritesByUser[req.user!.id] ?? [];
    const exists = current.includes(courier.id);
    data.favoritesByUser[req.user!.id] = exists
      ? current.filter((id) => id !== courier.id)
      : [...current, courier.id];
    db.save();

    res.json({ isFavorite: !exists, favorites: data.favoritesByUser[req.user!.id] });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', (req: AuthenticatedRequest, res, next) => {
  try {
    const courier = visibleCouriers().find((c) => c.id === req.params.id);
    if (!courier) throw new HttpError(404, 'المندوب غير موجود');
    const favIds = db.read().favoritesByUser[req.user!.id] ?? [];
    res.json({ courier: { ...publicCourier(courier), isFavorite: favIds.includes(courier.id) } });
  } catch (err) {
    next(err);
  }
});

export default router;
