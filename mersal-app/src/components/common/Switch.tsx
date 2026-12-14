import React from 'react';
import { Switch as RNSwitch, View, StyleSheet } from 'react-native';
import { colors, sizes, spacing } from '../../theme';
import { MersalText } from './MersalText';

export interface SwitchProps {
  value: boolean;
  onValueChange: (val: boolean) => void;
  label?: string;
  disabled?: boolean;
}

export const Switch: React.FC<SwitchProps> = ({
  value,
  onValueChange,
  label,
  disabled = false,
}) => {
  return (
    <View style={[styles.row, disabled && styles.disabled]}>
      {label && (
        <MersalText variant="bodyMedium" color={colors.text.primary} style={styles.label}>
          {label}
        </MersalText>
      )}
      <RNSwitch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: colors.background.surface, true: colors.action.primary }}
        thumbColor={value ? colors.text.onAction : colors.text.secondary}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    minHeight: sizes.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  label: {
    flex: 1,
  },
  disabled: {
    opacity: 0.5,
  },
});
