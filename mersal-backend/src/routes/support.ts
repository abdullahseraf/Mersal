import { Router } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { complaintRepository } from '../repositories/complaintRepository';

const router = Router();
router.use(requireAuth);

const complaintSchema = z.object({
  category: z.string().trim().min(2).max(60),
  message: z.string().trim().min(5).max(2000),
});

router.get('/complaints/mine', async (req: AuthenticatedRequest, res, next) => {
  try {
    const complaints = await complaintRepository.listByUser(req.user!.id);
    res.json({ complaints });
  } catch (err) {
    next(err);
  }
});

router.post('/complaints', async (req: AuthenticatedRequest, res, next) => {
  try {
    const input = complaintSchema.parse(req.body);
    const complaint = await complaintRepository.create(
      req.user!.id,
      input.category,
      input.message
    );
    res.status(201).json({ complaint });
  } catch (err) {
    next(err);
  }
});

export default router;
