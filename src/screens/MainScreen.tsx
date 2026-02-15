import React, { useCallback, useMemo } from 'react';
import { StyleSheet, Pressable, View, Text } from 'react-native';
import { Image } from 'expo-image';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { PhysicsCanvas } from '../components/main-screen/PhysicsCanvas';
import { Icon } from '../components/ui/Icon';
import { colors, spacing, borderRadius } from '../theme';
import { fontFamilies } from '../theme/typography';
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

const TITLE_COLORS = ['#06997A', '#E5677A', '#E5B84D', '#118AB2'];

const ColoredTitle: React.FC<{ text: string }> = ({ text }) => {
  const words = text.split(' ');
  return (
    <View>
      {words.map((word, wordIdx) => (
        <View key={wordIdx} style={styles.titleWordRow}>
          {word.split('').map((char, charIdx) => {
            const globalIdx = words
              .slice(0, wordIdx)
              .reduce((sum, w) => sum + w.length, 0) + charIdx;
            return (
              <Text
                key={charIdx}
                style={[
                  styles.titleChar,
                  { color: TITLE_COLORS[globalIdx % TITLE_COLORS.length] },
                ]}
              >
                {char}
              </Text>
            );
          })}
        </View>
      ))}
    </View>
  );
};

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
    const packBalls: BallConfig[] = bundledPacks.map((pack, index) => ({
      id: pack.id,
      label: pack.name,
      radius: 42 + (index % 3) * 3,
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
        radius: 42,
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
    <ScreenContainer testID="main-screen" edges={['top', 'left', 'right']}>
      {/* Settings button - large circle, top-left corner, partially off-screen */}
      <Pressable
        onPress={handleSettings}
        style={styles.settingsButton}
        accessibilityLabel="Open settings"
        accessibilityRole="button"
      >
        <Icon name="gear" size={22} color="#8B7E6A" />
      </Pressable>

      {/* Add button - large circle, top-right corner, partially off-screen */}
      <Pressable
        onPress={handleCreateGame}
        style={styles.addButton}
        accessibilityLabel="Create new game"
        accessibilityRole="button"
      >
        <Icon name="plus" size={26} color="#8B7E6A" />
      </Pressable>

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
          THE LANGUAGE LEARNING{'\n'}GAME YOU CREATE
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
  canvasContainer: {
    flex: 1,
  },
  settingsButton: {
    position: 'absolute',
    top: -(CORNER_SIZE * 0.3),
    left: -(CORNER_SIZE * 0.3),
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderRadius: CORNER_SIZE / 2,
    backgroundColor: '#C8DBE8',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    paddingRight: 14,
    paddingBottom: 14,
    zIndex: 10,
  },
  addButton: {
    position: 'absolute',
    top: -(CORNER_SIZE * 0.3),
    right: -(CORNER_SIZE * 0.3),
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderRadius: CORNER_SIZE / 2,
    backgroundColor: '#FFD166',
    alignItems: 'flex-start',
    justifyContent: 'flex-end',
    paddingLeft: 14,
    paddingBottom: 14,
    zIndex: 10,
  },
});
