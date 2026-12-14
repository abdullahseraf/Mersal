import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { db } from '../db/store';
import { CourierProfileRecord, UserRecord } from '../types';

export interface AuthPayload {
  userId: string;
}

export interface AuthenticatedRequest extends Request {
  user?: UserRecord;
  courier?: CourierProfileRecord;
}

const USER_AUDIENCE = 'mersal-user';
export const ADMIN_AUDIENCE = 'mersal-admin';

export function signToken(userId: string): string {
  return jwt.sign({ userId } satisfies AuthPayload, env.jwtSecret, {
    expiresIn: '30d',
    algorithm: 'HS256',
    audience: USER_AUDIENCE,
  });
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: missing Bearer token' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = jwt.verify(token, env.jwtSecret, {
      algorithms: ['HS256'],
      audience: USER_AUDIENCE,
    }) as AuthPayload;
    const user = db.read().users.find((u) => u.id === payload.userId);
    if (!user) {
      res.status(401).json({ error: 'Unauthorized: user not found' });
      return;
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized: invalid or expired token' });
  }
}

/**
 * Requires an authenticated user that has an APPROVED courier profile.
 * Role comes from the admin-approved profile, never from a self-service field.
 * Must run after requireAuth.
 */
export function requireApprovedCourier(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const courier = db.read().couriers.find((c) => c.userId === req.user!.id);
  if (!courier || courier.registrationStatus !== 'approved' || req.user!.role !== 'courier') {
    res.status(403).json({ error: 'هذه العملية متاحة للمندوبين المعتمدين فقط' });
    return;
  }
  req.courier = courier;
  next();
}
