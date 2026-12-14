import { Router } from 'express';
import { randomInt, timingSafeEqual } from 'crypto';
import { z } from 'zod';
import { db } from '../db/store';
import { newId } from '../lib/ids';
import { normalizePhone } from '../lib/phone';
import {
  AuthenticatedRequest,
  requireApprovedCourier,
  requireAuth,
} from '../middleware/auth';
import { HttpError } from '../middleware/error';
import { ACTIVE_STATUSES, canTransition } from '../services/orderStateMachine';
import { OrderRecord, PackageSize } from '../types';
import { publicCourier } from './couriers';

const router = Router();
router.use(requireAuth);

const SIZE_FARE: Record<PackageSize, number> = {
  small: 25000,
  medium: 35000,
  large: 50000,
};

const MAX_ACTIVE_ORDERS_PER_CUSTOMER = 5;
const MAX_ACTIVE_ORDERS_PER_COURIER = 3;
const MAX_CODE_ATTEMPTS = 5;

// ---- helpers ----

function findCourierId(userId: string): string | undefined {
  return db.read().couriers.find((c) => c.userId === userId)?.id;
}

/** Customer view: everything, including the delivery code. */
function customerView(o: OrderRecord) {
  const { deliveryCodeAttempts: _a, ...rest } = o;
  return rest;
}

/** Courier view of an order assigned to them: no delivery code. */
function courierView(o: OrderRecord) {
  const { deliveryCode: _c, deliveryCodeAttempts: _a, ...rest } = o;
  return rest;
}

/** Courier view of an unassigned order: no recipient identity either. */
function availableView(o: OrderRecord) {
  const {
    deliveryCode: _c,
    deliveryCodeAttempts: _a,
    recipientName: _n,
    recipientPhone: _p,
    customerId: _cu,
    ...rest
  } = o;
  return rest;
}

/** Returns the order only if the requester is its customer or its assigned courier. */
function loadOwnedOrder(req: AuthenticatedRequest) {
  const order = db.read().orders.find((o) => o.id === req.params.id);
  const courierId = findCourierId(req.user!.id);
  const isCustomer = order?.customerId === req.user!.id;
  const isCourier = Boolean(order?.courierId && order.courierId === courierId);
  // 404 (not 403) so order ids cannot be probed.
  if (!order || (!isCustomer && !isCourier)) throw new HttpError(404, 'الطلب غير موجود');
  return { order, isCustomer, isCourier };
}

function requireCustomer(req: AuthenticatedRequest) {
  const ctx = loadOwnedOrder(req);
  if (!ctx.isCustomer) throw new HttpError(403, 'هذه العملية لصاحب الطلب فقط');
  return ctx.order;
}

function requireAssignedCourier(req: AuthenticatedRequest) {
  const ctx = loadOwnedOrder(req);
  if (!ctx.isCourier) throw new HttpError(403, 'هذه العملية للمندوب المعيّن على الطلب فقط');
  return ctx.order;
}

// ---- routes ----

router.get('/', (req: AuthenticatedRequest, res) => {
  const data = db.read();
  const courierId = findCourierId(req.user!.id);
  if (req.user!.role === 'courier' && courierId) {
    res.json({
      orders: data.orders.filter((o) => o.courierId === courierId).map(courierView),
    });
    return;
  }
  res.json({
    orders: data.orders.filter((o) => o.customerId === req.user!.id).map(customerView),
  });
});

const createOrderSchema = z.object({
  pickupAddress: z.string().trim().min(3).max(200),
  dropoffAddress: z.string().trim().min(3).max(200),
  recipientName: z.string().trim().min(2).max(60),
  recipientPhone: z
    .string()
    .max(24)
    .transform((raw, ctx) => {
      const n = normalizePhone(raw);
      if (!n) {
        ctx.addIssue({ code: 'custom', message: 'رقم هاتف المستلم غير صالح' });
        return z.NEVER;
      }
      return n;
    }),
  itemType: z.string().trim().min(2).max(50),
  itemSize: z.enum(['small', 'medium', 'large']),
  notes: z.string().trim().max(500).optional(),
  fragile: z.boolean().default(false),
  payer: z.enum(['sender', 'recipient']).default('sender'),
});

router.post('/', (req: AuthenticatedRequest, res) => {
  const input = createOrderSchema.parse(req.body);
  const data = db.read();

  const activeCount = data.orders.filter(
    (o) => o.customerId === req.user!.id && ACTIVE_STATUSES.includes(o.status)
  ).length;
  if (activeCount >= MAX_ACTIVE_ORDERS_PER_CUSTOMER) {
    throw new HttpError(429, 'لديك عدد كبير من الطلبات النشطة');
  }

  const baseFareSyp = SIZE_FARE[input.itemSize];
  const fragileFeeSyp = input.fragile ? 5000 : 0;
  const now = new Date().toISOString();

  // Created in "searching": a courier must accept it (POST /:id/accept).
  const order: OrderRecord = {
    id: newId('ord'),
    customerId: req.user!.id,
    status: 'searching',
    ...input,
    baseFareSyp,
    fragileFeeSyp,
    totalPriceSyp: baseFareSyp + fragileFeeSyp,
    deliveryCode: String(randomInt(0, 1_000_000)).padStart(6, '0'),
    deliveryCodeAttempts: 0,
    etaMinutes: 8,
    createdAt: now,
    updatedAt: now,
  };

  data.orders.unshift(order);
  db.save();

  res.status(201).json({ order: customerView(order) });
});

// Orders waiting for a courier (redacted). Declared before /:id.
router.get('/available', requireApprovedCourier, (_req, res) => {
  const list = db
    .read()
    .orders.filter((o) => o.status === 'searching' && !o.courierId)
    .slice(0, 50)
    .map(availableView);
  res.json({ orders: list });
});

router.get('/:id', (req: AuthenticatedRequest, res, next) => {
  try {
    const { order, isCustomer } = loadOwnedOrder(req);
    const courierRecord = order.courierId
      ? db.read().couriers.find((c) => c.id === order.courierId)
      : undefined;
    res.json({
      order: isCustomer ? customerView(order) : courierView(order),
      // The plate number is shown to the customer only (to recognise the courier).
      courier: courierRecord ? publicCourier(courierRecord, { withPlate: isCustomer }) : undefined,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/accept', requireApprovedCourier, (req: AuthenticatedRequest, res, next) => {
  try {
    const data = db.read();
    const courier = req.courier!;
    const order = data.orders.find((o) => o.id === req.params.id);
    if (!order || order.status !== 'searching' || order.courierId) {
      throw new HttpError(409, 'الطلب لم يعد متاحاً');
    }
    if (!courier.isOnline) throw new HttpError(403, 'يجب أن تكون متصلاً لقبول الطلبات');
    if (courier.subscriptionState === 'expired') throw new HttpError(402, 'اشتراكك منتهٍ');
    const active = data.orders.filter(
      (o) => o.courierId === courier.id && ACTIVE_STATUSES.includes(o.status)
    ).length;
    if (active >= MAX_ACTIVE_ORDERS_PER_COURIER) {
      throw new HttpError(429, 'وصلت للحد الأقصى من الطلبات النشطة');
    }

    order.courierId = courier.id;
    order.status = 'accepted';
    order.updatedAt = new Date().toISOString();
    db.save();
    res.json({ order: courierView(order) });
  } catch (err) {
    next(err);
  }
});

// The assigned courier advances the order. "accepted" happens via /accept and
// "delivered" only via /confirm-delivery (which checks the code).
const courierStatusSchema = z.object({
  status: z.enum(['picked_up', 'in_transit', 'failed']),
});

router.patch('/:id/status', (req: AuthenticatedRequest, res, next) => {
  try {
    const { status } = courierStatusSchema.parse(req.body);
    const order = requireAssignedCourier(req);
    if (!canTransition(order.status, status)) {
      throw new HttpError(409, `لا يمكن الانتقال من ${order.status} إلى ${status}`);
    }
    order.status = status;
    order.updatedAt = new Date().toISOString();
    db.save();
    res.json({ order: courierView(order) });
  } catch (err) {
    next(err);
  }
});

const cancelSchema = z.object({
  reason: z.string().trim().min(2).max(200).default('إلغاء من العميل'),
});

router.post('/:id/cancel', (req: AuthenticatedRequest, res, next) => {
  try {
    const { reason } = cancelSchema.parse(req.body);
    const order = requireCustomer(req);
    if (!canTransition(order.status, 'cancelled')) {
      throw new HttpError(409, 'لا يمكن إلغاء الطلب في حالته الحالية');
    }
    order.status = 'cancelled';
    order.cancelReason = reason;
    order.updatedAt = new Date().toISOString();
    db.save();
    res.json({ order: customerView(order) });
  } catch (err) {
    next(err);
  }
});

// The customer gives the code to the courier at hand-over; the COURIER enters it.
const confirmDeliverySchema = z.object({
  code: z.string().regex(/^\d{6}$/),
  cashCollected: z.literal(true),
});

router.post('/:id/confirm-delivery', (req: AuthenticatedRequest, res, next) => {
  try {
    const { code } = confirmDeliverySchema.parse(req.body);
    const order = requireAssignedCourier(req);
    const data = db.read();

    if (!canTransition(order.status, 'delivered')) {
      throw new HttpError(409, 'لا يمكن تأكيد التسليم في حالة الطلب الحالية');
    }
    const attempts = order.deliveryCodeAttempts ?? 0;
    if (attempts >= MAX_CODE_ATTEMPTS) {
      throw new HttpError(429, 'تم استنفاد محاولات الرمز، تواصل مع الدعم');
    }

    const a = Buffer.from(order.deliveryCode);
    const b = Buffer.from(code);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      order.deliveryCodeAttempts = attempts + 1;
      db.save();
      throw new HttpError(400, 'رمز التسليم غير صحيح');
    }

    order.status = 'delivered';
    order.updatedAt = new Date().toISOString();
    const courier = data.couriers.find((c) => c.id === order.courierId);
    if (courier) courier.completedDeliveries += 1; // runs once: status can no longer re-enter delivered
    db.save();
    res.json({ order: courierView(order) });
  } catch (err) {
    next(err);
  }
});

const rateSchema = z.object({
  rating: z.number().int().min(1).max(5),
  reasons: z.array(z.string().trim().max(60)).max(10).optional(),
});

router.post('/:id/rate', (req: AuthenticatedRequest, res, next) => {
  try {
    const { rating, reasons } = rateSchema.parse(req.body);
    const order = requireCustomer(req);
    if (order.status !== 'delivered') {
      throw new HttpError(409, 'يمكن التقييم بعد اكتمال التوصيل فقط');
    }
    if (order.rating !== undefined) throw new HttpError(409, 'تم تقييم هذا الطلب مسبقاً');

    order.rating = rating;
    order.ratingReasons = reasons;
    order.updatedAt = new Date().toISOString();

    const courier = db.read().couriers.find((c) => c.id === order.courierId);
    if (courier) {
      const nextCount = courier.ratingCount + 1;
      courier.rating = Number(
        ((courier.rating * courier.ratingCount + rating) / nextCount).toFixed(2)
      );
      courier.ratingCount = nextCount;
    }

    db.save();
    res.json({ order: customerView(order) });
  } catch (err) {
    next(err);
  }
});

const reportSchema = z.object({
  issueType: z.string().trim().min(2).max(60),
  details: z.string().trim().max(1000).optional(),
});

router.post('/:id/report', (req: AuthenticatedRequest, res, next) => {
  try {
    const { issueType, details } = reportSchema.parse(req.body);
    const { order, isCustomer } = loadOwnedOrder(req);
    order.issueReport = details ? `${issueType}: ${details}` : issueType;
    order.updatedAt = new Date().toISOString();
    db.save();
    res.json({ reported: true, order: isCustomer ? customerView(order) : courierView(order) });
  } catch (err) {
    next(err);
  }
});

export default router;
