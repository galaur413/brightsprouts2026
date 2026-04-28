import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput as RNTextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Icon } from '../components/ui/Icon';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { ralewayStyle } from '../theme/typography';
import { useAuthStore } from '../stores/authStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { redeemCode, messageForError, PromoCodeError } from '../services/firebase/promoCodeService';
import type { RootScreenProps } from '../navigation/types';

type Status = 'idle' | 'loading' | 'success' | 'error';

export const RedeemCodeModal: React.FC<RootScreenProps<'RedeemCode'>> = ({ navigation }) => {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const signInWithApple = useAuthStore((s) => s.signInWithApple);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const setSubscriptionStatus = useUserProfileStore((s) => s.setSubscriptionStatus);
  const setPremiumViaCode = useUserProfileStore((s) => s.setPremiumViaCode);

  const [code, setCode] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [activeProvider, setActiveProvider] = useState<'apple' | 'google' | null>(null);

  // Auto-dismiss after success
  useEffect(() => {
    if (status !== 'success') return;
    const t = setTimeout(() => navigation.goBack(), 1500);
    return () => clearTimeout(t);
  }, [status, navigation]);

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.goBack();
  };

  const handleRedeem = async () => {
    const trimmed = code.trim().toUpperCase();
    if (trimmed.length === 0) {
      setErrorMessage('Please enter a code.');
      setStatus('error');
      return;
    }
    const userId = user?.uid;
    if (!userId) {
      setErrorMessage('Please sign in first.');
      setStatus('error');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setStatus('loading');
    setErrorMessage('');
    try {
      await redeemCode(trimmed, userId);
      setSubscriptionStatus('premium');
      setPremiumViaCode(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setStatus('success');
    } catch (err) {
      const reason = err instanceof PromoCodeError ? err.reason : 'unknown';
      setErrorMessage(messageForError(reason));
      setStatus('error');
    }
  };

  const handleSignIn = async (provider: 'apple' | 'google') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setActiveProvider(provider);
    try {
      if (provider === 'apple') {
        await signInWithApple();
      } else {
        await signInWithGoogle();
      }
    } catch {
      // user cancelled or error — fall through, modal stays in sign-in state
    } finally {
      setActiveProvider(null);
    }
  };

  // ─── Sign-in panel (anonymous user) ───────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <ScreenContainer scrollable testID="redeem-code-modal">
        <View style={styles.content}>
          <Text style={styles.title}>REDEEM CODE</Text>
          <Text style={styles.prompt}>Sign in first so we can attach premium to your account.</Text>

          {Platform.OS === 'ios' ? (
            <Pressable
              onPress={() => handleSignIn('apple')}
              disabled={activeProvider !== null}
              style={({ pressed }) => [
                styles.appleButton,
                activeProvider !== null && styles.providerButtonDisabled,
                pressed && activeProvider === null && styles.buttonPressed,
              ]}
              accessibilityLabel="Continue with Apple"
              accessibilityRole="button"
            >
              {activeProvider === 'apple' ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <View style={styles.providerButtonContent}>
                  <Text style={styles.appleLogo}>{'\uF8FF'}</Text>
                  <Text style={styles.appleButtonText}>Continue with Apple</Text>
                </View>
              )}
            </Pressable>
          ) : (
            <Pressable
              onPress={() => handleSignIn('google')}
              disabled={activeProvider !== null}
              style={({ pressed }) => [
                styles.googleButton,
                activeProvider !== null && styles.providerButtonDisabled,
                pressed && activeProvider === null && styles.buttonPressed,
              ]}
              accessibilityLabel="Continue with Google"
              accessibilityRole="button"
            >
              {activeProvider === 'google' ? (
                <ActivityIndicator size="small" color="#000000" />
              ) : (
                <View style={styles.providerButtonContent}>
                  <Text style={styles.googleG}>G</Text>
                  <Text style={styles.googleButtonText}>CONTINUE WITH GOOGLE</Text>
                </View>
              )}
            </Pressable>
          )}
        </View>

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
  }

  // ─── Redeem panel (authenticated user) ────────────────────────────────────
  return (
    <ScreenContainer scrollable testID="redeem-code-modal">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <View style={styles.content}>
          <Text style={styles.title}>REDEEM CODE</Text>

          {status === 'success' ? (
            <View style={styles.successWrap}>
              <View style={styles.successCircle}>
                <Icon name="check" size={48} color="#FFFFFF" />
              </View>
              <Text style={styles.successText}>Premium unlocked!</Text>
            </View>
          ) : (
            <>
              <Text style={styles.prompt}>Enter the code you were given to unlock premium.</Text>

              <RNTextInput
                value={code}
                onChangeText={(t) => {
                  setCode(t.replace(/[^a-zA-Z0-9]/g, '').toUpperCase());
                  if (status === 'error') setStatus('idle');
                }}
                placeholder="ABC123"
                placeholderTextColor="#B0A898"
                autoCapitalize="characters"
                autoCorrect={false}
                autoComplete="off"
                spellCheck={false}
                maxLength={16}
                editable={status !== 'loading'}
                style={styles.codeInput}
                accessibilityLabel="Promo code"
              />

              {status === 'error' && <Text style={styles.errorText}>{errorMessage}</Text>}

              <View style={styles.buttonRow}>
                <Pressable
                  onPress={handleBack}
                  disabled={status === 'loading'}
                  style={({ pressed }) => [
                    styles.button,
                    styles.cancelButton,
                    pressed && styles.buttonPressed,
                  ]}
                  accessibilityLabel="Cancel"
                  accessibilityRole="button"
                >
                  <Text style={styles.cancelButtonText}>CANCEL</Text>
                </Pressable>
                <Pressable
                  onPress={handleRedeem}
                  disabled={status === 'loading'}
                  style={({ pressed }) => [
                    styles.button,
                    styles.submitButton,
                    status === 'loading' && styles.submitButtonDisabled,
                    pressed && status !== 'loading' && styles.buttonPressed,
                  ]}
                  accessibilityLabel="Redeem"
                  accessibilityRole="button"
                >
                  {status === 'loading' ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitButtonText}>REDEEM</Text>
                  )}
                </Pressable>
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>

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
  flex: { flex: 1 },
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
  codeInput: {
    fontSize: 22,
    ...ralewayStyle('600'),
    letterSpacing: 4,
    color: colors.textPrimary,
    backgroundColor: '#F5F0E1',
    borderRadius: 12,
    padding: spacing.md,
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
    opacity: 0.6,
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
  successWrap: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  successCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#8ECFC0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  successText: {
    fontSize: 22,
    ...ralewayStyle('600'),
    color: colors.textPrimary,
  },
  // Auth buttons (mirrors StartTrialModal)
  appleButton: {
    backgroundColor: '#000000',
    borderRadius: 18,
    paddingVertical: 12,
    alignItems: 'center',
  },
  appleLogo: {
    fontSize: 18,
    color: '#FFFFFF',
  },
  appleButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  googleButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#E0D8C8',
    paddingVertical: 12,
    alignItems: 'center',
  },
  googleG: {
    fontSize: 18,
    fontWeight: '700',
    color: '#4285F4',
  },
  googleButtonText: {
    fontSize: 16,
    ...ralewayStyle('700'),
    color: colors.textPrimary,
  },
  providerButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  providerButtonDisabled: {
    opacity: 0.6,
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
