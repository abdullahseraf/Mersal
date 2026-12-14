import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalIconName } from '../../assets/icons';
import { MersalIcon, MersalText } from '../common';

export type NotificationType = 'order' | 'subscription' | 'document';

const ICON_MAP: Record<NotificationType, MersalIconName> = {
  order: 'package',
  subscription: 'wallet',
  document: 'document-clean',
};

export interface NotificationItemProps {
  title: string;
  body: string;
  timeText: string;
  type?: NotificationType;
  unread?: boolean;
  onPress?: () => void;
}

export const NotificationItem: React.FC<NotificationItemProps> = ({
  title,
  body,
  timeText,
  type = 'order',
  unread = false,
  onPress,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.card, unread && styles.unread]}
    >
      <View style={styles.iconWrap}>
        <MersalIcon name={ICON_MAP[type]} size={20} color={colors.action.primary} />
      </View>
      <View style={styles.content}>
        <View style={styles.top}>
          <MersalText variant="bodyMedium" style={styles.title}>
            {title}
          </MersalText>
          {unread && <View style={styles.dot} />}
        </View>
        <MersalText variant="caption" color={colors.text.secondary}>
          {body}
        </MersalText>
        <MersalText variant="caption" color={colors.text.secondary}>
          {timeText}
        </MersalText>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  unread: {
    borderColor: colors.action.primary,
    backgroundColor: colors.background.base,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.background.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: 4,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    flex: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.action.primary,
  },
});
