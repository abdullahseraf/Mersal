import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { OrderStatus } from '../../types';
import { formatPrice } from '../../utils/format';
import { MersalText, StatusBadge, StatusTone } from '../common';

const ORDER_TONE: Record<OrderStatus, { label: string; tone: StatusTone }> = {
  searching: { label: 'قيد البحث', tone: 'info' },
  accepted: { label: 'مقبول', tone: 'info' },
  picked_up: { label: 'مستلم', tone: 'warning' },
  in_transit: { label: 'بالطريق', tone: 'warning' },
  delivered: { label: 'مكتمل', tone: 'success' },
  cancelled: { label: 'ملغي', tone: 'error' },
  failed: { label: 'تعذّر', tone: 'error' },
};

export interface OrderItemCardProps {
  orderNumber: string;
  routeText: string;
  dateText: string;
  priceSyp: number;
  status: OrderStatus;
  onPress?: () => void;
}

export const OrderItemCard: React.FC<OrderItemCardProps> = ({
  orderNumber,
  routeText,
  dateText,
  priceSyp,
  status,
  onPress,
}) => {
  const meta = ORDER_TONE[status];

  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.card}>
      <View style={styles.row}>
        <MersalText variant="caption" color={colors.text.secondary}>
          #{orderNumber}
        </MersalText>
        <StatusBadge label={meta.label} tone={meta.tone} />
      </View>

      <MersalText variant="h3">{routeText}</MersalText>

      <View style={styles.row}>
        <MersalText variant="caption" color={colors.text.secondary}>
          {dateText}
        </MersalText>
        <MersalText variant="bodyMedium" color={colors.action.primary}>
          {formatPrice(priceSyp)}
        </MersalText>
      </View>
    </TouchableOpacity>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
