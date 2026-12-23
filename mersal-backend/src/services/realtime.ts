import { EventEmitter } from 'events';
import { OrderRecord } from '../types';

export interface OrderRealtimeEvent {
  type: 'order:created' | 'order:updated';
  order: OrderRecord;
}

class RealtimeBus extends EventEmitter {
  emitOrder(type: OrderRealtimeEvent['type'], order: OrderRecord): void {
    this.emit('order', { type, order } satisfies OrderRealtimeEvent);
    this.emit(`order:${order.id}`, { type, order } satisfies OrderRealtimeEvent);
  }
}

export const realtimeBus = new RealtimeBus();
// SSE routes remove their listeners on disconnect; avoid false warnings at 200+ concurrent clients.
realtimeBus.setMaxListeners(0);
