import { env } from '../config/env';
import { HttpError } from '../middleware/error';

export type SmsTransport = (phone: string, message: string) => Promise<void> | void;

// TODO: plug in a real SMS gateway here (Twilio, a local Syrian aggregator, ...).
const defaultTransport: SmsTransport = (phone, message) => {
  if (env.isProduction) {
    throw new HttpError(503, 'خدمة الرسائل غير مفعّلة حالياً');
  }
  // Development only: the code is printed to the server console, never returned by the API.
  console.log(`[DEV SMS] to ${phone}: ${message}`);
};

let transport: SmsTransport = defaultTransport;

export function setSmsTransport(t: SmsTransport | null): void {
  transport = t ?? defaultTransport;
}

export async function sendSms(phone: string, message: string): Promise<void> {
  await transport(phone, message);
}
