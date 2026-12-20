export type UserRole = 'customer' | 'courier';
export type PackageSize = 'small' | 'medium' | 'large';
export type OrderPayer = 'sender' | 'recipient';

export type OrderStatus =
  | 'searching'
  | 'accepted'
  | 'picked_up'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'
  | 'failed';

export interface UserRecord {
  id: string;
  name: string;
  phone: string;
  avatarUrl?: string;
  role: UserRole;
  createdAt: string;
}

export interface CourierProfileRecord {
  id: string;
  userId: string;
  name: string;
  rating: number;
  ratingCount: number;
  completedDeliveries: number;
  vehicleType: 'motorcycle' | 'car' | 'bicycle';
  vehicleModel: string;
  plateNumber: string;
  isOnline: boolean;
  coverageRadiusKm: number;
  latitude?: number;
  longitude?: number;
  locationUpdatedAt?: string;
  registrationStatus: 'underReview' | 'approved' | 'rejected';
  subscriptionPlan: 'monthly';
  subscriptionState: 'trial' | 'active' | 'expired';
  subscriptionStartsAt: string;
  subscriptionExpiresAt: string;
}

export interface AddressRecord {
  id: string;
  userId: string;
  label: string;
  area: string;
  details: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
}

export interface OrderRecord {
  id: string;
  customerId: string;
  courierId?: string;
  status: OrderStatus;
  pickupAddress: string;
  pickupLatitude?: number;
  pickupLongitude?: number;
  dropoffAddress: string;
  dropoffLatitude?: number;
  dropoffLongitude?: number;
  recipientName: string;
  recipientPhone: string;
  itemType: string;
  itemSize: PackageSize;
  notes?: string;
  fragile: boolean;
  payer: OrderPayer;
  baseFareSyp: number;
  fragileFeeSyp: number;
  totalPriceSyp: number;
  deliveryCode: string;
  deliveryCodeAttempts?: number;
  etaMinutes: number;
  rating?: number;
  ratingReasons?: string[];
  cancelReason?: string;
  issueReport?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'order' | 'subscription' | 'document';
  unread: boolean;
  createdAt: string;
}

export interface ComplaintRecord {
  id: string;
  userId: string;
  category: string;
  message: string;
  createdAt: string;
}

export interface OtpRecord {
  phone: string;
  /** HMAC-SHA256 of the code; the plain code is never stored. */
  codeHash: string;
  expiresAt: number;
  /** Wrong verification attempts so far. */
  attempts: number;
  lastSentAt: number;
  /** Start of the current one-hour send window, and sends within it. */
  windowStart: number;
  sendCount: number;
}

export interface DatabaseSchema {
  users: UserRecord[];
  couriers: CourierProfileRecord[];
  addresses: AddressRecord[];
  orders: OrderRecord[];
  notifications: NotificationRecord[];
  complaints: ComplaintRecord[];
  favoritesByUser: Record<string, string[]>;
  otps: OtpRecord[];
}
