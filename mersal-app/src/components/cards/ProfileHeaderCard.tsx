import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius, shadows, spacing } from '../../theme';
import { UserRole } from '../../types';
import { Avatar, MersalText, RatingDisplay, StatusBadge } from '../common';

export interface ProfileHeaderCardProps {
  name: string;
  phone: string;
  role: UserRole;
  avatarUrl?: string;
  rating?: number;
}

export const ProfileHeaderCard: React.FC<ProfileHeaderCardProps> = ({
  name,
  phone,
  role,
  avatarUrl,
  rating,
}) => {
  return (
    <LinearGradient
      colors={colors.gradients.primaryCard}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.card, shadows.card]}
    >
      <Avatar name={name} uri={avatarUrl} size="L" />
      <View style={styles.info}>
        <View style={styles.nameRow}>
          <MersalText variant="h2">{name}</MersalText>
          <StatusBadge label={role === 'courier' ? 'مندوب' : 'عميل'} tone="info" />
        </View>
        <MersalText variant="bodyMedium" color={colors.text.secondary}>
          {phone}
        </MersalText>
        {rating !== undefined && <RatingDisplay rating={rating} />}
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  info: {
    flex: 1,
    gap: spacing.xs,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
