import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, ActionSheetIOS } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Icon } from '../components/ui/Icon';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { fontFamilies } from '../theme/typography';
import { useAuthStore } from '../stores/authStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { useGameStore } from '../stores/gameStore';
import * as syncService from '../services/firebase/syncService';
import * as authService from '../services/auth/authService';
import { migrateDeviceGames } from '../utils/migrateDeviceGames';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type {
  RootStackParamList,
  MainStackParamList,
} from '../navigation/types';

type ParentControlsScreenProps = CompositeScreenProps<
  NativeStackScreenProps<MainStackParamList, 'ParentControls'>,
  NativeStackScreenProps<RootStackParamList>
>;

export const ParentControlsScreen: React.FC<ParentControlsScreenProps> = ({
  navigation,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const signOut = useAuthStore((s) => s.signOut);
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const storeSignInWithApple = useAuthStore((s) => s.signInWithApple);
  const storeSignInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const subscriptionStatus = useUserProfileStore(
    (s) => s.subscriptionStatus,
  );
  const selectedLanguage = useUserProfileStore((s) => s.selectedLanguage);
  const displayName = useUserProfileStore((s) => s.displayName);
  const resetProfile = useUserProfileStore((s) => s.reset);

  const handleEditMyGames = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.navigate('EditMyGames');
  };

  const handleChangeLanguage = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.navigate('LanguageSelection');
  };

  const handleSendFeedback = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.navigate('Feedback');
  };

  const handleUpgrade = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.navigate('StartTrial', { feature: 'subscription' });
  };

  const handleSignOut = useCallback(async () => {
    try {
      setIsProcessing(true);
      await signOut();
      resetProfile();
      navigation.popToTop();
    } catch {
      Alert.alert('Error', 'Failed to sign out. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [signOut, resetProfile, navigation]);

  const handleDeleteAccount = useCallback(() => {
    Alert.alert(
      'Delete Account?',
      'This will permanently delete your account and all your data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Are you absolutely sure?',
              'All your custom games, recordings, and profile data will be permanently erased.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Yes, Delete Everything',
                  style: 'destructive',
                  onPress: performDeleteAccount,
                },
              ],
            );
          },
        },
      ],
    );
  }, []);

  const performDeleteAccount = useCallback(async () => {
    if (!user) return;
    setIsProcessing(true);
    try {
      await syncService.deleteAllUserData(user.uid);
      await authService.deleteAccount();
      resetProfile();
      navigation.popToTop();
    } catch {
      Alert.alert(
        'Error',
        'Failed to delete account. You may need to sign in again before deleting your account.',
      );
    } finally {
      setIsProcessing(false);
    }
  }, [user, resetProfile, navigation]);

  const handleSignIn = async (provider: 'apple' | 'google') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const localGames = [...useGameStore.getState().customGames];

    setIsProcessing(true);
    try {
      if (provider === 'apple') {
        await storeSignInWithApple();
      } else {
        await storeSignInWithGoogle();
      }

      const userId = useAuthStore.getState().user?.uid;
      if (userId && localGames.length > 0) {
        await migrateDeviceGames(userId, localGames);
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: unknown) {
      if (e instanceof Error) {
        Alert.alert('Sign In Failed', e.message);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const languageLabel =
    selectedLanguage === 'en'
      ? 'English'
      : selectedLanguage === 'es'
        ? 'Spanish'
        : selectedLanguage === 'pt'
          ? 'Portuguese'
          : selectedLanguage === 'de'
            ? 'German'
            : selectedLanguage === 'zh'
              ? 'Chinese'
              : selectedLanguage;

  const statusLabel =
    subscriptionStatus === 'free'
      ? 'Free'
      : subscriptionStatus === 'trial'
        ? 'Trial'
        : subscriptionStatus === 'premium'
          ? 'Premium'
          : 'Expired';

  const statusColor =
    subscriptionStatus === 'premium'
      ? '#06D6A0'
      : subscriptionStatus === 'trial'
        ? '#FFD166'
        : '#B0A898';

  return (
    <ScreenContainer scrollable testID="parent-controls-screen">
      <View style={styles.content}>
        {/* Title */}
        <Text style={styles.screenTitle}>PARENT CONTROLS</Text>

        {/* Subscription status card */}
        <View style={styles.subscriptionCard}>
          {isAuthenticated && displayName ? (
            <Text style={styles.displayName}>{displayName}</Text>
          ) : !isAuthenticated ? (
            <Text style={styles.guestLabel}>Guest</Text>
          ) : null}
          <View style={styles.planRow}>
            <Text style={styles.planLabel}>Plan</Text>
            <View style={[styles.planBadge, { backgroundColor: statusColor }]}>
              <Text style={styles.planBadgeText}>{statusLabel.toUpperCase()}</Text>
            </View>
          </View>
          {subscriptionStatus === 'free' && (
            <Pressable
              onPress={handleUpgrade}
              style={({ pressed }) => [
                styles.upgradeButton,
                pressed && styles.upgradeButtonPressed,
              ]}
              accessibilityLabel="Upgrade to premium"
              accessibilityRole="button"
            >
              <Text style={styles.upgradeButtonText}>UPGRADE TO PREMIUM</Text>
            </Pressable>
          )}
          {subscriptionStatus === 'premium' && (
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                Alert.alert('Manage Subscription', 'Go to your device Settings > Subscriptions to manage your plan.');
              }}
              accessibilityLabel="Manage subscription"
              accessibilityRole="link"
              style={styles.manageLink}
            >
              <Text style={styles.manageLinkText}>Manage Subscription</Text>
            </Pressable>
          )}
        </View>

        {/* Settings section */}
        <Text style={styles.sectionTitle}>SETTINGS</Text>
        <View style={styles.menuContainer}>
          <Pressable
            onPress={handleEditMyGames}
            accessibilityLabel="Edit my games"
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.menuItem,
              pressed && styles.menuItemPressed,
            ]}
          >
            <Text style={styles.menuItemText}>Edit My Games</Text>
            <Icon name="back" size={18} color="#B0A898" />
          </Pressable>

          <Pressable
            onPress={handleChangeLanguage}
            accessibilityLabel="Change language"
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.menuItem,
              pressed && styles.menuItemPressed,
            ]}
          >
            <Text style={styles.menuItemText}>Change Language</Text>
            <View style={styles.menuItemRight}>
              <Text style={styles.menuItemValue}>{languageLabel}</Text>
              <Icon name="back" size={18} color="#B0A898" />
            </View>
          </Pressable>

          <Pressable
            onPress={handleSendFeedback}
            accessibilityLabel="Send feedback"
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.menuItem,
              styles.menuItemLast,
              pressed && styles.menuItemPressed,
            ]}
          >
            <Text style={styles.menuItemText}>Send Feedback</Text>
            <Icon name="back" size={18} color="#B0A898" />
          </Pressable>
        </View>

        {/* Account section */}
        <View style={styles.accountSection}>
          {isProcessing ? (
            <LoadingSpinner size="sm" color={colors.textLight} />
          ) : isAuthenticated ? (
            <>
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                  handleSignOut();
                }}
                accessibilityLabel="Sign out"
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.signOutButton,
                  pressed && styles.menuItemPressed,
                ]}
              >
                <Text style={styles.signOutText}>Sign Out</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                  handleDeleteAccount();
                }}
                accessibilityLabel="Delete account"
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.deleteButton,
                  pressed && styles.menuItemPressed,
                ]}
              >
                <Text style={styles.deleteText}>Delete Account</Text>
              </Pressable>
            </>
          ) : (
            <View style={styles.signInContainer}>
              {/* Apple Sign In */}
              <Pressable
                onPress={() => handleSignIn('apple')}
                style={({ pressed }) => [
                  styles.appleButton,
                  pressed && styles.buttonPressed,
                ]}
                accessibilityLabel="Sign in with Apple"
                accessibilityRole="button"
              >
                <View style={styles.providerButtonContent}>
                  <Text style={styles.appleLogo}>{'\uF8FF'}</Text>
                  <Text style={styles.appleButtonText}>SIGN IN WITH APPLE</Text>
                </View>
              </Pressable>

              {/* Google Sign In */}
              <Pressable
                onPress={() => handleSignIn('google')}
                style={({ pressed }) => [
                  styles.googleButton,
                  pressed && styles.buttonPressed,
                ]}
                accessibilityLabel="Sign in with Google"
                accessibilityRole="button"
              >
                <View style={styles.providerButtonContent}>
                  <Text style={styles.googleG}>G</Text>
                  <Text style={styles.googleButtonText}>SIGN IN WITH GOOGLE</Text>
                </View>
              </Pressable>
            </View>
          )}
        </View>
      </View>

      {/* Back button */}
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          navigation.goBack();
        }}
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
  screenTitle: {
    fontFamily: fontFamilies.title,
    fontSize: 28,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  // Subscription card
  subscriptionCard: {
    backgroundColor: '#F5F0E1',
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  displayName: {
    fontFamily: fontFamilies.title,
    fontSize: 20,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  guestLabel: {
    fontFamily: fontFamilies.title,
    fontSize: 20,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  planLabel: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: colors.textSecondary,
  },
  planBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  planBadgeText: {
    fontFamily: fontFamilies.title,
    fontSize: 12,
    color: '#FFFFFF',
  },
  upgradeButton: {
    backgroundColor: '#8ECFC0',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  upgradeButtonPressed: {
    opacity: 0.8,
  },
  upgradeButtonText: {
    fontFamily: fontFamilies.title,
    fontSize: 16,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  manageLink: {
    paddingVertical: 4,
  },
  manageLinkText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: '#8ECFC0',
    textDecorationLine: 'underline',
  },
  // Settings section
  sectionTitle: {
    fontFamily: fontFamilies.title,
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    letterSpacing: 0.5,
  },
  menuContainer: {
    backgroundColor: '#F5F0E1',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: spacing.xl,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E0D0',
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  menuItemText: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    color: colors.textPrimary,
  },
  menuItemValue: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: '#B0A898',
  },
  menuItemPressed: {
    opacity: 0.7,
  },
  // Account section
  accountSection: {
    alignItems: 'center',
    paddingBottom: 100,
  },
  signOutButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  signOutText: {
    fontFamily: fontFamilies.title,
    fontSize: 16,
    color: colors.error,
  },
  deleteButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
    marginTop: spacing.sm,
  },
  deleteText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.textLight,
  },
  // Sign-in buttons (not authenticated)
  signInContainer: {
    width: '100%',
    gap: spacing.sm,
  },
  providerButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  appleButton: {
    backgroundColor: '#000000',
    borderRadius: 16,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  appleLogo: {
    fontSize: 20,
    color: '#FFFFFF',
  },
  appleButtonText: {
    fontFamily: fontFamilies.title,
    fontSize: 16,
    color: '#FFFFFF',
  },
  googleButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E0D8C8',
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  googleG: {
    fontSize: 20,
    fontWeight: '700',
    color: '#4285F4',
  },
  googleButtonText: {
    fontFamily: fontFamilies.title,
    fontSize: 16,
    color: colors.textPrimary,
  },
  buttonPressed: {
    opacity: 0.8,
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
