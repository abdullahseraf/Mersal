import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { Order, SavedAddress, CourierSummary } from '../types';
import { PackageSize } from '../components';
import { mersalApi } from '../services/api';
import { toAddress, toCourier, toOrder } from '../services/mappers';
import { subscribeToOrderEvents } from '../services/sse';
import { useApp } from './AppContext';

export type OrderPayer = 'sender' | 'recipient';

export interface OrderDraft {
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
  notes: string;
  fragile: boolean;
  payer: OrderPayer;
}

interface OrderContextValue {
  draft: OrderDraft;
  updateDraft: (patch: Partial<OrderDraft>) => void;
  resetDraft: () => void;
  savedAddresses: SavedAddress[];
  addSavedAddress: (addr: Omit<SavedAddress, 'id'>) => Promise<void>;
  updateSavedAddress: (id: string, patch: Partial<Omit<SavedAddress, 'id'>>) => Promise<void>;
  removeSavedAddress: (id: string) => Promise<void>;
  orders: Order[];
  activeOrder: Order | null;
  /** True during the first load after sign-in. */
  loading: boolean;
  /** Last load error (network / server), cleared by the next successful load. */
  loadError: string | null;
  refresh: () => Promise<void>;
  /** Fetches one order with its courier (and keeps it in `orders`). */
  loadOrder: (id: string) => Promise<Order>;
  createOrderFromDraft: () => Promise<Order>;
  cancelOrder: (id: string, reason?: string) => Promise<void>;
  rateOrder: (id: string, rating: number, reasons?: string[]) => Promise<void>;
  reportOrder: (id: string, issueType: string, details?: string) => Promise<void>;
  favoriteCouriers: CourierSummary[];
  toggleFavoriteCourier: (courierId: string) => Promise<void>;
  sizeFaresSyp: Record<PackageSize, number>;
  fragileFeeSyp: number;
  computePrice: () => { baseFare: number; fragileFee: number; total: number };
}

const EMPTY_DRAFT: OrderDraft = {
  pickupAddress: '',
  dropoffAddress: '',
  recipientName: '',
  recipientPhone: '',
  itemType: 'مستندات',
  itemSize: 'small',
  notes: '',
  fragile: false,
  payer: 'sender',
};

// Offline fallback only: the real fares come from the admin pricing (GET /pricing) and the
// server computes the final price when the order is created.
const DEFAULT_SIZE_FARE: Record<PackageSize, number> = {
  small: 25000,
  medium: 35000,
  large: 50000,
};
const DEFAULT_FRAGILE_FEE = 5000;

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const ACTIVE = ['searching', 'accepted', 'picked_up', 'in_transit'];
const POLL_INTERVAL_MS = 5000;

const OrderContext = createContext<OrderContextValue | undefined>(undefined);

/** Keeps the courier we already fetched when a list refresh comes back without one. */
function mergeOrders(prev: Order[], next: Order[]): Order[] {
  const known = new Map(prev.map((o) => [o.id, o]));
  return next.map((o) => ({ ...o, courier: o.courier ?? known.get(o.id)?.courier }));
}

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useApp();
  const [draft, setDraft] = useState<OrderDraft>(EMPTY_DRAFT);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [favoriteCouriers, setFavoriteCouriers] = useState<CourierSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fares, setFares] = useState<{
    sizes: Record<PackageSize, number>;
    fragile: number;
    perKm: number;
  }>({
    sizes: DEFAULT_SIZE_FARE,
    fragile: DEFAULT_FRAGILE_FEE,
    perKm: 0,
  });

  const activeOrder = useMemo(() => orders.find((o) => ACTIVE.includes(o.status)) ?? null, [orders]);

  const upsertOrder = useCallback((order: Order) => {
    setOrders((prev) =>
      prev.some((o) => o.id === order.id)
        ? prev.map((o) => (o.id === order.id ? { ...o, ...order, courier: order.courier ?? o.courier } : o))
        : [order, ...prev]
    );
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [o, a, f] = await Promise.all([
        mersalApi.orders.list(),
        mersalApi.addresses.list(),
        mersalApi.couriers.favorites(),
      ]);
      setOrders((prev) => mergeOrders(prev, o.orders.map((x) => toOrder(x))));
      setSavedAddresses(a.addresses.map(toAddress));
      setFavoriteCouriers(f.couriers.map((c) => toCourier(c, true)));
      setLoadError(null);
      mersalApi.pricing
        .get()
        .then(({ pricing }) =>
          setFares({
            sizes: {
              small: pricing.smallFareSyp,
              medium: pricing.mediumFareSyp,
              large: pricing.largeFareSyp,
            },
            fragile: pricing.fragileFeeSyp,
            perKm: pricing.perKmFeeSyp ?? 0,
          })
        )
        .catch(() => {
          // keep the last known fares
        });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'تعذّر تحميل البيانات');
    }
  }, []);

  const loadOrder = useCallback(
    async (id: string): Promise<Order> => {
      const { order, courier } = await mersalApi.orders.get(id);
      const mapped = toOrder(order, courier ? toCourier(courier) : undefined);
      upsertOrder(mapped);
      return mapped;
    },
    [upsertOrder]
  );

  // Load everything after sign-in; wipe it all on sign-out so accounts never mix.
  useEffect(() => {
    if (!isAuthenticated) {
      setOrders([]);
      setSavedAddresses([]);
      setFavoriteCouriers([]);
      setDraft(EMPTY_DRAFT);
      setLoadError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    refresh().finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, refresh]);

  // While an order is in progress, subscribe to SSE updates with foreground polling as fallback.
  const activeId = activeOrder?.id;
  const loadOrderRef = useRef(loadOrder);
  loadOrderRef.current = loadOrder;
  useEffect(() => {
    if (!activeId) return;
    const unsubscribe = subscribeToOrderEvents(activeId, {
      onOrder: (serverOrder) => {
        upsertOrder(toOrder(serverOrder));
        if (serverOrder.courierId) {
          loadOrderRef.current(activeId).catch(() => {});
        }
      },
    });
    const tick = () => {
      if (AppState.currentState === 'active') {
        loadOrderRef.current(activeId).catch(() => {
          // transient errors are ignored; the next tick retries
        });
      }
    };
    tick();
    const id = setInterval(tick, POLL_INTERVAL_MS);
    return () => {
      unsubscribe();
      clearInterval(id);
    };
  }, [activeId, upsertOrder]);

  const updateDraft = useCallback((patch: Partial<OrderDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetDraft = useCallback(() => setDraft(EMPTY_DRAFT), []);

  const computePrice = useCallback(() => {
    let distanceFee = 0;
    if (
      fares.perKm > 0 &&
      draft.pickupLatitude !== undefined &&
      draft.pickupLongitude !== undefined &&
      draft.dropoffLatitude !== undefined &&
      draft.dropoffLongitude !== undefined
    ) {
      const km = haversineKm(
        draft.pickupLatitude,
        draft.pickupLongitude,
        draft.dropoffLatitude,
        draft.dropoffLongitude
      );
      distanceFee = Math.round(km * fares.perKm);
    }
    const baseFare = fares.sizes[draft.itemSize] + distanceFee;
    const fragileFee = draft.fragile ? fares.fragile : 0;
    return { baseFare, fragileFee, total: baseFare + fragileFee };
  }, [
    draft.itemSize,
    draft.fragile,
    draft.pickupLatitude,
    draft.pickupLongitude,
    draft.dropoffLatitude,
    draft.dropoffLongitude,
    fares,
  ]);

  const createOrderFromDraft = useCallback(async (): Promise<Order> => {
    const { order } = await mersalApi.orders.create({
      pickupAddress: draft.pickupAddress.trim(),
      ...(draft.pickupLatitude !== undefined && draft.pickupLongitude !== undefined
        ? { pickupLatitude: draft.pickupLatitude, pickupLongitude: draft.pickupLongitude }
        : {}),
      dropoffAddress: draft.dropoffAddress.trim(),
      ...(draft.dropoffLatitude !== undefined && draft.dropoffLongitude !== undefined
        ? { dropoffLatitude: draft.dropoffLatitude, dropoffLongitude: draft.dropoffLongitude }
        : {}),
      recipientName: draft.recipientName.trim(),
      recipientPhone: draft.recipientPhone.replace(/\D/g, ''),
      itemType: draft.itemType.trim(),
      itemSize: draft.itemSize,
      notes: draft.notes.trim() || undefined,
      fragile: draft.fragile,
      payer: draft.payer,
    });
    const mapped = toOrder(order);
    upsertOrder(mapped);
    setDraft(EMPTY_DRAFT);
    return mapped;
  }, [draft, upsertOrder]);

  const cancelOrder = useCallback(
    async (id: string, reason?: string) => {
      const { order } = await mersalApi.orders.cancel(id, reason);
      upsertOrder(toOrder(order));
    },
    [upsertOrder]
  );

  const rateOrder = useCallback(
    async (id: string, rating: number, reasons?: string[]) => {
      const { order } = await mersalApi.orders.rate(id, rating, reasons);
      upsertOrder(toOrder(order));
    },
    [upsertOrder]
  );

  const reportOrder = useCallback(async (id: string, issueType: string, details?: string) => {
    await mersalApi.orders.report(id, issueType, details);
  }, []);

  const addSavedAddress = useCallback(async (addr: Omit<SavedAddress, 'id'>) => {
    const { address } = await mersalApi.addresses.create(addr);
    setSavedAddresses((prev) => [toAddress(address), ...prev]);
  }, []);

  const updateSavedAddress = useCallback(
    async (id: string, patch: Partial<Omit<SavedAddress, 'id'>>) => {
      const { address } = await mersalApi.addresses.update(id, patch);
      setSavedAddresses((prev) => prev.map((a) => (a.id === id ? toAddress(address) : a)));
    },
    []
  );

  const removeSavedAddress = useCallback(async (id: string) => {
    await mersalApi.addresses.remove(id);
    setSavedAddresses((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const toggleFavoriteCourier = useCallback(async (courierId: string) => {
    await mersalApi.couriers.toggleFavorite(courierId);
    const { couriers } = await mersalApi.couriers.favorites();
    setFavoriteCouriers(couriers.map((c) => toCourier(c, true)));
  }, []);

  const value = useMemo<OrderContextValue>(
    () => ({
      draft,
      updateDraft,
      resetDraft,
      savedAddresses,
      addSavedAddress,
      updateSavedAddress,
      removeSavedAddress,
      orders,
      activeOrder,
      loading,
      loadError,
      refresh,
      loadOrder,
      createOrderFromDraft,
      cancelOrder,
      rateOrder,
      reportOrder,
      favoriteCouriers,
      toggleFavoriteCourier,
      sizeFaresSyp: fares.sizes,
      fragileFeeSyp: fares.fragile,
      computePrice,
    }),
    [
      draft,
      updateDraft,
      resetDraft,
      savedAddresses,
      addSavedAddress,
      updateSavedAddress,
      removeSavedAddress,
      orders,
      activeOrder,
      loading,
      loadError,
      refresh,
      loadOrder,
      createOrderFromDraft,
      cancelOrder,
      rateOrder,
      reportOrder,
      favoriteCouriers,
      toggleFavoriteCourier,
      fares.sizes,
      fares.fragile,
      computePrice,
    ]
  );

  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>;
};

export const useOrders = (): OrderContextValue => {
  const ctx = useContext(OrderContext);
  if (!ctx) {
    throw new Error('useOrders must be used inside OrderProvider');
  }
  return ctx;
};
