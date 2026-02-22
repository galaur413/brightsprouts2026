import firestore from '@react-native-firebase/firestore';
import type {
  UserProfile,
  CustomGame,
  GamePack,
  Feedback,
  SupportedLanguage,
  SubscriptionStatus,
} from '../../types';

type Unsubscribe = () => void;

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
  const userRef = firestore().collection('users').doc(userId);
  await userRef.set({
    ...data,
    revenueCatId: '',
    createdAt: firestore.FieldValue.serverTimestamp(),
    updatedAt: firestore.FieldValue.serverTimestamp(),
  });
};

export const getUserProfile = async (
  userId: string,
): Promise<UserProfile | null> => {
  const userRef = firestore().collection('users').doc(userId);
  const snapshot = await userRef.get();
  if (!snapshot.exists) return null;
  return docToUserProfile(snapshot.data()!);
};

export const updateUserProfile = async (
  userId: string,
  data: Partial<
    Pick<UserProfile, 'displayName' | 'selectedLanguage' | 'subscriptionStatus'>
  >,
): Promise<void> => {
  const userRef = firestore().collection('users').doc(userId);
  await userRef.update({
    ...data,
    updatedAt: firestore.FieldValue.serverTimestamp(),
  });
};

export const onUserProfileSnapshot = (
  userId: string,
  callback: (profile: UserProfile | null) => void,
): Unsubscribe => {
  const userRef = firestore().collection('users').doc(userId);
  return userRef.onSnapshot((snapshot) => {
    if (!snapshot.exists) {
      callback(null);
      return;
    }
    callback(docToUserProfile(snapshot.data()!));
  });
};

// ─── Custom Games ────────────────────────────────────────────────────────────

export const createCustomGame = async (
  userId: string,
  game: CustomGame,
): Promise<string> => {
  const gamesRef = firestore().collection('users').doc(userId).collection('customGames');
  const docData = customGameToDoc(game);
  const docRef = await gamesRef.add(docData);
  return docRef.id;
};

export const getCustomGames = async (
  userId: string,
): Promise<CustomGame[]> => {
  const gamesRef = firestore().collection('users').doc(userId).collection('customGames');
  const snapshot = await gamesRef.get();
  return snapshot.docs.map((d) => docToCustomGame(d.id, d.data()));
};

export const updateCustomGame = async (
  userId: string,
  gameId: string,
  data: Partial<CustomGame>,
): Promise<void> => {
  const gameRef = firestore().collection('users').doc(userId).collection('customGames').doc(gameId);
  const updateData: Record<string, unknown> = {
    ...customGamePartialToDoc(data),
    updatedAt: firestore.FieldValue.serverTimestamp(),
  };
  await gameRef.update(updateData);
};

export const deleteCustomGame = async (
  userId: string,
  gameId: string,
): Promise<void> => {
  const gameRef = firestore().collection('users').doc(userId).collection('customGames').doc(gameId);
  await gameRef.delete();
};

export const onCustomGamesSnapshot = (
  userId: string,
  callback: (games: CustomGame[]) => void,
): Unsubscribe => {
  const gamesRef = firestore().collection('users').doc(userId).collection('customGames');
  return gamesRef.onSnapshot((snapshot) => {
    const games = snapshot.docs.map((d) => docToCustomGame(d.id, d.data()));
    callback(games);
  });
};

// ─── Game Packs ──────────────────────────────────────────────────────────────

export const getGamePacks = async (): Promise<GamePack[]> => {
  const packsRef = firestore().collection('gamePacks');
  const snapshot = await packsRef.get();
  return snapshot.docs.map((d) => docToGamePack(d.id, d.data()));
};

export const onGamePacksSnapshot = (
  callback: (packs: GamePack[]) => void,
): Unsubscribe => {
  const packsRef = firestore().collection('gamePacks');
  return packsRef.onSnapshot((snapshot) => {
    const packs = snapshot.docs.map((d) => docToGamePack(d.id, d.data()));
    callback(packs);
  });
};

// ─── Feedback ────────────────────────────────────────────────────────────────

export const submitFeedback = async (
  feedback: Omit<Feedback, 'id' | 'createdAt'>,
): Promise<string> => {
  const feedbackRef = firestore().collection('feedback');
  const docRef = await feedbackRef.add({
    ...feedback,
    createdAt: firestore.FieldValue.serverTimestamp(),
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
  const configRef = firestore().collection('appConfig').doc('global');
  const snapshot = await configRef.get();
  if (!snapshot.exists) return null;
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

const docToUserProfile = (data: Record<string, unknown>): UserProfile => ({
  email: (data.email as string) ?? '',
  displayName: (data.displayName as string) ?? '',
  authProvider: (data.authProvider as UserProfile['authProvider']) ?? 'email',
  selectedLanguage: (data.selectedLanguage as SupportedLanguage) ?? 'en',
  subscriptionStatus: (data.subscriptionStatus as SubscriptionStatus) ?? 'free',
  revenueCatId: (data.revenueCatId as string) ?? '',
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
  createdAt: firestore.FieldValue.serverTimestamp(),
  updatedAt: firestore.FieldValue.serverTimestamp(),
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
  data: Record<string, unknown>,
): CustomGame => ({
  id: (data.localId as string) || docId,
  name: (data.name as string) ?? '',
  coverImageUrl: (data.coverImageUrl as string) ?? '',
  coverImageThumbnailUrl: (data.coverImageThumbnailUrl as string) ?? '',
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
  isComplete: (data.isComplete as boolean) ?? false,
  createdAt: toDate(data.createdAt),
  updatedAt: toDate(data.updatedAt),
});

const docToGamePack = (
  docId: string,
  data: Record<string, unknown>,
): GamePack => ({
  id: docId,
  name: (data.name as string) ?? '',
  slug: (data.slug as string) ?? '',
  iconUrl: (data.iconUrl as string) ?? '',
  isBundled: (data.isBundled as boolean) ?? false,
  isPremium: (data.isPremium as boolean) ?? false,
  version: (data.version as number) ?? 1,
  sortOrder: (data.sortOrder as number) ?? 0,
  supportedLanguages: ((data.supportedLanguages as string[]) ?? ['en']) as SupportedLanguage[],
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
