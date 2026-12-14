import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { HttpError } from '../middleware/error';
import { ACTIVE_STATUSES } from '../services/orderStateMachine';

const router = Router();

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

// Phone changes are intentionally not accepted here: they require re-verifying
// ownership of the new number with an OTP (not implemented yet).
const updateMeSchema = z.object({ name: z.string().trim().min(2).max(60) }).strict();

router.patch('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const patch = updateMeSchema.parse(req.body);
  req.user!.name = patch.name;
  db.save();
  res.json({ user: req.user });
});

router.delete('/me', requireAuth, (req: AuthenticatedRequest, res, next) => {
  try {
    const data = db.read();
    const userId = req.user!.id;
    const courier = data.couriers.find((c) => c.userId === userId);

    const hasActiveOrders = data.orders.some(
      (o) =>
        ACTIVE_STATUSES.includes(o.status) &&
        (o.customerId === userId || (courier && o.courierId === courier.id))
    );
    if (hasActiveOrders) {
      throw new HttpError(409, 'لا يمكن حذف الحساب أثناء وجود طلبات نشطة');
    }

    // Personal data is removed; finished orders stay (anonymized) for accounting.
    for (const o of data.orders) {
      if (o.customerId === userId) {
        o.recipientName = '[محذوف]';
        o.recipientPhone = '';
        o.pickupAddress = '[محذوف]';
        o.dropoffAddress = '[محذوف]';
        o.notes = undefined;
      }
    }
    data.addresses = data.addresses.filter((a) => a.userId !== userId);
    data.notifications = data.notifications.filter((n) => n.userId !== userId);
    data.complaints = data.complaints.filter((c) => c.userId !== userId);
    delete data.favoritesByUser[userId];
    for (const ids of Object.keys(data.favoritesByUser)) {
      if (courier) {
        data.favoritesByUser[ids] = data.favoritesByUser[ids].filter((id) => id !== courier.id);
      }
    }
    data.couriers = data.couriers.filter((c) => c.userId !== userId);
    data.otps = data.otps.filter((o) => o.phone !== req.user!.phone);
    data.users = data.users.filter((u) => u.id !== userId);
    db.save();

    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;
