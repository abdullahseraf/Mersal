import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalText, StatusBadge, Switch } from '../common';

export type OnlineState = 'online' | 'offline' | 'expired';

export interface OnlineHeaderProps {
  state: OnlineState;
  onToggle?: (online: boolean) => void;
}

export const OnlineHeader: React.FC<OnlineHeaderProps> = ({ state, onToggle }) => {
  const isOnline = state === 'online';
  const isExpired = state === 'expired';

  return (
    <View style={styles.card}>
      <View style={styles.left}>
        <StatusBadge
          label={isExpired ? 'الاشتراك منتهي' : isOnline ? 'متصل · تستقبل الطلبات' : 'غير متصل'}
          tone={isExpired ? 'error' : isOnline ? 'success' : 'warning'}
        />
        <MersalText variant="caption" color={colors.text.secondary}>
          {isExpired
            ? 'جدد اشتراكك لاستقبال طلبات جديدة'
            : isOnline
              ? 'أنت ظاهر للعملاء القريبين منك'
              : 'فعّل الاتصال لبدء استقبال الطلبات'}
        </MersalText>
      </View>
      {onToggle && !isExpired && (
        <Switch value={isOnline} onValueChange={onToggle} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  left: {
    flex: 1,
    gap: spacing.xs,
  },
});
