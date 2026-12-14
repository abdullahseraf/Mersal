import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store';
import { newId } from '../lib/ids';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';

const router = Router();
router.use(requireAuth);

const complaintSchema = z.object({
  category: z.string().trim().min(2).max(60),
  message: z.string().trim().min(5).max(2000),
});

router.post('/complaints', (req: AuthenticatedRequest, res) => {
  const input = complaintSchema.parse(req.body);
  const data = db.read();
  const complaint = {
    id: newId('cmp'),
    userId: req.user!.id,
    ...input,
    createdAt: new Date().toISOString(),
  };
  data.complaints.unshift(complaint);
  db.save();
  res.status(201).json({ complaint });
});

export default router;
