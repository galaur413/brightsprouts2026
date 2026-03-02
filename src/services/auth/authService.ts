import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  updateProfile,
  signInWithCredential,
  reauthenticateWithCredential,
  GoogleAuthProvider,
  OAuthProvider,
  type User,
  type Unsubscribe,
} from 'firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';
import { auth } from '../../config/firebase';

export const signUp = async (
  email: string,
  password: string,
  displayName: string,
): Promise<User> => {
  const credential = await createUserWithEmailAndPassword(
    auth,
    email,
    password,
  );
  await updateProfile(credential.user, { displayName });
  return credential.user;
};

export const signIn = async (
  email: string,
  password: string,
): Promise<User> => {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return credential.user;
};

export const signOut = async (): Promise<void> => {
  await firebaseSignOut(auth);
};

export const resetPassword = async (email: string): Promise<void> => {
  await sendPasswordResetEmail(auth, email);
};

export const onAuthStateChanged = (
  callback: (user: User | null) => void,
): Unsubscribe => {
  return firebaseOnAuthStateChanged(auth, callback);
};

export const getCurrentUser = (): User | null => {
  return auth.currentUser;
};

export const deleteAccount = async (): Promise<void> => {
  const user = auth.currentUser;
  if (user) {
    await user.delete();
  }
};

// ─── Re-authentication (required before account deletion) ───────────────────

export const reauthenticateWithApple = async (): Promise<void> => {
  const user = auth.currentUser;
  if (!user) throw new Error('No user');
  const appleCredential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
  });
  if (!appleCredential.identityToken) throw new Error('No identity token');
  const provider = new OAuthProvider('apple.com');
  const oAuthCredential = provider.credential({
    idToken: appleCredential.identityToken,
    rawNonce: appleCredential.authorizationCode ?? undefined,
  });
  await reauthenticateWithCredential(user, oAuthCredential);
};

export const reauthenticateWithGoogle = async (): Promise<void> => {
  const user = auth.currentUser;
  if (!user) throw new Error('No user');
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  const idToken = response.data?.idToken;
  if (!idToken) throw new Error('No ID token');
  const googleCredential = GoogleAuthProvider.credential(idToken);
  await reauthenticateWithCredential(user, googleCredential);
};

// ─── Social Auth ────────────────────────────────────────────────────────────

export const signInWithGoogle = async (): Promise<User> => {
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  const idToken = response.data?.idToken;
  if (!idToken) throw new Error('Google Sign-In failed: no ID token');
  const googleCredential = GoogleAuthProvider.credential(idToken);
  const credential = await signInWithCredential(auth, googleCredential);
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
  const provider = new OAuthProvider('apple.com');
  const oAuthCredential = provider.credential({
    idToken: identityToken,
    rawNonce: authorizationCode ?? undefined,
  });
  const firebaseCredential = await signInWithCredential(auth, oAuthCredential);

  // Apple only provides the name on first sign-in — update profile if available
  if (appleCredential.fullName) {
    const { givenName, familyName } = appleCredential.fullName;
    const displayName = [givenName, familyName].filter(Boolean).join(' ');
    if (displayName && !firebaseCredential.user.displayName) {
      await updateProfile(firebaseCredential.user, { displayName });
    }
  }

  return firebaseCredential.user;
};
