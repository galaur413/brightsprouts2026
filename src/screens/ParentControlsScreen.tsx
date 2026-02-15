import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Pressable, Alert } from 'react-native';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { Header } from '../components/layout/Header';
import { Typography } from '../components/ui/Typography';
import { Icon } from '../components/ui/Icon';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import * as Haptics from 'expo-haptics';
import { colors, spacing, borderRadius, touchTargets } from '../theme';
import { useAuthStore } from '../stores/authStore';
import { useUserProfileStore } from '../stores/userProfileStore';
import { useGameStore } from '../stores/gameStore';
import * as syncService from '../services/firebase/syncService';
import { deleteUser } from 'firebase/auth';
import { auth } from '../config/firebase';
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

interface MenuItemProps {
  label: string;
  value?: string;
  onPress: () => void;
  accessibilityLabel: string;
}

const MenuItem: React.FC<MenuItemProps> = ({
  label,
  value,
  onPress,
  accessibilityLabel,
}) => (
  <Pressable
    onPress={() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      onPress();
    }}
    accessibilityLabel={accessibilityLabel}
    accessibilityRole="button"
    style={({ pressed }) => [
      styles.menuItem,
      pressed && styles.menuItemPressed,
    ]}
  >
    <Typography variant="body" color={colors.textPrimary}>
      {label}
    </Typography>
    <View style={styles.menuItemRight}>
      {value ? (
        <Typography variant="caption" color={colors.textLight} style={styles.menuItemValue}>
          {value}
        </Typography>
      ) : null}
      <Icon name="back" size={20} color={colors.textLight} />
    </View>
  </Pressable>
);

export const ParentControlsScreen: React.FC<ParentControlsScreenProps> = ({
  navigation,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const signOut = useAuthStore((s) => s.signOut);
  const user = useAuthStore((s) => s.user);
  const subscriptionStatus = useUserProfileStore(
    (s) => s.subscriptionStatus,
  );
  const selectedLanguage = useUserProfileStore((s) => s.selectedLanguage);
  const displayName = useUserProfileStore((s) => s.displayName);
  const resetProfile = useUserProfileStore((s) => s.reset);

  const handleEditMyGames = () => {
    navigation.navigate('EditMyGames');
  };

  const handleChangeLanguage = () => {
    navigation.navigate('LanguageSelection');
  };

  const handleSendFeedback = () => {
    navigation.navigate('Feedback');
  };

  const handleSignOut = useCallback(async () => {
    try {
      setIsProcessing(true);
      await signOut();
      resetProfile();
      const parent = navigation.getParent();
      if (parent) {
        parent.reset({
          index: 0,
          routes: [{ name: 'Auth', params: { screen: 'SignUp' } }],
        });
      }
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
            // Second confirmation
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
      // 1. Delete all user data from Firestore and Storage
      await syncService.deleteAllUserData(user.uid);

      // 2. Delete Firebase Auth account
      const currentUser = auth.currentUser;
      if (currentUser) {
        await deleteUser(currentUser);
      }

      // 3. Reset stores and navigate to Auth
      resetProfile();
      const parent = navigation.getParent();
      if (parent) {
        parent.reset({
          index: 0,
          routes: [{ name: 'Auth', params: { screen: 'SignUp' } }],
        });
      }
    } catch {
      Alert.alert(
        'Error',
        'Failed to delete account. You may need to sign in again before deleting your account.',
      );
    } finally {
      setIsProcessing(false);
    }
  }, [user, resetProfile, navigation]);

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

  return (
    <ScreenContainer
      scrollable
      testID="parent-controls-screen"
    >
      <Header
        title="Parent Controls"
        showBack
        onBack={() => navigation.goBack()}
      />
      <View style={styles.content}>
        {displayName ? (
          <Typography
            variant="h3"
            style={styles.sectionTitle}
          >
            {displayName}
          </Typography>
        ) : null}

        <Typography
          variant="caption"
          color={colors.textSecondary}
          style={styles.statusLabel}
        >
          Plan: {statusLabel}
        </Typography>

        <Typography
          variant="h3"
          style={styles.sectionTitle}
        >
          Settings
        </Typography>

        <View style={styles.menuContainer}>
          <MenuItem
            label="Edit My Games"
            onPress={handleEditMyGames}
            accessibilityLabel="Edit my games"
          />
          <MenuItem
            label="Change Language"
            value={languageLabel}
            onPress={handleChangeLanguage}
            accessibilityLabel="Change language"
          />
          <MenuItem
            label="Send Feedback"
            onPress={handleSendFeedback}
            accessibilityLabel="Send feedback"
          />
        </View>

        <View style={styles.signOutContainer}>
          {isProcessing ? (
            <LoadingSpinner size="sm" color={colors.textLight} />
          ) : (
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
                <Typography variant="bodyBold" color={colors.error}>
                  Sign Out
                </Typography>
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
                <Typography variant="caption" color={colors.textLight}>
                  Delete Account
                </Typography>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
  statusLabel: {
    marginBottom: spacing.lg,
  },
  menuContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    minHeight: touchTargets.comfortable,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  menuItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuItemValue: {
    marginRight: spacing.xs,
  },
  menuItemPressed: {
    opacity: 0.7,
  },
  signOutContainer: {
    marginTop: spacing.xxl,
    alignItems: 'center',
  },
  signOutButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  deleteButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
    marginTop: spacing.md,
  },
});
