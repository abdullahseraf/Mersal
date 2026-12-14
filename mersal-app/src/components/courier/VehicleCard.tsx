import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalIcon, MersalText } from '../common';

export interface VehicleCardProps {
  vehicleType: string;
  model: string;
  plateNumber: string;
  colorName?: string;
}

export const VehicleCard: React.FC<VehicleCardProps> = ({
  vehicleType,
  model,
  plateNumber,
  colorName,
}) => {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.iconBox}>
          <MersalIcon name="navigation" size={22} color={colors.action.primary} />
        </View>
        <View style={styles.info}>
          <MersalText variant="h3">{vehicleType}</MersalText>
          <MersalText variant="bodyMedium" color={colors.text.secondary}>
            {model} {colorName ? `· ${colorName}` : ''}
          </MersalText>
        </View>
      </View>
      <View style={styles.plateRow}>
        <MersalText variant="caption" color={colors.text.secondary}>
          رقم اللوحة
        </MersalText>
        <MersalText variant="bodyMedium" color={colors.action.primary}>
          {plateNumber}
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
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.background.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 2,
  },
  plateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
});
