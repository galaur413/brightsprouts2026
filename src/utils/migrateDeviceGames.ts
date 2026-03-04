import { useGameStore } from '../stores/gameStore';
import * as syncService from '../services/firebase/syncService';
import * as firestoreService from '../services/firebase/firestoreService';
import type { CustomGame } from '../types';

/**
 * Migrates device-only custom games to the cloud after a user signs in.
 * Call with a snapshot of local games taken BEFORE auth (auth may trigger
 * a Firestore sync that overwrites local state with empty cloud data).
 */
export const migrateDeviceGames = async (
  userId: string,
  snapshot: CustomGame[],
): Promise<void> => {
  if (snapshot.length === 0) return;

  // Restore local games in case Firestore sync already overwrote with empty cloud data
  useGameStore.getState().syncFromFirestore(snapshot);

  // Fetch existing cloud game IDs to skip games already synced
  let existingIds: Set<string>;
  try {
    const cloudGames = await firestoreService.getCustomGames(userId);
    existingIds = new Set(cloudGames.map((g) => g.id));
  } catch {
    existingIds = new Set();
  }

  const newGames = snapshot.filter((game) => !existingIds.has(game.id));
  if (newGames.length === 0) return;

  // Upload only games not already in cloud (setDoc makes this idempotent anyway)
  await Promise.allSettled(
    newGames.map((game) => syncService.saveGameToCloud(userId, game)),
  );
};
