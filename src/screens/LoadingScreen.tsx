import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { colors, spacing } from '../theme';
import { fontFamilies } from '../theme/typography';
import { useAuthGuard } from '../hooks/useAuthGuard';
import type { RootScreenProps } from '../navigation/types';

const kidsIllustration = require('../../assets/images/kids_illustration_loading.png');
const logo = require('../../assets/images/logo_loading.webp');

export const LoadingScreen: React.FC<RootScreenProps<'Loading'>> = ({
  navigation,
}) => {
  useAuthGuard(navigation);

  return (
    <View style={styles.container} accessibilityLabel="Loading screen">
      <Image
        source={kidsIllustration}
        style={styles.kidsImage}
        contentFit="contain"
      />
      <Image
        source={logo}
        style={styles.logo}
        contentFit="contain"
      />
      <Text style={styles.subtitle}>THE LEARNING GAME YOU CREATE</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  kidsImage: {
    width: 200,
    height: 213,
  },
  logo: {
    width: 300,
    height: 200,
    marginTop: spacing.sm,
  },
  subtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: '#8B7E5A',
    letterSpacing: 1.5,
    marginTop: spacing.xs,
  },
});
