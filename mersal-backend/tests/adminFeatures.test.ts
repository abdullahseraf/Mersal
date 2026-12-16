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
const nextPhone = () => `0977${String(100000 + ++seq)}`;
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

async function login(phone: string, name?: string) {
  const norm = `+963${phone.replace(/^0/, '')}`;
  await request(app).post(api('/auth/send-otp')).send({ phone });
  const v = await request(app)
    .post(api('/auth/verify-otp'))
    .send({ phone, code: sent[norm], name });
  return { token: v.body.token as string, user: v.body.user };
}

describe('admin document review, order assignment, and complaints', () => {
  let adminToken: string;

  beforeAll(async () => {
    const res = await request(app)
      .post(api('/admin/login'))
      .send({ email: 'admin@test.local', password: 'correct-horse-battery' });
    expect(res.status).toBe(200);
    adminToken = res.body.token;
  });

  it('stores courier documents, supports rejection with reason, approval, and notifications', async () => {
    const { token } = await login(nextPhone(), 'سامر المندوب');
    const reg = await request(app)
      .post(api('/couriers/me/register'))
      .set(auth(token))
      .send({
        fullName: 'سامر المندوب',
        nationalId: '01020304050',
        vehicleType: 'motorcycle',
        plateNumber: 'دمشق 555',
        idFrontUrl: 'https://example.com/id-front.jpg',
        licenseUrl: 'https://example.com/license.jpg',
      });
    expect(reg.status).toBe(201);

    const list1 = await request(app).get(api('/admin/couriers')).set(auth(adminToken));
    const found = list1.body.couriers.find((c: { id: string }) => c.id === reg.body.courier.id);
    expect(found.nationalId).toBe('01020304050');
    expect(found.idFrontUrl).toBe('https://example.com/id-front.jpg');
    expect(found.licenseUrl).toBe('https://example.com/license.jpg');

    const rej = await request(app)
      .patch(api(`/admin/couriers/${found.id}`))
      .set(auth(adminToken))
      .send({ registrationStatus: 'rejected', rejectionReason: 'صورة الرخصة غير واضحة' });
    expect(rej.status).toBe(200);
    expect(rej.body.courier.rejectionReason).toBe('صورة الرخصة غير واضحة');

    const notifs1 = await request(app).get(api('/notifications')).set(auth(token));
    expect(notifs1.body.notifications.length).toBeGreaterThanOrEqual(1);
    expect(notifs1.body.notifications[0].type).toBe('document');

    const appRes = await request(app)
      .patch(api(`/admin/couriers/${found.id}`))
      .set(auth(adminToken))
      .send({ registrationStatus: 'approved' });
    expect(appRes.status).toBe(200);
    expect(appRes.body.courier.rejectionReason).toBeUndefined();
  });

  it('allows manual courier assignment and complaint resolution', async () => {
    const customer = await login(nextPhone(), 'ليلى');
    const courierUser = await login(nextPhone(), 'طارق');
    const reg = await request(app)
      .post(api('/couriers/me/register'))
      .set(auth(courierUser.token))
      .send({
        fullName: 'طارق',
        nationalId: '99887766',
        vehicleType: 'car',
        plateNumber: 'دمشق 777',
      });
    await request(app)
      .patch(api(`/admin/couriers/${reg.body.courier.id}`))
      .set(auth(adminToken))
      .send({ registrationStatus: 'approved' });

    const orderRes = await request(app)
      .post(api('/orders'))
      .set(auth(customer.token))
      .send({
        pickupAddress: 'المالكي',
        dropoffAddress: 'المزة',
        recipientName: 'وسيم',
        recipientPhone: '0944333444',
        itemType: 'طرد',
        itemSize: 'medium',
      });
    expect(orderRes.status).toBe(201);

    const assignRes = await request(app)
      .patch(api(`/admin/orders/${orderRes.body.order.id}/assign`))
      .set(auth(adminToken))
      .send({ courierId: reg.body.courier.id });
    expect(assignRes.status).toBe(200);
    expect(assignRes.body.order.status).toBe('accepted');
    expect(assignRes.body.order.courierId).toBe(reg.body.courier.id);

    const cmpRes = await request(app)
      .post(api('/support/complaints'))
      .set(auth(customer.token))
      .send({ category: 'تأخر', message: 'تأخر بسيط في استلام الطلب' });
    expect(cmpRes.status).toBe(201);

    const resolveRes = await request(app)
      .patch(api(`/admin/complaints/${cmpRes.body.complaint.id}`))
      .set(auth(adminToken))
      .send({ status: 'resolved', adminNote: 'تم التواصل مع المندوب' });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.complaint.status).toBe('resolved');
    expect(resolveRes.body.complaint.adminNote).toBe('تم التواصل مع المندوب');
  });
});
