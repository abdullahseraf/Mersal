import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalIcon, MersalText } from '../common';

export type PackageSize = 'small' | 'medium' | 'large';

export interface SizeCardProps {
  size: PackageSize;
  title: string;
  subtitle: string;
  priceLabel?: string;
  selected?: boolean;
  onPress?: () => void;
}

export const SizeCard: React.FC<SizeCardProps> = ({
  size,
  title,
  subtitle,
  priceLabel,
  selected = false,
  onPress,
}) => {
  const iconSize = size === 'small' ? 20 : size === 'medium' ? 26 : 32;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.card, selected && styles.selected]}
    >
      <View style={styles.iconBox}>
        <MersalIcon
          name="package"
          size={iconSize}
          color={selected ? colors.action.primary : colors.text.secondary}
        />
      </View>
      <View style={styles.textWrap}>
        <MersalText variant="h3">{title}</MersalText>
        <MersalText variant="caption" color={colors.text.secondary}>
          {subtitle}
        </MersalText>
      </View>
      <View style={styles.endCol}>
        {priceLabel ? (
          <MersalText
            variant="caption"
            color={selected ? colors.action.primary : colors.text.primary}
            style={styles.priceText}
          >
            {priceLabel}
          </MersalText>
        ) : null}
        {selected && <MersalIcon name="check-circle" size={20} color={colors.action.primary} />}
      </View>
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
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.background.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  endCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 4,
  },
  priceText: {
    fontWeight: '700',
  },
});
