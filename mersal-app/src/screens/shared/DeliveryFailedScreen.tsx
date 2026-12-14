import React, { useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  MersalButton,
  MersalIcon,
  MersalTextarea,
  MersalText,
  Radio,
  ScreenContainer,
  SectionHeader,
} from '../../components';
import { useApp } from '../../hooks';
import { colors, radius, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';

const FAIL_REASONS = [
  'المستلم لا يرد على الهاتف',
  'المستلم رفض استلام الغرض',
  'المستلم رفض دفع الأجرة',
  'العنوان غير دقيق أو مغلق',
];

/**
 * C3.7 تعذّر التسليم (العميل) & D3.9 تعذّر التسليم (المندوب)
 */
export const DeliveryFailedScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { role } = useApp();
  const isCourier = role === 'courier';

  const [reason, setReason] = useState(FAIL_REASONS[0]);
  const [notes, setNotes] = useState('');

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="تعذّر التسليم" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <View style={styles.bannerCard}>
            <View style={styles.iconCircle}>
              <MersalIcon name="warning-circle" size={26} color={colors.status.warning} />
            </View>
            <View style={styles.bannerText}>
              <MersalText variant="h3">إرجاع الغرض إلى المرسل</MersalText>
              <MersalText variant="caption" color={colors.text.secondary}>
                {isCourier
                  ? 'عند تعذّر التسليم أو رفض المستلم الدفع، يُعاد الغرض إلى المرسل.'
                  : 'لم يتمكن المندوب من إتمام التسليم. يمكنك متابعة إعادة الغرض إليك.'}
              </MersalText>
            </View>
          </View>
        </AnimatedEntrance>

        {isCourier && (
          <>
            <AnimatedEntrance delay={70}>
              <SectionHeader title="سبب تعذّر التسليم" />
              {FAIL_REASONS.map((r) => (
                <Radio
                  key={r}
                  label={r}
                  selected={reason === r}
                  onPress={() => setReason(r)}
                />
              ))}
            </AnimatedEntrance>

            <AnimatedEntrance delay={120}>
              <MersalTextarea
                label="ملاحظات إضافية (اختياري)"
                placeholder="اكتب أي تفاصيل تساعد الدعم والمرسل..."
                value={notes}
                onChangeText={setNotes}
              />
            </AnimatedEntrance>
          </>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalButton
          title={isCourier ? 'تأكيد تعذّر التسليم' : 'العودة للرئيسية'}
          onPress={() => {
            haptics.success();
            navigation.goBack();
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
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: `${colors.status.warning}55`,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: `${colors.status.warning}22`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerText: {
    flex: 1,
    gap: 4,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
