import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, Pressable, View, Text } from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { PhysicsCanvas } from '../components/main-screen/PhysicsCanvas';
import { Icon } from '../components/ui/Icon';
import { BrandLogo } from '../components/ui/BrandLogo';
import { colors, spacing, borderRadius } from '../theme';
import { ralewayStyle } from '../theme/typography';
import { tabletScale } from '../utils/scaling';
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

const SCALED_ICON_PACKS = new Set([
  'numbers-basic', 'numbers-full',
  'alphabet-basic', 'alphabet-a-i', 'alphabet-j-r', 'alphabet-s-z',
]);

const PACK_ICON_MAP: Record<string, number> = {
  'insects': require('../../assets/game-packs/icons/lady_bug_icon.png'),
  'jungle-animals': require('../../assets/game-packs/icons/monkey_icon.png'),
  'vegetables': require('../../assets/game-packs/icons/broccoli_icon.png'),
  'nature': require('../../assets/game-packs/icons/mountain_icon.png'),
  'fruits': require('../../assets/game-packs/icons/banana_icon.png'),
  'sea-animals': require('../../assets/game-packs/icons/fish_icon3.png'),
  'farm-animals': require('../../assets/game-packs/icons/pig_icon.png'),
  'vehicles': require('../../assets/game-packs/icons/car_icon.png'),
  'numbers-basic': require('../../assets/game-packs/icons/number_1_icon.png'),
  'numbers-full': require('../../assets/game-packs/icons/number_5_icon.png'),
  'alphabet-basic': require('../../assets/game-packs/icons/letter_a_icon.png'),
  'alphabet-a-i': require('../../assets/game-packs/icons/letter_e_icon.png'),
  'alphabet-j-r': require('../../assets/game-packs/icons/letter_m_icon.png'),
  'alphabet-s-z': require('../../assets/game-packs/icons/letter_s_icon.png'),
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
        navigation.navigate('AgeVerification', { destination: 'StartTrial', feature: ball.label });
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
      radius: tabletScale(44),
      color: colors.ballColors[index % colors.ballColors.length],
      iconImage: PACK_ICON_MAP[pack.id],
      iconScale: SCALED_ICON_PACKS.has(pack.id) ? 0.75 : undefined,
      gameId: pack.id,
      packType: 'bundled' as const,
      isPremium: pack.isPremium,
    }));

    const customBalls: BallConfig[] = customGames
      .filter((game) => game.isComplete)
      .map((game, index) => ({
        id: `custom-${game.id}`,
        label: game.name,
        radius: tabletScale(44),
        color:
          colors.ballColors[
            (bundledPacks.length + index) % colors.ballColors.length
          ],
        imageUrl: game.tiles?.[0]?.imageUrl || game.tiles?.[0]?.imageThumbnailUrl || game.coverImageUrl || undefined,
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
        radius: tabletScale(44),
        color: '#FBE685',
        gameId: '',
        packType: 'custom' as const,
        isPremium: false,
        isCreateBall: true,
      });
    }

    return allBalls;
  }, [bundledPacks, customGames]);

  // --- Tooltip: shows every time MainScreen gains focus while no custom games, 8s auto-dismiss ---
  const hasCompletedCustomGames = customGames.filter((g) => g.isComplete).length > 0;
  const [showTooltip, setShowTooltip] = useState(false);
  const tooltipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (hasCompletedCustomGames) {
        setShowTooltip(false);
        return;
      }

      setShowTooltip(true);
      tooltipTimer.current = setTimeout(() => {
        setShowTooltip(false);
      }, 8000);

      return () => {
        if (tooltipTimer.current) clearTimeout(tooltipTimer.current);
      };
    }, [hasCompletedCustomGames]),
  );

  const dismissTooltip = useCallback(() => {
    setShowTooltip(false);
    if (tooltipTimer.current) clearTimeout(tooltipTimer.current);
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
        <Icon name="gear" size={tabletScale(38)} color="#7A6F5A" />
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
        <Icon name="plus" size={tabletScale(40)} color="#7A6F5A" />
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
          <BrandLogo height={tabletScale(140)} />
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
        <PhysicsCanvas balls={balls} onBallTap={handleBallTap} subscriptionStatus={subscriptionStatus} />
      </View>
    </ScreenContainer>
  );
};

const CORNER_SIZE = tabletScale(80);

const styles = StyleSheet.create({
  titleSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: 55,
    paddingBottom: spacing.sm,
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kidsImage: {
    width: tabletScale(73),
    height: tabletScale(70),
    marginLeft: -12,
    marginTop: -5,
  },
  subtitle: {
    fontSize: tabletScale(13),
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: -20,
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
    paddingTop: tabletScale(10),
    paddingLeft: tabletScale(6),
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
    paddingTop: tabletScale(10),
    paddingRight: tabletScale(6),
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
    top: CORNER_SIZE - 10,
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
    fontSize: tabletScale(14),
    ...ralewayStyle('500'),
    color: '#5A5040',
  },
});
