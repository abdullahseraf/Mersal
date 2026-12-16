import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AnimatedEntrance, AuthBrandHeader, MersalButton, MersalText, RoleCard } from '../../components';
import { useApp } from '../../hooks';
import { UserRole } from '../../types';
import { colors, sizes, spacing } from '../../theme';

/**
 * S2.4 اختيار طريقة الاستخدام — Exact Figma layout
 */
export const RolePickerScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { signIn } = useApp();
  const [selected, setSelected] = useState<UserRole>('customer');

  const handleContinue = () => {
    void signIn('', {
      id: 'demo-user-1',
      name: selected === 'customer' ? 'أحمد' : 'أحمد الحموي',
      phone: '+963944123456',
      role: selected,
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <AuthBrandHeader />

      <View style={styles.body}>
        <AnimatedEntrance delay={40}>
          <MersalText variant="h2">كيف تريد استخدام مرسال؟</MersalText>
        </AnimatedEntrance>

        <View style={styles.cards}>
          <AnimatedEntrance delay={100}>
            <RoleCard
              role="customer"
              title="أريد إرسال طلب"
              description="أرسل أغراضك من أي مكان إلى أي مكان"
              selected={selected === 'customer'}
              onPress={() => setSelected('customer')}
            />
          </AnimatedEntrance>

          <AnimatedEntrance delay={160}>
            <RoleCard
              role="courier"
              title="أريد العمل كمندوب"
              description="استلم طلبات التوصيل وحقق دخلاً إضافياً"
              selected={selected === 'courier'}
              onPress={() => setSelected('courier')}
            />
          </AnimatedEntrance>
        </View>
      </View>

      <AnimatedEntrance delay={220} style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.xl) }]}>
        <MersalButton title="متابعة" onPress={handleContinue} />
      </AnimatedEntrance>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.canvas,
  },
  body: {
    flex: 1,
    paddingHorizontal: sizes.screenPaddingHorizontal,
    paddingTop: spacing.md,
    gap: spacing.lg,
  },
  cards: {
    gap: spacing.md,
  },
  footer: {
    paddingHorizontal: sizes.screenPaddingHorizontal,
  },
});
