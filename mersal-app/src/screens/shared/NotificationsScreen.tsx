import React, { useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import {
  AnimatedEntrance,
  AppHeader,
  MersalText,
  NotificationItem,
  NotificationType,
  ScreenContainer,
  StatusBadge,
} from '../../components';
import { spacing } from '../../theme';

interface NotificationEntry {
  id: string;
  title: string;
  body: string;
  timeText: string;
  type: NotificationType;
  unread: boolean;
}

const INITIAL_NOTIFICATIONS: NotificationEntry[] = [
  {
    id: 'n1',
    title: 'المندوب في الطريق للاستلام',
    body: 'أحمد الحموي قبل طلبك وهو متجه الآن إلى نقطة الاستلام.',
    timeText: 'منذ دقيقتين',
    type: 'order',
    unread: true,
  },
  {
    id: 'n2',
    title: 'تذكير برمز التسليم',
    body: 'تأكد من مشاركة رمز التسليم مع المندوب عند الاستلام فقط.',
    timeText: 'منذ ساعة',
    type: 'order',
    unread: true,
  },
  {
    id: 'n3',
    title: 'مرحباً بك في مرسال',
    body: 'تم تفعيل حسابك بنجاح، يمكنك الآن إرسال واستقبال الأغراض في دمشق.',
    timeText: 'أمس',
    type: 'document',
    unread: false,
  },
];

/**
 * S5.1 الإشعارات — Literal Figma layout
 */
export const NotificationsScreen: React.FC = () => {
  const [items, setItems] = useState(INITIAL_NOTIFICATIONS);
  const unreadCount = items.filter((i) => i.unread).length;

  const markRead = (id: string) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, unread: false } : i)));
  };

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="الإشعارات" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20} style={styles.intro}>
          <View style={styles.introRow}>
            <MersalText variant="h2">آخر تحديثاتك</MersalText>
            {unreadCount > 0 && <StatusBadge label={`${unreadCount} جديدة`} tone="info" />}
          </View>
          <MersalText variant="bodyMedium" color="rgba(152, 162, 179, 1)">
            تابع طلباتك وتحديثات حسابك أولاً بأول.
          </MersalText>
        </AnimatedEntrance>

        {items.map((item, idx) => (
          <AnimatedEntrance key={item.id} delay={50 + idx * 40}>
            <NotificationItem
              title={item.title}
              body={item.body}
              timeText={item.timeText}
              type={item.type}
              unread={item.unread}
              onPress={() => markRead(item.id)}
            />
          </AnimatedEntrance>
        ))}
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
});
