export type UserRole = 'customer' | 'courier';

export type OrderStatus =
  | 'searching'
  | 'accepted'
  | 'picked_up'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'
  | 'failed';

export type PaymentMethod = 'cash';

export interface User {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  avatarUrl?: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  area: string;
  details: string;
  latitude: number;
  longitude: number;
  isDefault?: boolean;
}

export interface CourierSummary {
  id: string;
  name: string;
  rating: number;
  completedDeliveries: number;
  vehicleType: 'motorcycle' | 'car' | 'bicycle';
  vehicleModel?: string;
  plateNumber?: string;
  latitude?: number;
  longitude?: number;
  isFavorite?: boolean;
}

export interface Order {
  id: string;
  status: OrderStatus;
  pickupAddress: string;
  pickupLatitude?: number;
  pickupLongitude?: number;
  dropoffAddress: string;
  dropoffLatitude?: number;
  dropoffLongitude?: number;
  itemDescription: string;
  priceSyp: number;
  paymentMethod: PaymentMethod;
  deliveryCode?: string;
  etaMinutes?: number;
  courier?: CourierSummary;
  courierId?: string;
  recipientName?: string;
  rating?: number;
  createdAt: string;
}
