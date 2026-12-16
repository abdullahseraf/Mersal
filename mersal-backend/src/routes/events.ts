import { Router, Response } from 'express';
import {
  AuthenticatedRequest,
  requireApprovedCourier,
  requireAuth,
} from '../middleware/auth';
import { HttpError } from '../middleware/error';
import { courierRepository } from '../repositories/courierRepository';
import { orderRepository } from '../repositories/orderRepository';
import { OrderRealtimeEvent, realtimeBus } from '../services/realtime';
import { OrderRecord } from '../types';

const router = Router();
router.use(requireAuth);

function initSse(res: Response): NodeJS.Timeout {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  return setInterval(() => {
    res.write(': heartbeat\n\n');
  }, 25000);
}

function sendSse(res: Response, event: string, data: unknown): void {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function redactForRole(order: OrderRecord, isCustomer: boolean) {
  if (isCustomer) {
    const { deliveryCodeAttempts: _a, ...rest } = order;
    return rest;
  }
  const { deliveryCode: _c, deliveryCodeAttempts: _a, ...rest } = order;
  return rest;
}

router.get('/available', requireApprovedCourier, (req: AuthenticatedRequest, res) => {
  const heartbeat = initSse(res);
  sendSse(res, 'connected', { ok: true });

  const onOrder = (payload: OrderRealtimeEvent) => {
    if (payload.order.status === 'searching' && !payload.order.courierId) {
      const {
        deliveryCode: _c,
        deliveryCodeAttempts: _a,
        recipientName: _n,
        recipientPhone: _p,
        customerId: _cu,
        ...redacted
      } = payload.order;
      sendSse(res, payload.type, { order: redacted });
    }
  };

  realtimeBus.on('order', onOrder);
  req.on('close', () => {
    clearInterval(heartbeat);
    realtimeBus.off('order', onOrder);
  });
});

router.get('/orders/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const orderId = String(req.params.id);
    const order = await orderRepository.findById(orderId);
    const courier = await courierRepository.findByUserId(req.user!.id);
    const isCustomer = order?.customerId === req.user!.id;
    const isCourier = Boolean(order?.courierId && courier && order.courierId === courier.id);
    if (!order || (!isCustomer && !isCourier)) {
      throw new HttpError(404, 'الطلب غير موجود');
    }

    const heartbeat = initSse(res);
    sendSse(res, 'order:snapshot', { order: redactForRole(order, isCustomer) });

    const onOrderUpdate = (payload: OrderRealtimeEvent) => {
      sendSse(res, payload.type, { order: redactForRole(payload.order, isCustomer) });
    };

    const channel = `order:${orderId}`;
    realtimeBus.on(channel, onOrderUpdate);
    req.on('close', () => {
      clearInterval(heartbeat);
      realtimeBus.off(channel, onOrderUpdate);
    });
  } catch (err) {
    next(err);
  }
});

export default router;
