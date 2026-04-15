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
    sharedPacksDeleted: 0,
    blockedCreatorsDeleted: 0,
  };

  try {
    // Step 1: Delete all documents in users/{userId}/customGames subcollection
    results.customGamesDeleted = await deleteSubcollection(uid, "customGames");

    // Step 1b: Delete users/{userId}/blockedCreators subcollection
    results.blockedCreatorsDeleted = await deleteSubcollection(
      uid,
      "blockedCreators"
    );

    // Step 2: Delete the users/{userId} document
    const db = getFirestore();
    await db.collection("users").doc(uid).delete();
    results.userDocDeleted = true;

    // Step 3: Delete all files in Cloud Storage under users/{userId}/
    results.storageFilesDeleted = await deleteUserStorageFiles(uid);

    // Step 4: Cascade-delete any shared packs the user published so their
    // share links stop resolving. We intentionally keep reportedShares
    // docs referencing these packs for audit purposes.
    results.sharedPacksDeleted = await deleteOwnedSharedPacks(uid);

    // Step 5: Log deletion for compliance audit trail
    logger.info(`COPPA data purge completed for user ${uid}`, {
      uid,
      email: user.email ?? "unknown",
      deletedAt: new Date().toISOString(),
      ...results,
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
 * Deletes all sharedPacks/{shareCode} docs owned by the given user.
 */
async function deleteOwnedSharedPacks(userId: string): Promise<number> {
  const db = getFirestore();
  const query = db.collection("sharedPacks").where("ownerId", "==", userId);
  const snapshot = await query.get();
  if (snapshot.empty) return 0;

  const groups: FirebaseFirestore.QueryDocumentSnapshot[][] = [];
  for (let i = 0; i < snapshot.docs.length; i += 400) {
    groups.push(snapshot.docs.slice(i, i + 400));
  }

  for (const group of groups) {
    const batch = db.batch();
    group.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  return snapshot.size;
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
