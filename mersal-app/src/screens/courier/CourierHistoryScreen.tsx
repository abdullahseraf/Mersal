import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  EmptyState,
  OrderItemCard,
  ScreenContainer,
  SegmentedTabs,
} from '../../components';
import { mersalApi, ServerOrder } from '../../services/api';
import { CourierStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { spacing } from '../../theme';

type TabKey = 'delivered' | 'cancelled';

/**
 * D4.1 سجل الطلبات (المندوب)
 */
export const CourierHistoryScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<CourierStackParamList>>();
  const [tab, setTab] = useState<TabKey>('delivered');
  const [orders, setOrders] = useState<ServerOrder[]>([]);

  useFocusEffect(
    useCallback(() => {
      mersalApi.orders
        .list()
        .then((res) => setOrders(res.orders))
        .catch(() => {});
    }, [])
  );

  const filtered = orders.filter((o) =>
    tab === 'delivered' ? o.status === 'delivered' : o.status === 'cancelled' || o.status === 'failed'
  );

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader
        type="home"
        title="سجل الطلبات"
        hasUnreadNotifications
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
      >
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
