import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { newId } from '../lib/ids';
import { HttpError } from '../middleware/error';

const router = Router();

router.use(requireAuth);

router.get('/', (req: AuthenticatedRequest, res) => {
  const list = db.read().addresses.filter((a) => a.userId === req.user!.id);
  res.json({ addresses: list });
});

const createAddressSchema = z.object({
  label: z.string().trim().min(2).max(40),
  area: z.string().trim().min(2).max(60).default('دمشق'),
  details: z.string().trim().min(4).max(200),
  latitude: z.number().min(-90).max(90).default(33.51),
  longitude: z.number().min(-180).max(180).default(36.28),
  isDefault: z.boolean().default(false),
});

router.post('/', (req: AuthenticatedRequest, res) => {
  const input = createAddressSchema.parse(req.body);
  const data = db.read();

  if (data.addresses.filter((a) => a.userId === req.user!.id).length >= 20) {
    throw new HttpError(409, 'وصلت للحد الأقصى من العناوين');
  }

  if (input.isDefault) {
    data.addresses.forEach((a) => {
      if (a.userId === req.user!.id) a.isDefault = false;
    });
  }

  const address = {
    id: newId('addr'),
    userId: req.user!.id,
    ...input,
  };
  data.addresses.unshift(address);
  db.save();

  res.status(201).json({ address });
});

router.patch('/:id', (req: AuthenticatedRequest, res, next) => {
  try {
    const patch = createAddressSchema.partial().parse(req.body);
    const data = db.read();
    const addr = data.addresses.find((a) => a.id === req.params.id && a.userId === req.user!.id);
    if (!addr) throw new HttpError(404, 'العنوان غير موجود');

    if (patch.isDefault) {
      data.addresses.forEach((a) => {
        if (a.userId === req.user!.id) a.isDefault = false;
      });
    }

    Object.assign(addr, patch);
    db.save();
    res.json({ address: addr });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', (req: AuthenticatedRequest, res, next) => {
  try {
    const data = db.read();
    const before = data.addresses.length;
    data.addresses = data.addresses.filter(
      (a) => !(a.id === req.params.id && a.userId === req.user!.id)
    );
    if (data.addresses.length === before) throw new HttpError(404, 'العنوان غير موجود');
    db.save();
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;
