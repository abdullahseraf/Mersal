import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { colors, radius, sizes, spacing } from '../../theme';
import { MersalIconName } from '../../assets/icons';
import { MersalIcon, MersalText } from '../common';

export type ListRowType = 'navigation' | 'value' | 'destructive';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  value?: string;
  icon?: MersalIconName;
  type?: ListRowType;
  onPress?: () => void;
}

export const ListRow: React.FC<ListRowProps> = ({
  title,
  subtitle,
  value,
  icon,
  type = 'navigation',
  onPress,
}) => {
  const isDestructive = type === 'destructive';
  const titleColor = isDestructive ? colors.status.error : colors.text.primary;
  const iconColor = isDestructive ? colors.status.error : colors.action.primary;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={!onPress}
      style={styles.row}
    >
      {icon && (
        <View style={styles.iconWrap}>
          <MersalIcon name={icon} size={20} color={iconColor} />
        </View>
      )}
      <View style={styles.textWrap}>
        <MersalText variant="bodyMedium" color={titleColor}>
          {title}
        </MersalText>
        {subtitle && (
          <MersalText variant="caption" color={colors.text.secondary}>
            {subtitle}
          </MersalText>
        )}
      </View>
      {value && (
        <MersalText variant="bodyMedium" color={colors.text.secondary}>
          {value}
        </MersalText>
      )}
      {type === 'navigation' && (
        <MersalIcon name="chevron-small-left" size={20} color={colors.text.secondary} />
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    minHeight: sizes.touchMin + 12,
    backgroundColor: colors.background.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.background.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
});
