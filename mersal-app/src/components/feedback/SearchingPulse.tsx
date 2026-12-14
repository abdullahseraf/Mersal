import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalIcon, MersalText } from '../common';

export interface SearchingPulseProps {
  title?: string;
  subtitle?: string;
}

export const SearchingPulse: React.FC<SearchingPulseProps> = ({
  title = 'جاري البحث عن أقرب مندوب',
  subtitle = 'عادةً ما يستغرق ذلك أقل من دقيقة',
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.outerRing}>
        <View style={styles.innerRing}>
          <MersalIcon name="search" size={32} color={colors.action.primary} />
        </View>
      </View>
      <ActivityIndicator color={colors.action.primary} />
      <MersalText variant="h2" align="center">
        {title}
      </MersalText>
      <MersalText variant="bodyMedium" color={colors.text.secondary} align="center">
        {subtitle}
      </MersalText>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  outerRing: {
    width: 120,
    height: 120,
    borderRadius: radius.full,
    backgroundColor: `${colors.action.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: `${colors.action.primary}40`,
  },
  innerRing: {
    width: 80,
    height: 80,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
