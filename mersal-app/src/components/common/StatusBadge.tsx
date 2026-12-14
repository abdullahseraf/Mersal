import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalText } from './MersalText';

export type StatusTone = 'success' | 'warning' | 'error' | 'info';

export interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
  style?: ViewStyle;
}

/**
 * Solid pill Status Badge matching Figma `Mersal/Status badge`:
 * Solid status background (#12B76A / #F79009 / #F04438 / #2E90FA) with dark text (#101828).
 */
export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  tone = 'info',
  style,
}) => {
  const toneColor = colors.status[tone];

  return (
    <View style={[styles.badge, { backgroundColor: toneColor }, style]}>
      <MersalText variant="caption" color={colors.text.onAction} style={styles.text}>
        {label}
      </MersalText>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  text: {
    fontWeight: '700',
  },
});
