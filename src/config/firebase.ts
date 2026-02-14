import { initializeApp } from 'firebase/app';
import {
  initializeAuth,
  getReactNativePersistence,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

// In Firebase v11+, getReactNativePersistence is exported from the
// react-native conditional export of firebase/auth. The Expo/Metro
// bundler resolves this correctly at runtime. If TypeScript does not
// resolve the react-native condition, the ambient declaration in
// src/config/firebase-auth-rn.d.ts provides the type.

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '',
};

/** True when a real Firebase API key is present in environment */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.apiKey.length > 0
);

// When Firebase is not configured, we still need to export something
// for the module to load. The auth/db/storage exports will never be
// used at runtime when isFirebaseConfigured is false — all code paths
// are guarded by isFirebaseConfigured checks in useAuth and useAuthGuard.
const app = isFirebaseConfigured
  ? initializeApp(firebaseConfig)
  : (undefined as any);

export const auth = isFirebaseConfigured
  ? initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    })
  : (undefined as any);

export const db = isFirebaseConfigured
  ? getFirestore(app)
  : (undefined as any);

export const storage = isFirebaseConfigured
  ? getStorage(app)
  : (undefined as any);

export default app;
