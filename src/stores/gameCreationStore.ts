import { create } from 'zustand';
import type { CustomGame } from '../types';

interface TileCreationData {
  index: number;
  imageUri: string | null;
  audioUri: string | null;
  label: string;
}

interface GameCreationState {
  name: string;
  coverImageUri: string | null;
  tiles: TileCreationData[];
  currentStep: 1 | 2;

  setName: (name: string) => void;
  setCoverImage: (uri: string) => void;
  setTileImage: (index: number, uri: string) => void;
  setTileAudio: (index: number, uri: string) => void;
  setTileLabel: (index: number, label: string) => void;
  clearTile: (index: number) => void;
  setStep: (step: 1 | 2) => void;
  isComplete: () => boolean;
  toCustomGame: () => CustomGame;
  reset: () => void;
}

const createEmptyTiles = (): TileCreationData[] =>
  Array.from({ length: 9 }, (_, index) => ({
    index,
    imageUri: null,
    audioUri: null,
    label: '',
  }));

const initialState = {
  name: '',
  coverImageUri: null as string | null,
  tiles: createEmptyTiles(),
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
    if (!state.name.trim() || !state.coverImageUri) return false;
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
    set({ ...initialState, tiles: createEmptyTiles() });
  },
}));
