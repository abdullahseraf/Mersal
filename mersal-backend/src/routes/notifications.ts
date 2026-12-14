import { Router } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { notificationRepository } from '../repositories/notificationRepository';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const list = await notificationRepository.listByUser(req.user!.id);
    res.json({ notifications: list });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', async (req: AuthenticatedRequest, res, next) => {
  try {
    const notification = await notificationRepository.markRead(
      String(req.params.id),
      req.user!.id
    );
    res.json({ notification });
  } catch (err) {
    next(err);
  }
});

export default router;
