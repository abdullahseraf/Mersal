import { OrderStatus } from '../types';

export const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  searching: ['accepted', 'cancelled'],
  accepted: ['picked_up', 'cancelled', 'failed'],
  picked_up: ['in_transit', 'failed'],
  in_transit: ['delivered', 'failed'],
  delivered: [],
  cancelled: [],
  failed: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function isTerminal(status: OrderStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export const ACTIVE_STATUSES: OrderStatus[] = ['searching', 'accepted', 'picked_up', 'in_transit'];
