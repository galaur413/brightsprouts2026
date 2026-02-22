import storage from '@react-native-firebase/storage';

// ─── Helpers ─────────────────────────────────────────────────────────────────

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
  const ref = storage().ref(
    `users/${userId}/games/${gameId}/tile-${tileIndex}-image.webp`,
  );
  await ref.putFile(uri);
  return ref.getDownloadURL();
};

export const uploadAudio = async (
  userId: string,
  gameId: string,
  tileIndex: number,
  uri: string,
): Promise<string> => {
  if (isRemoteUrl(uri)) return uri;
  const ref = storage().ref(
    `users/${userId}/games/${gameId}/tile-${tileIndex}-audio.aac`,
  );
  await ref.putFile(uri);
  return ref.getDownloadURL();
};

export const uploadCoverImage = async (
  userId: string,
  gameId: string,
  uri: string,
): Promise<string> => {
  if (isRemoteUrl(uri)) return uri;
  const ref = storage().ref(
    `users/${userId}/games/${gameId}/cover-image.webp`,
  );
  await ref.putFile(uri);
  return ref.getDownloadURL();
};

// ─── Delete Operations ──────────────────────────────────────────────────────

export const deleteGameFiles = async (
  userId: string,
  gameId: string,
): Promise<void> => {
  const folderRef = storage().ref(`users/${userId}/games/${gameId}`);
  try {
    const listResult = await folderRef.listAll();
    const deletePromises = listResult.items.map((itemRef) =>
      itemRef.delete().catch(() => {
        // Ignore individual file deletion errors
      }),
    );
    await Promise.all(deletePromises);
  } catch {
    // Folder may not exist if no files were uploaded
  }
};

export const deleteAllUserFiles = async (userId: string): Promise<void> => {
  const userFolderRef = storage().ref(`users/${userId}`);
  try {
    const listResult = await userFolderRef.listAll();

    // Delete files at the root of the user folder
    const rootDeletes = listResult.items.map((itemRef) =>
      itemRef.delete().catch(() => {}),
    );

    // Recursively delete files in subfolders (games/...)
    const folderDeletes = listResult.prefixes.map(async (folderRef) => {
      const subList = await folderRef.listAll();

      // Handle nested folders (games/{gameId}/...)
      const nestedFolderDeletes = subList.prefixes.map(
        async (nestedRef) => {
          const nestedList = await nestedRef.listAll();
          await Promise.all(
            nestedList.items.map((itemRef) =>
              itemRef.delete().catch(() => {}),
            ),
          );
        },
      );

      const subFileDeletes = subList.items.map((itemRef) =>
        itemRef.delete().catch(() => {}),
      );

      await Promise.all([...nestedFolderDeletes, ...subFileDeletes]);
    });

    await Promise.all([...rootDeletes, ...folderDeletes]);
  } catch {
    // User folder may not exist
  }
};
