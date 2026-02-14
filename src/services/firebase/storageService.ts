import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
  listAll,
} from 'firebase/storage';
import { storage } from '../../config/firebase';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const uriToBlob = async (uri: string): Promise<Blob> => {
  const response = await fetch(uri);
  return response.blob();
};

const isRemoteUrl = (uri: string): boolean =>
  uri.startsWith('http://') || uri.startsWith('https://');

// ─── Upload Operations ──────────────────────────────────────────────────────

export const uploadImage = async (
  userId: string,
  gameId: string,
  tileIndex: number,
  uri: string,
): Promise<string> => {
  if (isRemoteUrl(uri)) return uri;
  const storageRef = ref(
    storage,
    `users/${userId}/games/${gameId}/tile-${tileIndex}-image.webp`,
  );
  const blob = await uriToBlob(uri);
  await uploadBytes(storageRef, blob);
  return getDownloadURL(storageRef);
};

export const uploadAudio = async (
  userId: string,
  gameId: string,
  tileIndex: number,
  uri: string,
): Promise<string> => {
  if (isRemoteUrl(uri)) return uri;
  const storageRef = ref(
    storage,
    `users/${userId}/games/${gameId}/tile-${tileIndex}-audio.m4a`,
  );
  const blob = await uriToBlob(uri);
  await uploadBytes(storageRef, blob);
  return getDownloadURL(storageRef);
};

export const uploadCoverImage = async (
  userId: string,
  gameId: string,
  uri: string,
): Promise<string> => {
  if (isRemoteUrl(uri)) return uri;
  const storageRef = ref(
    storage,
    `users/${userId}/games/${gameId}/cover-image.webp`,
  );
  const blob = await uriToBlob(uri);
  await uploadBytes(storageRef, blob);
  return getDownloadURL(storageRef);
};

// ─── Delete Operations ──────────────────────────────────────────────────────

export const deleteGameFiles = async (
  userId: string,
  gameId: string,
): Promise<void> => {
  const folderRef = ref(storage, `users/${userId}/games/${gameId}`);
  try {
    const listResult = await listAll(folderRef);
    const deletePromises = listResult.items.map((itemRef) =>
      deleteObject(itemRef).catch(() => {
        // Ignore individual file deletion errors
      }),
    );
    await Promise.all(deletePromises);
  } catch {
    // Folder may not exist if no files were uploaded
  }
};

export const deleteAllUserFiles = async (userId: string): Promise<void> => {
  const userFolderRef = ref(storage, `users/${userId}`);
  try {
    const listResult = await listAll(userFolderRef);

    // Delete files at the root of the user folder
    const rootDeletes = listResult.items.map((itemRef) =>
      deleteObject(itemRef).catch(() => {}),
    );

    // Recursively delete files in subfolders (games/...)
    const folderDeletes = listResult.prefixes.map(async (folderRef) => {
      const subList = await listAll(folderRef);

      // Handle nested folders (games/{gameId}/...)
      const nestedFolderDeletes = subList.prefixes.map(
        async (nestedRef) => {
          const nestedList = await listAll(nestedRef);
          await Promise.all(
            nestedList.items.map((itemRef) =>
              deleteObject(itemRef).catch(() => {}),
            ),
          );
        },
      );

      const subFileDeletes = subList.items.map((itemRef) =>
        deleteObject(itemRef).catch(() => {}),
      );

      await Promise.all([...nestedFolderDeletes, ...subFileDeletes]);
    });

    await Promise.all([...rootDeletes, ...folderDeletes]);
  } catch {
    // User folder may not exist
  }
};
