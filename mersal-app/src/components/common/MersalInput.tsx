import React, { useState } from 'react';
import { View, TextInput, TextInputProps, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, sizes, spacing, typography } from '../../theme';
import { MersalText } from './MersalText';
import { MersalIcon } from './MersalIcon';
import { MersalIconName } from '../../assets/icons';

export interface MersalInputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: MersalIconName;
  containerStyle?: ViewStyle;
}

export const MersalInput: React.FC<MersalInputProps> = ({
  label,
  error,
  helperText,
  icon,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...rest
}) => {
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? colors.status.error
    : focused
      ? colors.border.focus
      : colors.border.subtle;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label && (
        <MersalText variant="bodyMedium" color={colors.text.primary} style={styles.label}>
          {label}
        </MersalText>
      )}
      <View style={[styles.inputBox, { borderColor }]}>
        {icon && (
          <MersalIcon
            name={icon}
            size={20}
            color={focused ? colors.action.primary : colors.text.secondary}
          />
        )}
        <TextInput
          placeholderTextColor={colors.text.secondary}
          style={[styles.input, style]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
      </View>
      {(error || helperText) && (
        <MersalText
          variant="caption"
          color={error ? colors.status.error : colors.text.secondary}
          style={styles.helper}
        >
          {error ?? helperText}
        </MersalText>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    marginBottom: spacing.sm,
  },
  inputBox: {
    minHeight: sizes.buttonHeight,
    backgroundColor: colors.background.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    color: colors.text.primary,
    ...typography.body,
    textAlign: 'right',
    paddingVertical: spacing.md,
  },
  helper: {
    marginTop: spacing.xs,
  },
});
