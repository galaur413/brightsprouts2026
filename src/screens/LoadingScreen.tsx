import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { colors } from '../theme';
import { useAuthGuard } from '../hooks/useAuthGuard';
import type { RootScreenProps } from '../navigation/types';

const splashImage = require('../../assets/images/splash-icon.png');

export const LoadingScreen: React.FC<RootScreenProps<'Loading'>> = ({
  navigation,
}) => {
  useAuthGuard(navigation);

  return (
    <View style={styles.container} accessibilityLabel="Loading screen">
      <Image
        source={splashImage}
        style={styles.splash}
        contentFit="contain"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  splash: {
    flex: 1,
    width: '100%',
  },
});
