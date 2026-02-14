/**
 * Augments the firebase/auth module with the getReactNativePersistence
 * function, which is available from the react-native conditional export
 * at runtime but may not be resolved by TypeScript's default type resolution.
 */
import { Persistence } from 'firebase/auth';

interface ReactNativeAsyncStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

declare module 'firebase/auth' {
  export function getReactNativePersistence(
    storage: ReactNativeAsyncStorage,
  ): Persistence;
}
