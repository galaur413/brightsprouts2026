import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Typography } from '../components/ui/Typography';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { colors, spacing } from '../theme';
import { useAuth } from '../hooks/useAuth';
import { useAuthGuard } from '../hooks/useAuthGuard';
import { useFirestoreSync } from '../hooks/useFirestoreSync';
import type { RootScreenProps } from '../navigation/types';

export const LoadingScreen: React.FC<RootScreenProps<'Loading'>> = ({
  navigation,
}) => {
  useAuth();
  useAuthGuard(navigation);
  useFirestoreSync();

  return (
    <View
      style={styles.container}
      accessibilityLabel="Loading screen"
    >
      <Typography variant="hero" color={colors.primary} align="center">
        BrightSprouts
      </Typography>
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
  spinnerContainer: {
    marginTop: spacing.xl,
  },
});
