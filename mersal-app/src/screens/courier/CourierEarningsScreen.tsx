import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  EarningsRow,
  EmptyState,
  MersalText,
  ScreenContainer,
  SectionHeader,
} from '../../components';
import { CourierOrder, errorMessage, mersalApi } from '../../services/api';
import { CourierStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, shadows, spacing } from '../../theme';

/**
 * D4.2 الأرباح (سجل دخل حقيقي من الباك إند)
 */
export const CourierEarningsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<CourierStackParamList>>();
  const [totalSyp, setTotalSyp] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [entries, setEntries] = useState<CourierOrder[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasUnread, setHasUnread] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setLoadError(null);
    try {
      const [res, notifRes] = await Promise.all([
        mersalApi.courier.earnings(),
        mersalApi.notifications.list().catch(() => null),
      ]);
      setTotalSyp(res.totalSyp);
      setCompletedCount(res.completedCount);
      setEntries(res.entries);
      if (notifRes) setHasUnread(notifRes.notifications.some((n) => n.unread));
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader
        type="home"
        title="الأرباح"
        hasUnreadNotifications={hasUnread}
        onNotificationsPress={() => navigation.navigate(ROUTES.S5_NOTIFICATIONS)}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={colors.action.primary}
          />
        }
      >
        {loadError ? (
          <TouchableOpacity activeOpacity={0.8} onPress={() => load(true)}>
            <MersalText variant="caption" color={colors.status.error} align="center">
              {loadError} · اضغط لإعادة المحاولة
            </MersalText>
          </TouchableOpacity>
        ) : null}
        <AnimatedEntrance delay={20}>
          <LinearGradient
            colors={colors.gradients.primaryCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.heroCard, shadows.card]}
          >
            <MersalText variant="bodyMedium" color={colors.text.secondary}>
              إجمالي الدخل المكتمل
            </MersalText>
            <MersalText variant="h1" color={colors.action.primary}>
              {totalSyp.toLocaleString('en-US')} ل.س
            </MersalText>
            <MersalText variant="caption" color={colors.text.secondary}>
              {completedCount} توصيلة مكتملة · تحصيل نقدي مباشر
            </MersalText>
          </LinearGradient>
        </AnimatedEntrance>

        <AnimatedEntrance delay={70} style={styles.section}>
          <SectionHeader title="تفاصيل الدخل" />
          {entries.length === 0 ? (
            <EmptyState
              icon="wallet"
              title="لا توجد أرباح مسجلة بعد"
              description="ستظهر أرباح كل توصيلة مكتملة هنا."
            />
          ) : (
            entries.map((item) => (
              <EarningsRow
                key={item.id}
                title={`${item.pickupAddress} ← ${item.dropoffAddress}`}
                subtitle={`${new Date(item.updatedAt).toLocaleDateString('ar-SY')} · نقداً`}
                amountSyp={item.totalPriceSyp}
              />
            ))
          )}
        </AnimatedEntrance>
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: 112,
    gap: spacing.lg,
  },
  heroCard: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  section: {
    gap: spacing.sm,
  },
});
