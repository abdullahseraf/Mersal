import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { Avatar, MersalText, RatingDisplay } from '../common';

export interface FavoriteCourierChipProps {
  name: string;
  rating: number;
  selected?: boolean;
  onPress?: () => void;
}

export const FavoriteCourierChip: React.FC<FavoriteCourierChipProps> = ({
  name,
  rating,
  selected = false,
  onPress,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.chip, selected && styles.selected]}
    >
      <Avatar name={name} size="S" />
      <MersalText variant="bodyMedium" numberOfLines={1}>
        {name}
      </MersalText>
      <RatingDisplay rating={rating} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.surface,
    borderRadius: radius.full,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.border.subtle,
    alignSelf: 'flex-start',
  },
  selected: {
    borderColor: colors.action.primary,
    backgroundColor: colors.background.base,
  },
});
