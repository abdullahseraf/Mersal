import React, { useCallback, useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  MersalButton,
  MersalText,
  PaymentMethodOption,
  ScreenContainer,
  SectionHeader,
  SubscriptionStatusCard,
} from '../../components';
import { mersalApi } from '../../services/api';
import { colors, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';

const PLANS = [
  { id: 'weekly', title: 'الباقة الأسبوعية', subtitle: '35,000 ل.س · صالحة 7 أيام' },
  { id: 'monthly', title: 'الباقة الشهرية', subtitle: '110,000 ل.س · صالحة 30 يوماً (الأكثر توفيراً)' },
];

/**
 * D2.1 حالة الاشتراك
 */
export const CourierSubscriptionScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const [selectedPlan, setSelectedPlan] = useState<'weekly' | 'monthly'>('monthly');
  const [subState, setSubState] = useState<'trial' | 'active' | 'expired'>('trial');
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [notice, setNotice] = useState<string | undefined>();

  useFocusEffect(
    useCallback(() => {
      mersalApi.courier
        .subscription()
        .then((res) => {
          setSelectedPlan(res.plan);
          setSubState(res.state);
          setExpiresAt(res.expiresAt);
        })
        .catch(() => {});
    }, [])
  );

  const expiryText = expiresAt
    ? `ساري حتى ${new Date(expiresAt).toLocaleDateString('ar-SY')}`
    : 'جاري تحميل حالة الاشتراك...';

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="الاشتراكات" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <SubscriptionStatusCard
            state={subState}
            planName={selectedPlan === 'weekly' ? 'الباقة الأسبوعية' : 'الباقة الشهرية'}
            expiryText={expiryText}
          />
        </AnimatedEntrance>

        <AnimatedEntrance delay={70} style={styles.section}>
          <SectionHeader title="الباقات المتوفرة" />
          {PLANS.map((p) => (
            <PaymentMethodOption
              key={p.id}
              title={p.title}
              subtitle={p.subtitle}
              icon="wallet"
              selected={selectedPlan === p.id}
              onPress={() => {
                haptics.selection();
                setSelectedPlan(p.id as 'weekly' | 'monthly');
              }}
            />
          ))}
          {notice ? (
            <MersalText variant="caption" color={colors.text.secondary}>
              {notice}
            </MersalText>
          ) : null}
        </AnimatedEntrance>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalButton
          title="طلب تفعيل / تجديد الاشتراك"
          onPress={() => {
            haptics.light();
            setNotice('يتم تفعيل وتجديد الاشتراك حالياً عبر الإدارة بعد تأكيد الدفع.');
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
    gap: spacing.lg,
  },
  section: {
    gap: spacing.sm,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
