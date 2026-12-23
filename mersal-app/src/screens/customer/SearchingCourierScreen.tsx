import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing, View, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { AnimatedEntrance, MersalButton, MersalText } from '../../components';
import { CustomerStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, shadows, spacing } from '../../theme';
import { useOrders } from '../../hooks';
import { errorMessage } from '../../services/api';

// If no courier accepts within this time, offer the "no courier found" screen.
const SEARCH_TIMEOUT_MS = 3 * 60 * 1000;

type Props = NativeStackScreenProps<CustomerStackParamList, typeof ROUTES.C3_SEARCHING_COURIER>;

/**
 * C3.1 البحث عن مندوب — Literal Figma layout:
 * Full-bleed dark canvas with centered card, 3 concentric lime radar rings + glowing center dot,
 * "نبحث عن أقرب مندوب", and "إلغاء" button inside the card.
 */
export const SearchingCourierScreen: React.FC<Props> = ({ navigation, route }) => {
  const { orderId } = route.params;
  const pulse = useRef(new Animated.Value(0.92)).current;
  const { orders, cancelOrder } = useOrders();
  const [cancelling, setCancelling] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const currentOrder = orders.find((o) => o.id === orderId);
  const status = currentOrder?.status;

  useEffect(() => {
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');

  // The order context polls the server; react to what the courier side does.
  useEffect(() => {
    if (status === 'accepted' || status === 'picked_up' || status === 'in_transit') {
      navigation.replace(ROUTES.C3_TRACK_ORDER, { orderId });
    } else if (status === 'cancelled' || status === 'failed') {
      navigation.popToTop();
    }
  }, [status, navigation, orderId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace(ROUTES.C3_NO_COURIER_FOUND, { orderId });
    }, SEARCH_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [navigation, orderId]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await cancelOrder(orderId);
      navigation.popToTop();
    } catch (err) {
      Alert.alert('تعذّر إلغاء الطلب', errorMessage(err));
      setCancelling(false);
    }
  };

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.08,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.92,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();

    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      {/* Subtle decorative top rings */}
      <View style={styles.bgRingOuter} />
      <View style={styles.bgRingInner} />

      <AnimatedEntrance delay={40} style={styles.cardWrap}>
        <View style={[styles.card, shadows.overlay]}>
          <Animated.View style={[styles.ring3, { transform: [{ scale: pulse }] }]}>
            <View style={styles.ring2}>
              <View style={styles.ring1}>
                <View style={styles.centerDot} />
              </View>
            </View>
          </Animated.View>

          <MersalText variant="h2" align="center" style={styles.title}>
            نبحث عن أقرب مندوب
          </MersalText>

          <MersalText variant="bodyMedium" color={colors.text.secondary} align="center">
            الوقت المنقضي: {mm}:{ss} · أقصى انتظار 3 دقائق
          </MersalText>

          {currentOrder ? (
            <View style={styles.orderChip}>
              <MersalText variant="caption" color={colors.text.primary} align="center" numberOfLines={2}>
                {currentOrder.pickupAddress.split('،')[0]} ← {currentOrder.dropoffAddress.split('،')[0]}
              </MersalText>
              <MersalText variant="caption" color={colors.action.primary} align="center">
                {currentOrder.priceSyp.toLocaleString('en-US')} ل.س
              </MersalText>
            </View>
          ) : null}

          <MersalButton
            title="إلغاء"
            variant="outline"
            onPress={handleCancel}
            loading={cancelling}
            style={styles.cancelBtn}
          />
        </View>
      </AnimatedEntrance>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  bgRingOuter: {
    position: 'absolute',
    top: -120,
    width: 340,
    height: 340,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(198, 246, 59, 0.06)',
  },
  bgRingInner: {
    position: 'absolute',
    top: -60,
    width: 220,
    height: 220,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(198, 246, 59, 0.08)',
  },
  cardWrap: {
    width: '100%',
  },
  card: {
    width: '100%',
    backgroundColor: colors.background.base,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing['2xl'],
    alignItems: 'center',
    gap: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  ring3: {
    width: 176,
    height: 176,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(198, 246, 59, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring2: {
    width: 124,
    height: 124,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(198, 246, 59, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring1: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(198, 246, 59, 0.75)',
    backgroundColor: 'rgba(198, 246, 59, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerDot: {
    width: 12,
    height: 12,
    borderRadius: radius.full,
    backgroundColor: colors.action.primary,
  },
  title: {
    marginTop: spacing.xs,
  },
  cancelBtn: {
    width: '100%',
  },
  orderChip: {
    width: '100%',
    backgroundColor: colors.background.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 4,
  },
});
