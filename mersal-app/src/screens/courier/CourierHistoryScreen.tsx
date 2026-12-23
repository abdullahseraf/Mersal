import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  EmptyState,
  MersalText,
  OrderItemCard,
  ScreenContainer,
  SegmentedTabs,
} from '../../components';
import { errorMessage, mersalApi, ServerOrder } from '../../services/api';
import { CourierStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, spacing } from '../../theme';

type TabKey = 'delivered' | 'cancelled';

/**
 * D4.1 سجل الطلبات (المندوب)
 */
export const CourierHistoryScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<CourierStackParamList>>();
  const [tab, setTab] = useState<TabKey>('delivered');
  const [orders, setOrders] = useState<ServerOrder[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasUnread, setHasUnread] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setLoadError(null);
    try {
      const [ordRes, notifRes] = await Promise.all([
        mersalApi.orders.list(),
        mersalApi.notifications.list().catch(() => null),
      ]);
      setOrders(ordRes.orders);
      if (notifRes) setHasUnread(notifRes.notifications.some((n) => n.unread));
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const filtered = orders.filter((o) =>
    tab === 'delivered' ? o.status === 'delivered' : o.status === 'cancelled' || o.status === 'failed'
  );

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader
        type="home"
        title="سجل الطلبات"
        hasUnreadNotifications={hasUnread}
        onNotificationsPress={() => navigation.navigate(ROUTES.S5_NOTIFICATIONS)}
      />

      <AnimatedEntrance delay={20}>
        <SegmentedTabs
          tabs={[
            { key: 'delivered', label: 'المكتملة' },
            { key: 'cancelled', label: 'الملغاة' },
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
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={colors.action.primary}
          />
        }
      >
        {loadError ? (
          <TouchableOpacity activeOpacity={0.8} onPress={() => load(true)}>
            <MersalText variant="caption" color={colors.status.error} align="center">
              {loadError} · اضغط لإعادة المحاولة
            </MersalText>
          </TouchableOpacity>
        ) : null}
        {filtered.length === 0 ? (
          <EmptyState
            icon="document-clean"
            title="لا توجد طلبات"
            description="ستظهر الطلبات هنا فور إتمامها."
          />
        ) : (
          filtered.map((item, idx) => (
            <AnimatedEntrance key={item.id} delay={40 + idx * 40}>
              <OrderItemCard
                orderNumber={item.id.slice(0, 8)}
                routeText={`${item.pickupAddress} ← ${item.dropoffAddress}`}
                dateText={new Date(item.updatedAt).toLocaleDateString('ar-SY')}
                priceSyp={item.totalPriceSyp}
                status={item.status}
                onPress={() =>
                  navigation.navigate(ROUTES.D4_ORDER_DETAILS, { orderId: item.id })
                }
              />
            </AnimatedEntrance>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: 112,
    gap: spacing.md,
  },
});
