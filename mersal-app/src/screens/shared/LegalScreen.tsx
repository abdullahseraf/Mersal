import React from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useRoute } from '@react-navigation/native';
import {
  AnimatedEntrance,
  AppHeader,
  MersalLogo,
  MersalText,
  ScreenContainer,
  SectionHeader,
} from '../../components';
import { ROUTES } from '../../constants/routes';
import { colors, radius, spacing } from '../../theme';

/**
 * S7.1 حول مرسال والشروط والخصوصية & S7.2 سياسة الأغراض الممنوعة
 */
export const LegalScreen: React.FC = () => {
  const route = useRoute();
  const isProhibited = route.name === ROUTES.S7_PROHIBITED_ITEMS;

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title={isProhibited ? 'سياسة الأغراض الممنوعة' : 'حول مرسال والشروط'} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {!isProhibited && (
          <AnimatedEntrance delay={20} style={styles.logoBox}>
            <MersalLogo width={96} height={116} />
            <MersalText variant="bodyMedium" color={colors.text.secondary} align="center">
              مرسال يجمع صاحب الغرض بالمندوب الأقرب داخل دمشق بوضوح وأمان.
            </MersalText>
          </AnimatedEntrance>
        )}

        <AnimatedEntrance delay={60} style={styles.card}>
          <SectionHeader
            title={isProhibited ? 'الأغراض الممنوع توصيلها' : 'الشروط والأحكام'}
          />
          <MersalText variant="bodyMedium" color={colors.text.secondary}>
            {isProhibited
              ? 'يُمنع منعاً باتاً استخدام مرسال لنقل المواد الخطرة أو القابلة للاشتعال، المواد المخالفة للقانون، الأسلحة، أو المبالغ النقدية غير المصرح بها.'
              : 'باستخدامك لتطبيق مرسال، فإنك توافق على تقديم معلومات دقيقة لمواقع الاستلام والتسليم والالتزام بدفع الأجرة المتفق عليها نقداً عند الاستلام أو التسليم.'}
          </MersalText>
        </AnimatedEntrance>

        <AnimatedEntrance delay={110} style={styles.card}>
          <SectionHeader title={isProhibited ? 'حق الفحص والرفض' : 'سياسة الخصوصية'} />
          <MersalText variant="bodyMedium" color={colors.text.secondary}>
            {isProhibited
              ? 'يحق للمندوب رفض استلام أي غرض يشتبه بمخالفته للسياسة أو عدم تطابقه مع الوصف المذكور في الطلب.'
              : 'نحافظ على سرية بياناتك وموقعك الجغرافي ولا نشارك رقم هاتفك إلا مع المندوب المعين لتنفيذ طلبك.'}
          </MersalText>
        </AnimatedEntrance>
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  logoBox: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  card: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
});
