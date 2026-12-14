import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalIconName } from '../../assets/icons';
import { MersalIcon, MersalText, Radio } from '../common';

export interface PaymentMethodOptionProps {
  title: string;
  subtitle?: string;
  icon?: MersalIconName;
  selected: boolean;
  onPress: () => void;
}

export const PaymentMethodOption: React.FC<PaymentMethodOptionProps> = ({
  title,
  subtitle,
  icon = 'money',
  selected,
  onPress,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.card, selected && styles.selected]}
    >
      <View style={styles.iconBox}>
        <MersalIcon
          name={icon}
          size={22}
          color={selected ? colors.action.primary : colors.text.secondary}
        />
      </View>
      <View style={styles.textWrap}>
        <MersalText variant="bodyMedium">{title}</MersalText>
        {subtitle && (
          <MersalText variant="caption" color={colors.text.secondary}>
            {subtitle}
          </MersalText>
        )}
      </View>
      <Radio selected={selected} onPress={onPress} />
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
