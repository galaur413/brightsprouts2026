import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Header } from '../components/layout/Header';
import { Typography } from '../components/ui/Typography';
import { Icon } from '../components/ui/Icon';
import { colors, spacing, borderRadius } from '../theme';
import type { MainScreenProps } from '../navigation/types';

const CURRENT_YEAR = new Date().getFullYear();
const MIN_AGE = 18;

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

      // Auto-verify when 4 digits entered
      if (next.length === 4) {
        const year = parseInt(next, 10);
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
      }
    },
    [digits, destination, navigation],
  );

  const handleBackspace = useCallback(() => {
    setDigits((prev) => prev.slice(0, -1));
    setError('');
  }, []);

  const renderDigitDisplay = () => {
    const displayDigits = digits.padEnd(4, ' ');
    return (
      <View style={styles.digitDisplay}>
        {Array.from({ length: 4 }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.digitBox,
              i < digits.length && styles.digitBoxFilled,
              error ? styles.digitBoxError : null,
            ]}
          >
            <Typography
              variant="hero"
              color={
                error
                  ? colors.error
                  : i < digits.length
                    ? colors.textPrimary
                    : colors.textLight
              }
            >
              {displayDigits[i] !== ' ' ? displayDigits[i] : ''}
            </Typography>
          </View>
        ))}
      </View>
    );
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'];

  return (
    <ScreenContainer testID="age-verification-screen">
      <Header
        title="Enter Your Birth Year"
        showBack
        onBack={() => navigation.goBack()}
      />
      <View style={styles.content}>
        <Typography
          variant="body"
          color={colors.textSecondary}
          align="center"
          style={styles.description}
        >
          To access parent features, please confirm you are 18 or older
        </Typography>

        {renderDigitDisplay()}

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

        <View style={styles.numberPad}>
          {keys.map((key, index) => {
            if (key === '') {
              return (
                <View key={index} style={[styles.numberKey, styles.numberKeyEmpty]} />
              );
            }
            if (key === 'back') {
              return (
                <Pressable
                  key={index}
                  onPress={handleBackspace}
                  accessibilityLabel="Delete last digit"
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.numberKey,
                    pressed && styles.numberKeyPressed,
                  ]}
                >
                  <Icon name="back" size={24} color={colors.textPrimary} />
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
                <Typography variant="h2" color={colors.textPrimary}>
                  {key}
                </Typography>
              </Pressable>
            );
          })}
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  description: {
    marginBottom: spacing.xl,
  },
  digitDisplay: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  digitBox: {
    width: 56,
    height: 64,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  digitBoxFilled: {
    borderColor: colors.primary,
  },
  digitBoxError: {
    borderColor: colors.error,
  },
  errorText: {
    marginBottom: spacing.md,
    minHeight: 20,
  },
  errorPlaceholder: {
    minHeight: 20,
    marginBottom: spacing.md,
  },
  numberPad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  numberKey: {
    width: 72,
    height: 56,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberKeyEmpty: {
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  numberKeyPressed: {
    backgroundColor: colors.borderLight,
  },
});
