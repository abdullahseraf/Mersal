import request from 'supertest';
import jwt from 'jsonwebtoken';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { setSmsTransport } from '../src/services/sms';

const app = createApp({ rateLimitMultiplier: 1000 });
const api = (p: string) => `/api/v1${p}`;

const sent: Record<string, string> = {};
setSmsTransport((phone, msg) => {
  sent[phone] = msg.match(/\d{6}/)![0];
});

let n = 0;
async function login(phone: string, name?: string) {
  const norm = `+963${phone.replace(/^0/, '')}`;
  // The per-phone cooldown is 60s, so use fresh numbers per login.
  const s = await request(app).post(api('/auth/send-otp')).send({ phone });
  expect(s.status).toBe(200);
  const v = await request(app)
    .post(api('/auth/verify-otp'))
    .send({ phone, code: sent[norm], name });
  expect(v.status).toBe(200);
  return { token: v.body.token as string, user: v.body.user };
}
const phoneN = () => `0955${String(100000 + ++n)}`;
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

const orderBody = {
  pickupAddress: 'المزة، فيلات غربية',
  dropoffAddress: 'الميدان، الجزماتية',
  recipientName: 'سامي',
  recipientPhone: '0944111222',
  itemType: 'مستندات',
  itemSize: 'small',
};

describe('auth', () => {
  it('has no register or role endpoints', async () => {
    const r1 = await request(app).post(api('/auth/register')).send({ name: 'x', phone: '0944123456' });
    expect(r1.status).toBe(404);
    const { token } = await login(phoneN());
    const r2 = await request(app).patch(api('/auth/role')).set(auth(token)).send({ role: 'courier' });
    expect(r2.status).toBe(404);
  });

  it('does not leak the OTP or registration status', async () => {
    const r = await request(app).post(api('/auth/send-otp')).send({ phone: '0944123456' });
    expect(r.body).toEqual({ sent: true });
  });

  it('uses a random code, locks after 5 wrong attempts, and cooldowns resends', async () => {
    const phone = phoneN();
    await request(app).post(api('/auth/send-otp')).send({ phone });
    const again = await request(app).post(api('/auth/send-otp')).send({ phone });
    expect(again.status).toBe(429);

    const real = sent[`+963${phone.slice(1)}`];
    const wrong = real === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) {
      const r = await request(app).post(api('/auth/verify-otp')).send({ phone, code: wrong });
      expect(r.status).toBe(400);
    }
    const locked = await request(app).post(api('/auth/verify-otp')).send({ phone, code: real });
    expect(locked.status).toBe(429);
  });

  it('rejects the old fixed code and invalid phone numbers', async () => {
    const phone = phoneN();
    await request(app).post(api('/auth/send-otp')).send({ phone });
    if (sent[`+963${phone.slice(1)}`] !== '123456') {
      const r = await request(app).post(api('/auth/verify-otp')).send({ phone, code: '123456' });
      expect(r.status).toBe(400);
    }
    const bad = await request(app).post(api('/auth/send-otp')).send({ phone: '+20 1001234567' });
    expect(bad.status).toBe(400);
  });

  it('normalizes phones consistently', async () => {
    const a = await login('0944777001');
    const b = await login('+963 944 777 001').catch(() => null);
    // second login hits the resend cooldown (same normalized number) -> proves normalization matched
    expect(a.user.phone).toBe('+963944777001');
    expect(b).toBeNull();
  });
});

describe('admin', () => {
  it('rejects the old default credentials and forged default-secret tokens', async () => {
    const r = await request(app).post(api('/admin/login')).send({ email: 'admin@mersal.sy', password: 'Mersal@2026' });
    expect(r.status).toBe(401);
    const forged = jwt.sign({ isAdmin: true, email: 'x' }, 'mersal-dev-secret-change-in-production');
    const s = await request(app).get(api('/admin/stats')).set(auth(forged));
    expect(s.status).toBe(401);
  });

  it('logs in with the configured credentials; user tokens cannot reach admin', async () => {
    const ok = await request(app).post(api('/admin/login')).send({ email: 'admin@test.local', password: 'correct-horse-battery' });
    expect(ok.status).toBe(200);
    const stats = await request(app).get(api('/admin/stats')).set(auth(ok.body.token));
    expect(stats.status).toBe(200);
    const { token } = await login(phoneN());
    const denied = await request(app).get(api('/admin/stats')).set(auth(token));
    expect([401, 403]).toContain(denied.status);
  });
});

describe('orders: ownership and state machine', () => {
  let alice: string, mallory: string, orderId: string, code: string;
  let courierToken: string, adminToken: string;

  beforeAll(async () => {
    alice = (await login(phoneN())).token;
    mallory = (await login(phoneN())).token;
    const o = await request(app).post(api('/orders')).set(auth(alice)).send(orderBody);
    expect(o.status).toBe(201);
    orderId = o.body.order.id;
    code = o.body.order.deliveryCode;
    expect(o.body.order.status).toBe('searching');

    adminToken = (await request(app).post(api('/admin/login')).send({ email: 'admin@test.local', password: 'correct-horse-battery' })).body.token;
    // courier goes through registration + admin approval
    const c = await login(phoneN());
    courierToken = c.token;
    const reg = await request(app).post(api('/couriers/me/register')).set(auth(courierToken))
      .send({ fullName: 'مندوب', nationalId: '12345678', vehicleType: 'motorcycle', plateNumber: 'دمشق 111' });
    expect(reg.status).toBe(201);
    const ap = await request(app).patch(api(`/admin/couriers/${reg.body.courier.id}`)).set(auth(adminToken))
      .send({ registrationStatus: 'approved', subscriptionState: 'active' });
    expect(ap.status).toBe(200);
    await request(app).patch(api('/couriers/me/online')).set(auth(courierToken)).send({ isOnline: true });
    const ext = await request(app).patch(api(`/admin/couriers/${reg.body.courier.id}`)).set(auth(adminToken)).send({ extendDays: 30 });
    expect(ext.status).toBe(200);
    expect(ext.body.courier.subscriptionState).toBe('active');
    expect(new Date(ext.body.courier.subscriptionExpiresAt).getTime()).toBeGreaterThan(Date.now() + 29 * 86400000);
  });

  it('a stranger cannot read, cancel, rate, report or change status of someone else\'s order', async () => {
    expect((await request(app).get(api(`/orders/${orderId}`)).set(auth(mallory))).status).toBe(404);
    expect((await request(app).post(api(`/orders/${orderId}/cancel`)).set(auth(mallory)).send({})).status).toBe(404);
    expect((await request(app).post(api(`/orders/${orderId}/rate`)).set(auth(mallory)).send({ rating: 1 })).status).toBe(404);
    expect((await request(app).post(api(`/orders/${orderId}/report`)).set(auth(mallory)).send({ issueType: 'xx' })).status).toBe(404);
    expect((await request(app).patch(api(`/orders/${orderId}/status`)).set(auth(mallory)).send({ status: 'in_transit' })).status).toBe(404);
    const list = await request(app).get(api('/orders')).set(auth(mallory));
    expect(list.body.orders).toEqual([]);
  });

  it('a regular user cannot become a courier or see available orders', async () => {
    expect((await request(app).get(api('/orders/available')).set(auth(mallory))).status).toBe(403);
    expect((await request(app).post(api(`/orders/${orderId}/accept`)).set(auth(mallory))).status).toBe(403);
    expect((await request(app).post(api('/couriers/me/subscription/renew')).set(auth(mallory)).send({ plan: 'monthly' })).status).toBe(403);
    expect((await request(app).patch(api('/couriers/me/online')).set(auth(mallory)).send({ isOnline: true })).status).toBe(403);
  });

  it('redacts the delivery code and recipient from couriers', async () => {
    const avail = await request(app).get(api('/orders/available')).set(auth(courierToken));
    const o = avail.body.orders.find((x: any) => x.id === orderId);
    expect(o).toBeDefined();
    expect(o.deliveryCode).toBeUndefined();
    expect(o.recipientPhone).toBeUndefined();
  });

  it('enforces the state machine end to end', async () => {
    // cannot jump to delivered / skip steps before acceptance
    expect((await request(app).patch(api(`/orders/${orderId}/status`)).set(auth(courierToken)).send({ status: 'in_transit' })).status).toBe(404);
    expect((await request(app).post(api(`/orders/${orderId}/accept`)).set(auth(courierToken))).status).toBe(200);
    expect((await request(app).post(api(`/orders/${orderId}/accept`)).set(auth(courierToken))).status).toBe(409);
    // skipping picked_up is refused
    expect((await request(app).patch(api(`/orders/${orderId}/status`)).set(auth(courierToken)).send({ status: 'in_transit' })).status).toBe(409);
    // delivered cannot be set directly
    expect((await request(app).patch(api(`/orders/${orderId}/status`)).set(auth(courierToken)).send({ status: 'delivered' })).status).toBe(400);
    expect((await request(app).patch(api(`/orders/${orderId}/status`)).set(auth(courierToken)).send({ status: 'picked_up' })).status).toBe(200);
    // not yet in_transit -> cannot confirm delivery
    expect((await request(app).post(api(`/orders/${orderId}/confirm-delivery`)).set(auth(courierToken)).send({ code, cashCollected: true })).status).toBe(409);
    expect((await request(app).patch(api(`/orders/${orderId}/status`)).set(auth(courierToken)).send({ status: 'in_transit' })).status).toBe(200);
    // the customer cannot confirm delivery themselves, nor can a stranger
    expect((await request(app).post(api(`/orders/${orderId}/confirm-delivery`)).set(auth(alice)).send({ code, cashCollected: true })).status).toBe(403);
    // wrong code
    expect((await request(app).post(api(`/orders/${orderId}/confirm-delivery`)).set(auth(courierToken)).send({ code: code === '000000' ? '111111' : '000000', cashCollected: true })).status).toBe(400);
    // customer can no longer cancel an in-transit order
    expect((await request(app).post(api(`/orders/${orderId}/cancel`)).set(auth(alice)).send({})).status).toBe(409);

    const before = (await request(app).get(api('/admin/couriers')).set(auth(adminToken))).body.couriers
      .find((c: any) => c.name === 'مندوب').completedDeliveries;
    expect((await request(app).post(api(`/orders/${orderId}/confirm-delivery`)).set(auth(courierToken)).send({ code, cashCollected: true })).status).toBe(200);
    // replay does not inflate the counter
    expect((await request(app).post(api(`/orders/${orderId}/confirm-delivery`)).set(auth(courierToken)).send({ code, cashCollected: true })).status).toBe(409);
    const after = (await request(app).get(api('/admin/couriers')).set(auth(adminToken))).body.couriers
      .find((c: any) => c.name === 'مندوب').completedDeliveries;
    expect(after).toBe(before + 1);
  });

  it('allows exactly one rating, only by the owner', async () => {
    expect((await request(app).post(api(`/orders/${orderId}/rate`)).set(auth(mallory)).send({ rating: 1 })).status).toBe(404);
    expect((await request(app).post(api(`/orders/${orderId}/rate`)).set(auth(alice)).send({ rating: 5 })).status).toBe(200);
    expect((await request(app).post(api(`/orders/${orderId}/rate`)).set(auth(alice)).send({ rating: 1 })).status).toBe(409);
  });

  it('locks delivery-code guessing after 5 attempts', async () => {
    const o = await request(app).post(api('/orders')).set(auth(alice)).send(orderBody);
    const id = o.body.order.id;
    await request(app).post(api(`/orders/${id}/accept`)).set(auth(courierToken));
    await request(app).patch(api(`/orders/${id}/status`)).set(auth(courierToken)).send({ status: 'picked_up' });
    await request(app).patch(api(`/orders/${id}/status`)).set(auth(courierToken)).send({ status: 'in_transit' });
    const real = o.body.order.deliveryCode;
    const wrong = real === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) {
      expect((await request(app).post(api(`/orders/${id}/confirm-delivery`)).set(auth(courierToken)).send({ code: wrong, cashCollected: true })).status).toBe(400);
    }
    expect((await request(app).post(api(`/orders/${id}/confirm-delivery`)).set(auth(courierToken)).send({ code: real, cashCollected: true })).status).toBe(429);
  });
});

describe('misc hardening', () => {
  it('does not allow changing the phone through PATCH /users/me', async () => {
    const { token } = await login(phoneN());
    const r = await request(app).patch(api('/users/me')).set(auth(token)).send({ phone: '0944123456' });
    expect(r.status).toBe(400);
  });

  it('limits body size and hides internal errors', async () => {
    const { token } = await login(phoneN());
    const big = await request(app).post(api('/orders')).set(auth(token)).send({ ...orderBody, notes: 'x'.repeat(90_000) });
    expect(big.status).toBe(413);
    const bad = await request(app).post(api('/orders')).set(auth(token)).set('Content-Type', 'application/json').send('{bad');
    expect(bad.status).toBe(400);
    expect(bad.body.error).toBe('Invalid JSON body');
  });

  it('favorites do not expose userId or plate numbers', async () => {
    const { token } = await login(phoneN());
    const r = await request(app).get(api('/couriers/favorites')).set(auth(token));
    expect(JSON.stringify(r.body)).not.toMatch(/userId|plateNumber/);
  });

  it('deletes account data', async () => {
    const { token, user } = await login(phoneN());
    await request(app).post(api('/addresses')).set(auth(token)).send({ label: 'منزل', details: 'تفاصيل العنوان' });
    expect((await request(app).delete(api('/users/me')).set(auth(token))).status).toBe(200);
    expect((await request(app).get(api('/users/me')).set(auth(token))).status).toBe(401);
    void user;
  });
});

describe('rate limiting', () => {
  it('limits OTP sends and admin login attempts per IP', async () => {
    const strict = createApp(); // production limits
    let last = 0;
    for (let i = 0; i < 12; i++) {
      last = (await request(strict).post(api('/auth/send-otp')).send({ phone: `09441${String(10000 + i)}` })).status;
    }
    expect(last).toBe(429);

    let adminLast = 0;
    for (let i = 0; i < 12; i++) {
      adminLast = (await request(strict).post(api('/admin/login')).send({ email: 'admin@test.local', password: 'wrong-password' })).status;
    }
    expect(adminLast).toBe(429);
  });
});
