import { useEffect } from 'react';
import { useAuthStore } from '../stores/authStore';
import type { RootScreenProps } from '../navigation/types';

type NavigationProp = RootScreenProps<'Loading'>['navigation'];

export const useAuthGuard = (navigation: NavigationProp) => {
  const { isLoading } = useAuthStore();

  useEffect(() => {
    if (isLoading) return;
    navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
  }, [isLoading, navigation]);

  return { isLoading };
};
