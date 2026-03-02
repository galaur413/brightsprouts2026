import { useEffect, useRef } from 'react';
import { useAuthStore } from '../stores/authStore';
import { isFirebaseConfigured } from '../config/firebase';

export const useAuth = () => {
  const {
    user,
    isAuthenticated,
    isLoading,
    error,
    signUp,
    signIn,
    signOut,
    setUser,
    setLoading,
    clearError,
  } = useAuthStore();

  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      // No Firebase credentials — skip auth, let authGuard route to Main
      setLoading(false);
      return;
    }

    let resolved = false;
    const resolve = () => {
      if (!resolved) {
        resolved = true;
        setLoading(false);
      }
    };

    // Fallback: if onAuthStateChanged never fires, unblock after 5s
    const timeout = setTimeout(resolve, 5000);

    // Dynamic import to avoid triggering Firebase init when unconfigured
    import('../services/auth/authService').then(({ onAuthStateChanged }) => {
      const unsubscribe = onAuthStateChanged((firebaseUser) => {
        clearTimeout(timeout);
        if (firebaseUser) {
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || '',
          });
        } else {
          setUser(null);
        }
        resolve();
      });

      // Store unsubscribe for cleanup
      unsubscribeRef.current = unsubscribe;
    }).catch(() => {
      // Firebase failed to initialize — unblock the loading screen
      clearTimeout(timeout);
      resolve();
    });

    return () => {
      clearTimeout(timeout);
      unsubscribeRef.current?.();
    };
  }, [setUser, setLoading]);

  return {
    user,
    isAuthenticated,
    isLoading,
    error,
    signUp,
    signIn,
    signOut,
    clearError,
  };
};
