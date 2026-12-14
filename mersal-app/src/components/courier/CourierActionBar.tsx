import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalButton, MersalText } from '../common';

export type CourierStep = 'arrivedPickup' | 'pickedUp' | 'arrivedDropoff';

const STEP_CONFIG: Record<CourierStep, { title: string; cta: string }> = {
  arrivedPickup: { title: 'في نقطة الاستلام', cta: 'وصلت إلى نقطة الاستلام' },
  pickedUp: { title: 'استلام الغرض', cta: 'تم استلام الغرض' },
  arrivedDropoff: { title: 'في نقطة التسليم', cta: 'وصلت إلى المستلم' },
};

export interface CourierActionBarProps {
  step: CourierStep;
  onAction: () => void;
  loading?: boolean;
}

export const CourierActionBar: React.FC<CourierActionBarProps> = ({
  step,
  onAction,
  loading = false,
}) => {
  const cfg = STEP_CONFIG[step];

  return (
    <View style={styles.bar}>
      <MersalText variant="caption" color={colors.text.secondary}>
        الخطوة الحالية: {cfg.title}
      </MersalText>
      <MersalButton title={cfg.cta} onPress={onAction} loading={loading} />
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.background.base,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
});
