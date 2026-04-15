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
import { BrandLogo } from '../components/ui/BrandLogo';
import { colors, spacing } from '../theme';
import { ralewayStyle } from '../theme/typography';
import { tabletScale } from '../utils/scaling';
import { useGameCreationStore } from '../stores/gameCreationStore';
import { useGameStore } from '../stores/gameStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import type { MainScreenProps } from '../navigation/types';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

const kidsIllustration = require('../../assets/images/kids_illustration.png');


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
    // Imported (shared) packs don't count against the user-created game limit.
    const completedCount = customGames.filter(
      (g) => g.isComplete && !g.sourceShareCode,
    ).length;
    if (
      subscriptionStatus === 'free' &&
      completedCount >= FREE_CUSTOM_GAME_LIMIT
    ) {
      Alert.alert(
        '1 Custom Game Limit Reached',
        'Upgrade to Premium to unlock create more than 1 game along with many other features.',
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
          <BrandLogo height={tabletScale(140)} />
          <Image
            source={kidsIllustration}
            style={styles.kidsImage}
            contentFit="contain"
          />
        </View>
        <Text style={styles.subtitle}>THE LEARNING GAME YOU CREATE</Text>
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

      {/* Suggest a Game Pack — bottom-right, aligned with back arrow */}
      {subscriptionStatus !== 'free' &&
        customGames.filter((g) => g.isComplete).length >= 1 && (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              rootNavigation.navigate('PackRequest');
            }}
            style={styles.suggestButton}
            accessibilityLabel="Suggest a game pack"
            accessibilityRole="link"
          >
            <Text style={styles.suggestLink}>Suggest a Game Pack</Text>
          </Pressable>
        )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  titleSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: 30,
    alignItems: 'center',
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
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    paddingTop: 40,
  },
  promptText: {
    fontSize: tabletScale(20),
    ...ralewayStyle('500'),
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    letterSpacing: 0.5,
  },
  nameInput: {
    fontSize: tabletScale(20),
    ...ralewayStyle('500'),
    color: colors.textPrimary,
    minWidth: tabletScale(220),
    maxWidth: '85%',
    borderBottomWidth: 2,
    borderBottomColor: '#D9CDA8',
    paddingVertical: spacing.sm,
    textAlign: 'center',
    letterSpacing: 2,
    marginBottom: spacing.sm,
  },
  errorText: {
    fontSize: 12,
    ...ralewayStyle('500'),
    color: colors.error,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  nextButton: {
    marginTop: spacing.xl,
    backgroundColor: '#D4ECE8',
    paddingVertical: tabletScale(16),
    paddingHorizontal: tabletScale(60),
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
    fontSize: tabletScale(18),
    ...ralewayStyle('600'),
    color: '#6BA89E',
    letterSpacing: 1,
  },
  nextButtonTextDisabled: {
    color: '#A0C5BF',
  },
  suggestButton: {
    position: 'absolute',
    bottom: 36,
    right: spacing.lg,
    justifyContent: 'center',
  },
  suggestLink: {
    fontSize: 13,
    ...ralewayStyle('500'),
    color: '#7A7A7A',
    textDecorationLine: 'underline',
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
