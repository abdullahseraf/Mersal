import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius, shadows, spacing } from '../../theme';
import { OrderStatus } from '../../types';
import { MersalIcon, MersalText, StatusBadge, StatusTone } from '../common';

const STATUS_LABELS: Record<OrderStatus, { label: string; tone: StatusTone }> = {
  searching: { label: 'جاري البحث عن مندوب', tone: 'info' },
  accepted: { label: 'تم قبول الطلب', tone: 'info' },
  picked_up: { label: 'تم الاستلام', tone: 'warning' },
  in_transit: { label: 'في الطريق إليك', tone: 'warning' },
  delivered: { label: 'تم التسليم', tone: 'success' },
  cancelled: { label: 'ملغي', tone: 'error' },
  failed: { label: 'تعذّر التسليم', tone: 'error' },
};

export interface ActiveOrderCardProps {
  routeText: string;
  etaText?: string;
  status: OrderStatus;
  onPress?: () => void;
}

export const ActiveOrderCard: React.FC<ActiveOrderCardProps> = ({
  routeText,
  etaText,
  status,
  onPress,
}) => {
  const meta = STATUS_LABELS[status];

  return (
    <TouchableOpacity activeOpacity={0.88} onPress={onPress}>
      <LinearGradient
        colors={colors.gradients.primaryCard}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, shadows.card]}
      >
        <View style={styles.top}>
          <StatusBadge label={meta.label} tone={meta.tone} />
          {etaText && (
            <MersalText variant="caption" color={colors.action.primary}>
              {etaText}
            </MersalText>
          )}
        </View>
        <View style={styles.bottom}>
          <MersalText variant="h3" style={styles.route}>
            {routeText}
          </MersalText>
          <MersalIcon name="chevron-small-left" size={22} color={colors.text.secondary} />
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  route: {
    flex: 1,
  },
});
