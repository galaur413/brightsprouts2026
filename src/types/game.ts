import { SupportedLanguage } from './user';

export interface GameTile {
  index: number;
  imageUrl: string;
  imageThumbnailUrl: string;
  audioUrl?: string;
  label: string;
}

export interface CustomGame {
  id: string;
  name: string;
  coverImageUrl: string;
  coverImageThumbnailUrl: string;
  tiles: GameTile[];
  isComplete: boolean;
  createdAt: Date;
  updatedAt: Date;
  // Set when this game was imported from another user's share link.
  // Imported games are read-only and do not count against the free-tier limit.
  sourceShareCode?: string;
  sourceOwnerId?: string;
  sourceCreatorName?: string;
}

export interface GamePackTile {
  imageUrl: string;
  imageBundlePath?: string;
  labels: Partial<Record<SupportedLanguage, string>>;
  audioUrls?: Partial<Record<SupportedLanguage, string>>;
}

export interface GamePack {
  id: string;
  name: string;
  slug: string;
  iconUrl: string;
  isBundled: boolean;
  isPremium: boolean;
  version: number;
  sortOrder: number;
  supportedLanguages: SupportedLanguage[];
  tiles: GamePackTile[];
}
