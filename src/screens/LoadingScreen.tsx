import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { ColoredTitle } from '../components/ui/ColoredTitle';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { colors, spacing } from '../theme';
import { useAuth } from '../hooks/useAuth';
import { useAuthGuard } from '../hooks/useAuthGuard';
import { useFirestoreSync } from '../hooks/useFirestoreSync';
import type { RootScreenProps } from '../navigation/types';

const kidsIllustration = require('../../assets/images/kids_illustration.png');

export const LoadingScreen: React.FC<RootScreenProps<'Loading'>> = ({
  navigation,
}) => {
  useAuth();
  useAuthGuard(navigation);
  useFirestoreSync();

  return (
    <View style={styles.container} accessibilityLabel="Loading screen">
      <View style={styles.titleRow}>
        <ColoredTitle text="BRIGHT SPROUTS" />
        <Image
          source={kidsIllustration}
          style={styles.kidsImage}
          contentFit="contain"
        />
      </View>
      <View style={styles.spinnerContainer}>
        <LoadingSpinner size="lg" color={colors.primary} />
      </View>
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  kidsImage: {
    width: 125,
    height: 120,
    marginLeft: spacing.sm,
  },
  spinnerContainer: {
    marginTop: spacing.xl,
  },
});
