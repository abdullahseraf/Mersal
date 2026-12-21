import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadows, sizes, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';
import { MersalIconName } from '../../assets/icons';
import { MersalIcon, MersalText } from '../common';

export interface BottomNavTabConfig {
  icon: MersalIconName;
  label: string;
  badge?: number | boolean;
}

export interface MersalBottomNavProps extends BottomTabBarProps {
  tabConfig: Record<string, BottomNavTabConfig>;
}

/**
 * Glassmorphism floating Bottom Navigation Bar matching Figma's `Mersal/Bottom navigation`
 * (frosted dark glass, radius 24, height 72, Electric Lime active state).
 */
export const MersalBottomNav: React.FC<MersalBottomNavProps> = ({
  state,
  descriptors,
  navigation,
  tabConfig,
}) => {
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, spacing.lg);

  return (
    <View pointerEvents="box-none" style={[styles.outer, { bottom: bottomOffset }]}>
      <View style={[styles.glassWrapper, shadows.overlay]}>
        <BlurView intensity={55} tint="dark" style={styles.blur}>
          <View style={styles.bar}>
            {state.routes.map((route, index) => {
              const isFocused = state.index === index;
              const { options } = descriptors[route.key];
              const cfg = tabConfig[route.name] ?? {
                icon: 'home-1' as MersalIconName,
                label: options.title ?? route.name,
              };

              const onPress = () => {
                haptics.selection();
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!isFocused && !event.defaultPrevented) {
                  navigation.navigate(route.name, route.params);
                }
              };

              const onLongPress = () => {
                navigation.emit({
                  type: 'tabLongPress',
                  target: route.key,
                });
              };

              const tintColor = isFocused ? colors.action.primary : colors.text.secondary;
              const badgeVal = cfg.badge;
              const showBadge =
                badgeVal === true || (typeof badgeVal === 'number' && badgeVal > 0);

              return (
                <TouchableOpacity
                  key={route.key}
                  accessibilityRole="button"
                  accessibilityState={isFocused ? { selected: true } : {}}
                  accessibilityLabel={options.tabBarAccessibilityLabel ?? cfg.label}
                  activeOpacity={0.8}
                  onPress={onPress}
                  onLongPress={onLongPress}
                  style={styles.tab}
                >
                  <View style={styles.iconWrap}>
                    <MersalIcon name={cfg.icon} size={22} color={tintColor} />
                    {showBadge &&
                      (typeof badgeVal === 'number' ? (
                        <View style={styles.badgeCount}>
                          <MersalText
                            variant="caption"
                            color={colors.text.onAction}
                            style={styles.badgeText}
                          >
                            {badgeVal > 9 ? '9+' : String(badgeVal)}
                          </MersalText>
                        </View>
                      ) : (
                        <View style={styles.badgeDot} />
                      ))}
                  </View>
                  <MersalText
                    variant="caption"
                    color={tintColor}
                    align="center"
                    numberOfLines={1}
                  >
                    {cfg.label}
                  </MersalText>
                </TouchableOpacity>
              );
            })}
          </View>
        </BlurView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
  },
  glassWrapper: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  blur: {
    width: '100%',
  },
  bar: {
    height: sizes.bottomNavHeight,
    backgroundColor: 'rgba(16, 24, 40, 0.52)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.md,
  },
  tab: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDot: {
    position: 'absolute',
    top: -2,
    end: -4,
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.action.primary,
    borderWidth: 1.5,
    borderColor: colors.background.base,
  },
  badgeCount: {
    position: 'absolute',
    top: -6,
    end: -10,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: radius.full,
    backgroundColor: colors.action.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '700',
    writingDirection: 'ltr',
  },
});
