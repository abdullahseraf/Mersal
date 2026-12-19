import { API_BASE_URL, getAuthToken, ServerOrder } from './api';

export interface OrderSseHandlers {
  onOrder: (order: ServerOrder) => void;
  onError?: () => void;
}

/**
 * Subscribes to `/api/v1/events/orders/:id` using XMLHttpRequest streaming,
 * which works reliably in React Native / Expo Go without requiring browser EventSource.
 */
export function subscribeToOrderEvents(
  orderId: string,
  handlers: OrderSseHandlers
): () => void {
  const token = getAuthToken();
  if (!token) return () => {};

  const xhr = new XMLHttpRequest();
  let lastIndex = 0;
  let closed = false;

  xhr.open('GET', `${API_BASE_URL}/events/orders/${orderId}`, true);
  xhr.setRequestHeader('Accept', 'text/event-stream');
  xhr.setRequestHeader('Authorization', `Bearer ${token}`);
  if (__DEV__) {
    xhr.setRequestHeader('bypass-tunnel-reminder', 'true');
  }

  xhr.onprogress = () => {
    if (closed) return;
    const chunk = xhr.responseText.slice(lastIndex);
    lastIndex = xhr.responseText.length;
    if (!chunk) return;

    const blocks = chunk.split('\n\n');
    for (const block of blocks) {
      const dataLine = block
        .split('\n')
        .find((line) => line.startsWith('data:'));
      if (!dataLine) continue;
      const rawJson = dataLine.slice(5).trim();
      if (!rawJson) continue;
      try {
        const parsed = JSON.parse(rawJson) as { order?: ServerOrder };
        if (parsed.order) {
          handlers.onOrder(parsed.order);
        }
      } catch {
        // Ignore partial or non-JSON SSE frames
      }
    }
  };

  xhr.onerror = () => {
    if (!closed) handlers.onError?.();
  };

  xhr.send();

  return () => {
    closed = true;
    xhr.abort();
  };
}
