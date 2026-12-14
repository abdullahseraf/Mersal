import React, { useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  MersalButton,
  PaymentMethodOption,
  ScreenContainer,
  SectionHeader,
  SubscriptionStatusCard,
} from '../../components';
import { spacing } from '../../theme';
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
  const [selectedPlan, setSelectedPlan] = useState('monthly');

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="الاشتراكات" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <SubscriptionStatusCard
            state="active"
            planName="الباقة الشهرية"
            expiryText="ساري حتى 25 كانون الأول 2026 · متبقي 12 يوماً"
          />
        </AnimatedEntrance>

        <AnimatedEntrance delay={70} style={styles.section}>
          <SectionHeader title="تجديد أو ترقية الباقة" />
          {PLANS.map((p) => (
            <PaymentMethodOption
              key={p.id}
              title={p.title}
              subtitle={p.subtitle}
              icon="wallet"
              selected={selectedPlan === p.id}
              onPress={() => {
                haptics.selection();
                setSelectedPlan(p.id);
              }}
            />
          ))}
        </AnimatedEntrance>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalButton
          title="تأكيد تجديد الاشتراك"
          onPress={() => haptics.success()}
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
