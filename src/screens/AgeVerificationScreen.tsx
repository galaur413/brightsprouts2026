import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Typography } from '../components/ui/Typography';
import { Icon } from '../components/ui/Icon';
import { colors, spacing, borderRadius } from '../theme';
import { fontFamilies } from '../theme/typography';
import type { MainScreenProps } from '../navigation/types';

const CURRENT_YEAR = new Date().getFullYear();
const MIN_AGE = 18;

const kidsIllustration = require('../../assets/images/kids_illustration.png');

// Per-letter pastel colors matching MainScreen
const LETTER_COLORS: Record<string, string[]> = {
  BRIGHT: ['#F4B8C1', '#F9E07F', '#A8D4E6', '#A8D8B9', '#C5B8D9', '#8ECFC0'],
  SPROUTS: ['#8ECFC0', '#A8D4E6', '#9DD5ED', '#F9E07F', '#A8D8B9', '#F5CDA7', '#A8D8B9'],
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

export const AgeVerificationScreen: React.FC<
  MainScreenProps<'AgeVerification'>
> = ({ navigation, route }) => {
  const { destination } = route.params;
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');

  const handleDigitPress = useCallback(
    (digit: string) => {
      if (digits.length >= 4) return;
      const next = digits + digit;
      setError('');
      setDigits(next);
    },
    [digits],
  );

  const handleClear = useCallback(() => {
    setDigits('');
    setError('');
  }, []);

  const handleSubmit = useCallback(() => {
    if (digits.length !== 4) return;
    const year = parseInt(digits, 10);
    if (year < 1900 || year > CURRENT_YEAR) {
      setError('Please enter a valid year');
      return;
    }
    const age = CURRENT_YEAR - year;
    if (age >= MIN_AGE) {
      navigation.replace(destination);
    } else {
      setError('You must be 18 or older');
    }
  }, [digits, destination, navigation]);

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'submit'];

  return (
    <ScreenContainer testID="age-verification-screen" edges={['top', 'left', 'right', 'bottom']}>
      {/* Title section - reused from MainScreen */}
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

      {/* Content */}
      <View style={styles.content}>
        <Text style={styles.promptText}>
          PLEASE ENTER YOUR{'\n'}YEAR OF BIRTH
        </Text>

        {/* Input display */}
        <View style={styles.inputContainer}>
          <Text style={styles.inputText}>{digits}</Text>
        </View>

        {error ? (
          <Typography
            variant="caption"
            color={colors.error}
            align="center"
            style={styles.errorText}
          >
            {error}
          </Typography>
        ) : (
          <View style={styles.errorPlaceholder} />
        )}

        {/* Number pad */}
        <View style={styles.numberPad}>
          {keys.map((key, index) => {
            if (key === 'clear') {
              return (
                <Pressable
                  key={index}
                  onPress={handleClear}
                  accessibilityLabel="Clear"
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.numberKey,
                    styles.actionKey,
                    pressed && styles.numberKeyPressed,
                  ]}
                >
                  <Icon name="x" size={28} color="#D98E8E" />
                </Pressable>
              );
            }
            if (key === 'submit') {
              return (
                <Pressable
                  key={index}
                  onPress={handleSubmit}
                  accessibilityLabel="Submit"
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.numberKey,
                    styles.actionKey,
                    pressed && styles.numberKeyPressed,
                  ]}
                >
                  <Icon name="check" size={32} color="#8ECFC0" />
                </Pressable>
              );
            }
            return (
              <Pressable
                key={index}
                onPress={() => handleDigitPress(key)}
                accessibilityLabel={`Digit ${key}`}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.numberKey,
                  pressed && styles.numberKeyPressed,
                ]}
              >
                <Text style={styles.keyText}>{key}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.disclaimer}>
          THIS INFORMATION WILL NOT BE STORED OR SHARED.
        </Text>
      </View>

      {/* Back button - bottom left */}
      <Pressable
        onPress={() => navigation.goBack()}
        style={styles.backButton}
        accessibilityLabel="Go back"
        accessibilityRole="button"
      >
        <Icon name="back" size={28} color="#8ECFC0" />
      </Pressable>
    </ScreenContainer>
  );
};

const KEY_SIZE = 72;

const styles = StyleSheet.create({
  titleSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    alignItems: 'flex-start',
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
  subtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    alignSelf: 'center',
    marginTop: spacing.xs,
    letterSpacing: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    paddingTop: spacing.lg,
  },
  promptText: {
    fontFamily: fontFamilies.regular,
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    letterSpacing: 0.5,
  },
  inputContainer: {
    width: 240,
    height: 50,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: '#D9CDA8',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  inputText: {
    fontFamily: fontFamilies.regular,
    fontSize: 24,
    color: colors.textPrimary,
    letterSpacing: 8,
  },
  errorText: {
    marginBottom: spacing.sm,
    minHeight: 18,
  },
  errorPlaceholder: {
    minHeight: 18,
    marginBottom: spacing.sm,
  },
  numberPad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
    maxWidth: KEY_SIZE * 3 + spacing.md * 4,
  },
  numberKey: {
    width: KEY_SIZE,
    height: KEY_SIZE,
    borderRadius: KEY_SIZE / 2,
    backgroundColor: '#F5E6A3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionKey: {
    backgroundColor: '#F5E6A3',
  },
  numberKeyPressed: {
    backgroundColor: '#E8D88F',
  },
  keyText: {
    fontFamily: fontFamilies.regular,
    fontSize: 28,
    color: '#8B7E5A',
  },
  disclaimer: {
    fontFamily: fontFamilies.regular,
    fontSize: 10,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.lg,
    letterSpacing: 0.5,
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
