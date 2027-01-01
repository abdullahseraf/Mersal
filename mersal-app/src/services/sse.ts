import { API_BASE_URL, getAuthToken, notifyUnauthorized, ServerOrder } from './api';

export interface OrderSseHandlers {
  onOrder: (order: ServerOrder) => void;
  onError?: () => void;
}

const ROTATE_MS = 10 * 60 * 1000; // Rotate long-lived XHR every 10 min so responseText cannot grow unbounded.
const BASE_RETRY_MS = 2_000;
const MAX_RETRY_MS = 30_000;

function openManagedSseStream(
  path: string,
  onBlock: (eventName: string, rawJson: string) => void,
  onError?: () => void
): () => void {
  let stopped = false;
  let retryDelay = BASE_RETRY_MS;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let rotateTimer: ReturnType<typeof setTimeout> | null = null;
  let currentXhr: XMLHttpRequest | null = null;

  const clearTimers = () => {
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    if (rotateTimer) {
      clearTimeout(rotateTimer);
      rotateTimer = null;
    }
  };

  const scheduleReconnect = (delayMs: number) => {
    if (stopped) return;
    clearTimers();
    retryTimer = setTimeout(connect, delayMs);
  };

  const connect = () => {
    if (stopped) return;
    const token = getAuthToken();
    if (!token) return;

    const xhr = new XMLHttpRequest();
    currentXhr = xhr;
    let lastIndex = 0;
    let buffer = '';
    let rotated = false;

    xhr.open('GET', `${API_BASE_URL}${path}`, true);
    xhr.setRequestHeader('Accept', 'text/event-stream');
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    if (__DEV__) {
      xhr.setRequestHeader('bypass-tunnel-reminder', 'true');
    }

    xhr.onprogress = () => {
      if (stopped || rotated) return;
      if (xhr.status === 401) {
        stopped = true;
        clearTimers();
        xhr.abort();
        notifyUnauthorized();
        return;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        retryDelay = BASE_RETRY_MS;
      }
      const chunk = xhr.responseText.slice(lastIndex);
      lastIndex = xhr.responseText.length;
      if (!chunk) return;

      buffer += chunk;
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() ?? '';
      for (const block of blocks) {
        const lines = block.split('\n');
        const eventLine = lines.find((l) => l.startsWith('event:'));
        const dataLine = lines.find((l) => l.startsWith('data:'));
        const eventName = eventLine?.slice(6).trim() ?? 'message';
        const rawJson = dataLine?.slice(5).trim();
        if (!rawJson) continue;
        onBlock(eventName, rawJson);
      }
    };

    xhr.onload = () => {
      if (stopped || rotated) return;
      if (xhr.status === 401) {
        stopped = true;
        clearTimers();
        notifyUnauthorized();
        return;
      }
      if (xhr.status === 402 || xhr.status === 403 || xhr.status === 404) {
        stopped = true;
        clearTimers();
        onError?.();
        return;
      }
      scheduleReconnect(retryDelay);
      retryDelay = Math.min(retryDelay * 2, MAX_RETRY_MS);
    };

    xhr.onerror = () => {
      if (stopped || rotated) return;
      onError?.();
      scheduleReconnect(retryDelay);
      retryDelay = Math.min(retryDelay * 2, MAX_RETRY_MS);
    };

    rotateTimer = setTimeout(() => {
      if (stopped) return;
      rotated = true;
      xhr.abort();
      retryDelay = BASE_RETRY_MS;
      connect();
    }, ROTATE_MS);

    xhr.send();
  };

  connect();

  return () => {
    stopped = true;
    clearTimers();
    currentXhr?.abort();
    currentXhr = null;
  };
}

/**
 * Subscribes to `/api/v1/events/orders/:id` using XMLHttpRequest streaming
 * with frame buffering, auto-reconnect, and periodic rotation to bound memory.
 */
export function subscribeToOrderEvents(
  orderId: string,
  handlers: OrderSseHandlers
): () => void {
  return openManagedSseStream(
    `/events/orders/${orderId}`,
    (_eventName, rawJson) => {
      try {
        const parsed = JSON.parse(rawJson) as { order?: ServerOrder };
        if (parsed.order) {
          handlers.onOrder(parsed.order);
        }
      } catch {
        // Ignore malformed SSE frames
      }
    },
    handlers.onError
  );
}

export interface AvailableOrdersSseHandlers {
  onOrderEvent: (event: string, order?: ServerOrder) => void;
  onSubscriptionExpired?: (message: string) => void;
  onError?: () => void;
}

/**
 * Subscribes to `/api/v1/events/available` for approved couriers so new orders
 * and subscription expiry updates arrive immediately without tight polling.
 */
export function subscribeToAvailableOrders(
  handlers: AvailableOrdersSseHandlers
): () => void {
  return openManagedSseStream(
    '/events/available',
    (eventName, rawJson) => {
      try {
        const parsed = JSON.parse(rawJson) as { order?: ServerOrder; error?: string };
        if (eventName === 'subscription:expired') {
          handlers.onSubscriptionExpired?.(parsed.error ?? 'اشتراكك الشهري منتهٍ');
        } else {
          handlers.onOrderEvent(eventName, parsed.order);
        }
      } catch {
        // Ignore malformed SSE frames
      }
    },
    handlers.onError
  );
}
