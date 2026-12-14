import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, spacing } from '../../theme';

export interface SkeletonProps {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 20,
  borderRadius = radius.md,
  style,
}) => {
  return (
    <View
      style={[
        styles.box,
        { width, height, borderRadius },
        style,
      ]}
    />
  );
};

export const OrderItemSkeleton: React.FC = () => (
  <View style={styles.card}>
    <View style={styles.row}>
      <Skeleton width="30%" height={14} />
      <Skeleton width={72} height={22} borderRadius={radius.full} />
    </View>
    <Skeleton width="75%" height={20} />
    <View style={styles.row}>
      <Skeleton width="40%" height={14} />
      <Skeleton width={80} height={16} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.background.surface,
    opacity: 0.7,
  },
  card: {
    backgroundColor: colors.background.base,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
