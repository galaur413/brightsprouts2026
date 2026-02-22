import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, KeyboardAvoidingView, Platform, TextInput as RNTextInput } from 'react-native';
import { Image } from 'expo-image';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { ColoredTitle } from '../components/ui/ColoredTitle';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { fontFamilies } from '../theme/typography';
import { useAuthStore } from '../stores/authStore';
import { validateEmail, validatePassword } from '../utils/validation';
import { CommonActions } from '@react-navigation/native';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type {
  RootStackParamList,
  AuthStackParamList,
} from '../navigation/types';

type LogInScreenProps = CompositeScreenProps<
  NativeStackScreenProps<AuthStackParamList, 'LogIn'>,
  NativeStackScreenProps<RootStackParamList>
>;

const kidsIllustration = require('../../assets/images/kids_illustration.png');

export const LogInScreen: React.FC<LogInScreenProps> = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const { signIn, signInWithGoogle, signInWithApple, resetPassword, isLoading, error, clearError } =
    useAuthStore();

  const validateForm = useCallback((): boolean => {
    const emailErr = validateEmail(email);
    const passErr = validatePassword(password);

    setEmailError(emailErr);
    setPasswordError(passErr);

    return !emailErr && !passErr;
  }, [email, password]);

  const handleLogIn = useCallback(async () => {
    clearError();
    setResetEmailSent(false);
    if (!validateForm()) return;

    try {
      await signIn(email.trim(), password);
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'Main' }],
        }),
      );
    } catch {
      // Error is already set in the store
    }
  }, [email, password, signIn, clearError, validateForm, navigation]);

  const handleForgotPassword = useCallback(async () => {
    clearError();
    setResetEmailSent(false);

    const emailErr = validateEmail(email);
    if (emailErr) {
      setEmailError(emailErr);
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setIsResetting(true);
    try {
      await resetPassword(email.trim());
      setResetEmailSent(true);
    } catch {
      // Error is already set in the store
    } finally {
      setIsResetting(false);
    }
  }, [email, resetPassword, clearError]);

  const handleGoogleSignIn = useCallback(async () => {
    clearError();
    setResetEmailSent(false);
    try {
      await signInWithGoogle();
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'Main' }],
        }),
      );
    } catch {
      // Error is already set in the store
    }
  }, [signInWithGoogle, clearError, navigation]);

  const handleAppleSignIn = useCallback(async () => {
    clearError();
    setResetEmailSent(false);
    try {
      await signInWithApple();
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'Main' }],
        }),
      );
    } catch {
      // Error is already set in the store
    }
  }, [signInWithApple, clearError, navigation]);

  const handleGoToSignUp = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.navigate('SignUp');
  };

  return (
    <ScreenContainer testID="log-in-screen" scrollable>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <View style={styles.content}>
          {/* Branded header */}
          <View style={styles.titleSection}>
            <View style={styles.titleRow}>
              <ColoredTitle text="BRIGHT SPROUTS" fontSize={36} lineHeight={42} />
              <Image
                source={kidsIllustration}
                style={styles.kidsImage}
                contentFit="contain"
              />
            </View>
          </View>

          <Text style={styles.heading}>WELCOME BACK</Text>
          <Text style={styles.subheading}>Log in to continue learning</Text>

          {error && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {resetEmailSent && (
            <View style={styles.successBanner}>
              <Text style={styles.successText}>
                Password reset email sent. Check your inbox.
              </Text>
            </View>
          )}

          <Text style={styles.inputLabel}>EMAIL</Text>
          <RNTextInput
            value={email}
            onChangeText={(text) => {
              Haptics.selectionAsync().catch(() => {});
              setEmail(text);
              if (emailError) setEmailError(null);
            }}
            placeholder="Enter your email"
            placeholderTextColor="#B0A898"
            keyboardType="email-address"
            autoCapitalize="none"
            style={[styles.input, emailError && styles.inputError]}
            accessibilityLabel="Email address"
            testID="log-in-email"
          />
          {emailError && <Text style={styles.fieldError}>{emailError}</Text>}

          <Text style={styles.inputLabel}>PASSWORD</Text>
          <RNTextInput
            value={password}
            onChangeText={(text) => {
              Haptics.selectionAsync().catch(() => {});
              setPassword(text);
              if (passwordError) setPasswordError(null);
            }}
            placeholder="Enter your password"
            placeholderTextColor="#B0A898"
            secureTextEntry
            autoCapitalize="none"
            style={[styles.input, passwordError && styles.inputError]}
            accessibilityLabel="Password"
            testID="log-in-password"
          />
          {passwordError && <Text style={styles.fieldError}>{passwordError}</Text>}

          <Pressable
            onPress={handleForgotPassword}
            disabled={isResetting}
            accessibilityLabel="Forgot password"
            accessibilityRole="link"
            style={styles.forgotPasswordContainer}
          >
            <Text
              style={[
                styles.forgotPasswordText,
                isResetting && styles.forgotPasswordTextDisabled,
              ]}
            >
              {isResetting ? 'Sending...' : 'Forgot Password?'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
              handleLogIn();
            }}
            disabled={isLoading || isResetting}
            style={({ pressed }) => [
              styles.logInButton,
              (isLoading || isResetting) && styles.logInButtonDisabled,
              pressed && !(isLoading || isResetting) && styles.logInButtonPressed,
            ]}
            accessibilityLabel="Log in"
            testID="log-in-button"
          >
            {isLoading ? (
              <LoadingSpinner size="sm" color="#FFFFFF" />
            ) : (
              <Text style={styles.logInButtonText}>LOG IN</Text>
            )}
          </Pressable>

          {/* Social auth divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Google Sign-In */}
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
              handleGoogleSignIn();
            }}
            disabled={isLoading || isResetting}
            style={({ pressed }) => [
              styles.socialButton,
              styles.googleButton,
              pressed && !(isLoading || isResetting) && styles.socialButtonPressed,
            ]}
            accessibilityLabel="Continue with Google"
          >
            <Text style={styles.googleButtonText}>Continue with Google</Text>
          </Pressable>

          {/* Apple Sign-In — iOS only */}
          {Platform.OS === 'ios' && (
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                handleAppleSignIn();
              }}
              disabled={isLoading || isResetting}
              style={({ pressed }) => [
                styles.socialButton,
                styles.appleButton,
                pressed && !(isLoading || isResetting) && styles.socialButtonPressed,
              ]}
              accessibilityLabel="Sign in with Apple"
            >
              <Text style={styles.appleButtonText}>Sign in with Apple</Text>
            </Pressable>
          )}

          <Pressable
            onPress={handleGoToSignUp}
            accessibilityLabel="Go to sign up"
            accessibilityRole="link"
            style={styles.linkContainer}
          >
            <Text style={styles.linkText}>Don't have an account? </Text>
            <Text style={styles.linkTextBold}>Sign Up</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: 60,
  },
  titleSection: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  kidsImage: {
    width: 80,
    height: 76,
    marginLeft: spacing.sm,
  },
  heading: {
    fontFamily: fontFamilies.title,
    fontSize: 24,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  subheading: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  errorBanner: {
    backgroundColor: '#FDE8EC',
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.error,
  },
  successBanner: {
    backgroundColor: '#E8F8F0',
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  successText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: '#06D6A0',
  },
  inputLabel: {
    fontFamily: fontFamilies.title,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: spacing.sm,
    letterSpacing: 0.5,
  },
  input: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: colors.textPrimary,
    backgroundColor: '#F5F0E1',
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  inputError: {
    borderColor: colors.error,
  },
  fieldError: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: colors.error,
    marginTop: 4,
  },
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  forgotPasswordText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: '#8ECFC0',
  },
  forgotPasswordTextDisabled: {
    color: colors.textLight,
  },
  logInButton: {
    backgroundColor: '#8ECFC0',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  logInButtonDisabled: {
    opacity: 0.6,
  },
  logInButtonPressed: {
    opacity: 0.8,
  },
  logInButtonText: {
    fontFamily: fontFamilies.title,
    fontSize: 18,
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  linkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  linkText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.textSecondary,
  },
  linkTextBold: {
    fontFamily: fontFamilies.title,
    fontSize: 14,
    color: '#8ECFC0',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E0D8C8',
  },
  dividerText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.textSecondary,
    marginHorizontal: spacing.md,
  },
  socialButton: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: spacing.sm,
    borderWidth: 1,
  },
  socialButtonPressed: {
    opacity: 0.8,
  },
  googleButton: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E0D8C8',
  },
  googleButtonText: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: colors.textPrimary,
  },
  appleButton: {
    backgroundColor: '#000000',
    borderColor: '#000000',
  },
  appleButtonText: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: '#FFFFFF',
  },
});
