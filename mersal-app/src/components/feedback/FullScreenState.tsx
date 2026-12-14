import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalIconName } from '../../assets/icons';
import { MersalButton, MersalIcon, MersalText } from '../common';

export interface FullScreenStateProps {
  title: string;
  description: string;
  icon?: MersalIconName;
  tone?: 'error' | 'warning' | 'info';
  primaryLabel?: string;
  onPrimaryPress?: () => void;
}

export const FullScreenState: React.FC<FullScreenStateProps> = ({
  title,
  description,
  icon = 'warning-circle',
  tone = 'warning',
  primaryLabel,
  onPrimaryPress,
}) => {
  const toneColor = colors.status[tone];

  return (
    <View style={styles.container}>
      <View style={[styles.iconBox, { borderColor: `${toneColor}55` }]}>
        <MersalIcon name={icon} size={40} color={toneColor} />
      </View>
      <MersalText variant="h2" align="center">
        {title}
      </MersalText>
      <MersalText variant="body" color={colors.text.secondary} align="center">
        {description}
      </MersalText>
      {primaryLabel && onPrimaryPress && (
        <MersalButton title={primaryLabel} onPress={onPrimaryPress} style={styles.btn} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  iconBox: {
    width: 84,
    height: 84,
    borderRadius: radius.xl,
    backgroundColor: colors.background.surface,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  btn: {
    width: '100%',
    marginTop: spacing.md,
  },
});
