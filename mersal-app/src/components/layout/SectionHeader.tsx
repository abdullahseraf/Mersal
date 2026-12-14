import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalText } from '../common';

export interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
}

/**
 * Exact Figma `Mersal/Section header`:
 * 3x16 Electric Lime vertical accent bar on the start side + bold title + optional action link.
 */
export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  actionLabel,
  onActionPress,
}) => {
  return (
    <View style={styles.row}>
      <View style={styles.titleWrap}>
        <View style={styles.accentBar} />
        <MersalText variant="h3">{title}</MersalText>
      </View>
      {actionLabel && onActionPress && (
        <TouchableOpacity onPress={onActionPress} activeOpacity={0.75}>
          <MersalText variant="bodyMedium" color={colors.action.primary}>
            {actionLabel}
          </MersalText>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  accentBar: {
    width: 3,
    height: 16,
    borderRadius: radius.full,
    backgroundColor: colors.action.primary,
  },
});
