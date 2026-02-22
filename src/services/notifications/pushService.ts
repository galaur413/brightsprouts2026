// Push notifications — stubbed out (native Firebase removed for build compatibility).
// Can be re-implemented with expo-notifications when needed.

export const requestPermission = async (): Promise<boolean> => {
  return false;
};

export const registerToken = async (_userId: string): Promise<void> => {
  // No-op without native Firebase messaging
};

export const setupTokenRefresh = (_userId: string): (() => void) => {
  return () => {};
};

export const setupForegroundHandler = (): (() => void) => {
  return () => {};
};

export const setupBackgroundHandler = (): void => {
  // No-op without native Firebase messaging
};
