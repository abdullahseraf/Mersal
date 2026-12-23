import React, { useCallback } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  MersalButton,
  MersalIcon,
  MersalText,
  ScreenContainer,
} from '../../components';
import { mersalApi } from '../../services/api';
import { CourierStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, spacing } from '../../theme';

const STEPS = [
  { num: '01', title: 'المعلومات الشخصية والهوية', desc: 'أدخل اسمك الكامل وصورة الهوية (أمامي وخلفي).' },
  { num: '02', title: 'نوع المركبة وتفاصيلها', desc: 'حدّد وسيلة التوصيل (دراجة، سيارة، دراجة هوائية).' },
  { num: '03', title: 'رفع الوثائق والمراجعة', desc: 'ارفع صور الهوية والمركبة ليتم تفعيل حسابك.' },
];

/**
 * D1.1 الانضمام كمندوب
 */
export const CourierJoinScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<CourierStackParamList>>();
  const insets = useSafeAreaInsets();

  useFocusEffect(
    useCallback(() => {
      mersalApi.courier
        .status()
        .then((res) => {
          if (res.registrationStatus === 'underReview' || res.registrationStatus === 'approved') {
            navigation.replace(ROUTES.D1_UNDER_REVIEW);
          } else if (res.registrationStatus === 'rejected') {
            navigation.replace(ROUTES.D1_REJECTED);
          }
        })
        .catch(() => {});
    }, [navigation])
  );

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="الانضمام كمندوب" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20} style={styles.hero}>
          <View style={styles.iconBox}>
            <MersalIcon name="navigation" size={32} color={colors.action.primary} />
          </View>
          <MersalText variant="h1">ابدأ رحلتك مع مرسال</MersalText>
          <MersalText variant="bodyMedium" color={colors.text.secondary}>
            ثلاث خطوات واضحة لتجهيز حسابك كمندوب واستلام الطلبات في دمشق.
          </MersalText>
        </AnimatedEntrance>

        <AnimatedEntrance delay={70} style={styles.stepsList}>
          {STEPS.map((s) => (
            <View key={s.num} style={styles.stepCard}>
              <View style={styles.numBadge}>
                <MersalText variant="buttonSmall" color={colors.text.onAction}>
                  {s.num}
                </MersalText>
              </View>
              <View style={styles.stepInfo}>
                <MersalText variant="h3">{s.title}</MersalText>
                <MersalText variant="caption" color={colors.text.secondary}>
                  {s.desc}
                </MersalText>
              </View>
            </View>
          ))}
        </AnimatedEntrance>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalButton
          title="ابدأ التسجيل"
          onPress={() => navigation.navigate(ROUTES.D1_PERSONAL_INFO)}
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },
  hero: {
    gap: spacing.sm,
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: radius.xl,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.action.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  stepsList: {
    gap: spacing.md,
  },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  numBadge: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.action.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepInfo: {
    flex: 1,
    gap: 2,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
