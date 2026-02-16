import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Audio } from 'expo-av';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Typography } from '../components/ui/Typography';
import { Icon } from '../components/ui/Icon';
import { GameGrid } from '../components/game/GameGrid';
import { CelebrationOverlay } from '../components/game/CelebrationOverlay';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { fontFamilies } from '../theme/typography';
import { useGameStore } from '../stores/gameStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { audioPlayer, ttsService } from '../services/media';
import { TILE_IMAGES } from '../assets/tileImages';
import type { MainScreenProps } from '../navigation/types';

const kidsIllustration = require('../../assets/images/kids_illustration.png');

const LETTER_COLORS: Record<string, string[]> = {
  BRIGHT: ['#F4B8C1', '#F9E07F', '#A8D4E6', '#A8D8B9', '#C5B8D9', '#8ECFC0'],
  SPROUTS: [
    '#8ECFC0',
    '#A8D4E6',
    '#9DD5ED',
    '#F9E07F',
    '#A8D8B9',
    '#F5CDA7',
    '#A8D8B9',
  ],
};

const ColoredTitle: React.FC<{ text: string }> = ({ text }) => {
  const words = text.split(' ');
  return (
    <View>
      {words.map((word, wordIdx) => {
        const wordColors = LETTER_COLORS[word] || [];
        return (
          <View key={wordIdx} style={styles.titleWordRow}>
            {word.split('').map((char, charIdx) => (
              <Text
                key={charIdx}
                style={[
                  styles.titleChar,
                  { color: wordColors[charIdx] || '#C5B8D9' },
                ]}
              >
                {char}
              </Text>
            ))}
          </View>
        );
      })}
    </View>
  );
};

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

export const GamePlayScreen: React.FC<MainScreenProps<'GamePlay'>> = ({
  navigation,
  route,
}) => {
  const { gameId, packType } = route.params;
  const selectedLanguage = useUserProfileStore((s) => s.selectedLanguage);
  const bundledPacks = useGameStore((s) => s.bundledPacks);
  const getGame = useGameStore((s) => s.getGame);

  const [shuffledTiles, setShuffledTiles] = useState<ShuffledTile[]>([]);
  const [targetOrder, setTargetOrder] = useState<number[]>([]);
  const [currentTargetIdx, setCurrentTargetIdx] = useState(0);
  const [completedIndices, setCompletedIndices] = useState<number[]>([]);
  const [incorrectIndex, setIncorrectIndex] = useState<number | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [gameName, setGameName] = useState('');
  const mountedRef = useRef(true);

  // Build tile data from game/pack
  const buildTiles = useCallback((): ShuffledTile[] => {
    if (packType === 'bundled') {
      const pack = bundledPacks.find((p) => p.id === gameId);
      if (!pack) return [];
      setGameName(pack.name);
      return pack.tiles.map((t, index) => {
        const enLabel = t.labels.en;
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
              await audioPlayer.playSound(gameTile.audioUrl);
              return;
            } catch {
              // Fall through to TTS
            }
          }
        }
      }

      // TTS with bundled audio check for bundled packs
      ttsService.speak(
        tile.enLabel,
        selectedLanguage,
        packType === 'bundled' ? gameId : undefined,
      );
    },
    [shuffledTiles, packType, gameId, getGame, selectedLanguage],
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

  const handlePlayAgain = useCallback(() => {
    ttsService.stop();
    audioPlayer.cleanup();
    initializeGame();
  }, [initializeGame]);

  const handleGoHome = useCallback(() => {
    ttsService.stop();
    audioPlayer.cleanup();
    navigation.navigate('MainScreen');
  }, [navigation]);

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
            <ColoredTitle text="BRIGHT SPROUTS" />
            <Image source={kidsIllustration} style={styles.kidsImage} contentFit="contain" />
          </View>
          <Text style={styles.subtitle}>{'THE LANGUAGE LEARNING\nGAME YOU CREATE'}</Text>
        </View>

        {currentTarget && !showCelebration && packType === 'bundled' && (
          <View style={styles.promptContainer}>
            <Typography
              variant="h2"
              color={colors.primary}
              align="center"
              style={styles.promptText}
            >
              {currentTarget.label}
            </Typography>
          </View>
        )}

        <View style={styles.gridContainer}>
          <GameGrid
            tiles={shuffledTiles}
            onTilePress={handleTilePress}
            completedIndices={completedIndices}
            incorrectIndex={incorrectIndex}
            disabled={isProcessing || showCelebration}
            tileCount={tileCount || undefined}
          />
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
    paddingTop: 10,
    paddingBottom: spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleWordRow: {
    flexDirection: 'row',
  },
  titleChar: {
    fontFamily: fontFamilies.title,
    fontSize: 52,
    lineHeight: 60,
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
  promptContainer: {
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  promptText: {
    marginBottom: spacing.xs,
  },
  gridContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    position: 'absolute',
    bottom: 30,
    left: spacing.lg,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
