import React, { useCallback, useState } from 'react';
import { Linking, Platform, ScrollView, TouchableOpacity, View, StyleSheet } from 'react-native';
import MapView, { Marker, Polyline } from '../../components/map/maps';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import {
  AnimatedEntrance,
  AppHeader,
  MapMarker,
  MersalButton,
  MersalIcon,
  MersalText,
  PriceSummaryCard,
  RouteSummary,
  ScreenContainer,
  StatusBadge,
} from '../../components';
import { errorMessage, mersalApi, ServerOrder } from '../../services/api';
import { CourierStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, spacing } from '../../theme';
import { useFooterPadding } from '../../hooks';
import { haptics } from '../../utils/haptics';

type Props = NativeStackScreenProps<CourierStackParamList, typeof ROUTES.D4_ORDER_DETAILS>;

const STATUS_META: Record<string, { label: string; tone: 'info' | 'warning' | 'success' | 'error' }> = {
  searching: { label: 'قيد البحث', tone: 'info' },
  accepted: { label: 'تم القبول', tone: 'info' },
  picked_up: { label: 'تم الاستلام', tone: 'warning' },
  in_transit: { label: 'في الطريق', tone: 'info' },
  delivered: { label: 'تم التسليم', tone: 'success' },
  cancelled: { label: 'ملغي', tone: 'error' },
  failed: { label: 'تعذّر التسليم', tone: 'error' },
};

const SIZE_LABEL: Record<string, string> = {
  small: 'صغير',
  medium: 'متوسط',
  large: 'كبير',
};

/**
 * D4.1 ب · تفاصيل الطلب (المندوب)
 */
export const CourierOrderDetailsScreen: React.FC<Props> = ({ navigation, route }) => {
  const footerPadding = useFooterPadding();
  const { orderId } = route.params;
  const [order, setOrder] = useState<ServerOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const load = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const res = await mersalApi.orders.get(orderId);
      setOrder(res.order);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const advanceStatus = async (status: 'picked_up' | 'in_transit' | 'failed') => {
    if (!order || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const res = await mersalApi.courier.updateStatus(order.id, status);
      setOrder(res.order as ServerOrder);
      haptics.success();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const badge = order ? (STATUS_META[order.status] ?? { label: order.status, tone: 'info' }) : null;

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title={`تفاصيل الطلب #${orderId.slice(0, 8)}`} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: footerPadding }]}
      >
        {loading && !order ? (
          <MersalText variant="bodyMedium" color={colors.text.secondary} align="center">
            جاري تحميل تفاصيل الطلب...
          </MersalText>
        ) : order ? (
          <>
            <AnimatedEntrance delay={20} style={styles.statusRow}>
              <MersalText variant="bodyMedium" color={colors.text.secondary}>
                حالة الطلب
              </MersalText>
              {badge && <StatusBadge label={badge.label} tone={badge.tone} />}
            </AnimatedEntrance>

            <AnimatedEntrance delay={60}>
              <RouteSummary pickup={order.pickupAddress} dropoff={order.dropoffAddress} />
            </AnimatedEntrance>

            {Platform.OS !== 'web' &&
              order.pickupLatitude !== undefined &&
              order.pickupLongitude !== undefined &&
              order.dropoffLatitude !== undefined &&
              order.dropoffLongitude !== undefined && (
                <AnimatedEntrance delay={80}>
                  <View style={styles.mapBox}>
                    <MapView
                      style={StyleSheet.absoluteFill}
                      initialRegion={{
                        latitude: (order.pickupLatitude + order.dropoffLatitude) / 2,
                        longitude: (order.pickupLongitude + order.dropoffLongitude) / 2,
                        latitudeDelta: Math.max(
                          0.03,
                          Math.abs(order.pickupLatitude - order.dropoffLatitude) * 1.8
                        ),
                        longitudeDelta: Math.max(
                          0.03,
                          Math.abs(order.pickupLongitude - order.dropoffLongitude) * 1.8
                        ),
                      }}
                      userInterfaceStyle="dark"
                    >
                      <Polyline
                        coordinates={[
                          {
                            latitude: order.pickupLatitude,
                            longitude: order.pickupLongitude,
                          },
                          {
                            latitude: order.dropoffLatitude,
                            longitude: order.dropoffLongitude,
                          },
                        ]}
                        strokeColor={colors.action.primary}
                        strokeWidth={3}
                        lineDashPattern={[6, 5]}
                      />
                      <Marker
                        coordinate={{
                          latitude: order.pickupLatitude,
                          longitude: order.pickupLongitude,
                        }}
                        title={`الاستلام: ${order.pickupAddress}`}
                      >
                        <MapMarker type="pickup" />
                      </Marker>
                      <Marker
                        coordinate={{
                          latitude: order.dropoffLatitude,
                          longitude: order.dropoffLongitude,
                        }}
                        title={`التسليم: ${order.dropoffAddress}`}
                      >
                        <MapMarker type="dropoff" />
                      </Marker>
                    </MapView>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={styles.navExternalBtn}
                    onPress={() => {
                      const url = `https://www.google.com/maps/dir/?api=1&origin=${order.pickupLatitude},${order.pickupLongitude}&destination=${order.dropoffLatitude},${order.dropoffLongitude}&travelmode=driving`;
                      Linking.openURL(url).catch(() => {});
                    }}
                  >
                    <MersalIcon name="navigation" size={16} color={colors.action.primary} />
                    <MersalText variant="caption" color={colors.action.primary}>
                      فتح المسار في خرائط Google
                    </MersalText>
                  </TouchableOpacity>
                </AnimatedEntrance>
              )}

            <AnimatedEntrance delay={100}>
              <View style={styles.infoCard}>
                <View style={styles.row}>
                  <MersalText variant="bodyMedium" color={colors.text.secondary}>
                    المستلم
                  </MersalText>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => {
                      const digits = order.recipientPhone.replace(/\s+/g, '');
                      if (digits) Linking.openURL(`tel:${digits}`).catch(() => {});
                    }}
                    style={styles.callInlineBtn}
                  >
                    <MersalIcon name="phone-call" size={15} color={colors.action.primary} />
                    <MersalText variant="bodyMedium" color={colors.action.primary}>
                      {order.recipientName} ({order.recipientPhone})
                    </MersalText>
                  </TouchableOpacity>
                </View>
                <View style={styles.row}>
                  <MersalText variant="bodyMedium" color={colors.text.secondary}>
                    نوع الغرض
                  </MersalText>
                  <MersalText variant="bodyMedium">
                    {order.itemType} · {SIZE_LABEL[order.itemSize] ?? order.itemSize}
                  </MersalText>
                </View>
                {order.notes ? (
                  <View style={styles.row}>
                    <MersalText variant="bodyMedium" color={colors.text.secondary}>
                      ملاحظات
                    </MersalText>
                    <MersalText variant="bodyMedium">{order.notes}</MersalText>
                  </View>
                ) : null}
              </View>
            </AnimatedEntrance>

            <AnimatedEntrance delay={140}>
              <PriceSummaryCard
                baseFare={order.baseFareSyp ?? order.totalPriceSyp}
                fragileFee={order.fragileFeeSyp ?? 0}
                paymentMethodLabel={
                  order.payer === 'sender' ? 'الدفع على المرسل' : 'التحصيل من المستلم نقداً'
                }
              />
            </AnimatedEntrance>

            {error ? (
              <MersalText variant="caption" color={colors.status.error}>
                {error}
              </MersalText>
            ) : null}

            {order.status === 'accepted' && (
              <MersalButton
                title="تأكيد استلام الغرض من المرسل"
                loading={busy}
                onPress={() => advanceStatus('picked_up')}
              />
            )}

            {order.status === 'picked_up' && (
              <MersalButton
                title="بدء التوصيل (في الطريق)"
                loading={busy}
                onPress={() => advanceStatus('in_transit')}
              />
            )}

            {order.status === 'in_transit' && (
              <MersalButton
                title="تأكيد التسليم وإدخال الرمز"
                onPress={() =>
                  navigation.navigate(ROUTES.D3_CONFIRM_DELIVERY, { orderId: order.id })
                }
              />
            )}

            {['accepted', 'picked_up', 'in_transit'].includes(order.status) && (
              <MersalButton
                title="تعذّر التسليم"
                variant="outline"
                onPress={() =>
                  navigation.navigate(ROUTES.D3_DELIVERY_FAILED, { orderId: order.id })
                }
              />
            )}
          </>
        ) : (
          <MersalText variant="bodyMedium" color={colors.status.error} align="center">
            {error ?? 'تعذر العثور على الطلب'}
          </MersalText>
        )}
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
    gap: spacing.sm,
  },
  mapBox: {
    height: 190,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  navExternalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  callInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
});
