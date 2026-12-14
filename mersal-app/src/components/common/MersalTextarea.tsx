import React, { useState } from 'react';
import { View, TextInput, TextInputProps, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, spacing, typography } from '../../theme';
import { MersalText } from './MersalText';

export interface MersalTextareaProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  minHeight?: number;
  containerStyle?: ViewStyle;
}

export const MersalTextarea: React.FC<MersalTextareaProps> = ({
  label,
  error,
  helperText,
  minHeight = 112,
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
      <TextInput
        multiline
        textAlignVertical="top"
        placeholderTextColor={colors.text.secondary}
        style={[styles.input, { minHeight, borderColor }, style]}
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
  input: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.text.primary,
    ...typography.body,
    textAlign: 'right',
    padding: spacing.lg,
  },
  helper: {
    marginTop: spacing.xs,
  },
});
