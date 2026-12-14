import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalText } from '../common';

export interface RouteSummaryProps {
  pickup: string;
  dropoff: string;
}

export const RouteSummary: React.FC<RouteSummaryProps> = ({ pickup, dropoff }) => {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: colors.action.primary }]} />
        <View style={styles.textWrap}>
          <MersalText variant="caption" color={colors.text.secondary}>
            نقطة الاستلام
          </MersalText>
          <MersalText variant="bodyMedium">{pickup}</MersalText>
        </View>
      </View>

      <View style={styles.connector} />

      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: colors.status.info }]} />
        <View style={styles.textWrap}>
          <MersalText variant="caption" color={colors.text.secondary}>
            نقطة التسليم
          </MersalText>
          <MersalText variant="bodyMedium">{dropoff}</MersalText>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
  },
  connector: {
    width: 2,
    height: 18,
    backgroundColor: colors.border.default,
    marginStart: 4,
    marginVertical: 2,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
});
