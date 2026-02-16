import { create } from 'zustand';
import type { CustomGame } from '../types';

interface TileCreationData {
  index: number;
  imageUri: string | null;
  audioUri: string | null;
  label: string;
}

export type TileCount = 4 | 6 | 9;

interface GameCreationState {
  name: string;
  coverImageUri: string | null;
  tileCount: TileCount;
  tiles: TileCreationData[];
  currentStep: 1 | 2;

  setName: (name: string) => void;
  setCoverImage: (uri: string) => void;
  setTileCount: (count: TileCount) => void;
  setTileImage: (index: number, uri: string) => void;
  setTileAudio: (index: number, uri: string) => void;
  setTileLabel: (index: number, label: string) => void;
  clearTile: (index: number) => void;
  setStep: (step: 1 | 2) => void;
  isComplete: () => boolean;
  toCustomGame: () => CustomGame;
  reset: () => void;
}

const createEmptyTiles = (count: number = 9): TileCreationData[] =>
  Array.from({ length: count }, (_, index) => ({
    index,
    imageUri: null,
    audioUri: null,
    label: '',
  }));

const initialState = {
  name: '',
  coverImageUri: null as string | null,
  tileCount: 4 as TileCount,
  tiles: createEmptyTiles(4),
  currentStep: 1 as const,
};

export const useGameCreationStore = create<GameCreationState>((set, get) => ({
  ...initialState,

  setName: (name) => {
    set({ name });
  },

  setCoverImage: (uri) => {
    set({ coverImageUri: uri });
  },

  setTileCount: (count) => {
    const currentTiles = get().tiles;
    if (count === currentTiles.length) return;
    if (count > currentTiles.length) {
      // Add more tiles
      const newTiles = [
        ...currentTiles,
        ...createEmptyTiles(count - currentTiles.length).map((t, i) => ({
          ...t,
          index: currentTiles.length + i,
        })),
      ];
      set({ tileCount: count, tiles: newTiles });
    } else {
      // Trim tiles
      set({ tileCount: count, tiles: currentTiles.slice(0, count) });
    }
  },

  setTileImage: (index, uri) => {
    set((state) => ({
      tiles: state.tiles.map((t) =>
        t.index === index ? { ...t, imageUri: uri } : t,
      ),
    }));
  },

  setTileAudio: (index, uri) => {
    set((state) => ({
      tiles: state.tiles.map((t) =>
        t.index === index ? { ...t, audioUri: uri } : t,
      ),
    }));
  },

  setTileLabel: (index, label) => {
    set((state) => ({
      tiles: state.tiles.map((t) =>
        t.index === index ? { ...t, label } : t,
      ),
    }));
  },

  clearTile: (index) => {
    set((state) => ({
      tiles: state.tiles.map((t) =>
        t.index === index
          ? { index, imageUri: null, audioUri: null, label: '' }
          : t,
      ),
    }));
  },

  setStep: (step) => {
    set({ currentStep: step });
  },

  isComplete: () => {
    const state = get();
    if (!state.name.trim()) return false;
    return state.tiles.every(
      (t) => t.imageUri && (t.audioUri || t.label.trim()),
    );
  },

  toCustomGame: (): CustomGame => {
    const state = get();
    const now = new Date();
    return {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: state.name.trim(),
      coverImageUrl: state.coverImageUri || '',
      coverImageThumbnailUrl: state.coverImageUri || '',
      tiles: state.tiles.map((t) => ({
        index: t.index,
        imageUrl: t.imageUri || '',
        imageThumbnailUrl: t.imageUri || '',
        audioUrl: t.audioUri || undefined,
        label: t.label.trim(),
      })),
      isComplete: true,
      createdAt: now,
      updatedAt: now,
    };
  },

  reset: () => {
    set({ ...initialState, tiles: createEmptyTiles(4) });
  },
}));
