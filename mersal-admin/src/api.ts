const BASE_URL = `${import.meta.env.VITE_API_URL ?? 'http://localhost:4000'}/api/v1/admin`;
const TOKEN_KEY = 'mersal_admin_token';

// sessionStorage: the token disappears when the tab/browser is closed.
export function getStoredToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

const REQUEST_TIMEOUT_MS = 15_000;

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError(0, 'انتهت مهلة الاتصال بالخادم، حاول مجدداً');
    }
    throw new ApiError(0, 'تعذّر الاتصال بالخادم، تحقق من الشبكة');
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, (data as { error?: string }).error ?? `خطأ (${res.status})`);
  }
  return data as T;
}

export interface AdminStats {
  totalUsers: number;
  totalCouriers: number;
  onlineCouriers: number;
  pendingCouriers: number;
  totalOrders: number;
  activeOrders: number;
  deliveredCount: number;
  totalRevenueSyp: number;
  complaintsCount: number;
  openComplaints: number;
}

export interface AdminOrder {
  id: string;
  customerId: string | null;
  courierId?: string;
  customerName?: string;
  customerPhone?: string;
  courierName?: string;
  courierPhone?: string;
  courierPlate?: string;
  pickupAddress: string;
  dropoffAddress: string;
  recipientName: string;
  recipientPhone: string;
  itemType: string;
  itemSize: 'small' | 'medium' | 'large';
  notes?: string;
  fragile: boolean;
  payer: 'sender' | 'recipient';
  baseFareSyp: number;
  fragileFeeSyp: number;
  totalPriceSyp: number;
  status: string;
  deliveryCode: string;
  etaMinutes: number;
  rating?: number;
  ratingReasons?: string[];
  cancelReason?: string;
  issueReport?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCourier {
  id: string;
  userId: string;
  name: string;
  userName?: string;
  userPhone?: string;
  nationalId?: string;
  idFrontUrl?: string;
  idBackUrl?: string;
  vehiclePhotoUrl?: string;
  hasDocuments?: boolean;
  rejectionReason?: string;
  reviewedAt?: string;
  rating: number;
  ratingCount: number;
  completedDeliveries: number;
  vehicleType: 'motorcycle' | 'car' | 'bicycle';
  vehicleModel: string;
  plateNumber: string;
  coverageRadiusKm: number;
  isOnline: boolean;
  registrationStatus: 'underReview' | 'approved' | 'rejected';
  subscriptionPlan: 'monthly';
  subscriptionState: 'trial' | 'active' | 'expired';
  subscriptionStartsAt: string;
  subscriptionExpiresAt: string;
}

export interface AdminPricing {
  id: string;
  smallFareSyp: number;
  mediumFareSyp: number;
  largeFareSyp: number;
  fragileFeeSyp: number;
  perKmFeeSyp: number;
  updatedAt: string;
}

export interface AdminUser {
  id: string;
  name: string;
  phone: string;
  role: 'customer' | 'courier';
  ordersCount?: number;
  createdAt: string;
}

export interface AdminComplaint {
  id: string;
  userId: string;
  userName?: string;
  userPhone?: string;
  category: string;
  message: string;
  status: 'open' | 'resolved';
  adminNote?: string;
  resolvedAt?: string;
  createdAt: string;
}

export const adminApi = {
  login: async (email: string, password: string) => {
    const res = await request<{ token: string; admin: { email: string } }>('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.token);
    return res;
  },
  stats: () => request<AdminStats>('/stats'),
  orders: () => request<{ orders: AdminOrder[] }>('/orders'),
  updateOrderStatus: (id: string, status: string) =>
    request<{ order: AdminOrder }>(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  assignOrder: (id: string, courierId: string) =>
    request<{ order: AdminOrder }>(`/orders/${id}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ courierId }),
    }),
  couriers: () => request<{ couriers: AdminCourier[] }>('/couriers'),
  courierDocuments: (id: string) =>
    request<{
      documents: { idFrontUrl?: string; idBackUrl?: string; vehiclePhotoUrl?: string };
    }>(`/couriers/${id}/documents`),
  updateCourier: (
    id: string,
    patch: Partial<
      Pick<
        AdminCourier,
        'registrationStatus' | 'subscriptionState' | 'subscriptionStartsAt' | 'subscriptionExpiresAt' | 'isOnline'
      >
    > & {
      extendDays?: number;
      rejectionReason?: string;
    }
  ) =>
    request<{ courier: AdminCourier }>(`/couriers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  users: () => request<{ users: AdminUser[] }>('/users'),
  complaints: () => request<{ complaints: AdminComplaint[] }>('/complaints'),
  updateComplaint: (id: string, status: 'open' | 'resolved', adminNote?: string) =>
    request<{ complaint: AdminComplaint }>(`/complaints/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, ...(adminNote !== undefined ? { adminNote } : {}) }),
    }),
  pricing: () => request<{ pricing: AdminPricing }>('/pricing'),
  updatePricing: (patch: Partial<Omit<AdminPricing, 'id' | 'updatedAt'>>) =>
    request<{ pricing: AdminPricing }>('/pricing', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
};
