import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  SupportedLanguage,
  SubscriptionStatus,
  UserProfile,
} from '../types';
import * as firestoreService from '../services/firebase/firestoreService';
import { useAuthStore } from './authStore';

interface UserProfileState {
  displayName: string;
  selectedLanguage: SupportedLanguage;
  subscriptionStatus: SubscriptionStatus;
  audioCuesEnabled: boolean;
  gamesPlayedCount: number;
  hasPromptedForReview: boolean;

  setDisplayName: (name: string) => void;
  setLanguage: (lang: SupportedLanguage) => void;
  setSubscriptionStatus: (status: SubscriptionStatus) => void;
  setAudioCuesEnabled: (enabled: boolean) => void;
  incrementGamesPlayed: () => number;
  markPromptedForReview: () => void;
  syncFromFirestore: (profile: UserProfile) => void;
  reset: () => void;
}

const initialState = {
  displayName: '',
  selectedLanguage: 'en' as SupportedLanguage,
  subscriptionStatus: 'free' as SubscriptionStatus,
  audioCuesEnabled: true,
  gamesPlayedCount: 0,
  hasPromptedForReview: false,
};

// Sync to Firestore only at these milestones to avoid a write per game
const GAMES_PLAYED_SYNC_MILESTONES = new Set([1, 3, 5, 10, 25, 50, 100]);

export const useUserProfileStore = create<UserProfileState>()(
  persist(
    (set, get) => ({
      ...initialState,

      setDisplayName: (name) => {
        set({ displayName: name });
        // Sync to Firestore in background
        const userId = useAuthStore.getState().user?.uid;
        if (userId) {
          firestoreService
            .updateUserProfile(userId, { displayName: name })
            .catch(() => {});
        }
      },

      setLanguage: (lang) => {
        set({ selectedLanguage: lang });
        // Sync to Firestore in background
        const userId = useAuthStore.getState().user?.uid;
        if (userId) {
          firestoreService
            .updateUserProfile(userId, { selectedLanguage: lang })
            .catch(() => {});
        }
      },

      setSubscriptionStatus: (status) => {
        set({ subscriptionStatus: status });
        // Sync to Firestore in background
        const userId = useAuthStore.getState().user?.uid;
        if (userId) {
          firestoreService
            .updateUserProfile(userId, { subscriptionStatus: status })
            .catch(() => {});
        }
      },

      setAudioCuesEnabled: (enabled) => {
        set({ audioCuesEnabled: enabled });
        const userId = useAuthStore.getState().user?.uid;
        if (userId) {
          firestoreService
            .updateUserProfile(userId, { audioCuesEnabled: enabled })
            .catch(() => {});
        }
      },

      incrementGamesPlayed: () => {
        const next = get().gamesPlayedCount + 1;
        set({ gamesPlayedCount: next });
        if (GAMES_PLAYED_SYNC_MILESTONES.has(next)) {
          const userId = useAuthStore.getState().user?.uid;
          if (userId) {
            firestoreService
              .updateUserProfile(userId, { gamesPlayedCount: next })
              .catch(() => {});
          }
        }
        return next;
      },

      markPromptedForReview: () => {
        if (get().hasPromptedForReview) return;
        set({ hasPromptedForReview: true });
        const userId = useAuthStore.getState().user?.uid;
        if (userId) {
          firestoreService
            .updateUserProfile(userId, { hasPromptedForReview: true })
            .catch(() => {});
        }
      },

      syncFromFirestore: (profile) => {
        set({
          displayName: profile.displayName,
          selectedLanguage: profile.selectedLanguage,
          // Do NOT overwrite subscriptionStatus — StoreKit/IAP is the source of truth
          ...(profile.audioCuesEnabled !== undefined && { audioCuesEnabled: profile.audioCuesEnabled }),
          ...(typeof profile.gamesPlayedCount === 'number' && {
            // Take the larger of local vs cloud to survive reinstalls
            gamesPlayedCount: Math.max(get().gamesPlayedCount, profile.gamesPlayedCount),
          }),
          ...(profile.hasPromptedForReview && { hasPromptedForReview: true }),
        });
      },

      reset: () => {
        set(initialState);
      },
    }),
    {
      name: 'brightsprouts-user-profile',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
