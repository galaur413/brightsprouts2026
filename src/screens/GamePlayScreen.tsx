import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Audio } from 'expo-av';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Typography } from '../components/ui/Typography';
import { Icon } from '../components/ui/Icon';
import { GameGrid } from '../components/game/GameGrid';
import { CelebrationOverlay } from '../components/game/CelebrationOverlay';
import { VolumeWarningBanner } from '../components/game/VolumeWarningBanner';
import * as Haptics from 'expo-haptics';
import { BrandLogo } from '../components/ui/BrandLogo';
import { colors, spacing } from '../theme';
import { ralewayStyle } from '../theme/typography';
import { tabletScale } from '../utils/scaling';
import { useGameStore } from '../stores/gameStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { audioPlayer, ttsService } from '../services/media';
import { TILE_IMAGES } from '../assets/tileImages';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { MainStackParamList, RootStackParamList } from '../navigation/types';

const GAMES_BEFORE_REVIEW_PROMPT = 3;

type GamePlayScreenProps = CompositeScreenProps<
  NativeStackScreenProps<MainStackParamList, 'GamePlay'>,
  NativeStackScreenProps<RootStackParamList>
>;

const kidsIllustration = require('../../assets/images/kids_illustration.png');


interface ShuffledTile {
  imageUri?: string | number;
  label: string;
  enLabel: string;
  originalIndex: number;
}

const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

export const GamePlayScreen: React.FC<GamePlayScreenProps> = ({
  navigation,
  route,
}) => {
  const { gameId, packType } = route.params;
  const selectedLanguage = useUserProfileStore((s) => s.selectedLanguage);
  const audioCuesEnabled = useUserProfileStore((s) => s.audioCuesEnabled);
  const hasPromptedForReview = useUserProfileStore((s) => s.hasPromptedForReview);
  const incrementGamesPlayed = useUserProfileStore((s) => s.incrementGamesPlayed);
  const bundledPacks = useGameStore((s) => s.bundledPacks);
  const getGame = useGameStore((s) => s.getGame);

  const shouldPromptRef = useRef(false);

  const [shuffledTiles, setShuffledTiles] = useState<ShuffledTile[]>([]);
  const [targetOrder, setTargetOrder] = useState<number[]>([]);
  const [currentTargetIdx, setCurrentTargetIdx] = useState(0);
  const [completedIndices, setCompletedIndices] = useState<number[]>([]);
  const [incorrectIndex, setIncorrectIndex] = useState<number | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [volumeLow, setVolumeLow] = useState(false);
  const [gameName, setGameName] = useState('');
  const mountedRef = useRef(true);

  // Build tile data from game/pack
  const buildTiles = useCallback((): ShuffledTile[] => {
    if (packType === 'bundled') {
      const pack = bundledPacks.find((p) => p.id === gameId);
      if (!pack) return [];
      setGameName(pack.name);
      return pack.tiles.map((t, index) => {
        const enLabel = t.labels.en || '';
        const bundledImage = TILE_IMAGES[pack.id]?.[enLabel];
        return {
          imageUri: bundledImage || t.imageUrl || undefined,
          label: t.labels[selectedLanguage] || enLabel,
          enLabel,
          originalIndex: index,
        };
      });
    } else {
      const game = getGame(gameId);
      if (!game) return [];
      setGameName(game.name);
      return game.tiles.map((t) => ({
        imageUri: t.imageUrl || undefined,
        label: t.label,
        enLabel: t.label,
        originalIndex: t.index,
      }));
    }
  }, [packType, gameId, bundledPacks, getGame, selectedLanguage]);

  // Initialize game
  const initializeGame = useCallback(() => {
    const tiles = buildTiles();
    if (tiles.length === 0) return;

    const shuffled = shuffleArray(tiles);
    setShuffledTiles(shuffled);

    // Create random order of targets (indices into shuffled array)
    const order = shuffleArray(
      Array.from({ length: shuffled.length }, (_, i) => i),
    );
    setTargetOrder(order);
    setCurrentTargetIdx(0);
    setCompletedIndices([]);
    setIncorrectIndex(null);
    setShowCelebration(false);
    setIsProcessing(false);
  }, [buildTiles]);

  useEffect(() => {
    mountedRef.current = true;
    // Reset audio mode to playback (recording screen may have left it in record mode)
    Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      staysActiveInBackground: false,
      playThroughEarpieceAndroid: false,
    }).catch(() => {});
    initializeGame();
    return () => {
      mountedRef.current = false;
      ttsService.stop();
      audioPlayer.cleanup();
    };
  }, [initializeGame]);

  // Play audio prompt for current target
  const playPrompt = useCallback(
    async (targetDisplayIndex: number) => {
      if (!mountedRef.current) return;
      const tile = shuffledTiles[targetDisplayIndex];
      if (!tile) return;

      // Priority: custom audio recording -> TTS fallback
      if (packType === 'custom') {
        // For custom games, check if there is a recorded audio
        const customGame = getGame(gameId);
        if (customGame) {
          const gameTile = customGame.tiles.find(
            (t) => t.index === tile.originalIndex,
          );
          if (gameTile?.audioUrl) {
            try {
              // Custom recordings always play (parent intentionally recorded them)
              await audioPlayer.playSound(gameTile.audioUrl);
              return;
            } catch (err) {
              console.warn('[GamePlay] Audio playback failed, falling back to TTS:', gameTile.audioUrl, err);
            }
          }
        }
      }

      // Skip system TTS/bundled audio when audio cues are disabled
      if (!audioCuesEnabled) return;

      // TTS with bundled audio check for bundled packs
      ttsService.speak(
        tile.enLabel,
        selectedLanguage,
        packType === 'bundled' ? gameId : undefined,
        packType === 'custom',
      );
    },
    [shuffledTiles, packType, gameId, getGame, selectedLanguage, audioCuesEnabled],
  );

  // Play prompt when target changes
  useEffect(() => {
    if (
      shuffledTiles.length > 0 &&
      targetOrder.length > 0 &&
      currentTargetIdx < targetOrder.length &&
      !showCelebration
    ) {
      const timer = setTimeout(() => {
        playPrompt(targetOrder[currentTargetIdx]);
      }, 500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [
    currentTargetIdx,
    targetOrder,
    shuffledTiles,
    showCelebration,
    playPrompt,
  ]);

  const handleTilePress = useCallback(
    (displayIndex: number) => {
      if (
        isProcessing ||
        showCelebration ||
        targetOrder.length === 0 ||
        currentTargetIdx >= targetOrder.length
      ) {
        return;
      }

      // Ignore taps on already-completed tiles
      if (completedIndices.includes(displayIndex)) {
        return;
      }

      const targetDisplayIndex = targetOrder[currentTargetIdx];

      if (displayIndex === targetDisplayIndex) {
        // Correct
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setIsProcessing(true);
        setCompletedIndices((prev) => [...prev, displayIndex]);

        setTimeout(() => {
          if (!mountedRef.current) return;

          const nextIdx = currentTargetIdx + 1;
          if (nextIdx >= targetOrder.length) {
            // Game complete
            const playedCount = incrementGamesPlayed();
            if (
              !hasPromptedForReview &&
              playedCount >= GAMES_BEFORE_REVIEW_PROMPT
            ) {
              shouldPromptRef.current = true;
            }
            setShowCelebration(true);
          } else {
            setCurrentTargetIdx(nextIdx);
          }
          setIsProcessing(false);
        }, 500);
      } else {
        // Incorrect
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        setIsProcessing(true);
        setIncorrectIndex(displayIndex);

        setTimeout(() => {
          if (!mountedRef.current) return;
          setIncorrectIndex(null);
          setIsProcessing(false);

          // Replay the prompt
          playPrompt(targetDisplayIndex);
        }, 600);
      }
    },
    [
      isProcessing,
      showCelebration,
      targetOrder,
      currentTargetIdx,
      completedIndices,
      playPrompt,
    ],
  );

  const maybeShowRatingPrompt = useCallback(() => {
    if (!shouldPromptRef.current) return;
    shouldPromptRef.current = false;
    // Defer so the destination screen mounts first; the rating modal
    // then presents on top of MainScreen rather than the celebration.
    setTimeout(() => {
      navigation.navigate('RatingPrompt');
    }, 300);
  }, [navigation]);

  const handlePlayAgain = useCallback(() => {
    ttsService.stop();
    audioPlayer.cleanup();
    initializeGame();
    // If a prompt was queued from this completion, hold it for the next exit
    // so the user who chose to keep playing isn't interrupted.
  }, [initializeGame]);

  const handleGoHome = useCallback(() => {
    ttsService.stop();
    audioPlayer.cleanup();
    navigation.navigate('MainScreen');
    maybeShowRatingPrompt();
  }, [navigation, maybeShowRatingPrompt]);

  const tileCount = shuffledTiles.length as 4 | 6 | 9;

  const currentTarget =
    targetOrder.length > 0 && currentTargetIdx < targetOrder.length
      ? shuffledTiles[targetOrder[currentTargetIdx]]
      : null;

  const handleBack = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    ttsService.stop();
    audioPlayer.cleanup();
    navigation.goBack();
  }, [navigation]);

  return (
    <ScreenContainer testID="game-play-screen" edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.content}>
        {/* BrightSprouts branded header */}
        <View style={styles.titleSection}>
          <View style={styles.titleRow}>
            <BrandLogo height={tabletScale(140)} />
            <Image source={kidsIllustration} style={styles.kidsImage} contentFit="contain" />
          </View>
          <Text style={styles.subtitle}>THE LEARNING GAME YOU CREATE</Text>
        </View>

        {/* Vertically center hint + grid in remaining space below header */}
        <View style={styles.gameArea}>
          <View style={styles.promptContainer}>
            {currentTarget && !showCelebration && (packType === 'bundled' || currentTarget.label?.trim()) && (
              <Typography
                variant="h1"
                color={colors.primary}
                align="center"
              >
                {currentTarget.label}
              </Typography>
            )}
          </View>

          <View style={styles.gridContainer} pointerEvents={audioCuesEnabled && volumeLow ? 'none' : 'auto'}>
            <GameGrid
              tiles={shuffledTiles}
              onTilePress={handleTilePress}
              completedIndices={completedIndices}
              incorrectIndex={incorrectIndex}
              disabled={isProcessing || showCelebration || (audioCuesEnabled && volumeLow)}
              tileCount={tileCount || undefined}
            />
          </View>

          {audioCuesEnabled && (
            <VolumeWarningBanner
              onDismiss={() => {
                if (targetOrder.length > 0 && currentTargetIdx < targetOrder.length) {
                  playPrompt(targetOrder[currentTargetIdx]);
                }
              }}
              onVisibilityChange={setVolumeLow}
            />
          )}
        </View>
      </View>

      {/* Back button - bottom left */}
      <Pressable
        onPress={handleBack}
        style={styles.backButton}
        accessibilityLabel="Go back"
        accessibilityRole="button"
      >
        <Icon name="back" size={28} color="#8ECFC0" />
      </Pressable>

      <CelebrationOverlay
        visible={showCelebration}
        onPlayAgain={handlePlayAgain}
        onGoHome={handleGoHome}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  titleSection: {
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  gameArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: '20%',
  },
  promptContainer: {
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    position: 'absolute',
    bottom: 30,
    left: spacing.lg,
    width: tabletScale(44),
    height: tabletScale(44),
    alignItems: 'center',
    justifyContent: 'center',
  },
});
