import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { setSmsTransport } from '../src/services/sms';

const app = createApp({ rateLimitMultiplier: 1000 });
const api = (p: string) => `/api/v1${p}`;

const sent: Record<string, string> = {};
setSmsTransport((phone, msg) => {
  sent[phone] = msg.match(/\d{6}/)![0];
});

let seq = 0;
const nextPhone = () => `0966${String(100000 + ++seq)}`;
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

async function login(phone: string) {
  const norm = `+963${phone.replace(/^0/, '')}`;
  const s = await request(app).post(api('/auth/send-otp')).send({ phone });
  expect(s.status).toBe(200);
  const v = await request(app)
    .post(api('/auth/verify-otp'))
    .send({ phone, code: sent[norm] });
  expect(v.status).toBe(200);
  return { token: v.body.token as string, user: v.body.user };
}

describe('concurrency & transactional integrity (PostgreSQL)', () => {
  let customerToken: string;
  let courier1Token: string;
  let courier2Token: string;

  beforeAll(async () => {
    const adminLogin = await request(app)
      .post(api('/admin/login'))
      .send({ email: 'admin@test.local', password: 'correct-horse-battery' });
    const adminToken = adminLogin.body.token as string;

    customerToken = (await login(nextPhone())).token;

    const createApprovedOnlineCourier = async (label: string, plate: string) => {
      const c = await login(nextPhone());
      const reg = await request(app)
        .post(api('/couriers/me/register'))
        .set(auth(c.token))
        .send({
          fullName: label,
          nationalId: `NAT-${plate}`,
          vehicleType: 'motorcycle',
          plateNumber: plate,
        });
      expect(reg.status).toBe(201);
      const ap = await request(app)
        .patch(api(`/admin/couriers/${reg.body.courier.id}`))
        .set(auth(adminToken))
        .send({ registrationStatus: 'approved', subscriptionState: 'active' });
      expect(ap.status).toBe(200);
      const on = await request(app)
        .patch(api('/couriers/me/online'))
        .set(auth(c.token))
        .send({ isOnline: true });
      expect(on.status).toBe(200);
      return c.token;
    };

    courier1Token = await createApprovedOnlineCourier('مندوب أول', 'دمشق 901');
    courier2Token = await createApprovedOnlineCourier('مندوب ثاني', 'دمشق 902');
  });

  it('allows only one courier to accept the same order under concurrent requests', async () => {
    const created = await request(app)
      .post(api('/orders'))
      .set(auth(customerToken))
      .send({
        pickupAddress: 'المزة',
        dropoffAddress: 'المالكي',
        recipientName: 'رامي',
        recipientPhone: '0944222333',
        itemType: 'طرد',
        itemSize: 'small',
      });
    expect(created.status).toBe(201);
    const orderId = created.body.order.id as string;

    const [r1, r2] = await Promise.all([
      request(app).post(api(`/orders/${orderId}/accept`)).set(auth(courier1Token)),
      request(app).post(api(`/orders/${orderId}/accept`)).set(auth(courier2Token)),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);
  });

  it('prevents duplicate OTP verification under concurrent requests', async () => {
    const phone = nextPhone();
    const norm = `+963${phone.replace(/^0/, '')}`;
    const s = await request(app).post(api('/auth/send-otp')).send({ phone });
    expect(s.status).toBe(200);
    const code = sent[norm];

    const [v1, v2] = await Promise.all([
      request(app).post(api('/auth/verify-otp')).send({ phone, code }),
      request(app).post(api('/auth/verify-otp')).send({ phone, code }),
    ]);

    const statuses = [v1.status, v2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 400]);
  });
});
