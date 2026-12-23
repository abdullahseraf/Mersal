import React, { useState } from 'react';
import { ScrollView, View, StyleSheet, Alert } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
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
import { CustomerStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { spacing } from '../../theme';
import { haptics } from '../../utils/haptics';
import { useOrders } from '../../hooks';
import { errorMessage } from '../../services/api';

type Props = NativeStackScreenProps<CustomerStackParamList, typeof ROUTES.C3_REPORT_ISSUE>;

const ISSUE_TYPES = [
  'تأخر المندوب',
  'الغرض تالف أو ناقص',
  'سوء تعامل من المندوب',
  'مشكلة في السعر أو الدفع',
  'أخرى',
];

/**
 * C3.6 الإبلاغ عن مشكلة — Literal Figma layout
 */
export const ReportIssueScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;
  const { reportOrder } = useOrders();
  const [sending, setSending] = useState(false);
  const [issueType, setIssueType] = useState(ISSUE_TYPES[0]);
  const [details, setDetails] = useState('');

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="الإبلاغ عن مشكلة" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <SectionHeader title="ما المشكلة؟" />
        </AnimatedEntrance>

        <AnimatedEntrance delay={60} style={styles.radios}>
          {ISSUE_TYPES.map((t) => (
            <Radio
              key={t}
              label={t}
              selected={issueType === t}
              onPress={() => setIssueType(t)}
            />
          ))}
        </AnimatedEntrance>

        <AnimatedEntrance delay={120}>
          <MersalTextarea
            label="تفاصيل إضافية"
            placeholder="حاول كتابة التفاصيل مع الوصف للمساعدة..."
            value={details}
            onChangeText={setDetails}
          />
        </AnimatedEntrance>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalButton
          title="إرسال البلاغ"
          loading={sending}
          onPress={async () => {
            setSending(true);
            try {
              await reportOrder(orderId, issueType, details.trim() || undefined);
              haptics.success();
              Alert.alert('تم إرسال البلاغ', 'سنراجع البلاغ ونتواصل معك عند الحاجة.');
              navigation.goBack();
            } catch (err) {
              Alert.alert('تعذّر إرسال البلاغ', errorMessage(err));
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
  radios: {
    gap: spacing.xs,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
