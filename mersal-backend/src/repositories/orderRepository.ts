import { randomInt, timingSafeEqual } from 'crypto';
import { prisma } from '../db/prisma';
import { newId } from '../lib/ids';
import { HttpError } from '../middleware/error';
import { ACTIVE_STATUSES, canTransition, isTerminal } from '../services/orderStateMachine';
import { realtimeBus } from '../services/realtime';
import {
  CourierProfileRecord,
  OrderPayer,
  OrderRecord,
  OrderStatus,
  PackageSize,
} from '../types';
import { toOrderRecord } from './mappers';

const SIZE_FARE: Record<PackageSize, number> = {
  small: 25000,
  medium: 35000,
  large: 50000,
};

const MAX_ACTIVE_ORDERS_PER_CUSTOMER = 5;
const MAX_ACTIVE_ORDERS_PER_COURIER = 3;
const MAX_CODE_ATTEMPTS = 5;

export interface CreateOrderInput {
  pickupAddress: string;
  dropoffAddress: string;
  recipientName: string;
  recipientPhone: string;
  itemType: string;
  itemSize: PackageSize;
  notes?: string;
  fragile: boolean;
  payer: OrderPayer;
}

export const orderRepository = {
  async findById(id: string): Promise<OrderRecord | null> {
    const row = await prisma.order.findUnique({ where: { id } });
    return row ? toOrderRecord(row) : null;
  },

  async listForCustomer(customerId: string): Promise<OrderRecord[]> {
    const rows = await prisma.order.findMany({
      where: { customerId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toOrderRecord);
  },

  async listForCourier(courierId: string): Promise<OrderRecord[]> {
    const rows = await prisma.order.findMany({
      where: { courierId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toOrderRecord);
  },

  async listDeliveredForCourier(courierId: string): Promise<OrderRecord[]> {
    const rows = await prisma.order.findMany({
      where: { courierId, status: 'delivered' },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toOrderRecord);
  },

  async listAvailable(limit = 50): Promise<OrderRecord[]> {
    const rows = await prisma.order.findMany({
      where: { status: 'searching', courierId: null },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map(toOrderRecord);
  },

  async listAll(): Promise<OrderRecord[]> {
    const rows = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toOrderRecord);
  },

  async listAllForAdmin() {
    const rows = await prisma.order.findMany({
      include: {
        customer: { select: { name: true, phone: true } },
        courier: {
          select: {
            id: true,
            name: true,
            plateNumber: true,
            user: { select: { phone: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((o) => ({
      ...toOrderRecord(o),
      ...(o.customer ? { customerName: o.customer.name, customerPhone: o.customer.phone } : {}),
      ...(o.courier
        ? {
            courierName: o.courier.name,
            courierPlate: o.courier.plateNumber,
            courierPhone: o.courier.user.phone,
          }
        : {}),
    }));
  },

  async getAdminStats(): Promise<{
    totalOrders: number;
    activeOrders: number;
    deliveredCount: number;
    totalRevenueSyp: number;
  }> {
    const [totalOrders, activeOrders, deliveredAgg] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: { in: ACTIVE_STATUSES } } }),
      prisma.order.aggregate({
        where: { status: 'delivered' },
        _count: { _all: true },
        _sum: { totalPriceSyp: true },
      }),
    ]);

    return {
      totalOrders,
      activeOrders,
      deliveredCount: deliveredAgg._count._all,
      totalRevenueSyp: Number(deliveredAgg._sum.totalPriceSyp ?? 0),
    };
  },

  async createOrder(customerId: string, input: CreateOrderInput): Promise<OrderRecord> {
    const order = await prisma.$transaction(async (tx) => {
      const activeCount = await tx.order.count({
        where: {
          customerId,
          status: { in: ACTIVE_STATUSES },
        },
      });
      if (activeCount >= MAX_ACTIVE_ORDERS_PER_CUSTOMER) {
        throw new HttpError(429, 'لديك عدد كبير من الطلبات النشطة');
      }

      const baseFareSyp = SIZE_FARE[input.itemSize];
      const fragileFeeSyp = input.fragile ? 5000 : 0;

      const created = await tx.order.create({
        data: {
          id: newId('ord'),
          customerId,
          status: 'searching',
          pickupAddress: input.pickupAddress,
          dropoffAddress: input.dropoffAddress,
          recipientName: input.recipientName,
          recipientPhone: input.recipientPhone,
          itemType: input.itemType,
          itemSize: input.itemSize,
          notes: input.notes,
          fragile: input.fragile,
          payer: input.payer,
          baseFareSyp,
          fragileFeeSyp,
          totalPriceSyp: baseFareSyp + fragileFeeSyp,
          deliveryCode: String(randomInt(0, 1_000_000)).padStart(6, '0'),
          deliveryCodeAttempts: 0,
          etaMinutes: 8,
        },
      });
      return toOrderRecord(created);
    });
    realtimeBus.emitOrder('order:created', order);
    return order;
  },

  /**
   * Concurrency-safe order acceptance:
   * Uses a conditional UPDATE inside a transaction so PostgreSQL's row lock
   * guarantees only one courier can transition an order from `searching` -> `accepted`.
   */
  async acceptOrder(orderId: string, courier: CourierProfileRecord): Promise<OrderRecord> {
    const order = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({ where: { id: orderId } });
      if (!existing || existing.status !== 'searching' || existing.courierId) {
        throw new HttpError(409, 'الطلب لم يعد متاحاً');
      }
      if (!courier.isOnline) {
        throw new HttpError(403, 'يجب أن تكون متصلاً لقبول الطلبات');
      }
      if (courier.subscriptionState === 'expired') {
        throw new HttpError(402, 'اشتراكك منتهٍ');
      }

      const active = await tx.order.count({
        where: {
          courierId: courier.id,
          status: { in: ACTIVE_STATUSES },
        },
      });
      if (active >= MAX_ACTIVE_ORDERS_PER_COURIER) {
        throw new HttpError(429, 'وصلت للحد الأقصى من الطلبات النشطة');
      }

      const claimed = await tx.order.updateMany({
        where: {
          id: orderId,
          status: 'searching',
          courierId: null,
        },
        data: {
          courierId: courier.id,
          status: 'accepted',
        },
      });

      if (claimed.count === 0) {
        throw new HttpError(409, 'الطلب لم يعد متاحاً');
      }

      const updated = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
      if (updated.customerId) {
        await tx.notification.create({
          data: {
            id: newId('notif'),
            userId: updated.customerId,
            type: 'order',
            title: 'تم قبول طلبك',
            body: `المندوب ${courier.name} قبل طلبك وهو في طريقه للاستلام.`,
          },
        });
      }
      return toOrderRecord(updated);
    });
    realtimeBus.emitOrder('order:updated', order);
    return order;
  },

  async updateCourierStatus(
    orderId: string,
    userId: string,
    nextStatus: 'picked_up' | 'in_transit' | 'failed'
  ): Promise<OrderRecord> {
    const updatedOrder = await prisma.$transaction(async (tx) => {
      const courier = await tx.courierProfile.findUnique({ where: { userId } });
      const order = await tx.order.findUnique({ where: { id: orderId } });

      const isCustomer = order?.customerId === userId;
      const isCourier = Boolean(courier && order?.courierId && order.courierId === courier.id);
      if (!order || (!isCustomer && !isCourier)) {
        throw new HttpError(404, 'الطلب غير موجود');
      }
      if (!isCourier) {
        throw new HttpError(403, 'هذه العملية للمندوب المعيّن على الطلب فقط');
      }
      if (!canTransition(order.status, nextStatus)) {
        throw new HttpError(409, `لا يمكن الانتقال من ${order.status} إلى ${nextStatus}`);
      }

      const updated = await tx.order.updateMany({
        where: { id: orderId, courierId: courier!.id, status: order.status },
        data: { status: nextStatus },
      });
      if (updated.count === 0) {
        throw new HttpError(409, `لا يمكن الانتقال من ${order.status} إلى ${nextStatus}`);
      }

      const fresh = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
      if (fresh.customerId) {
        const statusCopy: Record<'picked_up' | 'in_transit' | 'failed', { title: string; body: string }> = {
          picked_up: { title: 'تم استلام الغرض', body: 'استلم المندوب الغرض من نقطة الاستلام.' },
          in_transit: { title: 'طلبك في الطريق', body: 'المندوب في طريقه الآن إلى المستلم.' },
          failed: { title: 'تعذّر إتمام التوصيل', body: 'تعذّر إتمام تسليم الطلب، يمكنك مراجعة التفاصيل.' },
        };
        const msg = statusCopy[nextStatus];
        await tx.notification.create({
          data: {
            id: newId('notif'),
            userId: fresh.customerId,
            type: 'order',
            title: msg.title,
            body: msg.body,
          },
        });
      }
      return toOrderRecord(fresh);
    });
    realtimeBus.emitOrder('order:updated', updatedOrder);
    return updatedOrder;
  },

  async cancelOrder(orderId: string, userId: string, reason: string): Promise<OrderRecord> {
    const cancelledOrder = await prisma.$transaction(async (tx) => {
      const courier = await tx.courierProfile.findUnique({ where: { userId } });
      const order = await tx.order.findUnique({ where: { id: orderId } });

      const isCustomer = order?.customerId === userId;
      const isCourier = Boolean(courier && order?.courierId && order.courierId === courier.id);
      if (!order || (!isCustomer && !isCourier)) {
        throw new HttpError(404, 'الطلب غير موجود');
      }
      if (!isCustomer) {
        throw new HttpError(403, 'هذه العملية لصاحب الطلب فقط');
      }
      if (!canTransition(order.status, 'cancelled')) {
        throw new HttpError(409, 'لا يمكن إلغاء الطلب في حالته الحالية');
      }

      const updated = await tx.order.updateMany({
        where: { id: orderId, customerId: userId, status: order.status },
        data: { status: 'cancelled', cancelReason: reason },
      });
      if (updated.count === 0) {
        throw new HttpError(409, 'لا يمكن إلغاء الطلب في حالته الحالية');
      }

      const fresh = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
      if (fresh.courierId) {
        const assignedCourier = await tx.courierProfile.findUnique({
          where: { id: fresh.courierId },
          select: { userId: true },
        });
        if (assignedCourier) {
          await tx.notification.create({
            data: {
              id: newId('notif'),
              userId: assignedCourier.userId,
              type: 'order',
              title: 'تم إلغاء الطلب',
              body: `قام العميل بإلغاء الطلب: ${reason}`,
            },
          });
        }
      }
      return toOrderRecord(fresh);
    });
    realtimeBus.emitOrder('order:updated', cancelledOrder);
    return cancelledOrder;
  },

  async confirmDelivery(orderId: string, userId: string, code: string): Promise<OrderRecord> {
    const result = await prisma.$transaction(async (tx) => {
      const courier = await tx.courierProfile.findUnique({ where: { userId } });
      const order = await tx.order.findUnique({ where: { id: orderId } });

      const isCustomer = order?.customerId === userId;
      const isCourier = Boolean(courier && order?.courierId && order.courierId === courier.id);
      if (!order || (!isCustomer && !isCourier)) {
        throw new HttpError(404, 'الطلب غير موجود');
      }
      if (!isCourier || !courier) {
        throw new HttpError(403, 'هذه العملية للمندوب المعيّن على الطلب فقط');
      }
      if (!canTransition(order.status, 'delivered')) {
        throw new HttpError(409, 'لا يمكن تأكيد التسليم في حالة الطلب الحالية');
      }
      if (order.deliveryCodeAttempts >= MAX_CODE_ATTEMPTS) {
        throw new HttpError(429, 'تم استنفاد محاولات الرمز، تواصل مع الدعم');
      }

      const a = Buffer.from(order.deliveryCode);
      const b = Buffer.from(code);
      if (a.length !== b.length || !timingSafeEqual(a, b)) {
        await tx.order.updateMany({
          where: { id: orderId, deliveryCodeAttempts: { lt: MAX_CODE_ATTEMPTS } },
          data: { deliveryCodeAttempts: { increment: 1 } },
        });
        return null; // commit the attempt counter
      }

      const delivered = await tx.order.updateMany({
        where: { id: orderId, courierId: courier.id, status: 'in_transit' },
        data: { status: 'delivered' },
      });
      if (delivered.count === 0) {
        throw new HttpError(409, 'لا يمكن تأكيد التسليم في حالة الطلب الحالية');
      }

      await tx.courierProfile.update({
        where: { id: courier.id },
        data: { completedDeliveries: { increment: 1 } },
      });

      const fresh = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
      if (fresh.customerId) {
        await tx.notification.create({
          data: {
            id: newId('notif'),
            userId: fresh.customerId,
            type: 'order',
            title: 'تم تسليم طلبك بنجاح',
            body: 'تم تسليم الغرض وتأكيد الرمز. يمكنك الآن تقييم المندوب.',
          },
        });
      }
      return toOrderRecord(fresh);
    });
    if (!result) throw new HttpError(400, 'رمز التسليم غير صحيح');
    realtimeBus.emitOrder('order:updated', result);
    return result;
  },

  async rateOrder(
    orderId: string,
    userId: string,
    rating: number,
    reasons?: string[]
  ): Promise<OrderRecord> {
    const ratedOrder = await prisma.$transaction(async (tx) => {
      const courier = await tx.courierProfile.findUnique({ where: { userId } });
      const order = await tx.order.findUnique({ where: { id: orderId } });

      const isCustomer = order?.customerId === userId;
      const isCourier = Boolean(courier && order?.courierId && order.courierId === courier.id);
      if (!order || (!isCustomer && !isCourier)) {
        throw new HttpError(404, 'الطلب غير موجود');
      }
      if (!isCustomer) {
        throw new HttpError(403, 'هذه العملية لصاحب الطلب فقط');
      }
      if (order.status !== 'delivered') {
        throw new HttpError(409, 'يمكن التقييم بعد اكتمال التوصيل فقط');
      }
      if (order.rating !== null) {
        throw new HttpError(409, 'تم تقييم هذا الطلب مسبقاً');
      }

      const updated = await tx.order.updateMany({
        where: { id: orderId, customerId: userId, status: 'delivered', rating: null },
        data: { rating, ratingReasons: reasons ?? [] },
      });
      if (updated.count === 0) {
        throw new HttpError(409, 'تم تقييم هذا الطلب مسبقاً');
      }

      if (order.courierId) {
        const assignedCourier = await tx.courierProfile.findUnique({
          where: { id: order.courierId },
        });
        if (assignedCourier) {
          const nextCount = assignedCourier.ratingCount + 1;
          const nextRating = Number(
            ((Number(assignedCourier.rating) * assignedCourier.ratingCount + rating) / nextCount).toFixed(2)
          );
          await tx.courierProfile.update({
            where: { id: assignedCourier.id },
            data: { rating: nextRating, ratingCount: nextCount },
          });
        }
      }

      const fresh = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
      return toOrderRecord(fresh);
    });
    realtimeBus.emitOrder('order:updated', ratedOrder);
    return ratedOrder;
  },

  async reportIssue(
    orderId: string,
    userId: string,
    issueType: string,
    details?: string
  ): Promise<{ order: OrderRecord; isCustomer: boolean }> {
    return prisma.$transaction(async (tx) => {
      const courier = await tx.courierProfile.findUnique({ where: { userId } });
      const order = await tx.order.findUnique({ where: { id: orderId } });

      const isCustomer = order?.customerId === userId;
      const isCourier = Boolean(courier && order?.courierId && order.courierId === courier.id);
      if (!order || (!isCustomer && !isCourier)) {
        throw new HttpError(404, 'الطلب غير موجود');
      }

      const updated = await tx.order.update({
        where: { id: orderId },
        data: { issueReport: details ? `${issueType}: ${details}` : issueType },
      });
      return { order: toOrderRecord(updated), isCustomer };
    });
  },

  async adminUpdateStatus(
    orderId: string,
    status: Exclude<OrderStatus, 'searching' | 'delivered'>
  ): Promise<OrderRecord> {
    const updatedOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: orderId } });
      if (!order) throw new HttpError(404, 'الطلب غير موجود');

      const adminOverride =
        (status === 'cancelled' || status === 'failed') && !isTerminal(order.status);
      if (!adminOverride && !canTransition(order.status, status)) {
        throw new HttpError(409, `لا يمكن الانتقال من ${order.status} إلى ${status}`);
      }

      const updated = await tx.order.update({
        where: { id: orderId },
        data: { status },
      });
      return toOrderRecord(updated);
    });
    realtimeBus.emitOrder('order:updated', updatedOrder);
    return updatedOrder;
  },

  async adminAssignCourier(orderId: string, courierId: string): Promise<OrderRecord> {
    const updatedOrder = await prisma.$transaction(async (tx) => {
      const courier = await tx.courierProfile.findUnique({ where: { id: courierId } });
      if (!courier || courier.registrationStatus !== 'approved') {
        throw new HttpError(400, 'المندوب غير معتمد أو غير موجود');
      }

      const claimed = await tx.order.updateMany({
        where: { id: orderId, status: 'searching', courierId: null },
        data: { courierId: courier.id, status: 'accepted' },
      });
      if (claimed.count === 0) {
        throw new HttpError(409, 'لا يمكن تعيين مندوب لهذا الطلب في حالته الحالية');
      }

      const fresh = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
      if (fresh.customerId) {
        await tx.notification.create({
          data: {
            id: newId('notif'),
            userId: fresh.customerId,
            type: 'order',
            title: 'تم تعيين مندوب لطلبك',
            body: `المندوب ${courier.name} في طريقه لاستلام طلبك.`,
          },
        });
      }
      return toOrderRecord(fresh);
    });
    realtimeBus.emitOrder('order:updated', updatedOrder);
    return updatedOrder;
  },
};
