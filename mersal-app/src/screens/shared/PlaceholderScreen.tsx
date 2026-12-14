import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ScreenContainer, AppHeader, MersalText, MersalIcon, StatusBadge } from '../../components';
import { MersalIconName } from '../../assets/icons';
import { colors, radius, spacing } from '../../theme';

export interface PlaceholderScreenProps {
  title: string;
  figmaId: string;
  description?: string;
  icon?: MersalIconName;
  showBack?: boolean;
}

export const PlaceholderScreen: React.FC<PlaceholderScreenProps> = ({
  title,
  figmaId,
  description = 'هذه الشاشة جاهزة للبرمجة والتطوير حسب تصميم Figma.',
  icon = 'package',
  showBack = true,
}) => {
  return (
    <ScreenContainer>
      <AppHeader title={title} showBack={showBack} />
      <View style={styles.center}>
        <View style={styles.iconBox}>
          <MersalIcon name={icon} size={36} color={colors.action.primary} />
        </View>
        <StatusBadge label={`Figma · ${figmaId}`} tone="info" />
        <MersalText variant="h2" align="center" style={styles.title}>
          {title}
        </MersalText>
        <MersalText variant="body" color={colors.text.secondary} align="center">
          {description}
        </MersalText>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  iconBox: {
    width: 72,
    height: 72,
    borderRadius: radius.xl,
    backgroundColor: colors.background.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border.subtle,
    marginBottom: spacing.sm,
  },
  title: {
    marginTop: spacing.xs,
  },
});
