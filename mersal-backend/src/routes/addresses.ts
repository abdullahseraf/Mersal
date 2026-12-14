import { Router } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { addressRepository } from '../repositories/addressRepository';

const router = Router();

router.use(requireAuth);

router.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const list = await addressRepository.listByUser(req.user!.id);
    res.json({ addresses: list });
  } catch (err) {
    next(err);
  }
});

const createAddressSchema = z.object({
  label: z.string().trim().min(2).max(40),
  area: z.string().trim().min(2).max(60).default('دمشق'),
  details: z.string().trim().min(4).max(200),
  latitude: z.number().min(-90).max(90).default(33.51),
  longitude: z.number().min(-180).max(180).default(36.28),
  isDefault: z.boolean().default(false),
});

router.post('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const input = createAddressSchema.parse(req.body);
    const address = await addressRepository.createForUser(req.user!.id, input);
    res.status(201).json({ address });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const patch = createAddressSchema.partial().parse(req.body);
    const address = await addressRepository.updateForUser(
      String(req.params.id),
      req.user!.id,
      patch
    );
    res.json({ address });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    await addressRepository.deleteForUser(String(req.params.id), req.user!.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;
