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

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError(0, 'تعذّر الاتصال بالخادم، تحقق من الشبكة');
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
}

export interface AdminOrder {
  id: string;
  pickupAddress: string;
  dropoffAddress: string;
  recipientName: string;
  itemType: string;
  totalPriceSyp: number;
  status: string;
  deliveryCode: string;
  createdAt: string;
}

export interface AdminCourier {
  id: string;
  name: string;
  rating: number;
  completedDeliveries: number;
  vehicleType: string;
  plateNumber: string;
  isOnline: boolean;
  registrationStatus: 'underReview' | 'approved' | 'rejected';
  subscriptionState: 'trial' | 'active' | 'expired';
  subscriptionExpiresAt: string;
}

export interface AdminUser {
  id: string;
  name: string;
  phone: string;
  role: 'customer' | 'courier';
  createdAt: string;
}

export interface AdminComplaint {
  id: string;
  category: string;
  message: string;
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
  couriers: () => request<{ couriers: AdminCourier[] }>('/couriers'),
  updateCourier: (
    id: string,
    patch: Partial<Pick<AdminCourier, 'registrationStatus' | 'subscriptionState' | 'isOnline'>> & {
      extendDays?: number;
    }
  ) =>
    request<{ courier: AdminCourier }>(`/couriers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  users: () => request<{ users: AdminUser[] }>('/users'),
  complaints: () => request<{ complaints: AdminComplaint[] }>('/complaints'),
};
