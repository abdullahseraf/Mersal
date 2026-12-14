import React from 'react';
import { View, StyleSheet } from 'react-native';
import { spacing } from '../../theme';
import { FilterChip, MersalText } from '../common';

export interface RatingReasonsProps {
  reasons: string[];
  selectedReasons: string[];
  onToggle: (reason: string) => void;
}

export const RatingReasons: React.FC<RatingReasonsProps> = ({
  reasons,
  selectedReasons,
  onToggle,
}) => {
  return (
    <View style={styles.wrapper}>
      <MersalText variant="bodyMedium">ما الذي لم يعجبك؟</MersalText>
      <View style={styles.chips}>
        {reasons.map((reason) => (
          <FilterChip
            key={reason}
            label={reason}
            selected={selectedReasons.includes(reason)}
            onPress={() => onToggle(reason)}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
