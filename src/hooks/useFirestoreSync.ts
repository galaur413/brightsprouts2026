import { useEffect, useRef } from 'react';
import { useAuthStore } from '../stores/authStore';
import * as syncService from '../services/firebase/syncService';

/**
 * Sets up Firestore real-time sync when a user is authenticated.
 * Subscribes to profile and custom games listeners on mount.
 * Unsubscribes on unmount or when the user signs out.
 *
 * Call this hook once from LoadingScreen or App root.
 */
export const useFirestoreSync = (): void => {
  const user = useAuthStore((s) => s.user);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!user) {
      // User signed out — clean up existing subscriptions
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
      return;
    }

    // Initial one-time sync to populate stores immediately
    syncService.syncUserProfile(user.uid).catch(() => {
      // Firestore may be offline; the SDK caches data
    });
    syncService.syncCustomGames(user.uid).catch(() => {});

    // Set up real-time listeners
    unsubscribeRef.current = syncService.subscribeToChanges(user.uid);

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [user]);
};
