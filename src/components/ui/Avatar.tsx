import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { colors, borderRadius, typography } from '../../theme';

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

interface AvatarProps {
  source?: string;
  name?: string;
  size?: AvatarSize;
  style?: ViewStyle;
  accessibilityLabel?: string;
  testID?: string;
}

const sizeMap: Record<AvatarSize, number> = {
  sm: 32,
  md: 48,
  lg: 64,
  xl: 96,
};

const fontSizeMap: Record<AvatarSize, number> = {
  sm: 12,
  md: 16,
  lg: 24,
  xl: 36,
};

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

const getColorForName = (name: string): string => {
  const colorOptions = [
    colors.primary,
    colors.secondary,
    colors.accent,
    colors.tertiary,
    colors.primaryDark,
    colors.accentDark,
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colorOptions[Math.abs(hash) % colorOptions.length];
};

export const Avatar: React.FC<AvatarProps> = ({
  source,
  name,
  size = 'md',
  style,
  accessibilityLabel,
  testID,
}) => {
  const dimension = sizeMap[size];
  const fontSize = fontSizeMap[size];
  const initials = name ? getInitials(name) : '';
  const bgColor = name ? getColorForName(name) : colors.textLight;

  const containerStyle: ViewStyle = {
    width: dimension,
    height: dimension,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  };

  if (source) {
    return (
      <View style={[containerStyle, style]} testID={testID}>
        <Image
          source={{ uri: source }}
          style={{ width: dimension, height: dimension }}
          contentFit="cover"
          accessibilityLabel={accessibilityLabel || name || 'Avatar'}
        />
      </View>
    );
  }

  return (
    <View
      style={[
        containerStyle,
        styles.fallback,
        { backgroundColor: bgColor },
        style,
      ]}
      accessibilityLabel={accessibilityLabel || name || 'Avatar'}
      accessibilityRole="image"
      testID={testID}
    >
      <Text style={[styles.initials, { fontSize }]}>
        {initials}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    ...typography.bodyBold,
    color: colors.textOnPrimary,
  },
});
