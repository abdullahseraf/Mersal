import { Platform } from 'react-native';
import { SavedAddress, User } from '../types';

/**
 * Mersal API client (talks to `mersal-backend`).
 *
 * Set EXPO_PUBLIC_API_URL (e.g. https://api.example.com) for real devices and
 * release builds. Without it, development falls back to the local machine:
 * `10.0.2.2` on the Android emulator and `localhost` elsewhere. Release builds
 * must use https (Android blocks cleartext http).
 */
const DEV_HOST = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL?.trim();
if (!__DEV__ && !ENV_API_URL) {
  throw new Error('EXPO_PUBLIC_API_URL must be configured for release builds.');
}
const ROOT_URL = (ENV_API_URL ?? `http://${DEV_HOST}:4000`).replace(/\/+$/, '');
const BASE_URL = `${ROOT_URL}/api/v1`;
const REQUEST_TIMEOUT_MS = 15000;

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const API_BASE_URL = BASE_URL;

export function getAuthToken(): string | null {
  return authToken;
}

export function setAuthToken(token: string | null): void {
  authToken = token;
}

/** Called when the server rejects the stored token (expired / user deleted). */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

export function notifyUnauthorized(): void {
  if (authToken && onUnauthorized) onUnauthorized();
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function errorMessage(err: unknown, fallback = 'حدث خطأ غير متوقع'): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

/**
 * Picks a user-facing message from an error body. Validation errors carry zod's
 * English defaults, so those are replaced by a generic Arabic text unless the
 * server supplied its own Arabic message (e.g. invalid phone number).
 */
function serverMessage(payload: unknown, status: number): string {
  const body = payload as { error?: string; details?: { message?: string }[] };
  if (body.details?.length) {
    const custom = body.details.find((d) => d.message && /[\u0600-\u06FF]/.test(d.message));
    return custom?.message ?? 'بعض البيانات غير صالحة، تحقق من الحقول وحاول مجدداً';
  }
  if (body.error && /[\u0600-\u06FF]/.test(body.error)) return body.error;
  if (status === 413) return 'حجم البيانات أو الصور كبير جداً، يرجى اختيار صور أصغر';
  if (status === 429) return 'محاولات كثيرة، حاول لاحقاً';
  if (status >= 500) return 'حدث خطأ في الخادم، حاول لاحقاً';
  return 'تعذّر تنفيذ الطلب';
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(__DEV__ ? { 'bypass-tunnel-reminder': 'true' } : {}),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError(0, 'تعذّر الاتصال بالخادم، تحقق من الإنترنت وحاول مجدداً');
  } finally {
    clearTimeout(timer);
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    // A 401 on an authenticated request means the session is no longer valid.
    if (response.status === 401 && authToken && onUnauthorized) onUnauthorized();
    throw new ApiError(response.status, serverMessage(payload, response.status));
  }
  return payload as T;
}

// ---- server shapes (what the backend actually returns) ----

export type ServerOrderStatus =
  | 'searching'
  | 'accepted'
  | 'picked_up'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'
  | 'failed';

export interface ServerOrder {
  id: string;
  status: ServerOrderStatus;
  courierId?: string;
  pickupAddress: string;
  pickupLatitude?: number;
  pickupLongitude?: number;
  dropoffAddress: string;
  dropoffLatitude?: number;
  dropoffLongitude?: number;
  recipientName: string;
  recipientPhone: string;
  itemType: string;
  itemSize: 'small' | 'medium' | 'large';
  notes?: string;
  fragile: boolean;
  payer: 'sender' | 'recipient';
  baseFareSyp?: number;
  fragileFeeSyp?: number;
  totalPriceSyp: number;
  deliveryCode?: string;
  etaMinutes: number;
  rating?: number;
  cancelReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ServerCourier {
  id: string;
  name: string;
  rating: number;
  ratingCount: number;
  completedDeliveries: number;
  vehicleType: 'motorcycle' | 'car' | 'bicycle';
  vehicleModel: string;
  isOnline: boolean;
  latitude?: number;
  longitude?: number;
  plateNumber?: string;
}

export interface ServerPricing {
  id: string;
  smallFareSyp: number;
  mediumFareSyp: number;
  largeFareSyp: number;
  fragileFeeSyp: number;
  perKmFeeSyp: number;
  updatedAt: string;
}

/** Courier view of an assigned order: the server never sends the delivery code. */
export type CourierOrder = Omit<ServerOrder, 'deliveryCode'>;
/** Unassigned order: no recipient identity until accepted. */
export type AvailableOrder = Omit<CourierOrder, 'recipientName' | 'recipientPhone'>;

export interface ServerAddress extends SavedAddress {
  userId?: string;
  isDefault: boolean;
}

export interface CreateOrderBody {
  pickupAddress: string;
  pickupLatitude?: number;
  pickupLongitude?: number;
  dropoffAddress: string;
  dropoffLatitude?: number;
  dropoffLongitude?: number;
  recipientName: string;
  recipientPhone: string;
  itemType: string;
  itemSize: 'small' | 'medium' | 'large';
  notes?: string;
  fragile: boolean;
  payer: 'sender' | 'recipient';
}

export type AddressInput = Omit<SavedAddress, 'id'>;

export interface ServerNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'order' | 'subscription' | 'document';
  unread: boolean;
  createdAt: string;
}

export interface CourierRegistrationDetail {
  registrationStatus: 'underReview' | 'approved' | 'rejected';
  isOnline: boolean;
  rejectionReason?: string;
  vehicleType: 'motorcycle' | 'car' | 'bicycle';
  vehicleModel: string;
  plateNumber: string;
  coverageRadiusKm: number;
  subscriptionPlan: 'monthly';
  subscriptionState: 'trial' | 'active' | 'expired';
  subscriptionStartsAt: string;
  subscriptionExpiresAt: string;
  nationalId?: string;
  idFrontUrl?: string;
  idBackUrl?: string;
  vehiclePhotoUrl?: string;
}

export const mersalApi = {
  auth: {
    sendOtp: (phone: string, mode: 'login' | 'register' | 'auto' = 'auto') =>
      apiRequest<{ sent: boolean }>('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone, mode }),
      }),
    verifyOtp: (
      phone: string,
      code: string,
      opts?: { name?: string; avatarUrl?: string; mode?: 'login' | 'register' | 'auto' } | string
    ) => {
      const payload = typeof opts === 'string' ? { name: opts } : (opts ?? {});
      return apiRequest<{ token: string; user: User }>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ phone, code, ...payload }),
      });
    },
  },
  users: {
    me: () => apiRequest<{ user: User }>('/users/me'),
    updateMe: (patch: { name?: string; avatarUrl?: string | null }) =>
      apiRequest<{ user: User }>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),
    deleteMe: () => apiRequest<{ deleted: boolean }>('/users/me', { method: 'DELETE' }),
    sendPhoneChangeOtp: (phone: string) =>
      apiRequest<{ sent: boolean }>('/users/me/phone/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      }),
    verifyPhoneChangeOtp: (phone: string, code: string) =>
      apiRequest<{ user: User }>('/users/me/phone/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ phone, code }),
      }),
  },
  pricing: {
    get: () => apiRequest<{ pricing: ServerPricing }>('/pricing'),
  },
  addresses: {
    list: () => apiRequest<{ addresses: ServerAddress[] }>('/addresses'),
    create: (addr: AddressInput) =>
      apiRequest<{ address: ServerAddress }>('/addresses', {
        method: 'POST',
        body: JSON.stringify(addr),
      }),
    update: (id: string, patch: Partial<AddressInput>) =>
      apiRequest<{ address: ServerAddress }>(`/addresses/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),
    remove: (id: string) =>
      apiRequest<{ deleted: boolean }>(`/addresses/${id}`, { method: 'DELETE' }),
  },
  orders: {
    list: (asCustomer = false) =>
      apiRequest<{ orders: ServerOrder[] }>(asCustomer ? '/orders?as=customer' : '/orders'),
    get: (id: string) =>
      apiRequest<{ order: ServerOrder; courier?: ServerCourier }>(`/orders/${id}`),
    create: (body: CreateOrderBody) =>
      apiRequest<{ order: ServerOrder }>('/orders', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    cancel: (id: string, reason?: string) =>
      apiRequest<{ order: ServerOrder }>(`/orders/${id}/cancel`, {
        method: 'POST',
        body: JSON.stringify(reason ? { reason } : {}),
      }),
    rate: (id: string, rating: number, reasons?: string[]) =>
      apiRequest<{ order: ServerOrder }>(`/orders/${id}/rate`, {
        method: 'POST',
        body: JSON.stringify({ rating, reasons }),
      }),
    report: (id: string, issueType: string, details?: string) =>
      apiRequest<{ reported: boolean }>(`/orders/${id}/report`, {
        method: 'POST',
        body: JSON.stringify({ issueType, details }),
      }),
  },
  couriers: {
    favorites: () => apiRequest<{ couriers: ServerCourier[] }>('/couriers/favorites'),
    toggleFavorite: (id: string) =>
      apiRequest<{ isFavorite: boolean }>(`/couriers/${id}/favorite`, { method: 'POST' }),
  },
  courier: {
    register: (body: {
      fullName: string;
      nationalId: string;
      vehicleType: 'motorcycle' | 'car' | 'bicycle';
      vehicleModel?: string;
      plateNumber: string;
      idFrontUrl?: string;
      idBackUrl?: string;
      vehiclePhotoUrl?: string;
    }) =>
      apiRequest<{ courier: ServerCourier }>('/couriers/me/register', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    status: () => apiRequest<CourierRegistrationDetail>('/couriers/me/registration'),
    setOnline: (isOnline: boolean) =>
      apiRequest<{ isOnline: boolean }>('/couriers/me/online', {
        method: 'PATCH',
        body: JSON.stringify({ isOnline }),
      }),
    updateVehicle: (patch: {
      vehicleType?: 'motorcycle' | 'car' | 'bicycle';
      vehicleModel?: string;
      plateNumber?: string;
    }) =>
      apiRequest<{ courier: ServerCourier }>('/couriers/me/vehicle', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),
    updateLocation: (latitude: number, longitude: number) =>
      apiRequest<{ latitude: number; longitude: number; locationUpdatedAt: string }>(
        '/couriers/me/location',
        {
          method: 'PATCH',
          body: JSON.stringify({ latitude, longitude }),
        }
      ),
    uploadDocuments: (docs: {
      idFrontUrl?: string;
      idBackUrl?: string;
      vehiclePhotoUrl?: string;
    }) =>
      apiRequest<{ courier: ServerCourier }>('/couriers/me/documents', {
        method: 'POST',
        body: JSON.stringify(docs),
      }),
    coverage: (radiusKm: number) =>
      apiRequest<{ coverageRadiusKm: number }>('/couriers/me/coverage', {
        method: 'PATCH',
        body: JSON.stringify({ radiusKm }),
      }),
    earnings: () =>
      apiRequest<{ totalSyp: number; completedCount: number; entries: CourierOrder[] }>(
        '/couriers/me/earnings'
      ),
    subscription: () =>
      apiRequest<{
        plan: 'monthly';
        state: 'trial' | 'active' | 'expired';
        startsAt: string;
        expiresAt: string;
      }>('/couriers/me/subscription'),
    availableOrders: () => apiRequest<{ orders: AvailableOrder[] }>('/orders/available'),
    accept: (id: string) =>
      apiRequest<{ order: CourierOrder }>(`/orders/${id}/accept`, { method: 'POST' }),
    updateStatus: (id: string, status: 'picked_up' | 'in_transit' | 'failed') =>
      apiRequest<{ order: CourierOrder }>(`/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    confirmDelivery: (id: string, code: string) =>
      apiRequest<{ order: CourierOrder }>(`/orders/${id}/confirm-delivery`, {
        method: 'POST',
        body: JSON.stringify({ code, cashCollected: true }),
      }),
  },
  notifications: {
    list: () => apiRequest<{ notifications: ServerNotification[] }>('/notifications'),
    markRead: (id: string) =>
      apiRequest<{ notification: ServerNotification }>(`/notifications/${id}/read`, {
        method: 'PATCH',
      }),
  },
  support: {
    myComplaints: () =>
      apiRequest<{
        complaints: {
          id: string;
          category: string;
          message: string;
          status: 'open' | 'resolved';
          adminNote?: string;
          resolvedAt?: string;
          createdAt: string;
        }[];
      }>('/support/complaints/mine'),
    submitComplaint: (category: string, message: string) =>
      apiRequest<{ complaint: unknown }>('/support/complaints', {
        method: 'POST',
        body: JSON.stringify({ category, message }),
      }),
  },
};