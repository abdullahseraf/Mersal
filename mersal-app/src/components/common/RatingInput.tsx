import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, spacing } from '../../theme';
import { MersalIcon } from './MersalIcon';
import { MersalText } from './MersalText';

export interface RatingInputProps {
  value: number;
  onChange: (rating: number) => void;
  max?: number;
}

export const RatingInput: React.FC<RatingInputProps> = ({ value, onChange, max = 5 }) => {
  return (
    <View style={styles.row}>
      {Array.from({ length: max }).map((_, idx) => {
        const star = idx + 1;
        const active = star <= value;
        return (
          <TouchableOpacity key={star} onPress={() => onChange(star)} activeOpacity={0.75} style={styles.btn}>
            <MersalIcon
              name="star-1"
              size={32}
              color={active ? colors.action.primary : colors.text.secondary}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export interface RatingDisplayProps {
  rating: number;
  count?: number;
}

export const RatingDisplay: React.FC<RatingDisplayProps> = ({ rating, count }) => {
  return (
    <View style={styles.displayRow}>
      <MersalIcon name="star-1" size={16} color={colors.status.warning} />
      <MersalText variant="bodyMedium" color={colors.text.primary}>
        {rating.toFixed(1)}
      </MersalText>
      {count !== undefined && (
        <MersalText variant="caption" color={colors.text.secondary}>
          ({count})
        </MersalText>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  btn: {
    padding: spacing.xs,
  },
  displayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
