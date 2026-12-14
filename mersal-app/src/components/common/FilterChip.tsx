import React from 'react';
import { TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalText } from './MersalText';

export interface FilterChipProps {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
}

export const FilterChip: React.FC<FilterChipProps> = ({
  label,
  selected = false,
  disabled = false,
  onPress,
  style,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.chip,
        selected && styles.selected,
        disabled && styles.disabled,
        style,
      ]}
    >
      <MersalText
        variant="buttonSmall"
        color={selected ? colors.text.onAction : colors.text.secondary}
      >
        {label}
      </MersalText>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    alignSelf: 'flex-start',
  },
  selected: {
    backgroundColor: colors.action.primary,
    borderColor: colors.action.primary,
  },
  disabled: {
    opacity: 0.5,
  },
});
