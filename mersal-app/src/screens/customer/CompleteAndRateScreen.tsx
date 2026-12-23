import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, View, TouchableOpacity, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  AnimatedEntrance,
  Avatar,
  Checkbox,
  MersalButton,
  MersalIcon,
  MersalText,
  RatingDisplay,
  RatingInput,
} from '../../components';
import { useOrders } from '../../hooks';
import { CustomerStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, sizes, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';
import { errorMessage } from '../../services/api';

type Props = NativeStackScreenProps<CustomerStackParamList, typeof ROUTES.C3_COMPLETE_AND_RATE>;

const LOW_REASONS = [
  'تأخير',
  'سوء تعامل',
  'عدم الالتزام بالتعليمات',
  'مشكلة في الغرض',
];

/**
 * C3.5 الإتمام والتقييم + C3.5 ب التقييم المنخفض — Literal Figma layout
 */
export const CompleteAndRateScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;
  const { orders, loadOrder, rateOrder, favoriteCouriers, toggleFavoriteCourier } = useOrders();
  const order = orders.find((o) => o.id === orderId);
  const courier = order?.courier;
  const isFavorite = Boolean(courier && favoriteCouriers.some((c) => c.id === courier.id));
  const [submitting, setSubmitting] = useState(false);

  // Make sure we have the order with its courier (e.g. opened from the orders list).
  useEffect(() => {
    loadOrder(orderId).catch(() => {});
  }, [orderId, loadOrder]);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (order?.rating === undefined) {
        await rateOrder(orderId, rating, rating <= 3 ? [selectedReason] : undefined);
      }
      if (addToFavorites && courier && !isFavorite) {
        await toggleFavoriteCourier(courier.id).catch(() => {});
      }
      haptics.success();
      navigation.popToTop();
    } catch (err) {
      Alert.alert('تعذّر إرسال التقييم', errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const [rating, setRating] = useState(5);
  const [selectedReason, setSelectedReason] = useState<string>('تأخير');
  const [addToFavorites, setAddToFavorites] = useState(true);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.bgRingOuter} />
      <View style={styles.bgRingInner} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top + spacing.xl, 64) },
        ]}
      >
        <AnimatedEntrance delay={20} style={styles.hero}>
          <View style={styles.badgeHalo}>
            <View style={styles.checkCircle}>
              <MersalIcon name="check" size={30} color={colors.text.onAction} />
            </View>
          </View>
          <MersalText variant="h1" align="center">
            تم التسليم
          </MersalText>
          <MersalText variant="bodyMedium" color={colors.text.secondary} align="center">
            وصل غرضك إلى المستلم. قيّم تجربتك مع المندوب
          </MersalText>
        </AnimatedEntrance>

        {/* Courier summary card */}
        <AnimatedEntrance delay={70}>
          <View style={styles.courierCard}>
            <Avatar name={courier?.name ?? 'المندوب'} size="L" />
            <View style={styles.courierInfo}>
              <MersalText variant="h3">{courier?.name ?? 'المندوب'}</MersalText>
              {courier && (
                <RatingDisplay rating={courier.rating} count={courier.completedDeliveries} />
              )}
              <MersalText variant="caption" color={colors.text.secondary}>
                {courier?.vehicleType === 'car'
                  ? 'سيارة'
                  : courier?.vehicleType === 'bicycle'
                    ? 'دراجة هوائية'
                    : 'دراجة نارية'}
              </MersalText>
            </View>
          </View>
        </AnimatedEntrance>

        {/* Rating stars */}
        <AnimatedEntrance delay={120} style={styles.rateSection}>
          <MersalText variant="h3" align="center">
            قيّم توصيلك
          </MersalText>
          <RatingInput
            value={rating}
            onChange={(val) => {
              haptics.selection();
              setRating(val);
            }}
          />
        </AnimatedEntrance>

        {/* Low Rating Reasons (C3.5 ب) */}
        {rating <= 3 ? (
          <AnimatedEntrance delay={40} style={styles.reasonsBox}>
            <MersalText variant="h3" align="center">
              ما المشكلة؟
            </MersalText>
            {LOW_REASONS.map((r) => {
              const active = selectedReason === r;
              return (
                <TouchableOpacity
                  key={r}
                  activeOpacity={0.85}
                  onPress={() => {
                    haptics.selection();
                    setSelectedReason(r);
                  }}
                  style={[styles.reasonPill, active && styles.reasonPillActive]}
                >
                  <MersalText
                    variant="buttonSmall"
                    color={active ? colors.text.onAction : colors.text.primary}
                    align="center"
                  >
                    {r}
                  </MersalText>
                </TouchableOpacity>
              );
            })}
          </AnimatedEntrance>
        ) : isFavorite ? null : (
          <AnimatedEntrance delay={160}>
            <Checkbox
              checked={addToFavorites}
              onChange={setAddToFavorites}
              label={`أضف ${courier?.name ?? 'المندوب'} إلى مندوبيني المفضلين`}
            />
          </AnimatedEntrance>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => navigation.navigate(ROUTES.C3_REPORT_ISSUE, { orderId })}
          style={styles.reportLink}
        >
          <MersalText variant="bodyMedium" color={colors.action.primary} align="center">
            الإبلاغ عن مشكلة
          </MersalText>
        </TouchableOpacity>

        <MersalButton
          title="إرسال التقييم"
          loading={submitting}
          onPress={handleSubmit}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.canvas,
  },
  bgRingOuter: {
    position: 'absolute',
    top: -120,
    alignSelf: 'center',
    width: 340,
    height: 340,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(198, 246, 59, 0.06)',
  },
  bgRingInner: {
    position: 'absolute',
    top: -60,
    alignSelf: 'center',
    width: 220,
    height: 220,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(198, 246, 59, 0.08)',
  },
  scrollContent: {
    paddingHorizontal: sizes.screenPaddingHorizontal,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  badgeHalo: {
    width: 88,
    height: 88,
    borderRadius: radius.full,
    backgroundColor: 'rgba(198, 246, 59, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  checkCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: colors.action.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  courierCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  courierInfo: {
    flex: 1,
    gap: 4,
  },
  rateSection: {
    gap: spacing.sm,
    alignItems: 'center',
  },
  reasonsBox: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  reasonPill: {
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.background.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reasonPillActive: {
    backgroundColor: colors.action.primary,
    borderColor: colors.action.primary,
  },
  footer: {
    paddingHorizontal: sizes.screenPaddingHorizontal,
    gap: spacing.sm,
  },
  reportLink: {
    paddingVertical: spacing.xs,
    alignItems: 'center',
  },
});
