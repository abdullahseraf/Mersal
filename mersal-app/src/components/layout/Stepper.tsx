import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalText } from '../common';

export interface StepperProps {
  total: number;
  current: number;
  label?: string;
}

/**
 * Exact Figma `Mersal/Stepper`:
 * Label ("الخطوة 1 من 3") on top-right, followed by horizontal progress bars.
 */
export const Stepper: React.FC<StepperProps> = ({ total, current, label }) => {
  return (
    <View style={styles.wrapper}>
      {label && (
        <MersalText variant="caption" color={colors.text.secondary}>
          {label}
        </MersalText>
      )}
      <View style={styles.row}>
        {Array.from({ length: total }).map((_, idx) => {
          const stepNum = idx + 1;
          const active = stepNum <= current;
          return (
            <View
              key={stepNum}
              style={[styles.bar, active && styles.barActive]}
            />
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
  },
  barActive: {
    backgroundColor: colors.action.primary,
  },
});
