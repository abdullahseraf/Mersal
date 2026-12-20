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
const nextPhone = () => `0988${String(100000 + ++seq)}`;
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

async function registerUser(phone: string, name: string) {
  const norm = `+963${phone.replace(/^0/, '')}`;
  const s = await request(app).post(api('/auth/send-otp')).send({ phone, mode: 'register' });
  expect(s.status).toBe(200);
  const v = await request(app)
    .post(api('/auth/verify-otp'))
    .send({ phone, code: sent[norm], mode: 'register', name });
  expect(v.status).toBe(200);
  return { token: v.body.token as string, user: v.body.user };
}

describe('v2 spec: auth, validation, documents, geo, subscriptions, pricing', () => {
  let adminToken: string;

  beforeAll(async () => {
    const res = await request(app)
      .post(api('/admin/login'))
      .send({ email: 'admin@test.local', password: 'correct-horse-battery' });
    expect(res.status).toBe(200);
    adminToken = res.body.token;
  });

  it('blocks login for unregistered phone and enforces letters-only names + avatar', async () => {
    const unregistered = nextPhone();
    const loginAttempt = await request(app)
      .post(api('/auth/send-otp'))
      .send({ phone: unregistered, mode: 'login' });
    expect(loginAttempt.status).toBe(404);

    // Register with digits in name -> 400
    const badNorm = `+963${unregistered.replace(/^0/, '')}`;
    await request(app).post(api('/auth/send-otp')).send({ phone: unregistered, mode: 'register' });
    const badName = await request(app)
      .post(api('/auth/verify-otp'))
      .send({ phone: unregistered, code: sent[badNorm], mode: 'register', name: 'أحمد 123' });
    expect(badName.status).toBe(400);

    const { token } = await registerUser(nextPhone(), 'سارة محمد');
    const badPatch = await request(app)
      .patch(api('/users/me'))
      .set(auth(token))
      .send({ name: 'Sara@99' });
    expect(badPatch.status).toBe(400);

    const goodPatch = await request(app)
      .patch(api('/users/me'))
      .set(auth(token))
      .send({
        name: 'سارة علي',
        avatarUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ',
      });
    expect(goodPatch.status).toBe(200);
    expect(goodPatch.body.user.name).toBe('سارة علي');
    expect(goodPatch.body.user.avatarUrl).toContain('data:image/png');
  });

  it('blocks re-submitting courier registration while underReview and allows after rejection', async () => {
    const { token } = await registerUser(nextPhone(), 'خالد المندوب');
    const body = {
      fullName: 'خالد المندوب',
      nationalId: '0123456789',
      vehicleType: 'motorcycle',
      plateNumber: 'دمشق 301',
      idFrontUrl: 'data:image/jpeg;base64,abc',
      idBackUrl: 'data:image/jpeg;base64,def',
    };
    const r1 = await request(app).post(api('/couriers/me/register')).set(auth(token)).send(body);
    expect(r1.status).toBe(201);

    const r2 = await request(app).post(api('/couriers/me/register')).set(auth(token)).send(body);
    expect(r2.status).toBe(409);

    await request(app)
      .patch(api(`/admin/couriers/${r1.body.courier.id}`))
      .set(auth(adminToken))
      .send({ registrationStatus: 'rejected', rejectionReason: 'الصورة غير واضحة' });

    const r3 = await request(app).post(api('/couriers/me/register')).set(auth(token)).send(body);
    expect(r3.status).toBe(201);
  });

  it('filters available orders by coverage radius and blocks expired subscriptions', async () => {
    const customer = await registerUser(nextPhone(), 'عميل قريب');
    const courier = await registerUser(nextPhone(), 'مندوب دمشق');
    const reg = await request(app)
      .post(api('/couriers/me/register'))
      .set(auth(courier.token))
      .send({
        fullName: 'مندوب دمشق',
        nationalId: '55443322',
        vehicleType: 'car',
        plateNumber: 'دمشق 808',
      });

    await request(app)
      .patch(api(`/admin/couriers/${reg.body.courier.id}`))
      .set(auth(adminToken))
      .send({ registrationStatus: 'approved', extendDays: 30 });

    await request(app)
      .patch(api('/couriers/me/online'))
      .set(auth(courier.token))
      .send({ isOnline: true });
    await request(app)
      .patch(api('/couriers/me/coverage'))
      .set(auth(courier.token))
      .send({ radiusKm: 5 });
    await request(app)
      .patch(api('/couriers/me/location'))
      .set(auth(courier.token))
      .send({ latitude: 33.5138, longitude: 36.2765 });

    const nearOrder = await request(app)
      .post(api('/orders'))
      .set(auth(customer.token))
      .send({
        pickupAddress: 'المزة',
        pickupLatitude: 33.505,
        pickupLongitude: 36.265,
        dropoffAddress: 'المالكي',
        dropoffLatitude: 33.517,
        dropoffLongitude: 36.271,
        recipientName: 'وسام',
        recipientPhone: '0944555666',
        itemType: 'طرد',
        itemSize: 'small',
      });
    expect(nearOrder.status).toBe(201);

    const farOrder = await request(app)
      .post(api('/orders'))
      .set(auth(customer.token))
      .send({
        pickupAddress: 'ريف بعيد',
        pickupLatitude: 33.9,
        pickupLongitude: 36.8,
        dropoffAddress: 'دمشق',
        dropoffLatitude: 33.517,
        dropoffLongitude: 36.271,
        recipientName: 'رامي',
        recipientPhone: '0944777888',
        itemType: 'طرد',
        itemSize: 'small',
      });
    expect(farOrder.status).toBe(201);

    const avail = await request(app).get(api('/orders/available')).set(auth(courier.token));
    expect(avail.status).toBe(200);
    const ids = avail.body.orders.map((o: { id: string }) => o.id);
    expect(ids).toContain(nearOrder.body.order.id);
    expect(ids).not.toContain(farOrder.body.order.id);

    // Expire subscription by date -> blocks available & online
    await request(app)
      .patch(api(`/admin/couriers/${reg.body.courier.id}`))
      .set(auth(adminToken))
      .send({ subscriptionExpiresAt: new Date(Date.now() - 60_000).toISOString() });

    const blockedAvail = await request(app).get(api('/orders/available')).set(auth(courier.token));
    expect(blockedAvail.status).toBe(402);

    const blockedOnline = await request(app)
      .patch(api('/couriers/me/online'))
      .set(auth(courier.token))
      .send({ isOnline: true });
    expect(blockedOnline.status).toBe(402);
  });

  it('uses admin-configurable dynamic pricing for new orders', async () => {
    const patch = await request(app)
      .patch(api('/admin/pricing'))
      .set(auth(adminToken))
      .send({ smallFareSyp: 40000, fragileFeeSyp: 8000, perKmFeeSyp: 0 });
    expect(patch.status).toBe(200);
    expect(patch.body.pricing.smallFareSyp).toBe(40000);

    const pub = await request(app).get(api('/pricing'));
    expect(pub.status).toBe(200);
    expect(pub.body.pricing.smallFareSyp).toBe(40000);

    const customer = await registerUser(nextPhone(), 'زبون التسعير');
    const order = await request(app)
      .post(api('/orders'))
      .set(auth(customer.token))
      .send({
        pickupAddress: 'الشعلان',
        dropoffAddress: 'الميدان',
        recipientName: 'علي',
        recipientPhone: '0944999000',
        itemType: 'زجاج',
        itemSize: 'small',
        fragile: true,
      });
    expect(order.status).toBe(201);
    expect(order.body.order.totalPriceSyp).toBe(48000);
  });
});
