import React, { useEffect, useMemo } from 'react';
import { View, TouchableOpacity, ScrollView, Share, StyleSheet, Platform } from 'react-native';
import MapView, { Marker, Polyline } from '../../components/map/maps';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  AnimatedEntrance,
  Avatar,
  MapMarker,
  MersalIcon,
  MersalText,
  RatingDisplay,
} from '../../components';
import { useOrders } from '../../hooks';
import { CustomerStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, shadows, sizes, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';

type Props = NativeStackScreenProps<CustomerStackParamList, typeof ROUTES.C3_TRACK_ORDER>;

const STEPS = ['تم القبول', 'تم الاستلام', 'في الطريق', 'تم التسليم'];
const STEP_INDEX: Record<string, number> = {
  searching: -1,
  accepted: 0,
  picked_up: 1,
  in_transit: 2,
  delivered: 3,
};
const STATUS_TITLE: Record<string, string> = {
  searching: 'نبحث لك عن مندوب',
  accepted: 'المندوب في الطريق للاستلام',
  picked_up: 'المندوب استلم الغرض',
  in_transit: 'المندوب في الطريق إلى المستلم',
};

/**
 * C3.3 تتبع الطلب — Literal Figma layout & logical navigation (Back goes to Home)
 */
export const TrackOrderScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;
  const { orders, loadOrder } = useOrders();
  const order = orders.find((o) => o.id === orderId);
  const courier = order?.courier;
  const rawCode = order?.deliveryCode ?? '';
  const spacedCode = rawCode.split('').join(' ');
  const status = order?.status;
  const stepIndex = status ? (STEP_INDEX[status] ?? -1) : -1;

  useEffect(() => {
    loadOrder(orderId).catch(() => {});
  }, [orderId, loadOrder]);

  // Delivery is confirmed by the courier; the context polls and we react to it.
  useEffect(() => {
    if (status === 'delivered') {
      navigation.replace(ROUTES.C3_COMPLETE_AND_RATE, { orderId });
    } else if (status === 'cancelled' || status === 'failed') {
      navigation.popToTop();
    }
  }, [status, navigation, orderId]);

  const shareCode = () => {
    haptics.light();
    Share.share({
      message: `رمز تسليم طلبك في مرسال: ${rawCode}. أعطِه للمندوب عند استلام الغرض.`,
    }).catch(() => {});
  };

  const mapCoords = useMemo(() => {
    const parseCoord = (text?: string): { latitude: number; longitude: number } | null => {
      if (!text) return null;
      const m = text.match(/\((\d+\.\d+),\s*(\d+\.\d+)\)/);
      return m ? { latitude: Number(m[1]), longitude: Number(m[2]) } : null;
    };
    const pickup =
      order?.pickupLatitude !== undefined && order?.pickupLongitude !== undefined
        ? { latitude: order.pickupLatitude, longitude: order.pickupLongitude }
        : (parseCoord(order?.pickupAddress) ?? { latitude: 33.5045, longitude: 36.256 });
    const dropoff =
      order?.dropoffLatitude !== undefined && order?.dropoffLongitude !== undefined
        ? { latitude: order.dropoffLatitude, longitude: order.dropoffLongitude }
        : (parseCoord(order?.dropoffAddress) ?? { latitude: 33.5168, longitude: 36.298 });
    const courierPos =
      courier?.latitude !== undefined && courier?.longitude !== undefined
        ? { latitude: courier.latitude, longitude: courier.longitude }
        : {
            latitude: (pickup.latitude + dropoff.latitude) / 2,
            longitude: (pickup.longitude + dropoff.longitude) / 2,
          };
    return { pickup, dropoff, courierPos };
  }, [
    order?.pickupLatitude,
    order?.pickupLongitude,
    order?.dropoffLatitude,
    order?.dropoffLongitude,
    order?.pickupAddress,
    order?.dropoffAddress,
    courier?.latitude,
    courier?.longitude,
  ]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Top Live Map */}
      <View style={styles.mapSection}>
        {Platform.OS !== 'web' && (
          <MapView
            style={StyleSheet.absoluteFill}
            initialRegion={{
              latitude: (mapCoords.pickup.latitude + mapCoords.dropoff.latitude) / 2,
              longitude: (mapCoords.pickup.longitude + mapCoords.dropoff.longitude) / 2,
              latitudeDelta: 0.045,
              longitudeDelta: 0.045,
            }}
            userInterfaceStyle="dark"
          >
            <Polyline
              coordinates={[mapCoords.pickup, mapCoords.dropoff]}
              strokeColor={colors.action.primary}
              strokeWidth={3}
              lineDashPattern={[6, 5]}
            />
            <Marker coordinate={mapCoords.pickup} title="نقطة الاستلام">
              <MapMarker type="pickup" />
            </Marker>
            <Marker coordinate={mapCoords.dropoff} title="نقطة التسليم">
              <MapMarker type="dropoff" />
            </Marker>
            {courier && (
              <Marker coordinate={mapCoords.courierPos} title={courier.name}>
                <MapMarker type="courier" />
              </Marker>
            )}
          </MapView>
        )}
        <View pointerEvents="box-none" style={styles.mapOverlay}>
          {/* Top Bar: Back to Home (Start) + Solid Lime ETA Pill (End) */}
          <View style={[styles.topBar, { top: Math.max(insets.top, spacing.md) }]}>
            <TouchableOpacity
              onPress={() => navigation.popToTop()}
              activeOpacity={0.8}
              style={styles.backBtn}
              accessibilityLabel="العودة للرئيسية"
            >
              <MersalIcon name="arrow-small-right" size={22} color={colors.text.primary} />
            </TouchableOpacity>

            <View style={styles.etaPill}>
              <View style={styles.etaDot} />
              <MersalText variant="caption" color={colors.text.onAction} style={styles.etaText}>
                يصل خلال {order?.etaMinutes ?? 8} دقائق
              </MersalText>
            </View>
          </View>

          <View />

          {/* 4-step Horizontal Timeline Pill */}
          <View style={styles.timelineBar}>
            {STEPS.map((label, idx) => {
              const active = idx <= stepIndex;
              return (
                <View key={label} style={styles.stepItem}>
                  <View
                    style={[
                      styles.stepDot,
                      { backgroundColor: active ? colors.action.primary : colors.border.default },
                    ]}
                  />
                  <MersalText
                    variant="caption"
                    color={active ? colors.text.primary : colors.text.secondary}
                  >
                    {label}
                  </MersalText>
                </View>
              );
            })}
          </View>
        </View>
      </View>

      {/* Bottom Tracking Sheet */}
      <View
        style={[
          styles.sheet,
          shadows.overlay,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) },
        ]}
      >
        <View style={styles.handle} />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetContent}>
          <AnimatedEntrance delay={20}>
            <MersalText variant="h2">{STATUS_TITLE[status ?? 'searching'] ?? 'تتبع الطلب'}</MersalText>
          </AnimatedEntrance>

          {/* Courier Info Card matching Figma */}
          <AnimatedEntrance delay={70}>
            <View style={styles.courierCard}>
              <Avatar name={courier?.name ?? 'م'} size="M" />
              <View style={styles.courierInfo}>
                <MersalText variant="h3">{courier?.name ?? 'جارٍ تعيين المندوب'}</MersalText>
                {courier && (
                  <View style={styles.courierMeta}>
                    <RatingDisplay rating={courier.rating} />
                    <MersalText variant="caption" color={colors.text.secondary}>
                      · {courier.vehicleType === 'car' ? 'سيارة' : courier.vehicleType === 'bicycle' ? 'دراجة هوائية' : 'دراجة نارية'}
                      {courier.plateNumber ? ` · ${courier.plateNumber}` : ''}
                    </MersalText>
                  </View>
                )}
              </View>
            </View>
          </AnimatedEntrance>

          {/* Delivery Code Card matching Figma */}
          <AnimatedEntrance delay={120}>
            <View style={styles.codeCard}>
              <MersalText variant="caption" color={colors.text.secondary}>
                رمز التسليم
              </MersalText>
              <MersalText variant="h1" color={colors.action.primary} style={styles.codeDigits}>
                {spacedCode}
              </MersalText>
              <View style={styles.codeFooter}>
                <MersalText variant="caption" color={colors.text.secondary} style={styles.codeHint}>
                  شارك هذا الرمز مع المستلم؛ يطلبه المندوب منه عند التسليم
                </MersalText>
                <View style={styles.codeActions}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={shareCode}
                    style={styles.smallIconBtn}
                    accessibilityLabel="مشاركة رمز التسليم"
                  >
                    <MersalIcon name="share-1" size={16} color={colors.text.primary} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </AnimatedEntrance>

          {/* Bottom text links */}
          <AnimatedEntrance delay={170} style={styles.linksRow}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => navigation.navigate(ROUTES.C3_CANCEL_ORDER, { orderId })}
            >
              <MersalText variant="bodyMedium" color={colors.action.primary}>
                إلغاء الطلب
              </MersalText>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => navigation.navigate(ROUTES.C3_REPORT_ISSUE, { orderId })}
            >
              <MersalText variant="bodyMedium" color={colors.action.primary}>
                الإبلاغ عن مشكلة
              </MersalText>
            </TouchableOpacity>
          </AnimatedEntrance>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.canvas,
  },
  mapSection: {
    flex: 1,
    width: '100%',
    overflow: 'hidden',
    backgroundColor: colors.background.canvas,
  },
  mapImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  mapOverlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 18, 31, 0.42)',
    justifyContent: 'space-between',
    paddingBottom: 28,
  },
  topBar: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  backBtn: {
    width: sizes.touchMin,
    height: sizes.touchMin,
    borderRadius: radius.full,
    backgroundColor: 'rgba(16, 24, 40, 0.9)',
    borderWidth: 1,
    borderColor: colors.border.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  etaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.action.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  etaDot: {
    width: 7,
    height: 7,
    borderRadius: radius.full,
    backgroundColor: colors.text.onAction,
  },
  etaText: {
    fontWeight: '700',
  },
  routeLayer: {
    marginTop: 108,
    marginBottom: spacing.md,
    alignSelf: 'center',
    width: 240,
    height: 130,
    position: 'relative',
  },
  markerPos: {
    position: 'absolute',
    zIndex: 2,
  },
  timelineBar: {
    marginHorizontal: spacing.lg,
    backgroundColor: 'rgba(16, 24, 40, 0.92)',
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
  },
  sheet: {
    marginTop: -16,
    backgroundColor: colors.background.base,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderColor: colors.border.subtle,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.border.default,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  sheetContent: {
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  courierCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  courierInfo: {
    flex: 1,
    gap: 4,
  },
  courierMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  callBtn: {
    width: sizes.touchMin,
    height: sizes.touchMin,
    borderRadius: radius.full,
    backgroundColor: colors.action.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeCard: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  codeDigits: {
    letterSpacing: 3,
    textAlign: 'center',
    writingDirection: 'ltr',
    paddingVertical: spacing.xs,
  },
  codeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  codeHint: {
    flex: 1,
  },
  codeActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  smallIconBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.background.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
  },
});
