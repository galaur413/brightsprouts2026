import { useGameStore } from '../stores/gameStore';
import * as syncService from '../services/firebase/syncService';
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

  // Upload each to cloud (images + audio get uploaded to Storage)
  await Promise.allSettled(
    snapshot.map((game) => syncService.saveGameToCloud(userId, game)),
  );
};
