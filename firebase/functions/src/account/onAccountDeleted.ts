import { auth } from "firebase-functions/v1";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import * as logger from "firebase-functions/logger";

/**
 * Triggered when a Firebase Auth user is deleted.
 * Performs COPPA-compliant data purge: removes ALL user data
 * from Firestore and Cloud Storage.
 *
 * Uses v1 auth triggers because Gen 2 (v2) does not provide
 * onCreate/onDelete event handlers -- only blocking functions.
 */
export const onAccountDeleted = auth.user().onDelete(async (user) => {
  const uid = user.uid;

  logger.info(`Starting COPPA data purge for user ${uid}`);

  const results = {
    customGamesDeleted: 0,
    userDocDeleted: false,
    storageFilesDeleted: 0,
  };

  try {
    // Step 1: Delete all documents in users/{userId}/customGames subcollection
    results.customGamesDeleted = await deleteSubcollection(uid, "customGames");

    // Step 2: Delete the users/{userId} document
    const db = getFirestore();
    await db.collection("users").doc(uid).delete();
    results.userDocDeleted = true;

    // Step 3: Delete all files in Cloud Storage under users/{userId}/
    results.storageFilesDeleted = await deleteUserStorageFiles(uid);

    // Step 4: Log deletion for compliance audit trail
    logger.info(`COPPA data purge completed for user ${uid}`, {
      uid,
      email: user.email ?? "unknown",
      deletedAt: new Date().toISOString(),
      customGamesDeleted: results.customGamesDeleted,
      userDocDeleted: results.userDocDeleted,
      storageFilesDeleted: results.storageFilesDeleted,
    });
  } catch (error) {
    logger.error(`COPPA data purge failed for user ${uid}`, {
      uid,
      error,
      partialResults: results,
    });
    throw error;
  }
});

/**
 * Deletes all documents in a user's subcollection using batched writes.
 */
async function deleteSubcollection(
  userId: string,
  subcollectionName: string
): Promise<number> {
  const db = getFirestore();
  const collectionRef = db
    .collection("users")
    .doc(userId)
    .collection(subcollectionName);

  let deletedCount = 0;
  const batchSize = 100;

  let query = collectionRef.limit(batchSize);
  let snapshot = await query.get();

  while (!snapshot.empty) {
    const batch = db.batch();
    snapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });
    await batch.commit();
    deletedCount += snapshot.size;

    snapshot = await query.get();
  }

  return deletedCount;
}

/**
 * Deletes all files in Cloud Storage under the users/{userId}/ prefix.
 */
async function deleteUserStorageFiles(userId: string): Promise<number> {
  const bucket = getStorage().bucket();
  const prefix = `users/${userId}/`;

  try {
    const [files] = await bucket.getFiles({ prefix });
    let deletedCount = 0;

    for (const file of files) {
      await file.delete();
      deletedCount++;
    }

    return deletedCount;
  } catch (error) {
    logger.warn(`Storage cleanup for user ${userId} encountered an error`, {
      error: String(error),
    });
    return 0;
  }
}
