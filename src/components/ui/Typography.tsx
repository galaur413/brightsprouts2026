import React from 'react';
import { Text, TextStyle, StyleSheet } from 'react-native';
import { typography, colors } from '../../theme';
import type { TypographyVariant } from '../../theme';

interface TypographyProps {
  children: React.ReactNode;
  variant?: TypographyVariant;
  color?: string;
  align?: TextStyle['textAlign'];
  style?: TextStyle;
  numberOfLines?: number;
  accessibilityLabel?: string;
  testID?: string;
}

export const Typography: React.FC<TypographyProps> = ({
  children,
  variant = 'body',
  color = colors.textPrimary,
  align,
  style,
  numberOfLines,
  accessibilityLabel,
  testID,
}) => {
  const variantStyle = typography[variant] || typography.body;

  return (
    <Text
      style={[
        styles.base,
        variantStyle,
        { color },
        align ? { textAlign: align } : undefined,
        style,
      ]}
      numberOfLines={numberOfLines}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="text"
      testID={testID}
    >
      {children}
    </Text>
  );
};

const styles = StyleSheet.create({
  base: {
    fontFamily: 'Raleway',
    color: colors.textPrimary,
  },
});
