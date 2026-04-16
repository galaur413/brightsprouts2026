import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, Platform, Switch } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Icon } from '../components/ui/Icon';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import * as Haptics from 'expo-haptics';
import { colors, spacing } from '../theme';
import { ralewayStyle } from '../theme/typography';
import { useAuthStore } from '../stores/authStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { useGameStore } from '../stores/gameStore';
import * as syncService from '../services/firebase/syncService';
import * as authService from '../services/auth/authService';
import { migrateDeviceGames } from '../utils/migrateDeviceGames';
import * as iapService from '../services/subscription/iapService';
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
  const setSubscriptionStatus = useUserProfileStore((s) => s.setSubscriptionStatus);
  const selectedLanguage = useUserProfileStore((s) => s.selectedLanguage);
  const audioCuesEnabled = useUserProfileStore((s) => s.audioCuesEnabled);
  const setAudioCuesEnabled = useUserProfileStore((s) => s.setAudioCuesEnabled);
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

  const handleAddSharedPack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.navigate('EnterShareCode');
  };

  const handleManageShares = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.navigate('ManageShares');
  };

  const handleUpgrade = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    navigation.navigate('StartTrial', { feature: 'subscription' });
  };

  const handleSignOut = useCallback(() => {
    Alert.alert(
      'Sign Out?',
      'Your games will still be available on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsProcessing(true);
              await signOut();
              resetProfile();
              navigation.popToTop();
            } catch (e) {
              console.warn('Sign-out failed:', e);
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            } finally {
              setIsProcessing(false);
            }
          },
        },
      ],
    );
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
      // Re-authenticate before deletion (Firebase requires recent auth)
      const firebaseUser = authService.getCurrentUser();
      const providerId = firebaseUser?.providerData[0]?.providerId;
      if (providerId === 'apple.com') {
        await authService.reauthenticateWithApple();
      } else if (providerId === 'google.com') {
        await authService.reauthenticateWithGoogle();
      }
      await syncService.deleteAllUserData(user.uid);
      await authService.deleteAccount();
      resetProfile();
      useGameStore.getState().syncFromFirestore([]);
      navigation.popToTop();
    } catch {
      Alert.alert(
        'Error',
        'Failed to delete account. Please try again.',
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

  const backButton = (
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
  );

  return (
    <ScreenContainer scrollable testID="parent-controls-screen" floating={backButton}>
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
            <>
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
              {!isAuthenticated && (
                <Pressable
                  onPress={() => handleSignIn(Platform.OS === 'ios' ? 'apple' : 'google')}
                  disabled={isProcessing}
                  accessibilityLabel="Already have an account? Sign in"
                  accessibilityRole="link"
                  style={styles.alreadyAccountContainer}
                >
                  <Text style={styles.alreadyAccountText}>ALREADY HAVE AN ACCOUNT?</Text>
                </Pressable>
              )}
            </>
          )}
          {subscriptionStatus === 'premium' && (
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                iapService.showManageSubscriptions().catch(() => {});
              }}
              accessibilityLabel="Manage subscription"
              accessibilityRole="button"
              style={styles.manageLink}
            >
              <Text style={styles.manageLinkText}>Manage Subscription</Text>
            </Pressable>
          )}
        </View>

        {/* DEV: Toggle subscription status for simulator testing */}
        {__DEV__ && (
          <Pressable
            onPress={() => {
              const next = subscriptionStatus === 'free' ? 'premium' : 'free';
              setSubscriptionStatus(next);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            }}
            style={({ pressed }) => [
              styles.devToggle,
              pressed && { opacity: 0.7 },
            ]}
            accessibilityLabel="Toggle subscription status (dev only)"
          >
            <Text style={styles.devToggleText}>
              DEV: Tap to switch to {subscriptionStatus === 'free' ? 'PREMIUM' : 'FREE'}
            </Text>
          </Pressable>
        )}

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
            <View style={styles.menuItemLeft}>
              <Icon name="gear" size={20} color="#8ECFC0" />
              <Text style={styles.menuItemText}>Edit My Games</Text>
            </View>
            <Icon name="forward" size={18} color="#B0A898" />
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
            <View style={styles.menuItemLeft}>
              <Icon name="globe" size={20} color="#8ECFC0" />
              <Text style={styles.menuItemText}>Change Language</Text>
            </View>
            <View style={styles.menuItemRight}>
              <Text style={styles.menuItemValue}>{languageLabel}</Text>
              <Icon name="forward" size={18} color="#B0A898" />
            </View>
          </Pressable>

          <View style={styles.menuItem}>
            <View style={styles.menuItemLeft}>
              <Icon name="volume" size={20} color="#8ECFC0" />
              <Text style={styles.menuItemText}>Audio Cues</Text>
            </View>
            <Switch
              value={audioCuesEnabled}
              onValueChange={(value) => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                setAudioCuesEnabled(value);
              }}
              trackColor={{ false: '#D4CFC5', true: '#8ECFC0' }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle audio cues"
            />
          </View>

          <Pressable
            onPress={handleAddSharedPack}
            accessibilityLabel="Add a shared pack"
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.menuItem,
              pressed && styles.menuItemPressed,
            ]}
          >
            <View style={styles.menuItemLeft}>
              <Icon name="plus" size={20} color="#8ECFC0" />
              <Text style={styles.menuItemText}>Add Shared Pack</Text>
            </View>
            <Icon name="forward" size={18} color="#B0A898" />
          </Pressable>

          {(subscriptionStatus === 'premium' || subscriptionStatus === 'trial') && (
            <Pressable
              onPress={handleManageShares}
              accessibilityLabel="Manage your shared packs"
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.menuItem,
                pressed && styles.menuItemPressed,
              ]}
            >
              <View style={styles.menuItemLeft}>
                <Icon name="share" size={20} color="#8ECFC0" />
                <Text style={styles.menuItemText}>My Shared Packs</Text>
              </View>
              <Icon name="forward" size={18} color="#B0A898" />
            </Pressable>
          )}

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
            <View style={styles.menuItemLeft}>
              <Icon name="message" size={20} color="#8ECFC0" />
              <Text style={styles.menuItemText}>Send Feedback</Text>
            </View>
            <Icon name="forward" size={18} color="#B0A898" />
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
          ) : !isAuthenticated && subscriptionStatus === 'premium' ? (
            <>
              <Text style={styles.reAuthHint}>
                Your session expired. Sign in to manage your account.
              </Text>
              <Pressable
                onPress={() => handleSignIn(Platform.OS === 'ios' ? 'apple' : 'google')}
                disabled={isProcessing}
                accessibilityLabel="Sign in to restore account access"
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.reAuthButton,
                  pressed && styles.upgradeButtonPressed,
                ]}
              >
                <Text style={styles.reAuthButtonText}>
                  {Platform.OS === 'ios' ? 'SIGN IN WITH APPLE' : 'SIGN IN WITH GOOGLE'}
                </Text>
              </Pressable>
            </>
          ) : null}
        </View>
      </View>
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
    fontSize: 22,
    ...ralewayStyle('600'),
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
    fontSize: 20,
    ...ralewayStyle('500'),
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  guestLabel: {
    fontSize: 20,
    ...ralewayStyle('600'),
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
    fontSize: 16,
    ...ralewayStyle('600'),
    color: colors.textSecondary,
  },
  planBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  planBadgeText: {
    fontSize: 12,
    ...ralewayStyle('600'),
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
    fontSize: 16,
    ...ralewayStyle('600'),
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  alreadyAccountContainer: {
    alignItems: 'center',
    paddingTop: spacing.md,
  },
  alreadyAccountText: {
    fontSize: 14,
    ...ralewayStyle('600'),
    color: '#5BA89A',
    textDecorationLine: 'underline',
  },
  manageLink: {
    paddingVertical: 4,
  },
  manageLinkText: {
    fontSize: 14,
    ...ralewayStyle('600'),
    color: '#5BA89A',
    textDecorationLine: 'underline',
  },
  // Settings section
  sectionTitle: {
    fontSize: 14,
    ...ralewayStyle('600'),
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
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  menuItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  menuItemText: {
    fontSize: 16,
    ...ralewayStyle('500'),
    color: colors.textPrimary,
  },
  menuItemValue: {
    fontSize: 14,
    ...ralewayStyle('500'),
    color: '#8A7F6F',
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
    fontSize: 16,
    ...ralewayStyle('600'),
    color: colors.error,
  },
  deleteButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
    marginTop: spacing.sm,
  },
  deleteText: {
    fontSize: 14,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
  },
  reAuthHint: {
    fontSize: 14,
    ...ralewayStyle('500'),
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  reAuthButton: {
    backgroundColor: '#8ECFC0',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
  },
  reAuthButtonText: {
    fontSize: 16,
    ...ralewayStyle('600'),
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  devToggle: {
    backgroundColor: '#FFE0B2',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: '#FFB74D',
    borderStyle: 'dashed',
  },
  devToggleText: {
    fontSize: 12,
    ...ralewayStyle('600'),
    color: '#E65100',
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
