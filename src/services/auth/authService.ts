import auth from '@react-native-firebase/auth';
import type { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';

type User = FirebaseAuthTypes.User;
type Unsubscribe = () => void;

export const signUp = async (
  email: string,
  password: string,
  displayName: string,
): Promise<User> => {
  const credential = await auth().createUserWithEmailAndPassword(email, password);
  await credential.user.updateProfile({ displayName });
  return credential.user;
};

export const signIn = async (
  email: string,
  password: string,
): Promise<User> => {
  const credential = await auth().signInWithEmailAndPassword(email, password);
  return credential.user;
};

export const signOut = async (): Promise<void> => {
  await auth().signOut();
};

export const resetPassword = async (email: string): Promise<void> => {
  await auth().sendPasswordResetEmail(email);
};

export const onAuthStateChanged = (
  callback: (user: User | null) => void,
): Unsubscribe => {
  return auth().onAuthStateChanged(callback);
};

export const getCurrentUser = (): User | null => {
  return auth().currentUser;
};

export const deleteAccount = async (): Promise<void> => {
  const user = auth().currentUser;
  if (user) {
    await user.delete();
  }
};

// ─── Social Auth ────────────────────────────────────────────────────────────

export const signInWithGoogle = async (): Promise<User> => {
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  const idToken = response.data?.idToken;
  if (!idToken) throw new Error('Google Sign-In failed: no ID token');
  const googleCredential = auth.GoogleAuthProvider.credential(idToken);
  const credential = await auth().signInWithCredential(googleCredential);
  return credential.user;
};

export const signInWithApple = async (): Promise<User> => {
  const appleCredential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
  });

  if (!appleCredential.identityToken) {
    throw new Error('Apple Sign-In failed: no identity token');
  }

  const { identityToken, authorizationCode } = appleCredential;
  const oAuthProvider = new auth.OAuthProvider('apple.com');
  const credential = oAuthProvider.credential(
    identityToken,
    authorizationCode ?? undefined,
  );
  const firebaseCredential = await auth().signInWithCredential(credential);

  // Apple only provides the name on first sign-in — update profile if available
  if (appleCredential.fullName) {
    const { givenName, familyName } = appleCredential.fullName;
    const displayName = [givenName, familyName].filter(Boolean).join(' ');
    if (displayName && !firebaseCredential.user.displayName) {
      await firebaseCredential.user.updateProfile({ displayName });
    }
  }

  return firebaseCredential.user;
};
