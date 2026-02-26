import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput as RNTextInput, Platform } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Icon } from '../components/ui/Icon';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { fontFamilies } from '../theme/typography';
import { useAuthStore } from '../stores/authStore';
import * as firestoreService from '../services/firebase/firestoreService';
import type { RootScreenProps } from '../navigation/types';

const STAR_COUNT = 5;

export const FeedbackModal: React.FC<RootScreenProps<'Feedback'>> = ({
  navigation,
}) => {
  const user = useAuthStore((s) => s.user);
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleSubmit = async () => {
    if (rating === 0 || !message.trim()) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setIsSubmitting(true);
    setSubmitStatus('idle');
    try {
      await firestoreService.submitFeedback({
        userId: user?.uid ?? 'anonymous',
        rating,
        message: message.trim(),
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
      });
      setSubmitStatus('success');
      setRating(0);
      setMessage('');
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

  const canSubmit = rating > 0 && message.trim().length > 0 && !isSubmitting;

  return (
    <ScreenContainer scrollable testID="feedback-modal">
      <View style={styles.content}>
        <Text style={styles.title}>SEND FEEDBACK</Text>
        <Text style={styles.prompt}>How are you enjoying BrightSprouts?</Text>

        <View
          style={styles.starContainer}
          accessibilityLabel={`Rating: ${rating} out of ${STAR_COUNT} stars`}
          accessibilityRole="adjustable"
        >
          {Array.from({ length: STAR_COUNT }).map((_, index) => {
            const starValue = index + 1;
            const isFilled = starValue <= rating;
            return (
              <Pressable
                key={index}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  setRating(starValue);
                }}
                accessibilityLabel={`Rate ${starValue} star${starValue !== 1 ? 's' : ''}`}
                accessibilityRole="button"
                style={styles.starButton}
              >
                <Icon
                  name="star"
                  size={40}
                  color={isFilled ? '#FFD166' : '#E8E0D0'}
                />
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.inputLabel}>YOUR MESSAGE</Text>
        <RNTextInput
          value={message}
          onChangeText={setMessage}
          placeholder="Tell us what you think..."
          placeholderTextColor="#B0A898"
          multiline
          style={styles.textInput}
          accessibilityLabel="Feedback message"
        />

        {submitStatus === 'success' && (
          <Text style={styles.successText}>Thank you for your feedback!</Text>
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
            accessibilityLabel="Cancel feedback"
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
            accessibilityLabel="Submit feedback"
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
    fontFamily: fontFamilies.regular,
    fontSize: 28,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  prompt: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  starContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: spacing.xl,
    gap: spacing.md,
  },
  starButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputLabel: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    letterSpacing: 0.5,
  },
  textInput: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: colors.textPrimary,
    backgroundColor: '#F5F0E1',
    borderRadius: 12,
    padding: spacing.md,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: spacing.md,
  },
  successText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: '#06D6A0',
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  errorText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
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
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: '#8B7E5A',
  },
  submitButtonText: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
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
