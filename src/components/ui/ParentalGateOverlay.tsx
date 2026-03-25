import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Icon } from './Icon';
import { colors, spacing, borderRadius } from '../../theme';
import { ralewayStyle } from '../../theme/typography';

interface ParentalGateOverlayProps {
  visible: boolean;
  onPass: () => void;
  onCancel: () => void;
}

const generateProblem = () => ({
  a: Math.floor(Math.random() * 7) + 3,
  b: Math.floor(Math.random() * 7) + 3,
});

const KEY_SIZE = 60;

export const ParentalGateOverlay: React.FC<ParentalGateOverlayProps> = ({
  visible,
  onPass,
  onCancel,
}) => {
  const [problem, setProblem] = useState(generateProblem);
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setProblem(generateProblem());
      setDigits('');
      setError('');
    }
  }, [visible]);

  const handleDigitPress = useCallback(
    (digit: string) => {
      if (digits.length >= 2) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setError('');
      setDigits((prev) => prev + digit);
    },
    [digits.length],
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
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onPass();
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setError("THAT'S NOT RIGHT");
      setDigits('');
      setProblem(generateProblem());
    }
  }, [digits, problem, onPass]);

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'submit'];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>TO CONTINUE,{'\n'}SOLVE THIS PROBLEM</Text>

          <Text style={styles.problem}>
            {problem.a} x {problem.b} = ?
          </Text>

          <View style={styles.inputContainer}>
            <Text style={styles.inputText}>{digits}</Text>
          </View>

          {error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : (
            <View style={styles.errorPlaceholder} />
          )}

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
                      pressed && styles.numberKeyPressed,
                    ]}
                  >
                    <Icon name="x" size={24} color="#D98E8E" />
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
                      pressed && styles.numberKeyPressed,
                    ]}
                  >
                    <Icon name="check" size={28} color="#8ECFC0" />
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

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              onCancel();
            }}
            style={styles.cancelButton}
          >
            <Text style={styles.cancelText}>CANCEL</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    width: '85%',
    maxWidth: 340,
  },
  title: {
    fontSize: 16,
    ...ralewayStyle('600'),
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: 0.5,
    marginBottom: spacing.md,
  },
  problem: {
    fontSize: 28,
    ...ralewayStyle('700'),
    color: '#8ECFC0',
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  inputContainer: {
    width: 120,
    height: 48,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: '#D9CDA8',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  inputText: {
    fontSize: 24,
    ...ralewayStyle('500'),
    color: colors.textPrimary,
    letterSpacing: 6,
  },
  errorText: {
    fontSize: 12,
    ...ralewayStyle('600'),
    color: colors.error,
    textAlign: 'center',
    minHeight: 20,
    marginBottom: spacing.xs,
  },
  errorPlaceholder: {
    minHeight: 20,
    marginBottom: spacing.xs,
  },
  numberPad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    maxWidth: KEY_SIZE * 3 + spacing.sm * 4,
  },
  numberKey: {
    width: KEY_SIZE,
    height: KEY_SIZE,
    borderRadius: KEY_SIZE / 2,
    backgroundColor: '#F5E6A3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberKeyPressed: {
    backgroundColor: '#E8D88F',
  },
  keyText: {
    fontSize: 24,
    ...ralewayStyle('600'),
    color: '#8B7E5A',
    lineHeight: 28,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  cancelButton: {
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
  cancelText: {
    fontSize: 14,
    ...ralewayStyle('600'),
    color: colors.textSecondary,
    letterSpacing: 0.5,
  },
});
