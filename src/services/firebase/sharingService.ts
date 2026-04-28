import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  addDoc,
  query,
  where,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import { db } from '../../config/firebase';
import type { CustomGame, SharedPack } from '../../types';

// Base32 without ambiguous chars (no 0/O, no 1/I/L) to keep codes readable.
const BASE32_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const SHARE_CODE_LENGTH = 12; // ~60 bits of entropy
const SHARED_PACKS = 'sharedPacks';
const REPORTED_SHARES = 'reportedShares';

// Per-user daily creation cap. Real users won't hit it (creating 10
// distinct 9-tile packs in a day means hours of work); the cap exists
// to bound Cloud Vision spend if a script tries to abuse the system.
// Idempotent re-shares of an existing pack do NOT count.
export const DAILY_SHARE_CREATE_LIMIT = 10;

// ─── Share Code Generation ──────────────────────────────────────────────────

export const generateShareCode = async (): Promise<string> => {
  const bytes = await Crypto.getRandomBytesAsync(SHARE_CODE_LENGTH);
  let code = '';
  for (let i = 0; i < SHARE_CODE_LENGTH; i += 1) {
    code += BASE32_ALPHABET[bytes[i] % BASE32_ALPHABET.length];
  }
  return code;
};

// ─── Create Share ────────────────────────────────────────────────────────────

export const createShare = async (params: {
  ownerId: string;
  creatorDisplayName: string;
  game: CustomGame;
}): Promise<SharedPack> => {
  const { ownerId, creatorDisplayName, game } = params;

  if (!game.isComplete) {
    throw new Error('Only complete games can be shared.');
  }
  if (game.sourceShareCode) {
    throw new Error('Imported games cannot be re-shared.');
  }

  // Ensure all tile media is on remote HTTPS storage. If anything is still
  // local (file:// or content://) the recipient won't be able to download it.
  const hasLocalMedia = game.tiles.some((t) => t.imageUrl && !t.imageUrl.startsWith('http'));
  if (hasLocalMedia) {
    throw new Error(
      'This game has media that has not finished uploading yet. Please try again in a moment.',
    );
  }

  // Idempotency: reuse the existing non-revoked share for this game, if any.
  // Sharing the same pack twice should produce the same code/link.
  const existing = await findActiveShareForGame({ ownerId, gameId: game.id });
  if (existing) return existing;

  // Daily rate limit (counts only NEW share docs created today).
  const todayCount = await countSharesCreatedToday(ownerId);
  if (todayCount >= DAILY_SHARE_CREATE_LIMIT) {
    throw new Error(
      `You've shared ${DAILY_SHARE_CREATE_LIMIT} new packs today. Please try again tomorrow.`,
    );
  }

  const shareCode = await generateShareCode();
  const docRef = doc(db, SHARED_PACKS, shareCode);

  const trimmedName = game.name.trim().slice(0, 100);
  const trimmedCreator = creatorDisplayName.trim().slice(0, 40) || 'A BrightSprouts parent';

  await setDoc(docRef, {
    shareCode,
    ownerId,
    gameId: game.id,
    name: trimmedName,
    coverImageUrl: game.coverImageUrl || '',
    tiles: game.tiles.map((t) => ({
      index: t.index,
      imageUrl: t.imageUrl,
      imageThumbnailUrl: t.imageThumbnailUrl || '',
      audioUrl: t.audioUrl || '',
      label: t.label || '',
    })),
    creatorDisplayName: trimmedCreator,
    createdAt: serverTimestamp(),
    revokedAt: null,
  });

  return {
    shareCode,
    ownerId,
    gameId: game.id,
    name: trimmedName,
    coverImageUrl: game.coverImageUrl || '',
    tiles: game.tiles,
    creatorDisplayName: trimmedCreator,
    createdAt: new Date(),
    revokedAt: null,
  };
};

// Count distinct shares this owner has created in the current rolling 24h.
const countSharesCreatedToday = async (ownerId: string): Promise<number> => {
  const cutoff = Timestamp.fromMillis(Date.now() - 24 * 60 * 60 * 1000);
  const q = query(
    collection(db, SHARED_PACKS),
    where('ownerId', '==', ownerId),
    where('createdAt', '>=', cutoff),
  );
  const snapshot = await getDocs(q);
  return snapshot.size;
};

// Look up a non-revoked share for this owner+game combination.
const findActiveShareForGame = async (params: {
  ownerId: string;
  gameId: string;
}): Promise<SharedPack | null> => {
  const q = query(
    collection(db, SHARED_PACKS),
    where('ownerId', '==', params.ownerId),
    where('gameId', '==', params.gameId),
  );
  const snapshot = await getDocs(q);
  for (const d of snapshot.docs) {
    const data = d.data();
    if (!data.revokedAt) {
      return docToSharedPack(d.id, data);
    }
  }
  return null;
};

// ─── Fetch Share ─────────────────────────────────────────────────────────────

export const getShareByCode = async (rawCode: string): Promise<SharedPack | null> => {
  const shareCode = normalizeShareCode(rawCode);
  if (!shareCode) return null;
  const docRef = doc(db, SHARED_PACKS, shareCode);
  const snapshot = await getDoc(docRef);
  if (!snapshot.exists()) return null;
  return docToSharedPack(shareCode, snapshot.data());
};

// ─── Revoke ──────────────────────────────────────────────────────────────────

export const revokeShare = async (shareCode: string): Promise<void> => {
  const docRef = doc(db, SHARED_PACKS, shareCode);
  await updateDoc(docRef, {
    revokedAt: serverTimestamp(),
  });
};

export const unrevokeShare = async (shareCode: string): Promise<void> => {
  const docRef = doc(db, SHARED_PACKS, shareCode);
  await updateDoc(docRef, {
    revokedAt: null,
  });
};

export const deleteShare = async (shareCode: string): Promise<void> => {
  const docRef = doc(db, SHARED_PACKS, shareCode);
  await deleteDoc(docRef);
};

// Revoke every active (non-revoked) share this owner has for a given game.
// Used when the local game is deleted so share state stays tied to the game.
export const revokeSharesForGame = async (ownerId: string, gameId: string): Promise<void> => {
  const q = query(
    collection(db, SHARED_PACKS),
    where('ownerId', '==', ownerId),
    where('gameId', '==', gameId),
  );
  const snapshot = await getDocs(q);
  await Promise.all(snapshot.docs.filter((d) => !d.data().revokedAt).map((d) => revokeShare(d.id)));
};

// ─── List Owner's Shares ─────────────────────────────────────────────────────

export const listMyShares = async (ownerId: string): Promise<SharedPack[]> => {
  // Rules deny `list` for arbitrary clients — but an owner querying their own
  // shares is permitted because `resource.data.ownerId == request.auth.uid`
  // passes the per-doc check. Sort client-side to avoid needing a composite
  // (ownerId, createdAt) index in Firestore.
  const q = query(collection(db, SHARED_PACKS), where('ownerId', '==', ownerId));
  const snapshot = await getDocs(q);
  const packs = snapshot.docs.map((d) => docToSharedPack(d.id, d.data()));
  packs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return packs;
};

// ─── Report ──────────────────────────────────────────────────────────────────

export const reportShare = async (params: {
  shareCode: string;
  reporterId: string;
  reason: string;
}): Promise<string> => {
  const ref = collection(db, REPORTED_SHARES);
  const docRef = await addDoc(ref, {
    shareCode: params.shareCode,
    reporterId: params.reporterId,
    reason: params.reason.trim().slice(0, 500),
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    createdAt: serverTimestamp(),
  });
  return docRef.id;
};

// ─── Block / Unblock Creator ────────────────────────────────────────────────

export const blockCreator = async (params: {
  userId: string;
  creatorId: string;
}): Promise<void> => {
  const { userId, creatorId } = params;
  const ref = doc(db, 'users', userId, 'blockedCreators', creatorId);
  await setDoc(ref, { blockedAt: serverTimestamp() });
};

export const unblockCreator = async (params: {
  userId: string;
  creatorId: string;
}): Promise<void> => {
  const { userId, creatorId } = params;
  const ref = doc(db, 'users', userId, 'blockedCreators', creatorId);
  await deleteDoc(ref);
};

export const isCreatorBlocked = async (params: {
  userId: string;
  creatorId: string;
}): Promise<boolean> => {
  const { userId, creatorId } = params;
  const ref = doc(db, 'users', userId, 'blockedCreators', creatorId);
  const snapshot = await getDoc(ref);
  return snapshot.exists();
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const normalizeShareCode = (raw: string): string | null => {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z2-9]/g, '');
  if (cleaned.length !== SHARE_CODE_LENGTH) return null;
  return cleaned;
};

const docToSharedPack = (shareCode: string, data: any): SharedPack => ({
  shareCode,
  ownerId: data.ownerId,
  gameId: data.gameId,
  name: data.name,
  coverImageUrl: data.coverImageUrl ?? '',
  tiles: (data.tiles ?? []).map((t: any) => ({
    index: t.index,
    imageUrl: t.imageUrl ?? '',
    imageThumbnailUrl: t.imageThumbnailUrl ?? '',
    audioUrl: t.audioUrl || undefined,
    label: t.label ?? '',
  })),
  creatorDisplayName: data.creatorDisplayName ?? '',
  createdAt: toDate(data.createdAt),
  revokedAt: data.revokedAt ? toDate(data.revokedAt) : null,
});

const toDate = (value: unknown): Date => {
  if (!value) return new Date();
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    return (value as { toDate: () => Date }).toDate();
  }
  return new Date();
};
