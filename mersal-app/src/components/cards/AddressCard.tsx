import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalIcon, MersalText } from '../common';

export interface AddressCardProps {
  label: string;
  details: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
}

export const AddressCard: React.FC<AddressCardProps> = ({
  label,
  details,
  selected = false,
  disabled = false,
  onPress,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.card,
        selected && styles.selected,
        disabled && styles.disabled,
      ]}
    >
      <View style={styles.iconBox}>
        <MersalIcon
          name="location-1"
          size={20}
          color={selected ? colors.action.primary : colors.text.secondary}
        />
      </View>
      <View style={styles.textWrap}>
        <MersalText variant="h3">{label}</MersalText>
        <MersalText variant="bodyMedium" color={colors.text.secondary} numberOfLines={2}>
          {details}
        </MersalText>
      </View>
      {selected && <MersalIcon name="check-circle" size={20} color={colors.action.primary} />}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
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
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.background.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
});
