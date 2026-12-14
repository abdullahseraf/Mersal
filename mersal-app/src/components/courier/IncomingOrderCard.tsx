import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius, shadows, spacing } from '../../theme';
import { formatPrice } from '../../utils/format';
import { MersalButton, MersalText, StatusBadge } from '../common';

export interface IncomingOrderCardProps {
  routeText: string;
  distanceText: string;
  priceSyp: number;
  secondsRemaining: number;
  onAccept: () => void;
  onReject: () => void;
}

export const IncomingOrderCard: React.FC<IncomingOrderCardProps> = ({
  routeText,
  distanceText,
  priceSyp,
  secondsRemaining,
  onAccept,
  onReject,
}) => {
  return (
    <LinearGradient
      colors={colors.gradients.primaryCard}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.card, shadows.overlay]}
    >
      <View style={styles.top}>
        <StatusBadge
          label={`ينتهي خلال ${secondsRemaining} ث`}
          tone={secondsRemaining <= 5 ? 'error' : 'warning'}
        />
        <MersalText variant="h2" color={colors.action.primary}>
          {formatPrice(priceSyp)}
        </MersalText>
      </View>

      <MersalText variant="h3">{routeText}</MersalText>
      <MersalText variant="bodyMedium" color={colors.text.secondary}>
        المسافة التقديرية: {distanceText}
      </MersalText>

      <View style={styles.actions}>
        <MersalButton title="رفض" variant="outline" onPress={onReject} style={styles.btn} />
        <MersalButton title="قبول الطلب" onPress={onAccept} style={styles.btn} />
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.action.primary,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  btn: {
    flex: 1,
  },
});
