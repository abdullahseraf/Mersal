import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalButton, MersalIcon, MersalText, StatusBadge } from '../common';

export type RegistrationState = 'underReview' | 'rejected';

export interface RegistrationStatusCardProps {
  state: RegistrationState;
  reason?: string;
  onActionPress?: () => void;
}

export const RegistrationStatusCard: React.FC<RegistrationStatusCardProps> = ({
  state,
  reason,
  onActionPress,
}) => {
  const isRejected = state === 'rejected';

  return (
    <View style={styles.card}>
      <View style={styles.iconBox}>
        <MersalIcon
          name={isRejected ? 'warning-circle' : 'clock'}
          size={32}
          color={isRejected ? colors.status.error : colors.status.warning}
        />
      </View>
      <StatusBadge
        label={isRejected ? 'تم رفض الطلب' : 'قيد المراجعة'}
        tone={isRejected ? 'error' : 'warning'}
      />
      <MersalText variant="h2" align="center">
        {isRejected ? 'تعذّر قبول طلب التسجيل' : 'طلبك قيد المراجعة'}
      </MersalText>
      <MersalText variant="bodyMedium" color={colors.text.secondary} align="center">
        {reason ??
          (isRejected
            ? 'يرجى مراجعة الوثائق المرفوعة وإعادة التقديم.'
            : 'سيتم إعلامك فور الانتهاء من مراجعة بياناتك ووثائقك.')}
      </MersalText>
      {isRejected && onActionPress && (
        <MersalButton title="تعديل وإعادة الإرسال" onPress={onActionPress} style={styles.btn} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  iconBox: {
    width: 68,
    height: 68,
    borderRadius: radius.xl,
    backgroundColor: colors.background.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btn: {
    width: '100%',
    marginTop: spacing.xs,
  },
});
