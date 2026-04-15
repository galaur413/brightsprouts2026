import type { GameTile } from './game';

// A published snapshot of one of a user's custom games, addressable by an
// opaque share code. Image/audio URLs inside `tiles` point at the owner's
// Firebase Storage. Revoking sets `revokedAt` which makes the doc look
// "not found" to any client that re-fetches.
export interface SharedPack {
  shareCode: string;
  ownerId: string;
  gameId: string;
  name: string;
  coverImageUrl: string;
  tiles: GameTile[];
  creatorDisplayName: string;
  createdAt: Date;
  revokedAt?: Date | null;
}

export interface ReportedShare {
  id?: string;
  shareCode: string;
  reporterId: string;
  reason: string;
  createdAt: Date;
}
