import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Typography } from '../components/ui/Typography';
import { Icon } from '../components/ui/Icon';
import * as Haptics from 'expo-haptics';
import { colors, spacing, borderRadius } from '../theme';
import { ralewayStyle } from '../theme/typography';
import type { MainScreenProps } from '../navigation/types';

const generateProblem = () => ({
  a: Math.floor(Math.random() * 7) + 3,
  b: Math.floor(Math.random() * 7) + 3,
});

export const AgeVerificationScreen: React.FC<
  MainScreenProps<'AgeVerification'>
> = ({ navigation, route }) => {
  const { destination } = route.params;

  const titles = useMemo(() => {
    if (destination === 'StartTrial') {
      return {
        primary: 'UNLOCK PREMIUM',
        secondary: 'PARENTS ONLY',
      };
    }
    if (destination === 'CreateGame') {
      return {
        primary: 'CREATE YOUR OWN GAME',
        secondary: 'PARENTS ONLY',
      };
    }
    return {
      primary: 'PARENT CONTROLS',
      secondary: null,
    };
  }, [destination]);

  const [problem, setProblem] = useState(generateProblem);
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');

  const handleDigitPress = useCallback(
    (digit: string) => {
      if (digits.length >= 2) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      const next = digits + digit;
      setError('');
      setDigits(next);
    },
    [digits],
  );

  const handleClear = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setDigits('');
    setError('');
  }, []);

  const handleSubmit = useCallback(() => {
    if (digits.length === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const answer = parseInt(digits, 10);
    if (answer === problem.a * problem.b) {
      if (destination === 'StartTrial') {
        navigation.goBack();
        (navigation as any).navigate('StartTrial', { feature: route.params.feature });
      } else {
        navigation.replace(destination);
      }
    } else {
      setError("THAT'S NOT RIGHT");
      setDigits('');
      setProblem(generateProblem());
    }
  }, [digits, problem, destination, navigation]);

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'submit'];

  return (
    <ScreenContainer testID="age-verification-screen" edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.content}>
        <Text style={styles.primaryTitle}>{titles.primary}</Text>
        {titles.secondary && (
          <Text style={styles.secondaryTitle}>{titles.secondary}</Text>
        )}
        <Text style={styles.promptText}>
          TO CONTINUE,{'\n'}SOLVE THIS PROBLEM
        </Text>

        {/* Math problem */}
        <Text style={styles.problemText}>
          {problem.a} x {problem.b} = ?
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
                  <Icon name="x" size={30} color="#D98E8E" />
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
                  <Icon name="check" size={34} color="#8ECFC0" />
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
          THIS VERIFICATION HELPS ENSURE A PARENT IS PRESENT.
        </Text>
      </View>

      {/* Back button - bottom left */}
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          navigation.goBack();
        }}
        style={styles.backButton}
        accessibilityLabel="Go back"
        accessibilityRole="button"
      >
        <Icon name="back" size={27} color="#8ECFC0" />
      </Pressable>
    </ScreenContainer>
  );
};

const KEY_SIZE = 75;

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryTitle: {
    fontSize: 22,
    ...ralewayStyle('600'),
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  secondaryTitle: {
    fontSize: 20,
    ...ralewayStyle('600'),
    color: '#8ECFC0',
    textAlign: 'center',
    letterSpacing: 0.5,
    marginBottom: spacing.md,
  },
  promptText: {
    fontSize: 16,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.md,
    letterSpacing: 0.5,
  },
  problemText: {
    fontSize: 32,
    ...ralewayStyle('700'),
    color: '#8ECFC0',
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  inputContainer: {
    width: 140,
    height: 53,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: '#D9CDA8',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  inputText: {
    fontSize: 26,
    ...ralewayStyle('500'),
    color: colors.textPrimary,
    letterSpacing: 6,
  },
  errorText: {
    marginBottom: spacing.sm,
    minHeight: 22,
  },
  errorPlaceholder: {
    minHeight: 22,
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
    fontSize: 29,
    ...ralewayStyle('600'),
    color: '#8B7E5A',
    lineHeight: 34,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  disclaimer: {
    fontSize: 9,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.md,
    letterSpacing: 0.3,
    paddingHorizontal: spacing.xl,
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
