import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors, radius, sizes, spacing } from '../../theme';
import { MersalIcon, MersalText } from '../common';

export type AppHeaderType = 'back' | 'home' | 'close';

export interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  type?: AppHeaderType;
  showBack?: boolean;
  onBackPress?: () => void;
  onNotificationsPress?: () => void;
  hasUnreadNotifications?: boolean;
  rightAction?: React.ReactNode;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  subtitle,
  type = 'back',
  showBack = true,
  onBackPress,
  onNotificationsPress,
  hasUnreadNotifications = false,
  rightAction,
}) => {
  const navigation = useNavigation();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  if (type === 'home') {
    return (
      <View style={styles.homeHeader}>
        <View style={styles.homeStart}>
          <View style={styles.avatarCircle}>
            <MersalIcon name="user-1" size={20} color={colors.text.secondary} />
          </View>
          <View style={styles.homeTitleWrap}>
            {subtitle && (
              <MersalText variant="caption" color={colors.text.secondary}>
                {subtitle}
              </MersalText>
            )}
            <MersalText variant="h3">{title ?? 'مرسال'}</MersalText>
          </View>
        </View>
        <View style={styles.homeRight}>
          {rightAction}
          {onNotificationsPress && (
            <TouchableOpacity
              onPress={onNotificationsPress}
              activeOpacity={0.75}
              style={styles.bellBtn}
              accessibilityLabel="الإشعارات"
            >
              <MersalIcon name="bell" size={20} color={colors.text.primary} />
              {hasUnreadNotifications && <View style={styles.unreadDot} />}
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.header}>
      <View style={styles.side}>
        {showBack && (
          <TouchableOpacity
            onPress={handleBack}
            activeOpacity={0.75}
            style={styles.iconBtn}
            accessibilityLabel={type === 'close' ? 'إغلاق' : 'رجوع'}
          >
            <MersalIcon
              name={type === 'close' ? 'chevron-small-left' : 'arrow-small-right'}
              size={22}
              color={colors.text.primary}
            />
          </TouchableOpacity>
        )}
      </View>

      {title ? (
        <MersalText variant="h3" align="center" numberOfLines={1} style={styles.title}>
          {title}
        </MersalText>
      ) : (
        <View style={styles.title} />
      )}

      <View style={[styles.side, styles.rightSide]}>{rightAction}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  homeHeader: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  homeStart: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBtn: {
    width: sizes.touchMin,
    height: sizes.touchMin,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  homeTitleWrap: {
    flex: 1,
    gap: 2,
  },
  homeRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  side: {
    width: sizes.touchMin,
    height: sizes.touchMin,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  rightSide: {
    alignItems: 'flex-end',
  },
  iconBtn: {
    width: sizes.touchMin,
    height: sizes.touchMin,
    borderRadius: radius.md,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 9,
    height: 9,
    borderRadius: radius.full,
    backgroundColor: colors.action.primary,
    borderWidth: 1.5,
    borderColor: colors.background.surface,
  },
  title: {
    flex: 1,
    marginHorizontal: spacing.sm,
  },
});
