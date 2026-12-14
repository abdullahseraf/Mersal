import { Router } from 'express';
import { db } from '../db/store';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { HttpError } from '../middleware/error';

const router = Router();
router.use(requireAuth);

router.get('/', (req: AuthenticatedRequest, res) => {
  const list = db.read().notifications.filter((n) => n.userId === req.user!.id);
  res.json({ notifications: list });
});

router.patch('/:id/read', (req: AuthenticatedRequest, res, next) => {
  try {
    const data = db.read();
    const item = data.notifications.find(
      (n) => n.id === req.params.id && n.userId === req.user!.id
    );
    if (!item) throw new HttpError(404, 'الإشعار غير موجود');
    item.unread = false;
    db.save();
    res.json({ notification: item });
  } catch (err) {
    next(err);
  }
});

export default router;
