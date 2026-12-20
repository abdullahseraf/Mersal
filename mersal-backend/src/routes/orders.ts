import { Router } from 'express';
import { z } from 'zod';
import { normalizePhone } from '../lib/phone';
import {
  AuthenticatedRequest,
  requireApprovedCourier,
  requireAuth,
} from '../middleware/auth';
import { HttpError } from '../middleware/error';
import { courierRepository } from '../repositories/courierRepository';
import { orderRepository } from '../repositories/orderRepository';
import { OrderRecord } from '../types';
import { publicCourier } from './couriers';

const router = Router();
router.use(requireAuth);

// ---- helpers ----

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

// ---- routes ----

router.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const courier = await courierRepository.findByUserId(req.user!.id);
    if (req.user!.role === 'courier' && courier && req.query.as !== 'customer') {
      const orders = await orderRepository.listForCourier(courier.id);
      res.json({ orders: orders.map(courierView) });
      return;
    }
    const orders = await orderRepository.listForCustomer(req.user!.id);
    res.json({ orders: orders.map(customerView) });
  } catch (err) {
    next(err);
  }
});

const createOrderSchema = z.object({
  pickupAddress: z.string().trim().min(3).max(200),
  pickupLatitude: z.number().min(-90).max(90).optional(),
  pickupLongitude: z.number().min(-180).max(180).optional(),
  dropoffAddress: z.string().trim().min(3).max(200),
  dropoffLatitude: z.number().min(-90).max(90).optional(),
  dropoffLongitude: z.number().min(-180).max(180).optional(),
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

router.post('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const input = createOrderSchema.parse(req.body);
    const order = await orderRepository.createOrder(req.user!.id, input);
    res.status(201).json({ order: customerView(order) });
  } catch (err) {
    next(err);
  }
});

// Orders waiting for a courier (redacted). Declared before /:id.
router.get('/available', requireApprovedCourier, async (req: AuthenticatedRequest, res, next) => {
  try {
    const courier = await courierRepository.syncSubscriptionExpiry(req.courier!);
    if (courier.subscriptionState === 'expired') {
      throw new HttpError(402, 'اشتراكك الشهري منتهٍ، جدّده لاستقبال الطلبات');
    }
    const list = (
      await orderRepository.listAvailable({
        latitude: courier.latitude,
        longitude: courier.longitude,
        coverageRadiusKm: courier.coverageRadiusKm,
        limit: 50,
      })
    ).map(availableView);
    res.json({ orders: list });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const order = await orderRepository.findById(String(req.params.id));
    const userCourier = await courierRepository.findByUserId(req.user!.id);
    const isCustomer = order?.customerId === req.user!.id;
    const isCourier = Boolean(order?.courierId && userCourier && order.courierId === userCourier.id);
    // 404 (not 403) so order ids cannot be probed.
    if (!order || (!isCustomer && !isCourier)) throw new HttpError(404, 'الطلب غير موجود');

    const courierRecord = order.courierId
      ? await courierRepository.findById(order.courierId)
      : null;

    res.json({
      order: isCustomer ? customerView(order) : courierView(order),
      // The plate number is shown to the customer only (to recognise the courier).
      courier: courierRecord ? publicCourier(courierRecord, { withPlate: isCustomer }) : undefined,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/accept', requireApprovedCourier, async (req: AuthenticatedRequest, res, next) => {
  try {
    const order = await orderRepository.acceptOrder(String(req.params.id), req.courier!);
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

router.patch('/:id/status', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { status } = courierStatusSchema.parse(req.body);
    const order = await orderRepository.updateCourierStatus(
      String(req.params.id),
      req.user!.id,
      status
    );
    res.json({ order: courierView(order) });
  } catch (err) {
    next(err);
  }
});

const cancelSchema = z.object({
  reason: z.string().trim().min(2).max(200).default('إلغاء من العميل'),
});

router.post('/:id/cancel', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { reason } = cancelSchema.parse(req.body);
    const order = await orderRepository.cancelOrder(
      String(req.params.id),
      req.user!.id,
      reason
    );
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

router.post('/:id/confirm-delivery', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { code } = confirmDeliverySchema.parse(req.body);
    const order = await orderRepository.confirmDelivery(
      String(req.params.id),
      req.user!.id,
      code
    );
    res.json({ order: courierView(order) });
  } catch (err) {
    next(err);
  }
});

const rateSchema = z.object({
  rating: z.number().int().min(1).max(5),
  reasons: z.array(z.string().trim().max(60)).max(10).optional(),
});

router.post('/:id/rate', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { rating, reasons } = rateSchema.parse(req.body);
    const order = await orderRepository.rateOrder(
      String(req.params.id),
      req.user!.id,
      rating,
      reasons
    );
    res.json({ order: customerView(order) });
  } catch (err) {
    next(err);
  }
});

const reportSchema = z.object({
  issueType: z.string().trim().min(2).max(60),
  details: z.string().trim().max(1000).optional(),
});

router.post('/:id/report', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { issueType, details } = reportSchema.parse(req.body);
    const { order, isCustomer } = await orderRepository.reportIssue(
      String(req.params.id),
      req.user!.id,
      issueType,
      details
    );
    res.json({ reported: true, order: isCustomer ? customerView(order) : courierView(order) });
  } catch (err) {
    next(err);
  }
});

export default router;
