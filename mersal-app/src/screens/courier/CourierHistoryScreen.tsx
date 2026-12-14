import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  EmptyState,
  OrderItemCard,
  ScreenContainer,
  SegmentedTabs,
} from '../../components';
import { CourierStackParamList, OrderStatus } from '../../types';
import { ROUTES } from '../../constants/routes';
import { spacing } from '../../theme';

type TabKey = 'delivered' | 'cancelled';

const COURIER_HISTORY: {
  id: string;
  route: string;
  date: string;
  price: number;
  status: OrderStatus;
}[] = [
  { id: '2041', route: 'المزة ← الميدان', date: 'اليوم · 18:10', price: 25000, status: 'delivered' },
  { id: '2039', route: 'أبو رمانة ← باب توما', date: 'اليوم · 15:40', price: 30000, status: 'delivered' },
  { id: '2034', route: 'كفرسوسة ← المالكي', date: 'أمس · 19:20', price: 22000, status: 'delivered' },
  { id: '2028', route: 'القصاع ← التجارة', date: 'أمس · 13:05', price: 18000, status: 'cancelled' },
];

/**
 * D4.1 سجل الطلبات (المندوب)
 */
export const CourierHistoryScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<CourierStackParamList>>();
  const [tab, setTab] = useState<TabKey>('delivered');

  const filtered = COURIER_HISTORY.filter((o) => o.status === tab);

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
                orderNumber={item.id}
                routeText={item.route}
                dateText={item.date}
                priceSyp={item.price}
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
    paddingTop: spacing.md,
    paddingBottom: 112,
    gap: spacing.md,
  },
});
