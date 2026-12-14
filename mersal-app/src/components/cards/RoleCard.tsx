import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';
import { UserRole } from '../../types';
import { MersalIcon, MersalText } from '../common';

export interface RoleCardProps {
  role: UserRole;
  title: string;
  description: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
}

export const RoleCard: React.FC<RoleCardProps> = ({
  role,
  title,
  description,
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
        styles.card,
        selected && styles.selected,
        disabled && styles.disabled,
      ]}
    >
      <View style={styles.top}>
        <View style={styles.iconWrap}>
          <MersalIcon
            name={role === 'customer' ? 'package' : 'navigation'}
            size={24}
            color={selected ? colors.action.primary : colors.text.secondary}
          />
        </View>
        {selected && <MersalIcon name="check-circle" size={22} color={colors.action.primary} />}
      </View>
      <MersalText variant="h3">{title}</MersalText>
      <MersalText variant="bodyMedium" color={colors.text.secondary}>
        {description}
      </MersalText>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    borderWidth: 1.5,
    borderColor: colors.border.subtle,
    gap: spacing.sm,
  },
  selected: {
    borderColor: colors.action.primary,
    backgroundColor: colors.background.base,
  },
  disabled: {
    opacity: 0.5,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.background.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
