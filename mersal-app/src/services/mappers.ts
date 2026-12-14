import { CourierSummary, Order, SavedAddress } from '../types';
import { ServerAddress, ServerCourier, ServerOrder } from './api';

export function toCourier(c: ServerCourier, isFavorite?: boolean): CourierSummary {
  return {
    id: c.id,
    name: c.name,
    rating: c.rating,
    completedDeliveries: c.completedDeliveries,
    vehicleType: c.vehicleType,
    vehicleModel: c.vehicleModel,
    plateNumber: c.plateNumber,
    ...(isFavorite !== undefined ? { isFavorite } : {}),
  };
}

export function toOrder(o: ServerOrder, courier?: CourierSummary): Order {
  return {
    id: o.id,
    status: o.status,
    pickupAddress: o.pickupAddress,
    dropoffAddress: o.dropoffAddress,
    itemDescription: o.itemType + (o.notes ? ` · ${o.notes}` : ''),
    priceSyp: o.totalPriceSyp,
    paymentMethod: 'cash',
    deliveryCode: o.deliveryCode,
    etaMinutes: o.etaMinutes,
    courierId: o.courierId,
    courier,
    recipientName: o.recipientName,
    rating: o.rating,
    createdAt: o.createdAt,
  };
}

export function toAddress(a: ServerAddress): SavedAddress {
  return {
    id: a.id,
    label: a.label,
    area: a.area,
    details: a.details,
    latitude: a.latitude,
    longitude: a.longitude,
    isDefault: a.isDefault,
  };
}
