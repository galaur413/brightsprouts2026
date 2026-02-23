import * as firestoreService from './firestoreService';
import * as storageService from './storageService';
import { useUserProfileStore } from '../../stores/userProfileStore';
import { useGameStore } from '../../stores/gameStore';
import type { CustomGame } from '../../types';

// ─── Profile Sync ────────────────────────────────────────────────────────────

export const syncUserProfile = async (userId: string): Promise<void> => {
  const profile = await firestoreService.getUserProfile(userId);
  if (profile) {
    const store = useUserProfileStore.getState();
    store.syncFromFirestore(profile);
  }
};

// ─── Custom Games Sync ───────────────────────────────────────────────────────

export const syncCustomGames = async (userId: string): Promise<void> => {
  const games = await firestoreService.getCustomGames(userId);
  if (games.length > 0) {
    const store = useGameStore.getState();
    store.syncFromFirestore(games);
  }
};

// ─── Save Game to Cloud ──────────────────────────────────────────────────────

export const saveGameToCloud = async (
  userId: string,
  game: CustomGame,
): Promise<void> => {
  // Upload media files and get download URLs
  const updatedGame = await uploadGameMedia(userId, game);

  // Save game document to Firestore
  await firestoreService.createCustomGame(userId, updatedGame);
};

// ─── Blocking Save Game with Upload ─────────────────────────────────────────

/**
 * Blocking upload that propagates errors (no silent catch).
 * Uploads all tile images + audio → gets cloud URLs → saves to Firestore.
 * Returns the game with cloud URLs so the caller can update local state.
 */
export const saveGameWithUpload = async (
  userId: string,
  game: CustomGame,
): Promise<CustomGame> => {
  // Upload cover image
  let coverImageUrl = game.coverImageUrl;
  if (coverImageUrl && !isRemoteUrl(coverImageUrl)) {
    coverImageUrl = await storageService.uploadCoverImage(
      userId,
      game.id,
      coverImageUrl,
    );
  }

  // Upload all tile media (blocking — errors propagate)
  const updatedTiles = await Promise.all(
    game.tiles.map(async (tile) => {
      let imageUrl = tile.imageUrl;
      let audioUrl = tile.audioUrl;

      if (imageUrl && !isRemoteUrl(imageUrl)) {
        imageUrl = await storageService.uploadImage(
          userId,
          game.id,
          tile.index,
          imageUrl,
        );
      }

      if (audioUrl && !isRemoteUrl(audioUrl)) {
        audioUrl = await storageService.uploadAudio(
          userId,
          game.id,
          tile.index,
          audioUrl,
        );
      }

      return { ...tile, imageUrl, audioUrl };
    }),
  );

  const updatedGame: CustomGame = {
    ...game,
    coverImageUrl,
    tiles: updatedTiles,
  };

  // Save to Firestore with cloud URLs
  await firestoreService.createCustomGame(userId, updatedGame);

  return updatedGame;
};

// ─── Update Game in Cloud ────────────────────────────────────────────────────

export const updateGameInCloud = async (
  userId: string,
  gameId: string,
  game: CustomGame,
): Promise<void> => {
  const updatedGame = await uploadGameMedia(userId, game);

  // Find the Firestore doc ID that matches the local game ID
  const existingGames = await firestoreService.getCustomGames(userId);
  const existingDoc = existingGames.find((g) => g.id === gameId);

  if (existingDoc) {
    // Update existing doc — use local ID to find the Firestore doc
    // Since docToCustomGame maps localId to id, we need to find by matching
    const gamesSnapshot = await firestoreService.getCustomGames(userId);
    const matchingGame = gamesSnapshot.find((g) => g.id === gameId);
    if (matchingGame) {
      await firestoreService.updateCustomGame(userId, gameId, updatedGame);
    }
  } else {
    // Game does not exist in cloud yet, create it
    await firestoreService.createCustomGame(userId, updatedGame);
  }
};

// ─── Delete Game from Cloud ──────────────────────────────────────────────────

export const deleteGameFromCloud = async (
  userId: string,
  gameId: string,
): Promise<void> => {
  // Delete Storage files first
  await storageService.deleteGameFiles(userId, gameId);

  // Delete Firestore document
  await firestoreService.deleteCustomGame(userId, gameId);
};

// ─── Delete All User Data ────────────────────────────────────────────────────

export const deleteAllUserData = async (userId: string): Promise<void> => {
  // Delete all custom games from Firestore
  const games = await firestoreService.getCustomGames(userId);
  const deletePromises = games.map((game) =>
    firestoreService.deleteCustomGame(userId, game.id),
  );
  await Promise.all(deletePromises);

  // Delete all storage files
  await storageService.deleteAllUserFiles(userId);
};

// ─── Real-time Subscriptions ─────────────────────────────────────────────────

export const subscribeToChanges = (
  userId: string,
): (() => void) => {
  const unsubscribers: (() => void)[] = [];

  // Subscribe to profile changes
  const unsubProfile = firestoreService.onUserProfileSnapshot(
    userId,
    (profile) => {
      if (profile) {
        const store = useUserProfileStore.getState();
        store.syncFromFirestore(profile);
      }
    },
  );
  unsubscribers.push(unsubProfile);

  // Subscribe to custom games changes
  const unsubGames = firestoreService.onCustomGamesSnapshot(
    userId,
    (games) => {
      const store = useGameStore.getState();
      if (games.length > 0 || store.customGames.length === 0) {
        store.syncFromFirestore(games);
      }
    },
  );
  unsubscribers.push(unsubGames);

  // Return combined unsubscribe function
  return () => {
    unsubscribers.forEach((unsub) => unsub());
  };
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const uploadGameMedia = async (
  userId: string,
  game: CustomGame,
): Promise<CustomGame> => {
  // Upload cover image if it is a local URI
  let coverImageUrl = game.coverImageUrl;
  if (coverImageUrl && !isRemoteUrl(coverImageUrl)) {
    try {
      coverImageUrl = await storageService.uploadCoverImage(
        userId,
        game.id,
        coverImageUrl,
      );
    } catch {
      // Keep local URI on upload failure; will retry on next sync
    }
  }

  // Upload tile media
  const updatedTiles = await Promise.all(
    game.tiles.map(async (tile) => {
      let imageUrl = tile.imageUrl;
      let audioUrl = tile.audioUrl;

      if (imageUrl && !isRemoteUrl(imageUrl)) {
        try {
          imageUrl = await storageService.uploadImage(
            userId,
            game.id,
            tile.index,
            imageUrl,
          );
        } catch {
          // Keep local URI on failure
        }
      }

      if (audioUrl && !isRemoteUrl(audioUrl)) {
        try {
          audioUrl = await storageService.uploadAudio(
            userId,
            game.id,
            tile.index,
            audioUrl,
          );
        } catch {
          // Keep local URI on failure
        }
      }

      return {
        ...tile,
        imageUrl,
        audioUrl,
      };
    }),
  );

  return {
    ...game,
    coverImageUrl,
    tiles: updatedTiles,
  };
};

const isRemoteUrl = (uri: string): boolean =>
  uri.startsWith('http://') || uri.startsWith('https://');
