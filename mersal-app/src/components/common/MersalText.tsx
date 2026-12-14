import React from 'react';
import { Text, TextProps, StyleSheet } from 'react-native';
import { colors, typography, TypographyVariant } from '../../theme';

export interface MersalTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: string;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
}

export const MersalText: React.FC<MersalTextProps> = ({
  variant = 'body',
  color = colors.text.primary,
  align = 'left',
  style,
  children,
  ...rest
}) => {
  return (
    <Text
      style={[
        styles.base,
        typography[variant],
        { color, textAlign: align },
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
};

const styles = StyleSheet.create({
  base: {
    writingDirection: 'rtl',
  },
});
