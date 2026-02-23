/**
 * Ambient type augmentation for getReactNativePersistence.
 *
 * In Firebase v11+ this is exported from the react-native conditional
 * export of firebase/auth. Metro resolves it correctly at runtime, but
 * TypeScript (without react-native condition in tsconfig) cannot see it.
 */
import 'firebase/auth';

declare module 'firebase/auth' {
  export function getReactNativePersistence(
    storage: import('@react-native-async-storage/async-storage').AsyncStorageStatic,
  ): Persistence;
}
