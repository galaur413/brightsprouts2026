import { useEffect } from 'react';
import { useAuthStore } from '../stores/authStore';
import { isFirebaseConfigured } from '../config/firebase';
import type { RootScreenProps } from '../navigation/types';

type NavigationProp = RootScreenProps<'Loading'>['navigation'];

export const useAuthGuard = (navigation: NavigationProp) => {
  const { isAuthenticated, isLoading } = useAuthStore();

  useEffect(() => {
    if (isLoading) return;

    if (!isFirebaseConfigured || isAuthenticated) {
      // No Firebase = skip auth, go straight to Main for UI testing
      navigation.reset({
        index: 0,
        routes: [{ name: 'Main' }],
      });
    } else {
      navigation.reset({
        index: 0,
        routes: [{ name: 'Auth' }],
      });
    }
  }, [isAuthenticated, isLoading, navigation]);

  return { isLoading };
};
