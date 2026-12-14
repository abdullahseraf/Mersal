import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { Avatar, MersalIconButton, MersalText, RatingDisplay } from '../common';

export interface CourierInfoCardProps {
  name: string;
  rating: number;
  vehicleLabel?: string;
  onCallPress?: () => void;
  onFavoritePress?: () => void;
  isFavorite?: boolean;
}

export const CourierInfoCard: React.FC<CourierInfoCardProps> = ({
  name,
  rating,
  vehicleLabel = 'دراجة نارية',
  onCallPress,
  onFavoritePress,
  isFavorite = false,
}) => {
  return (
    <View style={styles.card}>
      <Avatar name={name} size="M" />
      <View style={styles.info}>
        <MersalText variant="h3">{name}</MersalText>
        <View style={styles.meta}>
          <RatingDisplay rating={rating} />
          <MersalText variant="caption" color={colors.text.secondary}>
            · {vehicleLabel}
          </MersalText>
        </View>
      </View>
      <View style={styles.actions}>
        {onFavoritePress && (
          <MersalIconButton icon="heart" active={isFavorite} onPress={onFavoritePress} />
        )}
        {onCallPress && <MersalIconButton icon="phone-call" active onPress={onCallPress} />}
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
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
