import React, { useEffect, useState } from 'react';
import { ScrollView, View, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  MersalButton,
  MersalText,
  MersalTextarea,
  Radio,
  ScreenContainer,
  SectionHeader,
  StatusBadge,
} from '../../components';
import { colors, radius, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';
import { errorMessage, mersalApi } from '../../services/api';

type MyComplaint = {
  id: string;
  category: string;
  message: string;
  status: 'open' | 'resolved';
  adminNote?: string;
  createdAt: string;
};

const CATEGORIES = [
  'مشكلة في طلب توصيل',
  'مشكلة في الدفع أو السعر',
  'سلوك المندوب / العميل',
  'مشكلة تقنية في التطبيق',
  'اقتراح أو استفسار',
];

/**
 * S6.2 تقديم شكوى (مع تصنيف)
 */
export const SubmitComplaintScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState<MyComplaint[]>([]);

  useEffect(() => {
    mersalApi.support
      .myComplaints()
      .then((res) => setHistory(res.complaints))
      .catch(() => {});
  }, []);

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="تقديم شكوى" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <SectionHeader title="تصنيف الشكوى" />
        </AnimatedEntrance>

        <AnimatedEntrance delay={60}>
          {CATEGORIES.map((c) => (
            <Radio
              key={c}
              label={c}
              selected={category === c}
              onPress={() => setCategory(c)}
            />
          ))}
        </AnimatedEntrance>

        <AnimatedEntrance delay={120}>
          <MersalTextarea
            label="تفاصيل الشكوى"
            placeholder="اشرح المشكلة لنتمكن من مساعدتك بأسرع وقت..."
            value={message}
            onChangeText={setMessage}
          />
        </AnimatedEntrance>

        {history.length > 0 && (
          <AnimatedEntrance delay={160} style={styles.historyWrap}>
            <SectionHeader title="شكاواي السابقة" />
            {history.map((c) => (
              <View key={c.id} style={styles.historyCard}>
                <View style={styles.historyTop}>
                  <MersalText variant="bodyMedium" style={{ flex: 1 }}>
                    {c.category}
                  </MersalText>
                  <StatusBadge
                    label={c.status === 'resolved' ? 'تمت المعالجة' : 'مفتوحة'}
                    tone={c.status === 'resolved' ? 'success' : 'warning'}
                  />
                </View>
                <MersalText variant="caption" color={colors.text.secondary}>
                  {c.message}
                </MersalText>
                {c.adminNote ? (
                  <MersalText variant="caption" color={colors.action.primary}>
                    رد الإدارة: {c.adminNote}
                  </MersalText>
                ) : null}
              </View>
            ))}
          </AnimatedEntrance>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalButton
          title="إرسال الشكوى"
          disabled={message.trim().length < 5}
          loading={sending}
          onPress={async () => {
            setSending(true);
            try {
              await mersalApi.support.submitComplaint(category, message.trim());
              haptics.success();
              Alert.alert('تم إرسال الشكوى', 'شكراً لك، سيراجعها فريق الدعم.');
              navigation.goBack();
            } catch (err) {
              Alert.alert('تعذّر إرسال الشكوى', errorMessage(err));
              setSending(false);
            }
          }}
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  footer: {
    paddingTop: spacing.sm,
  },
  historyWrap: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  historyCard: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  historyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
