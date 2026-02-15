import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Header } from '../components/layout/Header';
import { Typography } from '../components/ui/Typography';
import { GameGrid } from '../components/game/GameGrid';
import { CelebrationOverlay } from '../components/game/CelebrationOverlay';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { useGameStore } from '../stores/gameStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { audioPlayer, ttsService } from '../services/media';
import type { MainScreenProps } from '../navigation/types';

interface ShuffledTile {
  imageUri?: string;
  label: string;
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
  const [highlightedIndex, setHighlightedIndex] = useState<number | null>(null);
  const [highlightColor, setHighlightColor] = useState<'green' | 'red' | null>(
    null,
  );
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
      return pack.tiles.map((t, index) => ({
        imageUri: t.imageUrl || undefined,
        label: t.labels[selectedLanguage] || t.labels.en,
        originalIndex: index,
      }));
    } else {
      const game = getGame(gameId);
      if (!game) return [];
      setGameName(game.name);
      return game.tiles.map((t) => ({
        imageUri: t.imageUrl || undefined,
        label: t.label,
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
    setShowCelebration(false);
    setHighlightedIndex(null);
    setHighlightColor(null);
    setIsProcessing(false);
  }, [buildTiles]);

  useEffect(() => {
    mountedRef.current = true;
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

      // TTS fallback
      ttsService.speak(tile.label, selectedLanguage);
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

      const targetDisplayIndex = targetOrder[currentTargetIdx];

      if (displayIndex === targetDisplayIndex) {
        // Correct
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setIsProcessing(true);
        setHighlightedIndex(displayIndex);
        setHighlightColor('green');

        setTimeout(() => {
          if (!mountedRef.current) return;
          setHighlightedIndex(null);
          setHighlightColor(null);

          const nextIdx = currentTargetIdx + 1;
          if (nextIdx >= targetOrder.length) {
            // Game complete
            setShowCelebration(true);
          } else {
            setCurrentTargetIdx(nextIdx);
          }
          setIsProcessing(false);
        }, 800);
      } else {
        // Incorrect
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        setIsProcessing(true);
        setHighlightedIndex(displayIndex);
        setHighlightColor('red');

        setTimeout(() => {
          if (!mountedRef.current) return;
          setHighlightedIndex(null);
          setHighlightColor(null);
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

  const currentTarget =
    targetOrder.length > 0 && currentTargetIdx < targetOrder.length
      ? shuffledTiles[targetOrder[currentTargetIdx]]
      : null;

  const progress =
    targetOrder.length > 0
      ? `${Math.min(currentTargetIdx + 1, targetOrder.length)} / ${targetOrder.length}`
      : '';

  return (
    <ScreenContainer testID="game-play-screen">
      <Header
        title={gameName || 'Game Play'}
        showBack
        onBack={() => {
          ttsService.stop();
          audioPlayer.cleanup();
          navigation.goBack();
        }}
      />
      <View style={styles.content}>
        {currentTarget && !showCelebration && (
          <View style={styles.promptContainer}>
            <Typography
              variant="h2"
              color={colors.primary}
              align="center"
              style={styles.promptText}
            >
              Find: {currentTarget.label}
            </Typography>
            <Typography
              variant="caption"
              color={colors.textLight}
              align="center"
            >
              {progress}
            </Typography>
          </View>
        )}

        <View style={styles.gridContainer}>
          <GameGrid
            tiles={shuffledTiles}
            onTilePress={handleTilePress}
            highlightedIndex={highlightedIndex}
            highlightColor={highlightColor}
            disabled={isProcessing || showCelebration}
          />
        </View>

        {currentTarget && !showCelebration && (
          <View style={styles.replayContainer}>
            <Typography
              variant="caption"
              color={colors.textSecondary}
              align="center"
            >
              Tap the right picture!
            </Typography>
          </View>
        )}
      </View>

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
    justifyContent: 'center',
  },
  promptContainer: {
    marginBottom: spacing.lg,
    alignItems: 'center',
  },
  promptText: {
    marginBottom: spacing.xs,
  },
  gridContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  replayContainer: {
    marginTop: spacing.lg,
  },
});
