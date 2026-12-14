import { Router, Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { db } from '../db/store';
import { verifyPassword } from '../lib/password';
import { ADMIN_AUDIENCE } from '../middleware/auth';
import { HttpError } from '../middleware/error';
import { canTransition, isTerminal } from '../services/orderStateMachine';

const router = Router();

interface AdminPayload {
  isAdmin: true;
  email: string;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'غير مصرح بالدخول' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = jwt.verify(token, env.jwtSecret, {
      algorithms: ['HS256'],
      audience: ADMIN_AUDIENCE,
    }) as AdminPayload;
    if (!payload?.isAdmin) {
      res.status(403).json({ error: 'صلاحية المشرف مطلوبة' });
      return;
    }
    next();
  } catch {
    res.status(401).json({ error: 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً' });
  }
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(200),
});

router.post('/login', (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    // Always run the hash check so timing does not reveal whether the email matched.
    const passwordOk = verifyPassword(password, env.adminPasswordHash);
    const emailOk = email.trim().toLowerCase() === env.adminEmail.toLowerCase();
    if (!emailOk || !passwordOk) {
      throw new HttpError(401, 'البريد الإلكتروني أو كلمة المرور غير صحيحة');
    }
    const token = jwt.sign({ isAdmin: true, email } satisfies AdminPayload, env.jwtSecret, {
      expiresIn: '12h',
      algorithm: 'HS256',
      audience: ADMIN_AUDIENCE,
    });
    res.json({ token, admin: { email } });
  } catch (err) {
    next(err);
  }
});

router.use(requireAdmin);

router.get('/stats', (_req, res) => {
  const data = db.read();
  const activeStatuses = ['searching', 'accepted', 'picked_up', 'in_transit'];
  const activeOrders = data.orders.filter((o) => activeStatuses.includes(o.status)).length;
  const deliveredOrders = data.orders.filter((o) => o.status === 'delivered');
  const totalRevenueSyp = deliveredOrders.reduce((sum, o) => sum + o.totalPriceSyp, 0);
  const onlineCouriers = data.couriers.filter((c) => c.isOnline).length;
  const pendingCouriers = data.couriers.filter((c) => c.registrationStatus === 'underReview').length;

  res.json({
    totalUsers: data.users.length,
    totalCouriers: data.couriers.length,
    onlineCouriers,
    pendingCouriers,
    totalOrders: data.orders.length,
    activeOrders,
    deliveredCount: deliveredOrders.length,
    totalRevenueSyp,
    complaintsCount: data.complaints.length,
  });
});

router.get('/orders', (_req, res) => {
  const data = db.read();
  res.json({ orders: data.orders });
});

router.patch('/orders/:id/status', (req, res, next) => {
  try {
    // "delivered" is excluded: it is only reachable through the delivery-code check.
    const { status } = z
      .object({ status: z.enum(['accepted', 'picked_up', 'in_transit', 'cancelled', 'failed']) })
      .parse(req.body);

    const data = db.read();
    const order = data.orders.find((o) => o.id === req.params.id);
    if (!order) throw new HttpError(404, 'الطلب غير موجود');

    // Admin may cancel/fail any open order; otherwise the normal state machine applies.
    const adminOverride = (status === 'cancelled' || status === 'failed') && !isTerminal(order.status);
    if (!adminOverride && !canTransition(order.status, status)) {
      throw new HttpError(409, `لا يمكن الانتقال من ${order.status} إلى ${status}`);
    }

    order.status = status;
    order.updatedAt = new Date().toISOString();
    db.save();
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.get('/couriers', (_req, res) => {
  res.json({ couriers: db.read().couriers });
});

router.patch('/couriers/:id', (req, res, next) => {
  try {
    const patch = z
      .object({
        registrationStatus: z.enum(['underReview', 'approved', 'rejected']).optional(),
        subscriptionState: z.enum(['trial', 'active', 'expired']).optional(),
        isOnline: z.boolean().optional(),
        // Manual subscription activation until payments exist: extends the expiry by N days.
        extendDays: z.number().int().min(1).max(365).optional(),
      })
      .strict()
      .parse(req.body);

    const data = db.read();
    const courier = data.couriers.find((c) => c.id === req.params.id);
    if (!courier) throw new HttpError(404, 'المندوب غير موجود');

    const { extendDays, ...fields } = patch;
    Object.assign(courier, fields);
    if (extendDays) {
      const base = Math.max(Date.now(), new Date(courier.subscriptionExpiresAt).getTime());
      courier.subscriptionExpiresAt = new Date(base + extendDays * 86400 * 1000).toISOString();
      courier.subscriptionState = 'active';
    }
    // The user role follows the admin decision; users can never promote themselves.
    if (patch.registrationStatus) {
      const user = data.users.find((u) => u.id === courier.userId);
      if (user) user.role = patch.registrationStatus === 'approved' ? 'courier' : 'customer';
      if (patch.registrationStatus !== 'approved') courier.isOnline = false;
    }
    if (patch.isOnline && courier.registrationStatus !== 'approved') courier.isOnline = false;
    db.save();
    res.json({ courier });
  } catch (err) {
    next(err);
  }
});

router.get('/users', (_req, res) => {
  res.json({ users: db.read().users });
});

router.get('/complaints', (_req, res) => {
  res.json({ complaints: db.read().complaints });
});

export default router;
