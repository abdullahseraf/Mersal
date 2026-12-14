import React from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  FaqAccordion,
  MersalButton,
  ScreenContainer,
  SectionHeader,
} from '../../components';
import { ROUTES } from '../../constants/routes';
import { spacing } from '../../theme';

const FAQS = [
  {
    q: 'كيف يتم حساب تكلفة التوصيل؟',
    a: 'يتم حساب السعر بناءً على المسافة بين نقطتي الاستلام والتسليم وحجم الغرض، ويظهر لك السعر النهائي بوضوح قبل تأكيد الطلب.',
  },
  {
    q: 'ما هي طريقة الدفع المتاحة؟',
    a: 'الدفع متاح نقداً للمندوب مباشرة عند الاستلام أو عند التسليم حسب اختيارك.',
  },
  {
    q: 'كيف أؤكد تسليم الغرض؟',
    a: 'يزودك التطبيق برمز تسليم من 6 أرقام، تشاركه مع المستلم ويطلبه المندوب منه عند التسليم لتأكيد إتمام التوصيل.',
  },
  {
    q: 'هل يمكنني إلغاء الطلب بعد تأكيده؟',
    a: 'نعم، يمكنك إلغاء الطلب مجاناً خلال أول 5 دقائق من قبول المندوب للطلب.',
  },
];

/**
 * S6.1 مركز المساعدة (أسئلة شائعة + تواصل)
 */
export const HelpCenterScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="مركز المساعدة" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <SectionHeader title="الأسئلة الشائعة" />
        </AnimatedEntrance>

        {FAQS.map((item, idx) => (
          <AnimatedEntrance key={item.q} delay={50 + idx * 35}>
            <FaqAccordion
              question={item.q}
              answer={item.a}
              defaultExpanded={idx === 0}
            />
          </AnimatedEntrance>
        ))}

        <AnimatedEntrance delay={200} style={styles.ctaWrap}>
          <MersalButton
            title="تقديم شكوى أو تواصل معنا"
            onPress={() => navigation.navigate(ROUTES.S6_SUBMIT_COMPLAINT)}
          />
        </AnimatedEntrance>
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  ctaWrap: {
    marginTop: spacing.md,
  },
});
