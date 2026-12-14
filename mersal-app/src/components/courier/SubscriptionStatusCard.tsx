import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius, shadows, spacing } from '../../theme';
import { MersalButton, MersalText, StatusBadge, StatusTone } from '../common';

export type SubscriptionState = 'trial' | 'active' | 'expired';

const SUB_META: Record<SubscriptionState, { label: string; tone: StatusTone }> = {
  trial: { label: 'فترة تجريبية', tone: 'info' },
  active: { label: 'اشتراك نشط', tone: 'success' },
  expired: { label: 'منتهي الصلاحية', tone: 'error' },
};

export interface SubscriptionStatusCardProps {
  state: SubscriptionState;
  planName: string;
  expiryText: string;
  onRenewPress?: () => void;
}

export const SubscriptionStatusCard: React.FC<SubscriptionStatusCardProps> = ({
  state,
  planName,
  expiryText,
  onRenewPress,
}) => {
  const meta = SUB_META[state];

  return (
    <LinearGradient
      colors={colors.gradients.primaryCard}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.card, shadows.card]}
    >
      <View style={styles.top}>
        <MersalText variant="h3">{planName}</MersalText>
        <StatusBadge label={meta.label} tone={meta.tone} />
      </View>
      <MersalText variant="bodyMedium" color={colors.text.secondary}>
        {expiryText}
      </MersalText>
      {onRenewPress && (
        <MersalButton
          title={state === 'expired' ? 'تجديد الاشتراك' : 'إدارة الاشتراك'}
          variant={state === 'expired' ? 'primary' : 'outline'}
          onPress={onRenewPress}
        />
      )}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
