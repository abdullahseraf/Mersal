import React from 'react';
import { ScrollView, View, StyleSheet, Alert } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  Avatar,
  MersalButton,
  MersalIconButton,
  MersalText,
  RatingDisplay,
  ScreenContainer,
  SectionHeader,
} from '../../components';
import { useOrders } from '../../hooks';
import { CustomerStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';
import { errorMessage } from '../../services/api';

type Props = NativeStackScreenProps<CustomerStackParamList, typeof ROUTES.C1_COURIER_PROFILE>;

/**
 * C1.3 ملف المندوب — Literal Figma layout
 */
export const CourierProfileScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { courierId } = route.params;
  const { favoriteCouriers, toggleFavoriteCourier } = useOrders();
  const courier = favoriteCouriers.find((c) => c.id === courierId);

  const firstName = courier?.name.split(' ')[0] ?? 'المندوب';

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="ملف المندوب" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Profile Header Card */}
        <AnimatedEntrance delay={20}>
          <View style={styles.headerCard}>
            <Avatar name={courier?.name ?? 'م'} size="L" />
            <MersalText variant="h2" align="center">
              {courier?.name ?? 'المندوب'}
            </MersalText>
            <MersalText variant="bodyMedium" color={colors.text.secondary} align="center">
              {courier?.vehicleType === 'car' ? 'سيارة' : 'دراجة نارية'} · دمشق
            </MersalText>
            <RatingDisplay
              rating={courier?.rating ?? 0}
              count={courier?.completedDeliveries ?? 0}
            />
          </View>
        </AnimatedEntrance>

        {/* Stats Row */}
        <AnimatedEntrance delay={70} style={styles.statsRow}>
          <View style={styles.statCard}>
            <MersalText variant="caption" color={colors.text.secondary} align="center">
              إجمالي التوصيلات
            </MersalText>
            <MersalText variant="h2" color={colors.action.primary} align="center">
              {courier?.completedDeliveries ?? 0}
            </MersalText>
          </View>
          <View style={styles.statCard}>
            <MersalText variant="caption" color={colors.text.secondary} align="center">
              التقييم
            </MersalText>
            <MersalText variant="h2" color={colors.text.primary} align="center">
              {courier ? courier.rating.toFixed(1) : '-'}
            </MersalText>
          </View>
        </AnimatedEntrance>

      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalIconButton
          icon="heart"
          active={Boolean(courier)}
          size={52}
          onPress={async () => {
            haptics.selection();
            if (!courier) return;
            try {
              await toggleFavoriteCourier(courier.id);
              navigation.goBack(); // it is no longer in the favorites list
            } catch (err) {
              Alert.alert('تعذّر التحديث', errorMessage(err));
            }
          }}
        />
        <MersalButton
          title={`اطلب من ${firstName}`}
          onPress={() => navigation.navigate(ROUTES.C2_ROUTE)}
          style={styles.cta}
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  headerCard: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  reviewsSection: {
    gap: spacing.sm,
  },
  reviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  cta: {
    flex: 1,
  },
});
