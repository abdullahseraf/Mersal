import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  PressableProps,
} from 'react-native';
import { colors, radius, sizes, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';
import { MersalText } from './MersalText';
import { MersalIcon } from './MersalIcon';
import { MersalIconName } from '../../assets/icons';

export type MersalButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger';
export type MersalButtonSize = 'large' | 'small';

export interface MersalButtonProps extends Omit<PressableProps, 'style'> {
  title: string;
  variant?: MersalButtonVariant;
  size?: MersalButtonSize;
  loading?: boolean;
  icon?: MersalIconName;
  style?: ViewStyle;
}

export const MersalButton: React.FC<MersalButtonProps> = ({
  title,
  variant = 'primary',
  size = 'large',
  loading = false,
  disabled = false,
  icon,
  style,
  onPress,
  ...rest
}) => {
  const isDisabled = disabled || loading;
  const isSmall = size === 'small';
  const scale = useRef(new Animated.Value(1)).current;

  const containerBg =
    variant === 'primary'
      ? isDisabled
        ? colors.action.disabled
        : colors.action.primary
      : variant === 'secondary'
        ? colors.action.secondary
        : variant === 'danger'
          ? colors.status.error
          : 'transparent';

  const textColor =
    variant === 'primary'
      ? isDisabled
        ? colors.text.secondary
        : colors.text.onAction
      : colors.text.primary;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 40,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 40,
      bounciness: 4,
    }).start();
  };

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        disabled={isDisabled}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={(e) => {
          haptics.light();
          onPress?.(e);
        }}
        style={[
          styles.button,
          isSmall ? styles.small : styles.large,
          { backgroundColor: containerBg },
          variant === 'outline' && styles.outline,
          isDisabled && variant !== 'primary' && styles.disabledOpacity,
        ]}
        {...rest}
      >
        {loading ? (
          <ActivityIndicator color={textColor} />
        ) : (
          <>
            {icon && <MersalIcon name={icon} size={isSmall ? 18 : 20} color={textColor} />}
            <MersalText variant={isSmall ? 'buttonSmall' : 'button'} color={textColor} align="center">
              {title}
            </MersalText>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  large: {
    height: sizes.buttonHeight,
    paddingHorizontal: spacing.xl,
  },
  small: {
    height: 40,
    paddingHorizontal: spacing.lg,
  },
  outline: {
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  disabledOpacity: {
    opacity: 0.55,
  },
});
