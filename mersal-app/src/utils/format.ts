import { APP_CONFIG } from '../constants/app';

export function formatPrice(amount: number): string {
  return `${amount.toLocaleString('en-US')} ${APP_CONFIG.currency}`;
}

export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('963')) {
    return `+${digits}`;
  }
  if (digits.startsWith('0')) {
    return `${APP_CONFIG.countryCode} ${digits.slice(1)}`;
  }
  return `${APP_CONFIG.countryCode} ${digits}`;
}

/** Order ids are UUIDs on the server; show only a short readable tail. */
export function shortOrderId(id: string): string {
  return id.replace(/^ord-/, '').replace(/-/g, '').slice(-6).toUpperCase();
}
