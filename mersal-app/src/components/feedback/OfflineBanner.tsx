import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalIcon, MersalText } from '../common';

export interface OfflineBannerProps {
  message?: string;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  message = 'لا يوجد اتصال بالإنترنت حالياً',
}) => {
  return (
    <View style={styles.banner}>
      <MersalIcon name="warning-circle" size={18} color={colors.status.warning} />
      <MersalText variant="caption" color={colors.status.warning} style={styles.text}>
        {message}
      </MersalText>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${colors.status.warning}22`,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: `${colors.status.warning}55`,
  },
  text: {
    flex: 1,
  },
});
