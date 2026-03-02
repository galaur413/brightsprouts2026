import React from 'react';
import { Image } from 'expo-image';
import { ImageStyle } from 'react-native';

const logoSource = require('../../../assets/images/logo.webp');

// Logo is 1536x1024 (3:2 ratio)
const ASPECT_RATIO = 1536 / 1024;

interface BrandLogoProps {
  height?: number;
  style?: ImageStyle;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  height = 120,
  style,
}) => {
  const width = height * ASPECT_RATIO;

  return (
    <Image
      source={logoSource}
      style={[{ width, height }, style]}
      contentFit="contain"
      accessibilityLabel="Bright Sprouts"
    />
  );
};
