import { Router } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { userRepository } from '../repositories/userRepository';

const router = Router();

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

// Phone changes are intentionally not accepted here: they require re-verifying
// ownership of the new number with an OTP (not implemented yet).
const updateMeSchema = z.object({ name: z.string().trim().min(2).max(60) }).strict();

router.patch('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const patch = updateMeSchema.parse(req.body);
    const user = await userRepository.updateName(req.user!.id, patch.name);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.delete('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    await userRepository.deleteAccountWithAnonymization(req.user!.id, req.user!.phone);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;
