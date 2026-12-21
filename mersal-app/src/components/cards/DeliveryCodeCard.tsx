import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalIcon, MersalText, StatusBadge } from '../common';

export interface DeliveryCodeCardProps {
  code: string;
  used?: boolean;
  onCopyPress?: () => void;
}

export const DeliveryCodeCard: React.FC<DeliveryCodeCardProps> = ({
  code,
  used = false,
  onCopyPress,
}) => {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <MersalText variant="bodyMedium" color={colors.text.secondary}>
          رمز التسليم
        </MersalText>
        <StatusBadge label={used ? 'تم الاستخدام' : 'نشط'} tone={used ? 'success' : 'info'} />
      </View>
      <View style={styles.codeRow}>
        <MersalText variant="h1" color={colors.action.primary} style={styles.codeText}>
          {code}
        </MersalText>
        {onCopyPress && !used && (
          <TouchableOpacity onPress={onCopyPress} style={styles.copyBtn}>
            <MersalIcon name="copy" size={20} color={colors.text.primary} />
          </TouchableOpacity>
        )}
      </View>
      <MersalText variant="caption" color={colors.text.secondary}>
        سلّم هذا الرمز للمندوب عند استلام الغرض فقط.
      </MersalText>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  codeText: {
    writingDirection: 'ltr',
    textAlign: 'left',
  },
  copyBtn: {
    padding: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.background.base,
  },
});
