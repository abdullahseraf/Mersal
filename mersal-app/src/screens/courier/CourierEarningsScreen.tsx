import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  EarningsRow,
  MersalText,
  ScreenContainer,
  SectionHeader,
} from '../../components';
import { CourierStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, shadows, spacing } from '../../theme';

const EARNINGS_LOG = [
  { id: 'e1', title: 'إجمالي اليوم (8 طلبات)', subtitle: 'الأحد · 13 كانون الأول', amount: 200000, highlight: true },
  { id: 'e2', title: 'المزة ← الميدان', subtitle: '18:10 · نقداً', amount: 25000 },
  { id: 'e3', title: 'أبو رمانة ← باب توما', subtitle: '15:40 · نقداً', amount: 30000 },
  { id: 'e4', title: 'كفرسوسة ← المالكي', subtitle: 'أمس · نقداً', amount: 22000 },
];

/**
 * D4.2 الأرباح (سجل دخل فقط)
 */
export const CourierEarningsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<CourierStackParamList>>();

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader
        type="home"
        title="الأرباح"
        hasUnreadNotifications
        onNotificationsPress={() => navigation.navigate(ROUTES.S5_NOTIFICATIONS)}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <LinearGradient
            colors={colors.gradients.primaryCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.heroCard, shadows.card]}
          >
            <MersalText variant="bodyMedium" color={colors.text.secondary}>
              إجمالي الدخل هذا الأسبوع
            </MersalText>
            <MersalText variant="h1" color={colors.action.primary}>
              845,000 ل.س
            </MersalText>
            <MersalText variant="caption" color={colors.text.secondary}>
              34 توصيلة مكتملة · تحصيل نقدي مباشر
            </MersalText>
          </LinearGradient>
        </AnimatedEntrance>

        <AnimatedEntrance delay={60}>
          <SectionHeader title="سجل الدخل" />
        </AnimatedEntrance>

        {EARNINGS_LOG.map((entry, idx) => (
          <AnimatedEntrance key={entry.id} delay={90 + idx * 35}>
            <EarningsRow
              title={entry.title}
              subtitle={entry.subtitle}
              amountSyp={entry.amount}
              highlight={entry.highlight}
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
    paddingBottom: 112,
    gap: spacing.md,
  },
  heroCard: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
});
