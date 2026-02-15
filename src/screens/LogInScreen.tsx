import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Header } from '../components/layout/Header';
import { Button } from '../components/ui/Button';
import { TextInput } from '../components/ui/TextInput';
import { Typography } from '../components/ui/Typography';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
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

export const LogInScreen: React.FC<LogInScreenProps> = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const { signIn, resetPassword, isLoading, error, clearError } =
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

  const handleGoToSignUp = () => {
    navigation.navigate('SignUp');
  };

  return (
    <ScreenContainer testID="log-in-screen" scrollable>
      <Header
        title="Welcome Back"
        showBack
        onBack={() => navigation.goBack()}
      />
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <View style={styles.content}>
          <Typography variant="h2" align="center" style={styles.title}>
            Welcome Back
          </Typography>
          <Typography
            variant="body"
            color={colors.textSecondary}
            align="center"
            style={styles.description}
          >
            Log in to continue learning
          </Typography>

          {error && (
            <View style={styles.errorBanner}>
              <Typography variant="body" color={colors.error}>
                {error}
              </Typography>
            </View>
          )}

          {resetEmailSent && (
            <View style={styles.successBanner}>
              <Typography variant="body" color={colors.accent}>
                Password reset email sent. Check your inbox.
              </Typography>
            </View>
          )}

          <TextInput
            label="Email"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (emailError) setEmailError(null);
            }}
            error={emailError || undefined}
            placeholder="Enter your email"
            keyboardType="email-address"
            autoCapitalize="none"
            accessibilityLabel="Email address"
            testID="log-in-email"
          />

          <TextInput
            label="Password"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (passwordError) setPasswordError(null);
            }}
            error={passwordError || undefined}
            placeholder="Enter your password"
            secureTextEntry
            autoCapitalize="none"
            accessibilityLabel="Password"
            testID="log-in-password"
          />

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              handleForgotPassword();
            }}
            disabled={isResetting}
            accessibilityLabel="Forgot password"
            accessibilityRole="link"
            style={styles.forgotPasswordContainer}
          >
            <Typography
              variant="body"
              color={isResetting ? colors.textLight : colors.primary}
            >
              {isResetting ? 'Sending...' : 'Forgot Password?'}
            </Typography>
          </Pressable>

          <Button
            onPress={handleLogIn}
            size="lg"
            loading={isLoading}
            disabled={isLoading || isResetting}
            accessibilityLabel="Log in"
            style={styles.button}
            testID="log-in-button"
          >
            Log In
          </Button>

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              handleGoToSignUp();
            }}
            accessibilityLabel="Go to sign up"
            accessibilityRole="link"
            style={styles.linkContainer}
          >
            <Typography variant="body" color={colors.textSecondary}>
              Don't have an account?{' '}
            </Typography>
            <Typography variant="bodyBold" color={colors.primary}>
              Sign Up
            </Typography>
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
    justifyContent: 'center',
  },
  title: {
    marginBottom: spacing.sm,
  },
  description: {
    marginBottom: spacing.xl,
  },
  errorBanner: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.error,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  successBanner: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  button: {
    marginBottom: spacing.lg,
  },
  linkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
});
