import { useEffect } from 'react';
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

  useEffect(() => {
    if (!isFirebaseConfigured) {
      // No Firebase credentials — skip auth, let authGuard route to Main
      setLoading(false);
      return;
    }

    // Dynamic import to avoid triggering Firebase init when unconfigured
    import('../services/auth/authService').then(({ onAuthStateChanged }) => {
      const unsubscribe = onAuthStateChanged((firebaseUser) => {
        if (firebaseUser) {
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || '',
          });
        } else {
          setUser(null);
        }
        setLoading(false);
      });

      // Store unsubscribe for cleanup
      return unsubscribe;
    }).catch(() => {
      // Firebase failed to initialize — unblock the loading screen
      setLoading(false);
    });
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
