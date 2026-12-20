import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, View, TouchableOpacity, ImageBackground, StyleSheet } from 'react-native';
import * as Location from 'expo-location';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  MersalButton,
  MersalIcon,
  MersalText,
  ScreenContainer,
  Switch,
} from '../../components';
import { useApp } from '../../hooks';
import { AvailableOrder, CourierOrder, errorMessage, mersalApi, ServerOrder } from '../../services/api';
import { CourierStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { images } from '../../assets/images';
import { colors, radius, spacing } from '../../theme';

/**
 * D3.1 الرئيسية (المندوب) — Exact Figma layout
 */
export const CourierHomeScreen: React.FC = () => {
  const { user } = useApp();
  const navigation = useNavigation<NativeStackNavigationProp<CourierStackParamList>>();
  const [isOnline, setIsOnline] = useState(false);
  const [onlineBusy, setOnlineBusy] = useState(true);
  const [onlineError, setOnlineError] = useState<string>();
  const [subExpired, setSubExpired] = useState(false);
  const [courierCoords, setCourierCoords] = useState({ latitude: 33.5138, longitude: 36.2765 });
  const [totalSyp, setTotalSyp] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [latestDelivered, setLatestDelivered] = useState<CourierOrder | null>(null);
  const [activeAssigned, setActiveAssigned] = useState<ServerOrder | null>(null);
  const [available, setAvailable] = useState<AvailableOrder[]>([]);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  // Guards against a slow status load overwriting a newer toggle.
  const onlineRequest = useRef(0);

  const loadCourierDashboard = useCallback(async () => {
    try {
      const [earnRes, myOrdersRes] = await Promise.all([
        mersalApi.courier.earnings(),
        mersalApi.orders.list(),
      ]);
      setTotalSyp(earnRes.totalSyp);
      setCompletedCount(earnRes.completedCount);
      setLatestDelivered(earnRes.entries[0] ?? null);
      const active = myOrdersRes.orders.find((o) =>
        ['accepted', 'picked_up', 'in_transit'].includes(o.status)
      );
      setActiveAssigned(active ?? null);
    } catch {
      // Ignore transient dashboard errors
    }
  }, []);

  const loadAvailable = useCallback(async () => {
    try {
      const res = await mersalApi.courier.availableOrders();
      setAvailable(res.orders);
      setSubExpired(false);
    } catch (err) {
      const msg = errorMessage(err);
      if (msg.includes('اشتراكك')) {
        setSubExpired(true);
        setIsOnline(false);
        setOnlineError(msg);
      }
      setAvailable([]);
    }
  }, []);

  const syncOnline = useCallback(
    async (request: () => Promise<{ isOnline: boolean }>) => {
      const id = ++onlineRequest.current;
      setOnlineBusy(true);
      setOnlineError(undefined);
      try {
        const res = await request();
        if (id === onlineRequest.current) {
          setIsOnline(res.isOnline);
          if (res.isOnline) {
            loadAvailable();
          } else {
            setAvailable([]);
          }
        }
      } catch (err) {
        if (id === onlineRequest.current) setOnlineError(errorMessage(err));
      } finally {
        if (id === onlineRequest.current) setOnlineBusy(false);
      }
    },
    [loadAvailable]
  );

  useFocusEffect(
    useCallback(() => {
      syncOnline(mersalApi.courier.status);
      loadCourierDashboard();
    }, [syncOnline, loadCourierDashboard])
  );

  useEffect(() => {
    if (!isOnline) return;
    const pushLocation = async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (!perm.granted) return;
        const pos = await Location.getCurrentPositionAsync({});
        setCourierCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        await mersalApi.courier.updateLocation(pos.coords.latitude, pos.coords.longitude);
      } catch {
        // Ignore transient GPS errors
      }
    };
    pushLocation();
    loadAvailable();
    const id = setInterval(() => {
      loadAvailable();
      pushLocation();
    }, 8000);
    return () => clearInterval(id);
  }, [isOnline, loadAvailable]);

  // تتبع GPS للمندوب أثناء كونه online
  useEffect(() => {
    if (!isOnline) return;
    let sub: Location.LocationSubscription | undefined;
    let cancelled = false;
    (async () => {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (!perm.granted || cancelled) return;
        const s = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.Balanced, timeInterval: 10000, distanceInterval: 25 },
          (pos) => {
            mersalApi.courier
              .updateLocation(pos.coords.latitude, pos.coords.longitude)
              .catch(() => undefined);
          }
        );
        if (cancelled) s.remove();
        else sub = s;
      } catch {
        // الموقع اختياري؛ لا نمنع المندوب من العمل
      }
    })();
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [isOnline]);

  const handleAccept = async (orderId: string) => {
    if (acceptingId) return;
    setAcceptingId(orderId);
    setOnlineError(undefined);
    try {
      await mersalApi.courier.accept(orderId);
      await loadCourierDashboard();
      await loadAvailable();
      navigation.navigate(ROUTES.D4_ORDER_DETAILS, { orderId });
    } catch (err) {
      setOnlineError(errorMessage(err));
    } finally {
      setAcceptingId(null);
    }
  };
  const pulseScale = useRef(new Animated.Value(0.92)).current;
  const pulseOpacity = useRef(new Animated.Value(0.75)).current;

  useEffect(() => {
    if (!isOnline) {
      pulseScale.setValue(0.92);
      pulseOpacity.setValue(0.3);
      return;
    }
    const loop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(pulseScale, {
            toValue: 1.18,
            duration: 1400,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseScale, {
            toValue: 0.92,
            duration: 1400,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(pulseOpacity, {
            toValue: 0.25,
            duration: 1400,
            useNativeDriver: true,
          }),
          Animated.timing(pulseOpacity, {
            toValue: 0.75,
            duration: 1400,
            useNativeDriver: true,
          }),
        ]),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isOnline, pulseOpacity, pulseScale]);

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader
        type="home"
        subtitle="مرحباً،"
        title={user?.name ?? 'أحمد'}
        hasUnreadNotifications
        onNotificationsPress={() => navigation.navigate(ROUTES.S5_NOTIFICATIONS)}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Online Status Toggle Bar */}
        <AnimatedEntrance delay={40}>
          <View style={styles.onlineCard}>
            <Switch
              value={isOnline}
              disabled={onlineBusy}
              onValueChange={(value) => syncOnline(() => mersalApi.courier.setOnline(value))}
              label={isOnline ? 'متصل لاستقبال الطلبات' : 'غير متصل حالياً'}
            />
            {onlineError ? (
              <MersalText variant="caption" color={colors.text.secondary}>
                {onlineError}
              </MersalText>
            ) : null}
          </View>
        </AnimatedEntrance>

        {/* Courier Coverage Map */}
        <AnimatedEntrance delay={100}>
          <View style={styles.mapCard}>
            <View style={styles.mapBg}>
              {Platform.OS !== 'web' && (
                <MapView
                  style={StyleSheet.absoluteFill}
                  region={{
                    latitude: courierCoords.latitude,
                    longitude: courierCoords.longitude,
                    latitudeDelta: 0.045,
                    longitudeDelta: 0.045,
                  }}
                  userInterfaceStyle="dark"
                >
                  <Marker coordinate={courierCoords} title="موقعك الحالي">
                    <MapMarker type="courier" />
                  </Marker>
                  {activeAssigned?.pickupLatitude && activeAssigned?.pickupLongitude ? (
                    <Marker
                      coordinate={{
                        latitude: activeAssigned.pickupLatitude,
                        longitude: activeAssigned.pickupLongitude,
                      }}
                      title={`استلام: ${activeAssigned.pickupAddress}`}
                    >
                      <MapMarker type="pickup" />
                    </Marker>
                  ) : null}
                  {activeAssigned?.dropoffLatitude && activeAssigned?.dropoffLongitude ? (
                    <Marker
                      coordinate={{
                        latitude: activeAssigned.dropoffLatitude,
                        longitude: activeAssigned.dropoffLongitude,
                      }}
                      title={`تسليم: ${activeAssigned.dropoffAddress}`}
                    >
                      <MapMarker type="dropoff" />
                    </Marker>
                  ) : null}
                  {!activeAssigned &&
                    available.map((o) =>
                      o.pickupLatitude && o.pickupLongitude ? (
                        <Marker
                          key={o.id}
                          coordinate={{ latitude: o.pickupLatitude, longitude: o.pickupLongitude }}
                          title={`طلب متاح: ${o.pickupAddress}`}
                        >
                          <MapMarker type="pickup" />
                        </Marker>
                      ) : null
                    )}
                </MapView>
              )}
              <View pointerEvents="box-none" style={styles.mapOverlay}>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => navigation.navigate(ROUTES.D5_COVERAGE_AREA)}
                  style={styles.coveragePill}
                >
                  <MersalIcon name="location-1" size={14} color={colors.action.primary} />
                  <MersalText variant="caption" color={colors.text.primary}>
                    نطاق الاستقبال
                  </MersalText>
                </TouchableOpacity>

                <View style={styles.quickAccessCol}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => navigation.navigate(ROUTES.D2_SUBSCRIPTION_STATUS)}
                    style={styles.quickPill}
                  >
                    <MersalIcon name="shield-check" size={14} color={colors.text.secondary} />
                    <MersalText variant="caption" color={colors.text.primary}>
                      اشتراكي
                    </MersalText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => navigation.navigate(ROUTES.D5_VEHICLE_INFO)}
                    style={styles.quickPill}
                  >
                    <MersalIcon name="settings" size={14} color={colors.text.secondary} />
                    <MersalText variant="caption" color={colors.text.primary}>
                      مركبتي
                    </MersalText>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  disabled={!activeAssigned}
                  onPress={() => {
                    if (activeAssigned) {
                      navigation.navigate(ROUTES.D4_ORDER_DETAILS, { orderId: activeAssigned.id });
                    }
                  }}
                  style={styles.livePill}
                >
                  <View
                    style={[
                      styles.liveDot,
                      { backgroundColor: isOnline ? colors.action.primary : colors.text.secondary },
                    ]}
                  />
                  <MersalText variant="caption" color={colors.text.primary}>
                    {subExpired
                      ? 'الاشتراك الشهري منتهٍ'
                      : activeAssigned
                        ? 'لديك طلب نشط — اضغط للمتابعة'
                        : isOnline
                          ? `متاح (${available.length} طلبات)`
                          : 'الاستقبال متوقف'}
                  </MersalText>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </AnimatedEntrance>

        {/* Active Assigned Order */}
        {activeAssigned && (
          <AnimatedEntrance delay={120}>
            <View style={styles.earningCard}>
              <MersalText variant="caption" color={colors.action.primary}>
                طلبك النشط حالياً
              </MersalText>
              <MersalText variant="bodyMedium">
                {activeAssigned.pickupAddress} ← {activeAssigned.dropoffAddress}
              </MersalText>
              <MersalText variant="h2" color={colors.text.primary}>
                {activeAssigned.totalPriceSyp.toLocaleString('en-US')} ل.س
              </MersalText>
              <MersalButton
                title="متابعة تنفيذ الطلب"
                onPress={() =>
                  navigation.navigate(ROUTES.D4_ORDER_DETAILS, { orderId: activeAssigned.id })
                }
              />
            </View>
          </AnimatedEntrance>
        )}

        {/* Available Orders */}
        {isOnline && available.length > 0 && (
          <AnimatedEntrance delay={140} style={styles.recentSection}>
            <View style={styles.sectionHead}>
              <View style={styles.sectionTitleWrap}>
                <View style={styles.accentBar} />
                <MersalText variant="h3">طلبات متاحة بالقرب منك ({available.length})</MersalText>
              </View>
            </View>
            {available.map((item) => (
              <View key={item.id} style={styles.earningCard}>
                <MersalText variant="bodyMedium">
                  {item.pickupAddress} ← {item.dropoffAddress}
                </MersalText>
                <MersalText variant="caption" color={colors.text.secondary}>
                  {item.itemType} · {item.totalPriceSyp.toLocaleString('en-US')} ل.س
                </MersalText>
                <MersalButton
                  title={acceptingId === item.id ? 'جاري القبول...' : 'قبول الطلب'}
                  loading={acceptingId === item.id}
                  onPress={() => handleAccept(item.id)}
                />
              </View>
            ))}
          </AnimatedEntrance>
        )}

        {/* Stats Row */}
        <AnimatedEntrance delay={160} style={styles.statsRow}>
          <View style={styles.statCard}>
            <MersalText variant="caption" color={colors.text.secondary} align="center">
              إجمالي الأرباح
            </MersalText>
            <MersalText variant="h2" color={colors.text.primary} align="center">
              {totalSyp.toLocaleString('en-US')} ل.س
            </MersalText>
          </View>
          <View style={styles.statCard}>
            <MersalText variant="caption" color={colors.text.secondary} align="center">
              التوصيلات المكتملة
            </MersalText>
            <MersalText variant="h2" color={colors.action.primary} align="center">
              {completedCount}
            </MersalText>
          </View>
        </AnimatedEntrance>

        {/* Section: آخر توصيلات اليوم */}
        <AnimatedEntrance delay={220} style={styles.recentSection}>
          <View style={styles.sectionHead}>
            <View style={styles.sectionTitleWrap}>
              <View style={styles.accentBar} />
              <MersalText variant="h3">آخر توصيل مكتمل</MersalText>
            </View>
            <TouchableOpacity
              onPress={() => {
                if (latestDelivered) {
                  navigation.navigate(ROUTES.D4_ORDER_DETAILS, { orderId: latestDelivered.id });
                }
              }}
              activeOpacity={0.75}
            >
              <MersalText variant="bodyMedium" color={colors.action.primary}>
                {latestDelivered ? 'عرض التفاصيل' : ''}
              </MersalText>
            </TouchableOpacity>
          </View>

          <View style={styles.earningCard}>
            <MersalText variant="caption" color={colors.text.secondary}>
              {latestDelivered ? 'آخر توصيل مكتمل' : 'لا توجد توصيلات مكتملة بعد'}
            </MersalText>
            <MersalText variant="bodyMedium">
              {latestDelivered
                ? `${latestDelivered.pickupAddress} ← ${latestDelivered.dropoffAddress}`
                : 'فعّل الاتصال لاستقبال أول طلب'}
            </MersalText>
            {latestDelivered && (
              <MersalText variant="h2" color={colors.text.primary}>
                {latestDelivered.totalPriceSyp.toLocaleString('en-US')} ل.س
              </MersalText>
            )}
          </View>
        </AnimatedEntrance>
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.xs,
    paddingBottom: 112,
    gap: spacing.lg,
  },
  onlineCard: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  mapCard: {
    height: 208,
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.background.base,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  mapBg: {
    flex: 1,
  },
  mapOverlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 18, 31, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  coverageOuter: {
    width: 170,
    height: 170,
    borderRadius: radius.full,
    backgroundColor: 'rgba(198, 246, 59, 0.10)',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(198, 246, 59, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverageInner: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: radius.full,
    backgroundColor: 'rgba(198, 246, 59, 0.22)',
  },
  courierDot: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.background.base,
    borderWidth: 2,
    borderColor: colors.text.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  courierDotCore: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.action.primary,
  },
  coveragePill: {
    position: 'absolute',
    top: spacing.sm,
    start: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(16, 24, 40, 0.88)',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  quickAccessCol: {
    position: 'absolute',
    top: spacing.sm,
    end: spacing.sm,
    gap: spacing.xs,
  },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(16, 24, 40, 0.88)',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  livePill: {
    position: 'absolute',
    bottom: spacing.sm,
    start: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(16, 24, 40, 0.88)',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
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
    justifyContent: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  recentSection: {
    gap: spacing.md,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  accentBar: {
    width: 3,
    height: 16,
    borderRadius: radius.full,
    backgroundColor: colors.action.primary,
  },
  earningCard: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
});