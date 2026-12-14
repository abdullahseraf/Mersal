import React from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  MersalText,
  PriceSummaryCard,
  RouteSummary,
  ScreenContainer,
  StatusBadge,
} from '../../components';
import { CourierStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, spacing } from '../../theme';

type Props = NativeStackScreenProps<CourierStackParamList, typeof ROUTES.D4_ORDER_DETAILS>;

/**
 * D4.1 ب · تفاصيل الطلب (المندوب)
 */
export const CourierOrderDetailsScreen: React.FC<Props> = ({ route }) => {
  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title={`تفاصيل الطلب #${route.params.orderId}`} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20} style={styles.statusRow}>
          <MersalText variant="bodyMedium" color={colors.text.secondary}>
            حالة الطلب
          </MersalText>
          <StatusBadge label="تم التسليم" tone="success" />
        </AnimatedEntrance>

        <AnimatedEntrance delay={60}>
          <RouteSummary pickup="المزة، فيلات غربية" dropoff="الميدان، الجزماتية" />
        </AnimatedEntrance>

        <AnimatedEntrance delay={100}>
          <View style={styles.infoCard}>
            <View style={styles.row}>
              <MersalText variant="bodyMedium" color={colors.text.secondary}>
                العميل
              </MersalText>
              <MersalText variant="bodyMedium">ليلى س.</MersalText>
            </View>
            <View style={styles.row}>
              <MersalText variant="bodyMedium" color={colors.text.secondary}>
                نوع الغرض
              </MersalText>
              <MersalText variant="bodyMedium">مستندات · صغير</MersalText>
            </View>
          </View>
        </AnimatedEntrance>

        <AnimatedEntrance delay={140}>
          <PriceSummaryCard baseFare={25000} paymentMethodLabel="تم التحصيل نقداً" />
        </AnimatedEntrance>
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  infoCard: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
