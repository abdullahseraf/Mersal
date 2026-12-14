import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { formatPrice } from '../../utils/format';
import { MersalText } from '../common';

export interface PriceSummaryCardProps {
  baseFare: number;
  fragileFee?: number;
  paymentMethodLabel?: string;
}

export const PriceSummaryCard: React.FC<PriceSummaryCardProps> = ({
  baseFare,
  fragileFee = 0,
  paymentMethodLabel = 'نقداً عند التسليم',
}) => {
  const total = baseFare + fragileFee;

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <MersalText variant="bodyMedium" color={colors.text.secondary}>
          أجرة التوصيل
        </MersalText>
        <MersalText variant="bodyMedium">{formatPrice(baseFare)}</MersalText>
      </View>

      {fragileFee > 0 && (
        <View style={styles.row}>
          <MersalText variant="bodyMedium" color={colors.text.secondary}>
            عناية خاصة (قابل للكسر)
          </MersalText>
          <MersalText variant="bodyMedium">{formatPrice(fragileFee)}</MersalText>
        </View>
      )}

      <View style={styles.row}>
        <MersalText variant="bodyMedium" color={colors.text.secondary}>
          طريقة الدفع
        </MersalText>
        <MersalText variant="bodyMedium">{paymentMethodLabel}</MersalText>
      </View>

      <View style={styles.divider} />

      <View style={styles.row}>
        <MersalText variant="h3">الإجمالي</MersalText>
        <MersalText variant="h2" color={colors.action.primary}>
          {formatPrice(total)}
        </MersalText>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border.subtle,
  },
});
