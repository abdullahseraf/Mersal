import React, { useState } from 'react';
import { ScrollView, View, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  MersalButton,
  MersalTextarea,
  Radio,
  ScreenContainer,
  SectionHeader,
} from '../../components';
import { spacing } from '../../theme';
import { haptics } from '../../utils/haptics';
import { errorMessage, mersalApi } from '../../services/api';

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
});
