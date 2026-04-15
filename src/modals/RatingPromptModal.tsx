import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform, Linking } from 'react-native';
import * as StoreReview from 'expo-store-review';
import * as Haptics from 'expo-haptics';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Icon } from '../components/ui/Icon';
import { colors, spacing } from '../theme';
import { ralewayStyle } from '../theme/typography';
import { useUserProfileStore } from '../stores/userProfileStore';
import type { RootScreenProps } from '../navigation/types';

const STAR_COUNT = 5;
const ANDROID_PACKAGE = 'com.brightsprouts.app';
const IOS_APP_STORE_ID = '6759236660';

type Step = 'pick' | 'thanks' | 'goodbye';

export const RatingPromptModal: React.FC<RootScreenProps<'RatingPrompt'>> = ({
  navigation,
}) => {
  const markPromptedForReview = useUserProfileStore((s) => s.markPromptedForReview);
  const [rating, setRating] = useState(0);
  const [step, setStep] = useState<Step>('pick');

  const dismiss = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    markPromptedForReview();
    navigation.goBack();
  };

  const handleStarPress = (value: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setRating(value);
  };

  const handleContinue = async () => {
    if (rating === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    markPromptedForReview();

    if (rating >= 4) {
      setStep('thanks');
    } else {
      // Replace so Back goes to GamePlay, not back to this modal
      navigation.replace('Feedback', { initialRating: rating });
    }
  };

  const handleRateOnStore = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const available = await StoreReview.isAvailableAsync();
      if (available) {
        await StoreReview.requestReview();
        // Native sheet may or may not show — close either way
        setStep('goodbye');
        setTimeout(() => navigation.goBack(), 1200);
        return;
      }
    } catch {
      // Fall through to URL fallback
    }

    const url = buildStoreReviewUrl();
    if (url) {
      Linking.openURL(url).catch(() => {});
    }
    setStep('goodbye');
    setTimeout(() => navigation.goBack(), 600);
  };

  const handleMaybeLater = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.goBack();
  };

  const canContinue = rating > 0;

  return (
    <ScreenContainer scrollable testID="rating-prompt-modal">
      <View style={styles.content}>
        {step === 'pick' && (
          <>
            <Text style={styles.title}>HOW'S IT GOING?</Text>
            <Text style={styles.prompt}>
              We'd love to know how you're enjoying BrightSprouts.
            </Text>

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
                    onPress={() => handleStarPress(starValue)}
                    accessibilityLabel={`Rate ${starValue} star${starValue !== 1 ? 's' : ''}`}
                    accessibilityRole="button"
                    style={styles.starButton}
                  >
                    <Icon
                      name="star"
                      size={48}
                      color={isFilled ? '#FFD166' : '#E8E0D0'}
                    />
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.buttonRow}>
              <Pressable
                onPress={dismiss}
                style={({ pressed }) => [
                  styles.button,
                  styles.cancelButton,
                  pressed && styles.buttonPressed,
                ]}
                accessibilityLabel="Not now"
                accessibilityRole="button"
              >
                <Text style={styles.cancelButtonText}>NOT NOW</Text>
              </Pressable>
              <Pressable
                onPress={handleContinue}
                disabled={!canContinue}
                style={({ pressed }) => [
                  styles.button,
                  styles.submitButton,
                  !canContinue && styles.submitButtonDisabled,
                  pressed && canContinue && styles.buttonPressed,
                ]}
                accessibilityLabel="Continue"
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.submitButtonText,
                    !canContinue && styles.submitButtonTextDisabled,
                  ]}
                >
                  CONTINUE
                </Text>
              </Pressable>
            </View>
          </>
        )}

        {step === 'thanks' && (
          <>
            <Text style={styles.title}>AWESOME!</Text>
            <Text style={styles.prompt}>
              Would you share your rating on the {Platform.OS === 'ios' ? 'App Store' : 'Play Store'}?
              It helps other parents find us.
            </Text>

            <View style={styles.buttonRow}>
              <Pressable
                onPress={handleMaybeLater}
                style={({ pressed }) => [
                  styles.button,
                  styles.cancelButton,
                  pressed && styles.buttonPressed,
                ]}
                accessibilityLabel="Maybe later"
                accessibilityRole="button"
              >
                <Text style={styles.cancelButtonText}>MAYBE LATER</Text>
              </Pressable>
              <Pressable
                onPress={handleRateOnStore}
                style={({ pressed }) => [
                  styles.button,
                  styles.submitButton,
                  pressed && styles.buttonPressed,
                ]}
                accessibilityLabel={`Rate on ${Platform.OS === 'ios' ? 'App Store' : 'Play Store'}`}
                accessibilityRole="button"
              >
                <Text style={styles.submitButtonText}>
                  {Platform.OS === 'ios' ? 'RATE ON APP STORE' : 'RATE ON PLAY STORE'}
                </Text>
              </Pressable>
            </View>
          </>
        )}

        {step === 'goodbye' && (
          <Text style={styles.goodbyeText}>Thanks so much!</Text>
        )}
      </View>
    </ScreenContainer>
  );
};

function buildStoreReviewUrl(): string | null {
  if (Platform.OS === 'ios') {
    if (!IOS_APP_STORE_ID) return null;
    return `https://apps.apple.com/app/id${IOS_APP_STORE_ID}?action=write-review`;
  }
  return `market://details?id=${ANDROID_PACKAGE}`;
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: 80,
    justifyContent: 'center',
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
  starContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: spacing.xl,
    gap: spacing.sm,
  },
  starButton: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 15,
    ...ralewayStyle('600'),
    color: '#8B7E5A',
  },
  submitButtonText: {
    fontSize: 15,
    ...ralewayStyle('600'),
    color: '#FFFFFF',
  },
  submitButtonTextDisabled: {
    color: '#C5E8DF',
  },
  goodbyeText: {
    fontSize: 22,
    ...ralewayStyle('600'),
    color: colors.textPrimary,
    textAlign: 'center',
  },
});
