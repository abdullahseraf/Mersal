import { Router } from 'express';
import { pricingRepository } from '../repositories/pricingRepository';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const pricing = await pricingRepository.get();
    res.json({ pricing });
  } catch (err) {
    next(err);
  }
});

export default router;
