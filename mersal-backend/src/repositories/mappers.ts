import {
  Address,
  Complaint,
  CourierProfile,
  Notification,
  Order,
  OtpCode,
  User,
} from '@prisma/client';
import {
  AddressRecord,
  ComplaintRecord,
  CourierProfileRecord,
  NotificationRecord,
  OrderRecord,
  OtpRecord,
  UserRecord,
} from '../types';

export function toUserRecord(u: User): UserRecord {
  return {
    id: u.id,
    name: u.name,
    phone: u.phone,
    ...(u.avatarUrl ? { avatarUrl: u.avatarUrl } : {}),
    role: u.role,
    createdAt: u.createdAt.toISOString(),
  };
}

export function toCourierRecord(c: CourierProfile): CourierProfileRecord {
  return {
    id: c.id,
    userId: c.userId,
    name: c.name,
    rating: Number(c.rating),
    ratingCount: c.ratingCount,
    completedDeliveries: c.completedDeliveries,
    vehicleType: c.vehicleType,
    vehicleModel: c.vehicleModel,
    plateNumber: c.plateNumber,
    isOnline: c.isOnline,
    coverageRadiusKm: c.coverageRadiusKm,
    ...(c.latitude !== null && c.longitude !== null
      ? { latitude: c.latitude, longitude: c.longitude }
      : {}),
    ...(c.locationUpdatedAt ? { locationUpdatedAt: c.locationUpdatedAt.toISOString() } : {}),
    registrationStatus: c.registrationStatus,
    subscriptionPlan: c.subscriptionPlan,
    subscriptionState: c.subscriptionState,
    subscriptionStartsAt: c.subscriptionStartsAt.toISOString(),
    subscriptionExpiresAt: c.subscriptionExpiresAt.toISOString(),
  };
}

export function toAddressRecord(a: Address): AddressRecord {
  return {
    id: a.id,
    userId: a.userId,
    label: a.label,
    area: a.area,
    details: a.details,
    latitude: a.latitude,
    longitude: a.longitude,
    isDefault: a.isDefault,
  };
}

export function toOrderRecord(o: Order): OrderRecord {
  return {
    id: o.id,
    customerId: o.customerId ?? '',
    ...(o.courierId ? { courierId: o.courierId } : {}),
    status: o.status,
    pickupAddress: o.pickupAddress,
    ...(o.pickupLatitude !== null ? { pickupLatitude: o.pickupLatitude } : {}),
    ...(o.pickupLongitude !== null ? { pickupLongitude: o.pickupLongitude } : {}),
    dropoffAddress: o.dropoffAddress,
    ...(o.dropoffLatitude !== null ? { dropoffLatitude: o.dropoffLatitude } : {}),
    ...(o.dropoffLongitude !== null ? { dropoffLongitude: o.dropoffLongitude } : {}),
    recipientName: o.recipientName,
    recipientPhone: o.recipientPhone,
    itemType: o.itemType,
    itemSize: o.itemSize,
    ...(o.notes ? { notes: o.notes } : {}),
    fragile: o.fragile,
    payer: o.payer,
    baseFareSyp: Number(o.baseFareSyp),
    fragileFeeSyp: Number(o.fragileFeeSyp),
    totalPriceSyp: Number(o.totalPriceSyp),
    deliveryCode: o.deliveryCode,
    deliveryCodeAttempts: o.deliveryCodeAttempts,
    etaMinutes: o.etaMinutes,
    ...(o.rating !== null ? { rating: o.rating } : {}),
    ...(o.ratingReasons.length > 0 ? { ratingReasons: o.ratingReasons } : {}),
    ...(o.cancelReason ? { cancelReason: o.cancelReason } : {}),
    ...(o.issueReport ? { issueReport: o.issueReport } : {}),
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  };
}

export function toNotificationRecord(n: Notification): NotificationRecord {
  return {
    id: n.id,
    userId: n.userId,
    title: n.title,
    body: n.body,
    type: n.type,
    unread: n.unread,
    createdAt: n.createdAt.toISOString(),
  };
}

export function toComplaintRecord(c: Complaint): ComplaintRecord {
  return {
    id: c.id,
    userId: c.userId,
    category: c.category,
    message: c.message,
    createdAt: c.createdAt.toISOString(),
  };
}

export function toOtpRecord(o: OtpCode): OtpRecord {
  return {
    phone: o.phone,
    codeHash: o.codeHash,
    expiresAt: o.expiresAt.getTime(),
    attempts: o.attempts,
    lastSentAt: o.lastSentAt.getTime(),
    windowStart: o.windowStart.getTime(),
    sendCount: o.sendCount,
  };
}
