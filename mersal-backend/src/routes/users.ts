import { Router } from 'express';
import { z } from 'zod';
import { imageDataUrl, lettersOnlyName } from '../lib/validation';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { userRepository } from '../repositories/userRepository';

const router = Router();

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

// Phone changes are intentionally not accepted here: they require re-verifying
// ownership of the new number with an OTP (not implemented yet).
const updateMeSchema = z
  .object({
    name: lettersOnlyName.optional(),
    avatarUrl: imageDataUrl.nullable().optional(),
  })
  .strict()
  .refine((v) => v.name !== undefined || v.avatarUrl !== undefined, 'يرجى تحديد حقل للتعديل');

router.patch('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const patch = updateMeSchema.parse(req.body);
    const user = await userRepository.updateProfile(req.user!.id, patch);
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
