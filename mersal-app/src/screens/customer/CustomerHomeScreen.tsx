import React, { useCallback, useState } from 'react';
import { ScrollView, View, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  MersalButton,
  MersalIcon,
  MersalText,
  ScreenContainer,
  StatusBadge,
} from '../../components';
import { useApp, useOrders } from '../../hooks';
import { mersalApi } from '../../services/api';
import { CustomerStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, shadows, spacing } from '../../theme';

/**
 * C1.1 الرئيسية (العميل) — Exact Figma layout
 */
export const CustomerHomeScreen: React.FC = () => {
  const { user } = useApp();
  const { activeOrder, favoriteCouriers } = useOrders();
  const navigation = useNavigation<NativeStackNavigationProp<CustomerStackParamList>>();
  const [hasUnread, setHasUnread] = useState(false);

  useFocusEffect(
    useCallback(() => {
      mersalApi.notifications
        .list()
        .then((res) => setHasUnread(res.notifications.some((n) => n.unread)))
        .catch(() => {});
    }, [])
  );

  const hour = new Date().getHours();
  const greeting = hour >= 5 && hour < 12 ? 'صباح الخير،' : 'مساء الخير،';
  const favorites = favoriteCouriers.filter((c) => c.isFavorite !== false);

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader
        type="home"
        subtitle={greeting}
        title={user?.name ?? ''}
        hasUnreadNotifications={hasUnread}
        onNotificationsPress={() => navigation.navigate(ROUTES.S5_NOTIFICATIONS)}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hero · إنشاء طلب */}
        <AnimatedEntrance delay={40}>
          <LinearGradient
            colors={colors.gradients.primaryCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.heroCard, shadows.card]}
          >
            <View style={styles.glowCircle} />
            <View style={styles.ringCircle} />

            <View style={styles.heroTopRow}>
              <View style={styles.heroTextCol}>
                <MersalText variant="h1">من أي مكان{'\n'}إلى أي مكان</MersalText>
                <MersalText variant="bodyMedium" color={colors.text.secondary} style={styles.heroSub}>
                  أرسل أي غرض في دمشق، وأقرب مندوب جاهز لاستلامه فوراً.
                </MersalText>
              </View>
              <View style={styles.routeGraphic}>
                <Svg width={78} height={56} viewBox="0 0 78 56" fill="none">
                  <Path
                    d="M8 46 Q 28 14, 46 28 T 70 10"
                    stroke={colors.action.primary}
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    strokeLinecap="round"
                  />
                  <Circle cx={8} cy={46} r={3.5} fill={colors.text.primary} />
                  <Circle cx={70} cy={10} r={4} fill={colors.action.primary} />
                </Svg>
              </View>
            </View>

            <MersalButton
              title="إنشاء طلب توصيل"
              icon="chevron-small-left"
              onPress={() => navigation.navigate(ROUTES.C2_ROUTE)}
            />

            <View style={styles.trustRow}>
              <View style={styles.trustChip}>
                <MersalIcon name="money" size={14} color={colors.action.primary} />
                <MersalText variant="caption" color={colors.text.secondary}>
                  الدفع نقداً عند التسليم
                </MersalText>
              </View>
              <View style={styles.trustChip}>
                <MersalIcon name="check-small" size={14} color={colors.action.primary} />
                <MersalText variant="caption" color={colors.text.secondary}>
                  السعر قبل التأكيد
                </MersalText>
              </View>
            </View>
          </LinearGradient>
        </AnimatedEntrance>

        {/* Active Order Card (Dynamic) */}
        {activeOrder && (
          <AnimatedEntrance delay={110}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() =>
                navigation.navigate(
                  activeOrder.status === 'searching'
                    ? ROUTES.C3_SEARCHING_COURIER
                    : ROUTES.C3_TRACK_ORDER,
                  { orderId: activeOrder.id }
                )
              }
            >
              <LinearGradient
                colors={colors.gradients.primaryCard}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.activeCard, shadows.card]}
              >
                <StatusBadge
                  label={activeOrder.status === 'searching' ? 'نبحث عن مندوب' : 'جاري التوصيل'}
                  tone={activeOrder.status === 'searching' ? 'warning' : 'info'}
                />
                <View style={styles.activeBottom}>
                  <MersalText variant="h3">
                    {activeOrder.pickupAddress.split('،')[0]} ← {activeOrder.dropoffAddress.split('،')[0]}
                  </MersalText>
                  <MersalIcon name="chevron-small-left" size={20} color={colors.text.secondary} />
                </View>
                <MersalText variant="caption" color={colors.text.secondary}>
                  {activeOrder.status === 'searching'
                    ? `بانتظار قبول مندوب · ${activeOrder.priceSyp.toLocaleString('en-US')} ل.س`
                    : `${activeOrder.etaMinutes ?? 8} د · ${activeOrder.priceSyp.toLocaleString('en-US')} ل.س`}
                </MersalText>
              </LinearGradient>
            </TouchableOpacity>
          </AnimatedEntrance>
        )}

        {/* Section: مندوبوك المفضلون */}
        <AnimatedEntrance delay={180} style={styles.favSection}>
          <View style={styles.sectionHead}>
            <View style={styles.sectionTitleWrap}>
              <View style={styles.accentBar} />
              <MersalText variant="h3">مندوبوك المفضلون</MersalText>
            </View>
            {favorites.length > 0 ? (
              <TouchableOpacity
                onPress={() => navigation.navigate(ROUTES.C1_FAVORITE_COURIERS)}
                activeOpacity={0.75}
              >
                <MersalText variant="bodyMedium" color={colors.action.primary}>
                  عرض الكل
                </MersalText>
              </TouchableOpacity>
            ) : null}
          </View>

          {favorites.length === 0 ? (
            <View style={styles.emptyFavCard}>
              <MersalIcon name="heart" size={20} color={colors.text.secondary} />
              <MersalText variant="caption" color={colors.text.secondary} align="center">
                بعد إتمام أول توصيلة يمكنك حفظ المندوبين المفضلين هنا للوصول السريع.
              </MersalText>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.favRow}
            >
              {favorites.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  activeOpacity={0.85}
                  onPress={() => navigation.navigate(ROUTES.C1_COURIER_PROFILE, { courierId: c.id })}
                  style={styles.favCard}
                >
                  <View style={styles.favAvatarRing}>
                    <MersalIcon name="user-1" size={22} color={colors.action.primary} />
                  </View>
                  <MersalText variant="h3" align="center">
                    {c.name}
                  </MersalText>
                  <View style={styles.favMeta}>
                    <MersalIcon name="star-1" size={13} color={colors.action.primary} />
                    <MersalText variant="caption" color={colors.text.secondary}>
                      {c.rating} · {c.completedDeliveries} توصيلة
                    </MersalText>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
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
  heroCard: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    overflow: 'hidden',
    position: 'relative',
  },
  glowCircle: {
    position: 'absolute',
    top: -90,
    end: -90,
    width: 220,
    height: 220,
    borderRadius: radius.full,
    backgroundColor: 'rgba(198, 246, 59, 0.08)',
  },
  ringCircle: {
    position: 'absolute',
    top: -60,
    end: -60,
    width: 150,
    height: 150,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(198, 246, 59, 0.16)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  heroTextCol: {
    flex: 1,
    gap: spacing.sm,
  },
  heroSub: {
    lineHeight: 20,
  },
  routeGraphic: {
    paddingBottom: spacing.xs,
  },
  trustRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  trustChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.background.base,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  activeCard: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  activeBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  favSection: {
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
  favRow: {
    gap: spacing.md,
  },
  favCard: {
    width: 152,
    height: 148,
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  favAvatarRing: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: 'rgba(198, 246, 59, 0.12)',
    borderWidth: 1.5,
    borderColor: colors.action.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  favMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  emptyFavCard: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
});
