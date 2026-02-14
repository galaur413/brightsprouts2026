import React, { useCallback, useMemo } from 'react';
import { StyleSheet, Pressable, View } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { PhysicsCanvas } from '../components/main-screen/PhysicsCanvas';
import { Icon } from '../components/ui/Icon';
import { colors, spacing, touchTargets, borderRadius } from '../theme';
import { useUserProfileStore } from '../stores/userProfileStore';
import { useGameStore } from '../stores/gameStore';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type {
  RootStackParamList,
  MainStackParamList,
} from '../navigation/types';
import type { BallConfig } from '../engine/types';

type MainScreenProps = CompositeScreenProps<
  NativeStackScreenProps<MainStackParamList, 'MainScreen'>,
  NativeStackScreenProps<RootStackParamList>
>;

export const MainScreen: React.FC<MainScreenProps> = ({ navigation }) => {
  const subscriptionStatus = useUserProfileStore(
    (state) => state.subscriptionStatus,
  );
  const bundledPacks = useGameStore((s) => s.bundledPacks);
  const customGames = useGameStore((s) => s.customGames);

  const handleBallTap = useCallback(
    (ball: BallConfig) => {
      if (ball.isPremium && subscriptionStatus === 'free') {
        navigation.navigate('StartTrial', { feature: ball.label });
        return;
      }
      navigation.navigate('GamePlay', {
        gameId: ball.gameId,
        packType: ball.packType,
      });
    },
    [navigation, subscriptionStatus],
  );

  const handleCreateGame = useCallback(() => {
    navigation.navigate('AgeVerification', { destination: 'CreateGame' });
  }, [navigation]);

  const handleSettings = useCallback(() => {
    navigation.navigate('AgeVerification', { destination: 'ParentControls' });
  }, [navigation]);

  const balls = useMemo((): BallConfig[] => {
    // Bundled pack balls
    const packBalls: BallConfig[] = bundledPacks.map((pack, index) => ({
      id: pack.id,
      label: pack.name,
      radius: 36 + (index % 3) * 2,
      color: colors.ballColors[index % colors.ballColors.length],
      gameId: pack.id,
      packType: 'bundled' as const,
      isPremium: pack.isPremium,
    }));

    // Custom game balls
    const customBalls: BallConfig[] = customGames
      .filter((game) => game.isComplete)
      .map((game, index) => ({
        id: `custom-${game.id}`,
        label: game.name,
        radius: 38,
        color:
          colors.ballColors[
            (bundledPacks.length + index) % colors.ballColors.length
          ],
        imageUrl: game.coverImageUrl || undefined,
        gameId: game.id,
        packType: 'custom' as const,
        isPremium: false,
      }));

    return [...packBalls, ...customBalls];
  }, [bundledPacks, customGames]);

  return (
    <ScreenContainer testID="main-screen" edges={['left', 'right']}>
      <View style={styles.canvasContainer}>
        <PhysicsCanvas balls={balls} onBallTap={handleBallTap} />
      </View>

      <Pressable
        onPress={handleCreateGame}
        style={styles.addButton}
        accessibilityLabel="Create new game"
        accessibilityRole="button"
      >
        <Icon name="plus" size={28} color={colors.textOnPrimary} />
      </Pressable>

      <Pressable
        onPress={handleSettings}
        style={styles.settingsButton}
        accessibilityLabel="Open settings"
        accessibilityRole="button"
      >
        <Icon name="gear" size={28} color={colors.textOnPrimary} />
      </Pressable>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  canvasContainer: {
    flex: 1,
  },
  addButton: {
    position: 'absolute',
    top: 60,
    left: spacing.lg,
    width: touchTargets.large,
    height: touchTargets.large,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  settingsButton: {
    position: 'absolute',
    top: 60,
    right: spacing.lg,
    width: touchTargets.large,
    height: touchTargets.large,
    borderRadius: borderRadius.full,
    backgroundColor: colors.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
});
