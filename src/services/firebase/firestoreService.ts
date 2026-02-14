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
  GamePack,
  Feedback,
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
    revenueCatId: '',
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
    Pick<UserProfile, 'displayName' | 'selectedLanguage' | 'subscriptionStatus'>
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
  const docRef = await addDoc(gamesRef, docData);
  return docRef.id;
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

// ─── Game Packs ──────────────────────────────────────────────────────────────

export const getGamePacks = async (): Promise<GamePack[]> => {
  const packsRef = collection(db, 'gamePacks');
  const snapshot = await getDocs(packsRef);
  return snapshot.docs.map((d) => docToGamePack(d.id, d.data()));
};

export const onGamePacksSnapshot = (
  callback: (packs: GamePack[]) => void,
): Unsubscribe => {
  const packsRef = collection(db, 'gamePacks');
  return onSnapshot(packsRef, (snapshot) => {
    const packs = snapshot.docs.map((d) => docToGamePack(d.id, d.data()));
    callback(packs);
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

// ─── App Config ──────────────────────────────────────────────────────────────

export interface AppConfig {
  maintenanceMode: boolean;
  minAppVersion: string;
  trialDays: number;
}

export const getAppConfig = async (): Promise<AppConfig | null> => {
  const configRef = doc(db, 'appConfig', 'global');
  const snapshot = await getDoc(configRef);
  if (!snapshot.exists()) return null;
  return snapshot.data() as AppConfig;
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
  revenueCatId: data.revenueCatId ?? '',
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
  createdAt: toDate(data.createdAt),
  updatedAt: toDate(data.updatedAt),
});

const docToGamePack = (
  docId: string,
  data: DocumentData,
): GamePack => ({
  id: docId,
  name: data.name ?? '',
  slug: data.slug ?? '',
  iconUrl: data.iconUrl ?? '',
  isBundled: data.isBundled ?? false,
  isPremium: data.isPremium ?? false,
  version: data.version ?? 1,
  sortOrder: data.sortOrder ?? 0,
  supportedLanguages: data.supportedLanguages ?? ['en'],
  tiles: Array.isArray(data.tiles)
    ? data.tiles.map(
        (t: Record<string, unknown>) => ({
          imageUrl: (t.imageUrl as string) ?? '',
          imageBundlePath: (t.imageBundlePath as string) || undefined,
          labels: (t.labels as Record<string, string>) ?? { en: '' },
          audioUrls: (t.audioUrls as Record<string, string>) || undefined,
        }),
      )
    : [],
});
