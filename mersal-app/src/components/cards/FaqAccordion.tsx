import React, { useState } from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalIcon, MersalText } from '../common';

export interface FaqAccordionProps {
  question: string;
  answer: string;
  defaultExpanded?: boolean;
}

export const FaqAccordion: React.FC<FaqAccordionProps> = ({
  question,
  answer,
  defaultExpanded = false,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <View style={styles.card}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => setExpanded((prev) => !prev)}
        style={styles.header}
      >
        <MersalText variant="bodyMedium" style={styles.question}>
          {question}
        </MersalText>
        <MersalIcon
          name={expanded ? 'chevron-small-left' : 'chevron-left'}
          size={20}
          color={colors.text.secondary}
        />
      </TouchableOpacity>
      {expanded && (
        <MersalText variant="bodyMedium" color={colors.text.secondary} style={styles.answer}>
          {answer}
        </MersalText>
      )}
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
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  question: {
    flex: 1,
  },
  answer: {
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
});
