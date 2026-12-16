import { env } from '../config/env';
import { HttpError } from '../middleware/error';

export type SmsTransport = (phone: string, message: string) => Promise<void> | void;

async function sendViaTwilio(phone: string, message: string): Promise<void> {
  const { twilioAccountSid, twilioAuthToken, twilioFromNumber } = env.sms;
  if (!twilioAccountSid || !twilioAuthToken || !twilioFromNumber) {
    throw new HttpError(503, 'إعدادات خدمة الرسائل (Twilio) غير مكتملة');
  }
  const url = `https://api.twilio.com/2010-04-01/Accounts/${twilioAccountSid}/Messages.json`;
  const auth = Buffer.from(`${twilioAccountSid}:${twilioAuthToken}`).toString('base64');
  const body = new URLSearchParams({
    To: phone,
    From: twilioFromNumber,
    Body: message,
  });

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });
  if (!res.ok) {
    throw new HttpError(502, 'تعذر إرسال رسالة التحقق عبر مزود SMS');
  }
}

async function sendViaWebhook(phone: string, message: string): Promise<void> {
  const { webhookUrl, webhookToken } = env.sms;
  if (!webhookUrl) {
    throw new HttpError(503, 'إعدادات خدمة الرسائل (Webhook) غير مكتملة');
  }
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (webhookToken) headers.Authorization = `Bearer ${webhookToken}`;

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({ to: phone, message }),
  });
  if (!res.ok) {
    throw new HttpError(502, 'تعذر إرسال رسالة التحقق عبر مزود SMS');
  }
}

const defaultTransport: SmsTransport = async (phone, message) => {
  if (env.sms.provider === 'twilio') {
    await sendViaTwilio(phone, message);
    return;
  }
  if (env.sms.provider === 'webhook') {
    await sendViaWebhook(phone, message);
    return;
  }
  if (env.isProduction && !env.sms.allowConsoleInProd) {
    throw new HttpError(503, 'خدمة الرسائل غير مفعّلة حالياً');
  }
  // Development / staging only: printed to server logs, never returned by the API.
  console.log(`[DEV SMS] to ${phone}: ${message}`);
};

let transport: SmsTransport = defaultTransport;

export function setSmsTransport(t: SmsTransport | null): void {
  transport = t ?? defaultTransport;
}

export async function sendSms(phone: string, message: string): Promise<void> {
  await transport(phone, message);
}
