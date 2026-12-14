import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalIconName } from '../../assets/icons';
import { haptics } from '../../utils/haptics';
import { MersalIcon, MersalText } from '../common';

export interface ItemTypeTileProps {
  title: string;
  icon: MersalIconName;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
}

/**
 * Exact Figma `Mersal/Selection/Item type tile` (height: 92, clean dark card, Electric Lime border & icon when selected).
 */
export const ItemTypeTile: React.FC<ItemTypeTileProps> = ({
  title,
  icon,
  selected = false,
  disabled = false,
  onPress,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={disabled}
      onPress={() => {
        haptics.selection();
        onPress?.();
      }}
      style={[
        styles.tile,
        selected && styles.selected,
        disabled && styles.disabled,
      ]}
    >
      <MersalIcon
        name={icon}
        size={22}
        color={selected ? colors.action.primary : colors.text.secondary}
      />
      <MersalText
        variant="bodyMedium"
        color={selected ? colors.action.primary : colors.text.primary}
      >
        {title}
      </MersalText>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  tile: {
    height: 92,
    width: '100%',
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: colors.border.subtle,
  },
  selected: {
    borderColor: colors.action.primary,
    backgroundColor: colors.background.base,
  },
  disabled: {
    opacity: 0.5,
  },
});
