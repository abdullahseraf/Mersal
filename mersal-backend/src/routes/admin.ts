import { Router, Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { verifyPassword } from '../lib/password';
import { ADMIN_AUDIENCE } from '../middleware/auth';
import { HttpError } from '../middleware/error';
import { complaintRepository } from '../repositories/complaintRepository';
import { courierRepository } from '../repositories/courierRepository';
import { orderRepository } from '../repositories/orderRepository';
import { pricingRepository } from '../repositories/pricingRepository';
import { userRepository } from '../repositories/userRepository';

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

router.get('/stats', async (_req, res, next) => {
  try {
    const [totalUsers, courierStats, orderStats, complaintsCount, openComplaints] =
      await Promise.all([
        userRepository.countAll(),
        courierRepository.countStats(),
        orderRepository.getAdminStats(),
        complaintRepository.countAll(),
        complaintRepository.countOpen(),
      ]);

    res.json({
      totalUsers,
      ...courierStats,
      ...orderStats,
      complaintsCount,
      openComplaints,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/orders', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit ?? 200) || 200, 1), 500);
    const offset = Math.max(Number(req.query.offset ?? 0) || 0, 0);
    const orders = await orderRepository.listAllForAdmin({ limit, offset });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.patch('/orders/:id/status', async (req, res, next) => {
  try {
    // "delivered" is excluded: it is only reachable through the delivery-code check.
    const { status } = z
      .object({ status: z.enum(['accepted', 'picked_up', 'in_transit', 'cancelled', 'failed']) })
      .parse(req.body);

    const order = await orderRepository.adminUpdateStatus(String(req.params.id), status);
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.patch('/orders/:id/assign', async (req, res, next) => {
  try {
    const { courierId } = z.object({ courierId: z.string().min(1) }).parse(req.body);
    const order = await orderRepository.adminAssignCourier(String(req.params.id), courierId);
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.get('/couriers', async (_req, res, next) => {
  try {
    const couriers = await courierRepository.listAllForAdmin();
    res.json({ couriers });
  } catch (err) {
    next(err);
  }
});

router.get('/couriers/:id/documents', async (req, res, next) => {
  try {
    const documents = await courierRepository.getDocumentsForAdmin(String(req.params.id));
    if (!documents) throw new HttpError(404, 'المندوب غير موجود');
    res.json({ documents });
  } catch (err) {
    next(err);
  }
});

router.patch('/couriers/:id', async (req, res, next) => {
  try {
    const patch = z
      .object({
        registrationStatus: z.enum(['underReview', 'approved', 'rejected']).optional(),
        subscriptionState: z.enum(['trial', 'active', 'expired']).optional(),
        subscriptionStartsAt: z.string().datetime().optional(),
        subscriptionExpiresAt: z.string().datetime().optional(),
        isOnline: z.boolean().optional(),
        // Manual subscription activation until payments exist: extends the expiry by N days.
        extendDays: z.number().int().min(1).max(365).optional(),
        rejectionReason: z.string().trim().min(2).max(500).optional(),
      })
      .strict()
      .parse(req.body);

    const courier = await courierRepository.adminUpdateCourier(String(req.params.id), patch);
    res.json({ courier });
  } catch (err) {
    next(err);
  }
});

router.get('/users', async (_req, res, next) => {
  try {
    const users = await userRepository.listAllForAdmin();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

router.get('/complaints', async (_req, res, next) => {
  try {
    const complaints = await complaintRepository.listAllForAdmin();
    res.json({ complaints });
  } catch (err) {
    next(err);
  }
});

router.patch('/complaints/:id', async (req, res, next) => {
  try {
    const { status, adminNote } = z
      .object({
        status: z.enum(['open', 'resolved']),
        adminNote: z.string().trim().max(1000).optional(),
      })
      .strict()
      .parse(req.body);
    const complaint = await complaintRepository.updateStatus(
      String(req.params.id),
      status,
      adminNote
    );
    res.json({ complaint });
  } catch (err) {
    next(err);
  }
});

router.get('/pricing', async (_req, res, next) => {
  try {
    const pricing = await pricingRepository.get();
    res.json({ pricing });
  } catch (err) {
    next(err);
  }
});

router.patch('/pricing', async (req, res, next) => {
  try {
    const patch = z
      .object({
        smallFareSyp: z.number().int().min(0).max(10_000_000).optional(),
        mediumFareSyp: z.number().int().min(0).max(10_000_000).optional(),
        largeFareSyp: z.number().int().min(0).max(10_000_000).optional(),
        fragileFeeSyp: z.number().int().min(0).max(10_000_000).optional(),
        perKmFeeSyp: z.number().int().min(0).max(1_000_000).optional(),
      })
      .strict()
      .parse(req.body);
    const pricing = await pricingRepository.update(patch);
    res.json({ pricing });
  } catch (err) {
    next(err);
  }
});

export default router;
