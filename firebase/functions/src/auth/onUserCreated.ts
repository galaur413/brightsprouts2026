import { auth } from "firebase-functions/v1";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";

/**
 * Triggered when a new Firebase Auth user is created.
 * Creates a corresponding user profile document in Firestore.
 *
 * Uses v1 auth triggers because Gen 2 (v2) does not provide
 * onCreate/onDelete event handlers -- only blocking functions.
 */
export const onUserCreated = auth.user().onCreate(async (user) => {
  const db = getFirestore();

  const authProvider = getAuthProvider(user.providerData);

  const userProfile = {
    email: user.email ?? "",
    displayName: user.displayName ?? "",
    authProvider,
    selectedLanguage: "en",
    subscriptionStatus: "free",
    revenueCatId: "",
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  try {
    await db.collection("users").doc(user.uid).set(userProfile);
    logger.info(`User profile created for ${user.uid}`, {
      uid: user.uid,
      authProvider,
    });
  } catch (error) {
    logger.error(`Failed to create user profile for ${user.uid}`, { error });
    throw error;
  }
});

/**
 * Determines the auth provider from the user's provider data.
 */
function getAuthProvider(
  providerData: Array<{ providerId: string }>
): string {
  if (providerData.length === 0) {
    return "email";
  }

  const providerId = providerData[0].providerId;

  switch (providerId) {
    case "google.com":
      return "google";
    case "apple.com":
      return "apple";
    case "facebook.com":
      return "facebook";
    case "password":
      return "email";
    default:
      return "email";
  }
}
