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
import { colors, radius, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';

/**
 * D2.1 حالة الاشتراك الشهري — Monthly-only subscription with start & expiry dates
 */
export const CourierSubscriptionScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const [subState, setSubState] = useState<'trial' | 'active' | 'expired'>('trial');
  const [startsAt, setStartsAt] = useState<string>('');
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [notice, setNotice] = useState<string | undefined>();

  useFocusEffect(
    useCallback(() => {
      mersalApi.courier
        .subscription()
        .then((res) => {
          setSubState(res.state);
          setStartsAt(res.startsAt);
          setExpiresAt(res.expiresAt);
        })
        .catch(() => {});
    }, [])
  );

  const fmt = (iso: string) => (iso ? new Date(iso).toLocaleDateString('ar-SY') : '—');
  const expiryText = expiresAt
    ? `من ${fmt(startsAt)} حتى ${fmt(expiresAt)}`
    : 'جاري تحميل حالة الاشتراك...';

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="الاشتراك الشهري" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <SubscriptionStatusCard
            state={subState}
            planName="الباقة الشهرية"
            expiryText={expiryText}
          />
        </AnimatedEntrance>

        <AnimatedEntrance delay={70} style={styles.section}>
          <SectionHeader title="تفاصيل الباقة" />
          <PaymentMethodOption
            title="الباقة الشهرية"
            subtitle="اشتراك شهري لمدة 30 يوماً لاستقبال الطلبات دون قيود"
            icon="wallet"
            selected
            onPress={() => haptics.selection()}
          />

          <View style={styles.datesBox}>
            <View style={styles.dateRow}>
              <MersalText variant="bodyMedium" color={colors.text.secondary}>
                حالة الاشتراك
              </MersalText>
              <MersalText
                variant="bodyMedium"
                color={subState === 'expired' ? colors.status.error : colors.action.primary}
              >
                {subState === 'active'
                  ? 'فعّال'
                  : subState === 'trial'
                    ? 'فترة تجريبية'
                    : 'منتهٍ (الاستقبال متوقف)'}
              </MersalText>
            </View>
            <View style={styles.dateRow}>
              <MersalText variant="bodyMedium" color={colors.text.secondary}>
                تاريخ البداية
              </MersalText>
              <MersalText variant="bodyMedium">{fmt(startsAt)}</MersalText>
            </View>
            <View style={styles.dateRow}>
              <MersalText variant="bodyMedium" color={colors.text.secondary}>
                تاريخ الانتهاء
              </MersalText>
              <MersalText variant="bodyMedium">{fmt(expiresAt)}</MersalText>
            </View>
          </View>

          {notice ? (
            <MersalText variant="caption" color={colors.text.secondary}>
              {notice}
            </MersalText>
          ) : null}
        </AnimatedEntrance>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalButton
          title="معلومات تجديد الاشتراك"
          onPress={() => {
            haptics.light();
            setNotice(
              'لتجديد الاشتراك الشهري وتفعيله، يرجى التواصل مع إدارة مرسال ليتم التمديد فوراً من لوحة الإدارة.'
            );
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
  datesBox: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
