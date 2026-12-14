import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalText } from '../common';

export interface TimelineStep {
  title: string;
  time?: string;
}

export interface OrderTimelineProps {
  steps: TimelineStep[];
  currentIndex: number;
  cancelled?: boolean;
}

export const OrderTimeline: React.FC<OrderTimelineProps> = ({
  steps,
  currentIndex,
  cancelled = false,
}) => {
  return (
    <View style={styles.container}>
      {steps.map((step, idx) => {
        const done = idx <= currentIndex;
        const isLast = idx === steps.length - 1;
        const dotColor = cancelled && idx === currentIndex
          ? colors.status.error
          : done
            ? colors.action.primary
            : colors.border.default;

        return (
          <View key={idx} style={styles.row}>
            <View style={styles.track}>
              <View style={[styles.dot, { backgroundColor: dotColor }]} />
              {!isLast && (
                <View
                  style={[
                    styles.line,
                    { backgroundColor: idx < currentIndex ? colors.action.primary : colors.border.subtle },
                  ]}
                />
              )}
            </View>
            <View style={styles.content}>
              <MersalText
                variant="bodyMedium"
                color={done ? colors.text.primary : colors.text.secondary}
              >
                {step.title}
              </MersalText>
              {step.time && (
                <MersalText variant="caption" color={colors.text.secondary}>
                  {step.time}
                </MersalText>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 0,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  track: {
    alignItems: 'center',
    width: 18,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: radius.full,
    marginTop: 5,
  },
  line: {
    width: 2,
    flex: 1,
    minHeight: 24,
    marginVertical: 4,
  },
  content: {
    flex: 1,
    paddingBottom: spacing.lg,
    gap: 2,
  },
});
