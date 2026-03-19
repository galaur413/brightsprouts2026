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

  setDisplayName: (name: string) => void;
  setLanguage: (lang: SupportedLanguage) => void;
  setSubscriptionStatus: (status: SubscriptionStatus) => void;
  setAudioCuesEnabled: (enabled: boolean) => void;
  syncFromFirestore: (profile: UserProfile) => void;
  reset: () => void;
}

const initialState = {
  displayName: '',
  selectedLanguage: 'en' as SupportedLanguage,
  subscriptionStatus: 'free' as SubscriptionStatus,
  audioCuesEnabled: true,
};

export const useUserProfileStore = create<UserProfileState>()(
  persist(
    (set) => ({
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

      syncFromFirestore: (profile) => {
        set({
          displayName: profile.displayName,
          selectedLanguage: profile.selectedLanguage,
          // Do NOT overwrite subscriptionStatus — StoreKit/IAP is the source of truth
          ...(profile.audioCuesEnabled !== undefined && { audioCuesEnabled: profile.audioCuesEnabled }),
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
