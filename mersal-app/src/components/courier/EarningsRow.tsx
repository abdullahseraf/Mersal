import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { formatPrice } from '../../utils/format';
import { MersalText } from '../common';

export interface EarningsRowProps {
  title: string;
  subtitle: string;
  amountSyp: number;
  highlight?: boolean;
}

export const EarningsRow: React.FC<EarningsRowProps> = ({
  title,
  subtitle,
  amountSyp,
  highlight = false,
}) => {
  return (
    <View style={[styles.row, highlight && styles.highlight]}>
      <View style={styles.left}>
        <MersalText variant="bodyMedium">{title}</MersalText>
        <MersalText variant="caption" color={colors.text.secondary}>
          {subtitle}
        </MersalText>
      </View>
      <MersalText
        variant="h3"
        color={highlight ? colors.action.primary : colors.status.success}
      >
        +{formatPrice(amountSyp)}
      </MersalText>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  highlight: {
    backgroundColor: colors.background.base,
    borderColor: colors.action.primary,
  },
  left: {
    flex: 1,
    gap: 2,
  },
});
