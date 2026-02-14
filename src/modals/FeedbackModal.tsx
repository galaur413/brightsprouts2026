import React, { useState } from 'react';
import { View, StyleSheet, Pressable, Platform } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Header } from '../components/layout/Header';
import { Button } from '../components/ui/Button';
import { Typography } from '../components/ui/Typography';
import { TextInput } from '../components/ui/TextInput';
import { Icon } from '../components/ui/Icon';
import { colors, spacing, touchTargets } from '../theme';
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
  const [submitStatus, setSubmitStatus] = useState<
    'idle' | 'success' | 'error'
  >('idle');

  const handleSubmit = async () => {
    if (rating === 0 || !message.trim()) return;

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
      // Clear form
      setRating(0);
      setMessage('');
      // Navigate back after brief delay
      setTimeout(() => {
        navigation.goBack();
      }, 1500);
    } catch {
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  const canSubmit = rating > 0 && message.trim().length > 0 && !isSubmitting;

  return (
    <ScreenContainer
      scrollable
      testID="feedback-modal"
    >
      <Header
        title="Send Feedback"
        showBack
        onBack={handleCancel}
      />
      <View style={styles.content}>
        <Typography
          variant="body"
          color={colors.textSecondary}
          align="center"
          style={styles.prompt}
        >
          How are you enjoying BrightSprouts?
        </Typography>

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
                onPress={() => setRating(starValue)}
                accessibilityLabel={`Rate ${starValue} star${starValue !== 1 ? 's' : ''}`}
                accessibilityRole="button"
                style={styles.starButton}
              >
                <Icon
                  name="star"
                  size={36}
                  color={isFilled ? colors.secondary : colors.borderLight}
                />
              </Pressable>
            );
          })}
        </View>

        <TextInput
          label="Your message"
          value={message}
          onChangeText={setMessage}
          placeholder="Tell us what you think..."
          multiline
          accessibilityLabel="Feedback message"
        />

        {submitStatus === 'success' ? (
          <Typography
            variant="body"
            color={colors.accent}
            align="center"
            style={styles.statusText}
          >
            Thank you for your feedback!
          </Typography>
        ) : submitStatus === 'error' ? (
          <Typography
            variant="body"
            color={colors.error}
            align="center"
            style={styles.statusText}
          >
            Failed to submit. Please try again.
          </Typography>
        ) : null}

        <View style={styles.buttonRow}>
          <Button
            onPress={handleCancel}
            variant="outline"
            accessibilityLabel="Cancel feedback"
            style={styles.button}
          >
            Cancel
          </Button>
          <Button
            onPress={handleSubmit}
            accessibilityLabel="Submit feedback"
            style={styles.button}
            disabled={!canSubmit}
          >
            {isSubmitting ? 'Submitting...' : 'Submit'}
          </Button>
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  prompt: {
    marginBottom: spacing.lg,
  },
  starContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: spacing.xl,
    gap: spacing.sm,
  },
  starButton: {
    width: touchTargets.minimum,
    height: touchTargets.minimum,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    marginTop: spacing.md,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  button: {
    flex: 1,
  },
});
