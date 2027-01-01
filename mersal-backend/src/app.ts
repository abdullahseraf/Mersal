import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import addressRoutes from './routes/addresses';
import orderRoutes from './routes/orders';
import courierRoutes from './routes/couriers';
import notificationRoutes from './routes/notifications';
import supportRoutes from './routes/support';
import adminRoutes from './routes/admin';
import eventsRoutes from './routes/events';
import pricingRoutes from './routes/pricing';
import geocodeRoutes from './routes/geocode';
import { errorHandler } from './middleware/error';

export interface AppOptions {
  /** Scales every rate limit (tests use a large value; production uses 1). */
  rateLimitMultiplier?: number;
}

export function createApp(options: AppOptions = {}) {
  const mult = options.rateLimitMultiplier ?? 1;
  const app = express();

  if (env.trustProxy > 0) app.set('trust proxy', env.trustProxy);

  const limiter = (windowMs: number, limit: number) =>
    rateLimit({
      windowMs,
      limit: limit * mult,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'طلبات كثيرة، حاول لاحقاً' },
    });

  app.use(helmet());
  app.use(cors({ origin: env.corsOrigins.length > 0 ? env.corsOrigins : false }));
  app.use('/api/v1/couriers/me/register', express.json({ limit: '1500kb' }));
  app.use('/api/v1/couriers/me/documents', express.json({ limit: '1500kb' }));
  app.use('/api/v1/users/me', express.json({ limit: '1000kb' }));
  app.use('/api/v1/auth/verify-otp', express.json({ limit: '1000kb' }));
  app.use(express.json({ limit: '20kb' }));
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));
  const generalLimiter = limiter(15 * 60 * 1000, 600);
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/v1/admin')) {
      next();
      return;
    }
    generalLimiter(req, res, next);
  });

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'mersal-backend', version: '1.0.0' });
  });

  app.use('/api/v1/auth/send-otp', limiter(60 * 60 * 1000, 10));
  app.use('/api/v1/auth/verify-otp', limiter(15 * 60 * 1000, 30));
  app.use('/api/v1/users/me/phone/send-otp', limiter(60 * 60 * 1000, 10));
  app.use('/api/v1/users/me/phone/verify-otp', limiter(15 * 60 * 1000, 30));
  app.use('/api/v1/admin/login', limiter(15 * 60 * 1000, 10));
  app.use('/api/v1/admin', limiter(15 * 60 * 1000, 1800));
  app.use('/api/v1/support', limiter(60 * 60 * 1000, 20));
  app.use('/api/v1/geocode', limiter(60 * 1000, 30));

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/addresses', addressRoutes);
  app.use('/api/v1/orders', orderRoutes);
  app.use('/api/v1/couriers', courierRoutes);
  app.use('/api/v1/notifications', notificationRoutes);
  app.use('/api/v1/support', supportRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use('/api/v1/events', eventsRoutes);
  app.use('/api/v1/pricing', pricingRoutes);
  app.use('/api/v1/geocode', geocodeRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  app.use(errorHandler);

  return app;
}
