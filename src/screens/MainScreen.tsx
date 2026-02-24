import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Pressable, View, Text } from 'react-native';
import { Image } from 'expo-image';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { PhysicsCanvas } from '../components/main-screen/PhysicsCanvas';
import { Icon } from '../components/ui/Icon';
import { ColoredTitle } from '../components/ui/ColoredTitle';
import { colors, spacing, borderRadius } from '../theme';
import { fontFamilies } from '../theme/typography';
import * as Haptics from 'expo-haptics';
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

const kidsIllustration = require('../../assets/images/kids_illustration.png');

const PACK_ICON_MAP: Record<string, number> = {
  'insects': require('../../assets/game-packs/icons/lady_bug_icon.png'),
  'jungle-animals': require('../../assets/game-packs/icons/monkey_icon.png'),
  'vegetables': require('../../assets/game-packs/icons/broccoli_icon.png'),
  'nature': require('../../assets/game-packs/icons/mountain_icon.png'),
  'fruits': require('../../assets/game-packs/icons/banana_icon.png'),
  'sea-animals': require('../../assets/game-packs/icons/fish_icon3.png'),
  'farm-animals': require('../../assets/game-packs/icons/pig_icon.png'),
  'vehicles': require('../../assets/game-packs/icons/car_icon.png'),
};


export const MainScreen: React.FC<MainScreenProps> = ({ navigation }) => {
  const subscriptionStatus = useUserProfileStore(
    (state) => state.subscriptionStatus,
  );
  const bundledPacks = useGameStore((s) => s.bundledPacks);
  const customGames = useGameStore((s) => s.customGames);

  const handleCreateGame = useCallback(() => {
    navigation.navigate('AgeVerification', { destination: 'CreateGame' });
  }, [navigation]);

  const handleBallTap = useCallback(
    (ball: BallConfig) => {
      if (ball.isCreateBall) {
        handleCreateGame();
        return;
      }
      if (ball.isPremium && subscriptionStatus === 'free') {
        navigation.navigate('StartTrial', { feature: ball.label });
        return;
      }
      navigation.navigate('GamePlay', {
        gameId: ball.gameId,
        packType: ball.packType,
      });
    },
    [navigation, subscriptionStatus, handleCreateGame],
  );

  const handleSettings = useCallback(() => {
    navigation.navigate('AgeVerification', { destination: 'ParentControls' });
  }, [navigation]);

  const balls = useMemo((): BallConfig[] => {
    const packBalls: BallConfig[] = bundledPacks.map((pack, index) => ({
      id: pack.id,
      label: pack.name,
      radius: 44,
      color: colors.ballColors[index % colors.ballColors.length],
      iconImage: PACK_ICON_MAP[pack.id],
      gameId: pack.id,
      packType: 'bundled' as const,
      isPremium: pack.isPremium,
    }));

    const customBalls: BallConfig[] = customGames
      .filter((game) => game.isComplete)
      .map((game, index) => ({
        id: `custom-${game.id}`,
        label: game.name,
        radius: 44,
        color:
          colors.ballColors[
            (bundledPacks.length + index) % colors.ballColors.length
          ],
        imageUrl: game.tiles?.[0]?.imageThumbnailUrl || game.coverImageUrl || undefined,
        gameId: game.id,
        packType: 'custom' as const,
        isPremium: false,
      }));

    const hasCustomGames = customGames.filter((g) => g.isComplete).length > 0;
    const allBalls = [...packBalls, ...customBalls];

    if (!hasCustomGames) {
      allBalls.unshift({
        id: 'create-game',
        label: 'Create Your Game',
        radius: 44,
        color: '#FBE685',
        gameId: '',
        packType: 'custom' as const,
        isPremium: false,
        isCreateBall: true,
      });
    }

    return allBalls;
  }, [bundledPacks, customGames]);

  // --- Tooltip state ---
  const [showTooltip, setShowTooltip] = useState(false);
  const tooltipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    const hasCustomGames = customGames.filter((g) => g.isComplete).length > 0;
    if (hasCustomGames) return;

    AsyncStorage.getItem('hasSeenCreateTooltip').then((val) => {
      if (!cancelled && val == null) {
        setShowTooltip(true);
        tooltipTimer.current = setTimeout(() => {
          if (!cancelled) {
            setShowTooltip(false);
            AsyncStorage.setItem('hasSeenCreateTooltip', '1');
          }
        }, 5000);
      }
    });

    return () => {
      cancelled = true;
      if (tooltipTimer.current) clearTimeout(tooltipTimer.current);
    };
  }, []); // mount-only

  const dismissTooltip = useCallback(() => {
    setShowTooltip(false);
    if (tooltipTimer.current) clearTimeout(tooltipTimer.current);
    AsyncStorage.setItem('hasSeenCreateTooltip', '1');
  }, []);

  return (
    <ScreenContainer testID="main-screen" edges={['top', 'bottom', 'left', 'right']}>
      {/* Settings corner - top left */}
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          handleSettings();
        }}
        style={styles.settingsCorner}
        accessibilityLabel="Open settings"
        accessibilityRole="button"
      >
        <Icon name="gear" size={38} color="#7A6F5A" />
      </Pressable>

      {/* Add corner - top right */}
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          handleCreateGame();
        }}
        style={styles.addCorner}
        accessibilityLabel="Create new game"
        accessibilityRole="button"
      >
        <Icon name="plus" size={40} color="#7A6F5A" />
      </Pressable>

      {/* First-launch tooltip */}
      {showTooltip && (
        <Pressable style={styles.tooltipOverlay} onPress={dismissTooltip}>
          <View style={styles.tooltipCard}>
            {/* Triangle pointer toward "+" corner */}
            <View style={styles.tooltipArrow} />
            <Text style={styles.tooltipText}>
              Tap here to create your own game!
            </Text>
          </View>
        </Pressable>
      )}

      {/* Title section - pushed below corner buttons */}
      <View style={styles.titleSection}>
        <View style={styles.titleRow}>
          <ColoredTitle text="BRIGHT SPROUTS" />
          <Image
            source={kidsIllustration}
            style={styles.kidsImage}
            contentFit="contain"
          />
        </View>
        <Text style={styles.subtitle}>
          THE LEARNING GAME YOU CREATE
        </Text>
      </View>

      {/* Physics canvas */}
      <View style={styles.canvasContainer}>
        <PhysicsCanvas balls={balls} onBallTap={handleBallTap} />
      </View>
    </ScreenContainer>
  );
};

const CORNER_SIZE = 80;

const styles = StyleSheet.create({
  titleSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: 120,
    paddingBottom: spacing.sm,
    alignItems: 'center',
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
  subtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 18,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
    letterSpacing: 1,
  },
  canvasContainer: {
    flex: 1,
  },
  settingsCorner: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderBottomRightRadius: CORNER_SIZE,
    backgroundColor: '#E4ECE7',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    paddingTop: 10,
    paddingLeft: 6,
    zIndex: 10,
  },
  addCorner: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderBottomLeftRadius: CORNER_SIZE,
    backgroundColor: '#FBE685',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    paddingTop: 10,
    paddingRight: 6,
    zIndex: 10,
  },
  tooltipOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
  tooltipCard: {
    position: 'absolute',
    top: CORNER_SIZE + 4,
    right: 12,
    backgroundColor: '#FFFDF5',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  tooltipArrow: {
    position: 'absolute',
    top: -8,
    right: 20,
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#FFFDF5',
  },
  tooltipText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: '#5A5040',
  },
});
