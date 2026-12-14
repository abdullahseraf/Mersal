import React from 'react';
import { TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, sizes } from '../../theme';
import { MersalIconName } from '../../assets/icons';
import { MersalIcon } from './MersalIcon';

export interface MersalIconButtonProps {
  icon: MersalIconName;
  active?: boolean;
  disabled?: boolean;
  size?: number;
  onPress?: () => void;
  style?: ViewStyle;
}

export const MersalIconButton: React.FC<MersalIconButtonProps> = ({
  icon,
  active = false,
  disabled = false,
  size = sizes.touchMin,
  onPress,
  style,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.btn,
        {
          width: size,
          height: size,
          backgroundColor: active ? colors.action.primary : colors.background.surface,
          borderColor: active ? colors.action.primary : colors.border.subtle,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      <MersalIcon
        name={icon}
        size={22}
        color={active ? colors.text.onAction : colors.text.primary}
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  btn: {
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
