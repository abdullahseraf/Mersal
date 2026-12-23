import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, View, TouchableOpacity, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ActiveOrderCard,
  AnimatedEntrance,
  AppHeader,
  EmptyState,
  MersalIcon,
  MersalText,
  ScreenContainer,
  SegmentedTabs,
  StatusBadge,
  StatusTone,
} from '../../components';
import { useOrders } from '../../hooks';
import { mersalApi } from '../../services/api';
import { CustomerStackParamList, OrderStatus } from '../../types';
import { ROUTES } from '../../constants/routes';
import { formatPrice, shortOrderId } from '../../utils/format';
import { colors, radius, spacing } from '../../theme';

type TabKey = 'current' | 'previous';

const STATUS_META: Record<OrderStatus, { label: string; tone: StatusTone }> = {
  searching: { label: 'قيد البحث', tone: 'info' },
  accepted: { label: 'مقبول', tone: 'info' },
  picked_up: { label: 'مستلم', tone: 'warning' },
  in_transit: { label: 'في الطريق', tone: 'info' },
  delivered: { label: 'تم التسليم', tone: 'success' },
  cancelled: { label: 'ملغي', tone: 'error' },
  failed: { label: 'تعذّر التسليم', tone: 'error' },
};

/**
 * C4.1 طلباتي & C4.1 ب طلباتي · الحالية — Literal Figma layout
 */
export const MyOrdersScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<CustomerStackParamList>>();
  const { orders, updateDraft, refresh, loading, loadError } = useOrders();
  const [tab, setTab] = useState<TabKey>('current');
  const [refreshing, setRefreshing] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);

  useFocusEffect(
    useCallback(() => {
      mersalApi.notifications
        .list()
        .then((res) => setHasUnread(res.notifications.some((n) => n.unread)))
        .catch(() => {});
    }, [])
  );

  const activeOrders = orders.filter((o) =>
    ['searching', 'accepted', 'picked_up', 'in_transit'].includes(o.status)
  );
  const previousOrders = orders.filter((o) =>
    ['delivered', 'cancelled', 'failed'].includes(o.status)
  );

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader
        type="home"
        title="طلباتي"
        hasUnreadNotifications={hasUnread}
        onNotificationsPress={() => navigation.navigate(ROUTES.S5_NOTIFICATIONS)}
      />

      <AnimatedEntrance delay={20}>
        <SegmentedTabs
          tabs={[
            { key: 'current', label: 'الحالية' },
            { key: 'previous', label: 'السابقة' },
          ]}
          activeKey={tab}
          onChange={setTab}
        />
      </AnimatedEntrance>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || loading}
            tintColor={colors.action.primary}
            onRefresh={async () => {
              setRefreshing(true);
              await refresh();
              setRefreshing(false);
            }}
          />
        }
      >
        {loadError && (
          <TouchableOpacity activeOpacity={0.8} onPress={() => refresh()}>
            <MersalText variant="bodyMedium" color={colors.status.error} align="center">
              {loadError} · اضغط للمحاولة مجدداً
            </MersalText>
          </TouchableOpacity>
        )}
        {tab === 'current' ? (
          activeOrders.length > 0 ? (
            activeOrders.map((ord, idx) => (
              <AnimatedEntrance key={ord.id} delay={50 + idx * 40}>
                <ActiveOrderCard
                  routeText={`${ord.pickupAddress.split('،')[0]} ← ${ord.dropoffAddress.split('،')[0]}`}
                  etaText={`${ord.etaMinutes ?? 8} د`}
                  status={ord.status}
                  onPress={() =>
                    navigation.navigate(
                      ord.status === 'searching'
                        ? ROUTES.C3_SEARCHING_COURIER
                        : ROUTES.C3_TRACK_ORDER,
                      { orderId: ord.id }
                    )
                  }
                />
              </AnimatedEntrance>
            ))
          ) : (
            <AnimatedEntrance delay={60}>
              <EmptyState
                icon="package"
                title="لا توجد طلبات حالية"
                description="يمكنك إنشاء طلب توصيل جديد في أي وقت."
                actionLabel="إنشاء طلب جديد"
                onActionPress={() => navigation.navigate(ROUTES.C2_ROUTE)}
              />
            </AnimatedEntrance>
          )
        ) : previousOrders.length === 0 ? (
          <AnimatedEntrance delay={60}>
            <EmptyState
              icon="document-clean"
              title="لا توجد طلبات سابقة"
              description="ستظهر طلباتك المكتملة أو الملغاة هنا."
            />
          </AnimatedEntrance>
        ) : (
          previousOrders.map((order, idx) => {
            const meta = STATUS_META[order.status];
            return (
              <AnimatedEntrance key={order.id} delay={50 + idx * 40}>
                <View style={styles.orderCard}>
                  <View style={styles.orderTop}>
                    <View style={styles.orderRouteWrap}>
                      <MersalText variant="h3">
                        {order.pickupAddress.split('،')[0]} ← {order.dropoffAddress.split('،')[0]}
                      </MersalText>
                      <MersalText variant="caption" color={colors.text.secondary}>
                        #{shortOrderId(order.id)} · {order.itemDescription}
                      </MersalText>
                    </View>
                    <MersalIcon name="package" size={20} color={colors.text.secondary} />
                  </View>

                  <StatusBadge label={meta.label} tone={meta.tone} />

                  <View style={styles.orderBottom}>
                    <MersalText variant="h3">{formatPrice(order.priceSyp)}</MersalText>
                    {order.status === 'delivered' && (
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() => {
                          updateDraft({
                            pickupAddress: order.pickupAddress,
                            pickupLatitude: order.pickupLatitude,
                            pickupLongitude: order.pickupLongitude,
                            dropoffAddress: order.dropoffAddress,
                            dropoffLatitude: order.dropoffLatitude,
                            dropoffLongitude: order.dropoffLongitude,
                            recipientName: order.recipientName,
                          });
                          navigation.navigate(ROUTES.C2_ROUTE);
                        }}
                      >
                        <MersalText variant="buttonSmall" color={colors.action.primary}>
                          إعادة الطلب
                        </MersalText>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </AnimatedEntrance>
            );
          })
        )}
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.md,
    paddingBottom: 112,
    gap: spacing.md,
  },
  orderCard: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  orderTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  orderRouteWrap: {
    flex: 1,
    gap: 2,
  },
  orderBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
});
