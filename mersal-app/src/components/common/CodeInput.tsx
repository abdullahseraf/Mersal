import React, { useRef } from 'react';
import { View, TextInput, Pressable, StyleSheet, Platform } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalText } from './MersalText';

export interface CodeInputProps {
  value: string;
  onChangeText: (code: string) => void;
  length?: 4 | 6;
  error?: string;
}

export const CodeInput: React.FC<CodeInputProps> = ({
  value,
  onChangeText,
  length = 6,
  error,
}) => {
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const digits = value.slice(0, length).split('');

  return (
    <View style={styles.wrapper} {...(Platform.OS === 'web' ? ({ dir: 'ltr' } as object) : {})}>
      <Pressable onPress={() => inputRef.current?.focus()} style={styles.row}>
        {Array.from({ length }).map((_, idx) => {
          const char = digits[idx] ?? '';
          const isActive = idx === digits.length;
          return (
            <View
              key={idx}
              style={[
                styles.cell,
                char ? styles.cellFilled : null,
                isActive && !error ? styles.cellActive : null,
                error ? styles.cellError : null,
              ]}
            >
              <MersalText variant="h2" align="center" style={styles.digit}>
                {char}
              </MersalText>
            </View>
          );
        })}
      </Pressable>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) => onChangeText(text.replace(/\D/g, '').slice(0, length))}
        keyboardType="number-pad"
        maxLength={length}
        style={styles.hiddenInput}
      />
      {error && (
        <MersalText variant="caption" color={colors.status.error} align="center" style={styles.error}>
          {error}
        </MersalText>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    ...Platform.select({ web: {}, default: { direction: 'ltr' as const } }),
    justifyContent: 'center',
    gap: spacing.sm,
  },
  digit: {
    writingDirection: 'ltr',
  },
  cell: {
    flex: 1,
    maxWidth: 52,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.background.surface,
    borderWidth: 1.5,
    borderColor: colors.border.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellFilled: {
    borderColor: colors.action.primary,
    backgroundColor: colors.background.base,
  },
  cellActive: {
    borderColor: colors.action.primary,
  },
  cellError: {
    borderColor: colors.status.error,
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
  error: {
    marginTop: spacing.sm,
  },
});
