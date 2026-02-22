import { create } from 'zustand';
import * as authService from '../services/auth/authService';
import { getFirebaseErrorMessage } from '../utils/firebaseErrors';
import * as firestoreService from '../services/firebase/firestoreService';

interface FirebaseError {
  code: string;
  message: string;
}

interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
}

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  signUp: (
    email: string,
    password: string,
    displayName: string,
  ) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithApple: () => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  setUser: (user: AuthUser | null) => void;
  setLoading: (loading: boolean) => void;
  clearError: () => void;
}

const extractErrorMessage = (error: unknown): string => {
  if (
    error &&
    typeof error === 'object' &&
    'code' in error &&
    typeof (error as FirebaseError).code === 'string'
  ) {
    return getFirebaseErrorMessage((error as FirebaseError).code);
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected error occurred. Please try again';
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  signUp: async (email, password, displayName) => {
    set({ isLoading: true, error: null });
    try {
      const firebaseUser = await authService.signUp(
        email,
        password,
        displayName,
      );
      // Create Firestore user profile
      await firestoreService
        .createUserProfile(firebaseUser.uid, {
          email: firebaseUser.email || email,
          displayName: firebaseUser.displayName || displayName,
          authProvider: 'email',
          selectedLanguage: 'en',
          subscriptionStatus: 'free',
        })
        .catch(() => {
          // Non-blocking: profile creation can be retried
        });
      set({
        user: {
          uid: firebaseUser.uid,
          email: firebaseUser.email || email,
          displayName: firebaseUser.displayName || displayName,
        },
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({
        error: extractErrorMessage(error),
        isLoading: false,
      });
      throw error;
    }
  },

  signIn: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const firebaseUser = await authService.signIn(email, password);
      set({
        user: {
          uid: firebaseUser.uid,
          email: firebaseUser.email || email,
          displayName: firebaseUser.displayName || '',
        },
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({
        error: extractErrorMessage(error),
        isLoading: false,
      });
      throw error;
    }
  },

  signInWithGoogle: async () => {
    set({ isLoading: true, error: null });
    try {
      const firebaseUser = await authService.signInWithGoogle();
      await firestoreService
        .createUserProfile(firebaseUser.uid, {
          email: firebaseUser.email || '',
          displayName: firebaseUser.displayName || '',
          authProvider: 'google',
          selectedLanguage: 'en',
          subscriptionStatus: 'free',
        })
        .catch(() => {});
      set({
        user: {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          displayName: firebaseUser.displayName || '',
        },
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({
        error: extractErrorMessage(error),
        isLoading: false,
      });
      throw error;
    }
  },

  signInWithApple: async () => {
    set({ isLoading: true, error: null });
    try {
      const firebaseUser = await authService.signInWithApple();
      await firestoreService
        .createUserProfile(firebaseUser.uid, {
          email: firebaseUser.email || '',
          displayName: firebaseUser.displayName || '',
          authProvider: 'apple',
          selectedLanguage: 'en',
          subscriptionStatus: 'free',
        })
        .catch(() => {});
      set({
        user: {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          displayName: firebaseUser.displayName || '',
        },
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({
        error: extractErrorMessage(error),
        isLoading: false,
      });
      throw error;
    }
  },

  signOut: async () => {
    set({ isLoading: true, error: null });
    try {
      await authService.signOut();
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    } catch (error) {
      set({
        error: extractErrorMessage(error),
        isLoading: false,
      });
      throw error;
    }
  },

  resetPassword: async (email) => {
    set({ isLoading: true, error: null });
    try {
      await authService.resetPassword(email);
      set({ isLoading: false });
    } catch (error) {
      set({
        error: extractErrorMessage(error),
        isLoading: false,
      });
      throw error;
    }
  },

  setUser: (user) => {
    set({
      user,
      isAuthenticated: user !== null,
    });
  },

  setLoading: (loading) => {
    set({ isLoading: loading });
  },

  clearError: () => {
    set({ error: null });
  },
}));
