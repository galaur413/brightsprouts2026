import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput as RNTextInput,
  StyleSheet,
  Pressable,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Icon } from '../components/ui/Icon';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { fontFamilies } from '../theme/typography';
import { useGameCreationStore } from '../stores/gameCreationStore';
import { useGameStore } from '../stores/gameStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import type { MainScreenProps } from '../navigation/types';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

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

const FREE_CUSTOM_GAME_LIMIT = 1;

export const CreateGameScreen: React.FC<MainScreenProps<'CreateGame'>> = ({
  navigation,
}) => {
  const name = useGameCreationStore((s) => s.name);
  const setName = useGameCreationStore((s) => s.setName);
  const reset = useGameCreationStore((s) => s.reset);
  const customGames = useGameStore((s) => s.customGames);
  const subscriptionStatus = useUserProfileStore((s) => s.subscriptionStatus);
  const rootNavigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  // Free-tier gate: only check on mount — don't react to game count changes
  // while this screen is still in the stack (e.g. after saving from AddImageVoiceCue)
  const gateChecked = useRef(false);
  useEffect(() => {
    if (gateChecked.current) return;
    gateChecked.current = true;
    const completedCount = customGames.filter((g) => g.isComplete).length;
    if (
      subscriptionStatus === 'free' &&
      completedCount >= FREE_CUSTOM_GAME_LIMIT
    ) {
      Alert.alert(
        'Upgrade to Premium',
        'Upgrade to unlock creating more than 1 game!',
        [
          {
            text: 'Maybe Later',
            style: 'cancel',
            onPress: () => navigation.goBack(),
          },
          {
            text: 'Upgrade',
            onPress: () => {
              navigation.goBack();
              rootNavigation.navigate('StartTrial', { feature: 'custom_game_limit' });
            },
          },
        ],
        { cancelable: false },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [nameError, setNameError] = useState<string | undefined>(undefined);

  const isNextEnabled = name.trim().length >= 1;

  const validateName = useCallback(
    (value: string) => {
      setName(value);
      if (value.trim().length > 50) {
        setNameError('Game name must be 50 characters or fewer');
      } else {
        setNameError(undefined);
      }
    },
    [setName],
  );

  const handleNext = useCallback(() => {
    if (!isNextEnabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.navigate('AddImageVoiceCue', { gameId: 'new' });
  }, [isNextEnabled, navigation]);

  const handleBack = useCallback(() => {
    if (name.trim()) {
      Alert.alert(
        'Discard Game?',
        'Are you sure you want to discard this game? Your progress will be lost.',
        [
          { text: 'Keep Editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              reset();
              navigation.goBack();
            },
          },
        ],
      );
    } else {
      reset();
      navigation.goBack();
    }
  }, [name, reset, navigation]);

  return (
    <ScreenContainer testID="create-game-screen" edges={['top', 'left', 'right', 'bottom']}>
      {/* Title section */}
      <View style={styles.titleSection}>
        <View style={styles.titleRow}>
          <ColoredTitle text="BRIGHT SPROUTS" />
          <Image
            source={kidsIllustration}
            style={styles.kidsImage}
            contentFit="contain"
          />
        </View>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={styles.promptText}>NAME YOUR GAME</Text>

        <RNTextInput
          value={name}
          onChangeText={(text) => {
            Haptics.selectionAsync().catch(() => {});
            validateName(text);
          }}
          style={styles.nameInput}
          placeholder=""
          textAlign="center"
          autoCapitalize="words"
          maxLength={50}
          accessibilityLabel="Game name input"
          testID="game-name-input"
        />

        {nameError && <Text style={styles.errorText}>{nameError}</Text>}

        <Pressable
          onPress={handleNext}
          disabled={!isNextEnabled}
          style={({ pressed }) => [
            styles.nextButton,
            !isNextEnabled && styles.nextButtonDisabled,
            pressed && isNextEnabled && styles.nextButtonPressed,
          ]}
          accessibilityLabel="Next step"
          accessibilityRole="button"
        >
          <Text
            style={[
              styles.nextButtonText,
              !isNextEnabled && styles.nextButtonTextDisabled,
            ]}
          >
            NEXT
          </Text>
        </Pressable>
      </View>

      {/* Back button - bottom left */}
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          handleBack();
        }}
        style={styles.backButton}
        accessibilityLabel="Go back"
        accessibilityRole="button"
      >
        <Icon name="back" size={28} color="#8ECFC0" />
      </Pressable>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  titleSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: 60,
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
    fontSize: 36,
    lineHeight: 42,
  },
  kidsImage: {
    width: 90,
    height: 86,
    marginLeft: spacing.sm,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    paddingTop: 100,
  },
  promptText: {
    fontFamily: fontFamilies.title,
    fontSize: 20,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    letterSpacing: 0.5,
  },
  nameInput: {
    fontFamily: fontFamilies.regular,
    fontSize: 20,
    color: colors.textPrimary,
    minWidth: 220,
    maxWidth: '85%',
    borderBottomWidth: 2,
    borderBottomColor: '#D9CDA8',
    paddingVertical: spacing.sm,
    textAlign: 'center',
    letterSpacing: 2,
    marginBottom: spacing.sm,
  },
  errorText: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: colors.error,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  nextButton: {
    marginTop: spacing.xl,
    backgroundColor: '#D4ECE8',
    paddingVertical: 16,
    paddingHorizontal: 60,
    borderRadius: 12,
    alignItems: 'center',
  },
  nextButtonPressed: {
    backgroundColor: '#BFE0DA',
  },
  nextButtonDisabled: {
    opacity: 0.5,
  },
  nextButtonText: {
    fontFamily: fontFamilies.title,
    fontSize: 18,
    color: '#6BA89E',
    letterSpacing: 1,
  },
  nextButtonTextDisabled: {
    color: '#A0C5BF',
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
