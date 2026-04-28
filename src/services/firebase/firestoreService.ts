import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  onSnapshot,
  serverTimestamp,
  addDoc,
  type Unsubscribe,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import type {
  UserProfile,
  CustomGame,
  Feedback,
  PackRequest,
  SupportedLanguage,
  SubscriptionStatus,
} from '../../types';

// ─── User Profile ────────────────────────────────────────────────────────────

interface CreateUserProfileData {
  email: string;
  displayName: string;
  authProvider: UserProfile['authProvider'];
  selectedLanguage: SupportedLanguage;
  subscriptionStatus: SubscriptionStatus;
}

export const createUserProfile = async (
  userId: string,
  data: CreateUserProfileData,
): Promise<void> => {
  const userRef = doc(db, 'users', userId);
  await setDoc(userRef, {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const getUserProfile = async (
  userId: string,
): Promise<UserProfile | null> => {
  const userRef = doc(db, 'users', userId);
  const snapshot = await getDoc(userRef);
  if (!snapshot.exists()) return null;
  return docToUserProfile(snapshot.data());
};

export const updateUserProfile = async (
  userId: string,
  data: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'selectedLanguage'
      | 'subscriptionStatus'
      | 'audioCuesEnabled'
      | 'gamesPlayedCount'
      | 'hasPromptedForReview'
      | 'premiumViaCode'
    >
  >,
): Promise<void> => {
  const userRef = doc(db, 'users', userId);
  await updateDoc(userRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
};

export const onUserProfileSnapshot = (
  userId: string,
  callback: (profile: UserProfile | null) => void,
): Unsubscribe => {
  const userRef = doc(db, 'users', userId);
  return onSnapshot(userRef, (snapshot) => {
    if (!snapshot.exists()) {
      callback(null);
      return;
    }
    callback(docToUserProfile(snapshot.data()));
  });
};

// ─── Custom Games ────────────────────────────────────────────────────────────

export const createCustomGame = async (
  userId: string,
  game: CustomGame,
): Promise<string> => {
  const gamesRef = collection(db, 'users', userId, 'customGames');
  const docData = customGameToDoc(game);
  const gameRef = doc(gamesRef, game.id);
  await setDoc(gameRef, docData);
  return game.id;
};

export const getCustomGames = async (
  userId: string,
): Promise<CustomGame[]> => {
  const gamesRef = collection(db, 'users', userId, 'customGames');
  const snapshot = await getDocs(gamesRef);
  return snapshot.docs.map((d) => docToCustomGame(d.id, d.data()));
};

export const updateCustomGame = async (
  userId: string,
  gameId: string,
  data: Partial<CustomGame>,
): Promise<void> => {
  const gameRef = doc(db, 'users', userId, 'customGames', gameId);
  const updateData: Record<string, unknown> = {
    ...customGamePartialToDoc(data),
    updatedAt: serverTimestamp(),
  };
  await updateDoc(gameRef, updateData);
};

export const deleteCustomGame = async (
  userId: string,
  gameId: string,
): Promise<void> => {
  const gameRef = doc(db, 'users', userId, 'customGames', gameId);
  await deleteDoc(gameRef);
};

/**
 * One-time cleanup: deduplicate Firestore custom games.
 * Old `addDoc` calls created auto-ID docs; this migrates them to use
 * the game's local ID as the doc ID, then deletes the orphaned auto-ID docs.
 */
export const deduplicateCustomGames = async (
  userId: string,
): Promise<void> => {
  const gamesRef = collection(db, 'users', userId, 'customGames');
  const snapshot = await getDocs(gamesRef);
  if (snapshot.empty) return;

  // Group docs by localId (the game's real ID)
  const groups = new Map<string, { docId: string; data: DocumentData }[]>();
  snapshot.docs.forEach((d) => {
    const data = d.data();
    const localId = (data.localId as string) || d.id;
    const list = groups.get(localId) || [];
    list.push({ docId: d.id, data });
    groups.set(localId, list);
  });

  const promises: Promise<void>[] = [];
  for (const [localId, docs] of groups) {
    // Pick the most recent doc as the canonical version
    const sorted = docs.sort((a, b) => {
      const aTime = toDate(a.data.updatedAt).getTime();
      const bTime = toDate(b.data.updatedAt).getTime();
      return bTime - aTime;
    });
    const canonical = sorted[0];

    // Write canonical data under the correct doc ID (localId)
    if (canonical.docId !== localId) {
      const correctRef = doc(db, 'users', userId, 'customGames', localId);
      promises.push(setDoc(correctRef, canonical.data));
    }

    // Delete all docs that don't match the canonical localId key
    for (const d of docs) {
      if (d.docId !== localId) {
        const oldRef = doc(db, 'users', userId, 'customGames', d.docId);
        promises.push(deleteDoc(oldRef));
      }
    }
  }

  await Promise.all(promises);
};

export const onCustomGamesSnapshot = (
  userId: string,
  callback: (games: CustomGame[]) => void,
): Unsubscribe => {
  const gamesRef = collection(db, 'users', userId, 'customGames');
  return onSnapshot(gamesRef, (snapshot) => {
    const games = snapshot.docs.map((d) => docToCustomGame(d.id, d.data()));
    callback(games);
  });
};

// ─── Feedback ────────────────────────────────────────────────────────────────

export const submitFeedback = async (
  feedback: Omit<Feedback, 'id' | 'createdAt'>,
): Promise<string> => {
  const feedbackRef = collection(db, 'feedback');
  const docRef = await addDoc(feedbackRef, {
    ...feedback,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
};

// ─── Pack Requests ───────────────────────────────────────────────────────────

export const submitPackRequest = async (
  request: Omit<PackRequest, 'id' | 'createdAt'>,
): Promise<string> => {
  const ref = collection(db, 'pack-requests');
  const docRef = await addDoc(ref, {
    ...request,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const toDate = (value: unknown): Date => {
  if (!value) return new Date();
  if (value instanceof Date) return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    return (value as { toDate: () => Date }).toDate();
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return new Date(value);
  }
  return new Date();
};

const docToUserProfile = (data: DocumentData): UserProfile => ({
  email: data.email ?? '',
  displayName: data.displayName ?? '',
  authProvider: data.authProvider ?? 'email',
  selectedLanguage: data.selectedLanguage ?? 'en',
  subscriptionStatus: data.subscriptionStatus ?? 'free',
  audioCuesEnabled: data.audioCuesEnabled,
  gamesPlayedCount: data.gamesPlayedCount,
  hasPromptedForReview: data.hasPromptedForReview,
  premiumViaCode: data.premiumViaCode ?? false,
  createdAt: toDate(data.createdAt),
  updatedAt: toDate(data.updatedAt),
});

const customGameToDoc = (
  game: CustomGame,
): Record<string, unknown> => ({
  name: game.name,
  coverImageUrl: game.coverImageUrl,
  coverImageThumbnailUrl: game.coverImageThumbnailUrl,
  tiles: game.tiles.map((t) => ({
    index: t.index,
    imageUrl: t.imageUrl,
    imageThumbnailUrl: t.imageThumbnailUrl,
    audioUrl: t.audioUrl ?? '',
    label: t.label,
  })),
  isComplete: game.isComplete,
  localId: game.id,
  ...(game.sourceShareCode && { sourceShareCode: game.sourceShareCode }),
  ...(game.sourceOwnerId && { sourceOwnerId: game.sourceOwnerId }),
  ...(game.sourceCreatorName && { sourceCreatorName: game.sourceCreatorName }),
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

const customGamePartialToDoc = (
  data: Partial<CustomGame>,
): Record<string, unknown> => {
  const result: Record<string, unknown> = {};
  if (data.name !== undefined) result.name = data.name;
  if (data.coverImageUrl !== undefined)
    result.coverImageUrl = data.coverImageUrl;
  if (data.coverImageThumbnailUrl !== undefined)
    result.coverImageThumbnailUrl = data.coverImageThumbnailUrl;
  if (data.isComplete !== undefined) result.isComplete = data.isComplete;
  if (data.tiles !== undefined) {
    result.tiles = data.tiles.map((t) => ({
      index: t.index,
      imageUrl: t.imageUrl,
      imageThumbnailUrl: t.imageThumbnailUrl,
      audioUrl: t.audioUrl ?? '',
      label: t.label,
    }));
  }
  return result;
};

const docToCustomGame = (
  docId: string,
  data: DocumentData,
): CustomGame => ({
  id: (data.localId as string) || docId,
  name: data.name ?? '',
  coverImageUrl: data.coverImageUrl ?? '',
  coverImageThumbnailUrl: data.coverImageThumbnailUrl ?? '',
  tiles: Array.isArray(data.tiles)
    ? data.tiles.map(
        (t: Record<string, unknown>) => ({
          index: (t.index as number) ?? 0,
          imageUrl: (t.imageUrl as string) ?? '',
          imageThumbnailUrl: (t.imageThumbnailUrl as string) ?? '',
          audioUrl: (t.audioUrl as string) || undefined,
          label: (t.label as string) ?? '',
        }),
      )
    : [],
  isComplete: data.isComplete ?? false,
  sourceShareCode: (data.sourceShareCode as string) || undefined,
  sourceOwnerId: (data.sourceOwnerId as string) || undefined,
  sourceCreatorName: (data.sourceCreatorName as string) || undefined,
  createdAt: toDate(data.createdAt),
  updatedAt: toDate(data.updatedAt),
});

