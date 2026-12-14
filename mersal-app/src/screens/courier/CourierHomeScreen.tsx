import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, View, TouchableOpacity, ImageBackground, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  MersalIcon,
  MersalText,
  ScreenContainer,
  Switch,
} from '../../components';
import { useApp } from '../../hooks';
import { errorMessage, mersalApi } from '../../services/api';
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
  // Guards against a slow status load overwriting a newer toggle.
  const onlineRequest = useRef(0);

  const syncOnline = useCallback(async (request: () => Promise<{ isOnline: boolean }>) => {
    const id = ++onlineRequest.current;
    setOnlineBusy(true);
    setOnlineError(undefined);
    try {
      const res = await request();
      if (id === onlineRequest.current) setIsOnline(res.isOnline);
    } catch (err) {
      if (id === onlineRequest.current) setOnlineError(errorMessage(err));
    } finally {
      if (id === onlineRequest.current) setOnlineBusy(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      syncOnline(mersalApi.courier.status);
    }, [syncOnline])
  );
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
            <ImageBackground source={images.cityMapBg} resizeMode="cover" style={styles.mapBg}>
              <View style={styles.mapOverlay}>
                <View style={styles.coverageOuter}>
                  <Animated.View
                    style={[
                      styles.coverageInner,
                      { transform: [{ scale: pulseScale }], opacity: pulseOpacity },
                    ]}
                  />
                  <View style={styles.courierDot}>
                    <View style={styles.courierDotCore} />
                  </View>
                </View>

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
                  disabled={!isOnline}
                  onPress={() =>
                    navigation.navigate(ROUTES.D3_CONFIRM_DELIVERY, { orderId: 'demo-order-1' })
                  }
                  style={styles.livePill}
                >
                  <View
                    style={[
                      styles.liveDot,
                      { backgroundColor: isOnline ? colors.action.primary : colors.text.secondary },
                    ]}
                  />
                  <MersalText variant="caption" color={colors.text.primary}>
                    {isOnline ? 'بانتظار طلب جديد' : 'الاستقبال متوقف'}
                  </MersalText>
                </TouchableOpacity>
              </View>
            </ImageBackground>
          </View>
        </AnimatedEntrance>

        {/* Stats Row */}
        <AnimatedEntrance delay={160} style={styles.statsRow}>
          <View style={styles.statCard}>
            <MersalText variant="caption" color={colors.text.secondary} align="center">
              أرباح اليوم
            </MersalText>
            <MersalText variant="h2" color={colors.text.primary} align="center">
              200,000 ل.س
            </MersalText>
          </View>
          <View style={styles.statCard}>
            <MersalText variant="caption" color={colors.text.secondary} align="center">
              توصيلات اليوم المكتملة
            </MersalText>
            <MersalText variant="h2" color={colors.action.primary} align="center">
              8
            </MersalText>
          </View>
        </AnimatedEntrance>

        {/* Section: آخر توصيلات اليوم */}
        <AnimatedEntrance delay={220} style={styles.recentSection}>
          <View style={styles.sectionHead}>
            <View style={styles.sectionTitleWrap}>
              <View style={styles.accentBar} />
              <MersalText variant="h3">آخر توصيلات اليوم</MersalText>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate(ROUTES.D4_ORDER_DETAILS, { orderId: 'demo-1' })}
              activeOpacity={0.75}
            >
              <MersalText variant="bodyMedium" color={colors.action.primary}>
                عرض الكل
              </MersalText>
            </TouchableOpacity>
          </View>

          <View style={styles.earningCard}>
            <MersalText variant="caption" color={colors.text.secondary}>
              آخر توصيل مكتمل اليوم
            </MersalText>
            <MersalText variant="bodyMedium">المزة ← الميدان</MersalText>
            <MersalText variant="h2" color={colors.text.primary}>
              25,000 ل.س
            </MersalText>
            <MersalText variant="caption" color={colors.text.secondary}>
              نقداً عند التسليم
            </MersalText>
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
