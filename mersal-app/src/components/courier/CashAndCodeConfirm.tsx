import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { formatPrice } from '../../utils/format';
import { Checkbox, CodeInput, MersalButton, MersalText } from '../common';

export interface CashAndCodeConfirmProps {
  amountSyp: number;
  code: string;
  onChangeCode: (val: string) => void;
  cashCollected: boolean;
  onToggleCash: (val: boolean) => void;
  error?: string;
  onConfirm: () => void;
  loading?: boolean;
}

export const CashAndCodeConfirm: React.FC<CashAndCodeConfirmProps> = ({
  amountSyp,
  code,
  onChangeCode,
  cashCollected,
  onToggleCash,
  error,
  onConfirm,
  loading = false,
}) => {
  const canConfirm = code.length === 6 && cashCollected;

  return (
    <View style={styles.card}>
      <View style={styles.amountBox}>
        <MersalText variant="bodyMedium" color={colors.text.secondary}>
          المبلغ المطلوب تحصيله نقداً
        </MersalText>
        <MersalText variant="h1" color={colors.action.primary}>
          {formatPrice(amountSyp)}
        </MersalText>
      </View>

      <MersalText variant="bodyMedium">أدخل رمز التسليم من العميل</MersalText>
      <CodeInput value={code} onChangeText={onChangeCode} length={6} error={error} />

      <Checkbox
        checked={cashCollected}
        onChange={onToggleCash}
        label="أؤكد استلام المبلغ نقداً من العميل"
      />

      <MersalButton
        title="تأكيد التسليم"
        onPress={onConfirm}
        disabled={!canConfirm}
        loading={loading}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  amountBox: {
    backgroundColor: colors.background.base,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs,
  },
});
