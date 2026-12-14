import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { formatPrice } from '../../utils/format';
import { MersalText } from '../common';

export interface CourierStatsCardProps {
  todayDeliveries: number;
  todayEarningsSyp: number;
  rating: number;
}

export const CourierStatsCard: React.FC<CourierStatsCardProps> = ({
  todayDeliveries,
  todayEarningsSyp,
  rating,
}) => {
  return (
    <View style={styles.card}>
      <View style={styles.item}>
        <MersalText variant="h2" color={colors.action.primary}>
          {todayDeliveries}
        </MersalText>
        <MersalText variant="caption" color={colors.text.secondary}>
          طلبات اليوم
        </MersalText>
      </View>

      <View style={styles.divider} />

      <View style={styles.item}>
        <MersalText variant="h3" color={colors.text.primary}>
          {formatPrice(todayEarningsSyp)}
        </MersalText>
        <MersalText variant="caption" color={colors.text.secondary}>
          دخل اليوم
        </MersalText>
      </View>

      <View style={styles.divider} />

      <View style={styles.item}>
        <MersalText variant="h2" color={colors.status.warning}>
          {rating.toFixed(1)}
        </MersalText>
        <MersalText variant="caption" color={colors.text.secondary}>
          التقييم
        </MersalText>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  divider: {
    width: 1,
    height: 36,
    backgroundColor: colors.border.subtle,
  },
});
