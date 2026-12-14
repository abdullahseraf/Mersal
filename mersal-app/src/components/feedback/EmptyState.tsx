import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalIconName } from '../../assets/icons';
import { MersalButton, MersalIcon, MersalText } from '../common';

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: MersalIconName;
  actionLabel?: string;
  onActionPress?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon = 'package',
  actionLabel,
  onActionPress,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.iconBox}>
        <MersalIcon name={icon} size={36} color={colors.text.secondary} />
      </View>
      <MersalText variant="h3" align="center">
        {title}
      </MersalText>
      <MersalText variant="bodyMedium" color={colors.text.secondary} align="center">
        {description}
      </MersalText>
      {actionLabel && onActionPress && (
        <MersalButton title={actionLabel} onPress={onActionPress} style={styles.btn} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  iconBox: {
    width: 72,
    height: 72,
    borderRadius: radius.xl,
    backgroundColor: colors.background.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btn: {
    marginTop: spacing.sm,
    minWidth: 180,
  },
});
