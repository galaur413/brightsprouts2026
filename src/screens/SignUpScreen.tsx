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
import {
  validateEmail,
  validatePassword,
  validateDisplayName,
} from '../utils/validation';
import { CommonActions } from '@react-navigation/native';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type {
  RootStackParamList,
  AuthStackParamList,
} from '../navigation/types';

type SignUpScreenProps = CompositeScreenProps<
  NativeStackScreenProps<AuthStackParamList, 'SignUp'>,
  NativeStackScreenProps<RootStackParamList>
>;

export const SignUpScreen: React.FC<SignUpScreenProps> = ({ navigation }) => {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [displayNameError, setDisplayNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const { signUp, isLoading, error, clearError } = useAuthStore();

  const validateForm = useCallback((): boolean => {
    const nameErr = validateDisplayName(displayName);
    const emailErr = validateEmail(email);
    const passErr = validatePassword(password);

    setDisplayNameError(nameErr);
    setEmailError(emailErr);
    setPasswordError(passErr);

    return !nameErr && !emailErr && !passErr;
  }, [displayName, email, password]);

  const handleSignUp = useCallback(async () => {
    clearError();
    if (!validateForm()) return;

    try {
      await signUp(email.trim(), password, displayName.trim());
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'Main' }],
        }),
      );
    } catch {
      // Error is already set in the store
    }
  }, [email, password, displayName, signUp, clearError, validateForm, navigation]);

  const handleGoToLogIn = () => {
    navigation.navigate('LogIn');
  };

  return (
    <ScreenContainer testID="sign-up-screen" scrollable>
      <Header title="Create Account" />
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <View style={styles.content}>
          <Typography variant="h2" align="center" style={styles.title}>
            Join BrightSprouts
          </Typography>
          <Typography
            variant="body"
            color={colors.textSecondary}
            align="center"
            style={styles.description}
          >
            Create your account to get started
          </Typography>

          {error && (
            <View style={styles.errorBanner}>
              <Typography variant="body" color={colors.error}>
                {error}
              </Typography>
            </View>
          )}

          <TextInput
            label="Display Name"
            value={displayName}
            onChangeText={(text) => {
              setDisplayName(text);
              if (displayNameError) setDisplayNameError(null);
            }}
            error={displayNameError || undefined}
            placeholder="Enter your name"
            autoCapitalize="words"
            accessibilityLabel="Display name"
            testID="sign-up-display-name"
          />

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
            testID="sign-up-email"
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
            helperText="Must be at least 8 characters"
            accessibilityLabel="Password"
            testID="sign-up-password"
          />

          <Button
            onPress={handleSignUp}
            size="lg"
            loading={isLoading}
            disabled={isLoading}
            accessibilityLabel="Sign up"
            style={styles.button}
            testID="sign-up-button"
          >
            Sign Up
          </Button>

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              handleGoToLogIn();
            }}
            accessibilityLabel="Go to log in"
            accessibilityRole="link"
            style={styles.linkContainer}
          >
            <Typography variant="body" color={colors.textSecondary}>
              Already have an account?{' '}
            </Typography>
            <Typography variant="bodyBold" color={colors.primary}>
              Log In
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
  button: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  linkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
});
