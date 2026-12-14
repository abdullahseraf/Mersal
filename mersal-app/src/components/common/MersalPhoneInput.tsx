import React, { useState } from 'react';
import { View, TextInput, TextInputProps, StyleSheet, ViewStyle } from 'react-native';
import { APP_CONFIG } from '../../constants/app';
import { colors, radius, sizes, spacing, typography } from '../../theme';
import { MersalText } from './MersalText';

export interface MersalPhoneInputProps extends Omit<TextInputProps, 'keyboardType'> {
  label?: string;
  error?: string;
  helperText?: string;
  containerStyle?: ViewStyle;
}

export const MersalPhoneInput: React.FC<MersalPhoneInputProps> = ({
  label = 'رقم الجوال',
  error,
  helperText,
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
        <View style={styles.codeBadge}>
          <MersalText variant="bodyMedium" color={colors.text.primary}>
            {APP_CONFIG.countryCode}
          </MersalText>
        </View>
        <View style={styles.divider} />
        <TextInput
          keyboardType="phone-pad"
          placeholder="944 123 456"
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
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  codeBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.background.base,
  },
  divider: {
    width: 1,
    height: 22,
    backgroundColor: colors.border.subtle,
  },
  input: {
    flex: 1,
    color: colors.text.primary,
    ...typography.body,
    textAlign: 'right',
    writingDirection: 'ltr',
    paddingVertical: spacing.md,
  },
  helper: {
    marginTop: spacing.xs,
  },
});
