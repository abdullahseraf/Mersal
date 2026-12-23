import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, View, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  AnimatedEntrance,
  AppHeader,
  EmptyState,
  MersalText,
  NotificationItem,
  ScreenContainer,
  StatusBadge,
} from '../../components';
import { errorMessage, mersalApi, ServerNotification } from '../../services/api';
import { colors, spacing } from '../../theme';

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 60_000) return 'الآن';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'أمس';
  return new Date(iso).toLocaleDateString('ar-SY');
}

/**
 * S5.1 الإشعارات — Wired to mersalApi.notifications
 */
export const NotificationsScreen: React.FC = () => {
  const [items, setItems] = useState<ServerNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(undefined);
    try {
      const res = await mersalApi.notifications.list();
      setItems(res.notifications);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const unreadCount = items.filter((i) => i.unread).length;

  const markRead = async (id: string) => {
    const target = items.find((i) => i.id === id);
    if (!target || !target.unread) return;
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, unread: false } : i)));
    try {
      await mersalApi.notifications.markRead(id);
    } catch (err) {
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, unread: true } : i)));
      Alert.alert('تعذّر تحديث الإشعار', errorMessage(err));
    }
  };

  const markAllRead = async () => {
    const unread = items.filter((i) => i.unread);
    if (unread.length === 0) return;
    setItems((prev) => prev.map((i) => ({ ...i, unread: false })));
    try {
      await Promise.all(unread.map((i) => mersalApi.notifications.markRead(i.id)));
    } catch (err) {
      void load(true);
      Alert.alert('تعذّر تحديث بعض الإشعارات', errorMessage(err));
    }
  };

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="الإشعارات" />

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
        <AnimatedEntrance delay={20} style={styles.intro}>
          <View style={styles.introRow}>
            <MersalText variant="h2">آخر تحديثاتك</MersalText>
            {unreadCount > 0 && (
              <View style={styles.introActions}>
                <StatusBadge label={`${unreadCount} جديدة`} tone="info" />
                <TouchableOpacity activeOpacity={0.75} onPress={markAllRead}>
                  <MersalText variant="caption" color={colors.action.primary}>
                    تحديد الكل كمقروء
                  </MersalText>
                </TouchableOpacity>
              </View>
            )}
          </View>
          <MersalText variant="bodyMedium" color="rgba(152, 162, 179, 1)">
            تابع طلباتك وتحديثات حسابك أولاً بأول.
          </MersalText>
        </AnimatedEntrance>

        {error ? (
          <MersalText variant="caption" color={colors.status.error}>
            {error}
          </MersalText>
        ) : null}

        {!loading && items.length === 0 ? (
          <EmptyState
            icon="bell"
            title="لا توجد إشعارات"
            description="ستصلك إشعارات الطلبات وتحديثات الحساب هنا."
          />
        ) : (
          items.map((item, idx) => (
            <AnimatedEntrance key={item.id} delay={50 + idx * 40}>
              <NotificationItem
                title={item.title}
                body={item.body}
                timeText={formatRelativeTime(item.createdAt)}
                type={item.type}
                unread={item.unread}
                onPress={() => markRead(item.id)}
              />
            </AnimatedEntrance>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  intro: {
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  introRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  introActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
