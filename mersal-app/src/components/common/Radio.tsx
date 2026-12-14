import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { colors, radius, sizes, spacing } from '../../theme';
import { MersalText } from './MersalText';

export interface RadioProps {
  selected: boolean;
  onPress: () => void;
  label?: string;
  disabled?: boolean;
}

export const Radio: React.FC<RadioProps> = ({
  selected,
  onPress,
  label,
  disabled = false,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={disabled}
      onPress={onPress}
      style={[styles.row, disabled && styles.disabled]}
    >
      <View style={[styles.outer, selected && styles.outerSelected]}>
        {selected && <View style={styles.inner} />}
      </View>
      {label && (
        <MersalText variant="bodyMedium" color={colors.text.primary} style={styles.label}>
          {label}
        </MersalText>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    minHeight: sizes.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  outer: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerSelected: {
    borderColor: colors.action.primary,
  },
  inner: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.action.primary,
  },
  label: {
    flex: 1,
  },
  disabled: {
    opacity: 0.5,
  },
});
