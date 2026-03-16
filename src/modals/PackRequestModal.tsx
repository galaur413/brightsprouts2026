import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput as RNTextInput, Platform } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Icon } from '../components/ui/Icon';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { ralewayStyle } from '../theme/typography';
import { useAuthStore } from '../stores/authStore';
import * as firestoreService from '../services/firebase/firestoreService';
import type { RootScreenProps } from '../navigation/types';

export const PackRequestModal: React.FC<RootScreenProps<'PackRequest'>> = ({
  navigation,
}) => {
  const user = useAuthStore((s) => s.user);
  const [suggestion, setSuggestion] = useState('');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const isEmailValid = (value: string) => {
    if (!value.trim()) return true; // optional field
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
  };

  const canSubmit = suggestion.trim().length > 0 && !isSubmitting && isEmailValid(email);

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (value.trim() && !isEmailValid(value)) {
      setEmailError('Please enter a valid email address');
    } else {
      setEmailError(undefined);
    }
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setIsSubmitting(true);
    setSubmitStatus('idle');
    try {
      await firestoreService.submitPackRequest({
        userId: user?.uid ?? 'anonymous',
        suggestion: suggestion.trim(),
        ...(email.trim() ? { email: email.trim() } : {}),
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
      });
      setSubmitStatus('success');
      setSuggestion('');
      setEmail('');
      setEmailError(undefined);
      setTimeout(() => {
        navigation.goBack();
      }, 1500);
    } catch {
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.goBack();
  };

  return (
    <ScreenContainer scrollable testID="pack-request-modal">
      <View style={styles.content}>
        <Text style={styles.title}>SUGGEST A GAME PACK</Text>
        <Text style={styles.prompt}>
          What game pack would you like to see on BrightSprouts?
        </Text>

        <Text style={styles.inputLabel}>YOUR SUGGESTION</Text>
        <RNTextInput
          value={suggestion}
          onChangeText={setSuggestion}
          placeholder="e.g. Musical instruments, Space, Dinosaurs..."
          placeholderTextColor="#B0A898"
          multiline
          style={styles.textInput}
          accessibilityLabel="Game pack suggestion"
        />

        <Text style={styles.inputLabel}>EMAIL (OPTIONAL)</Text>
        <RNTextInput
          value={email}
          onChangeText={handleEmailChange}
          placeholder="your@email.com"
          placeholderTextColor="#B0A898"
          keyboardType="email-address"
          autoCapitalize="none"
          style={styles.emailInput}
          accessibilityLabel="Email address"
        />
        {emailError && <Text style={styles.emailErrorText}>{emailError}</Text>}

        {submitStatus === 'success' && (
          <Text style={styles.successText}>Thank you for your suggestion!</Text>
        )}
        {submitStatus === 'error' && (
          <Text style={styles.errorText}>Failed to submit. Please try again.</Text>
        )}

        <View style={styles.buttonRow}>
          <Pressable
            onPress={handleBack}
            style={({ pressed }) => [
              styles.button,
              styles.cancelButton,
              pressed && styles.buttonPressed,
            ]}
            accessibilityLabel="Cancel suggestion"
            accessibilityRole="button"
          >
            <Text style={styles.cancelButtonText}>CANCEL</Text>
          </Pressable>
          <Pressable
            onPress={handleSubmit}
            disabled={!canSubmit}
            style={({ pressed }) => [
              styles.button,
              styles.submitButton,
              !canSubmit && styles.submitButtonDisabled,
              pressed && canSubmit && styles.buttonPressed,
            ]}
            accessibilityLabel="Submit suggestion"
            accessibilityRole="button"
          >
            <Text
              style={[
                styles.submitButtonText,
                !canSubmit && styles.submitButtonTextDisabled,
              ]}
            >
              {isSubmitting ? 'SENDING...' : 'SUBMIT'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Back button */}
      <Pressable
        onPress={handleBack}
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
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: 80,
  },
  title: {
    fontSize: 28,
    ...ralewayStyle('600'),
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  prompt: {
    fontSize: 16,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  inputLabel: {
    fontSize: 14,
    ...ralewayStyle('600'),
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    letterSpacing: 0.5,
  },
  textInput: {
    fontSize: 16,
    ...ralewayStyle('500'),
    color: colors.textPrimary,
    backgroundColor: '#F5F0E1',
    borderRadius: 12,
    padding: spacing.md,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: spacing.md,
  },
  emailInput: {
    fontSize: 16,
    ...ralewayStyle('500'),
    color: colors.textPrimary,
    backgroundColor: '#F5F0E1',
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.xs,
  },
  emailErrorText: {
    fontSize: 12,
    ...ralewayStyle('500'),
    color: colors.error,
    marginBottom: spacing.sm,
  },
  successText: {
    fontSize: 14,
    ...ralewayStyle('500'),
    color: '#06D6A0',
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  errorText: {
    fontSize: 14,
    ...ralewayStyle('500'),
    color: colors.error,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F5F0E1',
  },
  submitButton: {
    backgroundColor: '#8ECFC0',
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  cancelButtonText: {
    fontSize: 16,
    ...ralewayStyle('600'),
    color: '#8B7E5A',
  },
  submitButtonText: {
    fontSize: 16,
    ...ralewayStyle('600'),
    color: '#FFFFFF',
  },
  submitButtonTextDisabled: {
    color: '#C5E8DF',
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
