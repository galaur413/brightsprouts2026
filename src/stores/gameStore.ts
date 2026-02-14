import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CustomGame, GamePack, SupportedLanguage } from '../types';
import * as syncService from '../services/firebase/syncService';
import { useAuthStore } from './authStore';

interface GameStoreState {
  customGames: CustomGame[];
  bundledPacks: GamePack[];

  addGame: (game: CustomGame) => void;
  updateGame: (gameId: string, updates: Partial<CustomGame>) => void;
  deleteGame: (gameId: string) => void;
  getGame: (gameId: string) => CustomGame | undefined;
  syncFromFirestore: (games: CustomGame[]) => void;
  loadBundledPacks: () => void;
}

const allLanguages: SupportedLanguage[] = ['en', 'es', 'pt', 'de', 'zh'];

const bundledPacksData: GamePack[] = [
  {
    id: 'animals',
    name: 'Animals',
    slug: 'animals',
    iconUrl: '',
    isBundled: true,
    isPremium: false,
    version: 1,
    sortOrder: 1,
    supportedLanguages: allLanguages,
    tiles: [
      { imageUrl: '', labels: { en: 'cat', es: 'gato', pt: 'gato', de: 'Katze', zh: '猫' } },
      { imageUrl: '', labels: { en: 'dog', es: 'perro', pt: 'cachorro', de: 'Hund', zh: '狗' } },
      { imageUrl: '', labels: { en: 'bird', es: 'pajaro', pt: 'passaro', de: 'Vogel', zh: '鸟' } },
      { imageUrl: '', labels: { en: 'fish', es: 'pez', pt: 'peixe', de: 'Fisch', zh: '鱼' } },
      { imageUrl: '', labels: { en: 'horse', es: 'caballo', pt: 'cavalo', de: 'Pferd', zh: '马' } },
      { imageUrl: '', labels: { en: 'cow', es: 'vaca', pt: 'vaca', de: 'Kuh', zh: '牛' } },
      { imageUrl: '', labels: { en: 'pig', es: 'cerdo', pt: 'porco', de: 'Schwein', zh: '猪' } },
      { imageUrl: '', labels: { en: 'chicken', es: 'pollo', pt: 'galinha', de: 'Huhn', zh: '鸡' } },
      { imageUrl: '', labels: { en: 'duck', es: 'pato', pt: 'pato', de: 'Ente', zh: '鸭' } },
    ],
  },
  {
    id: 'colors',
    name: 'Colors',
    slug: 'colors',
    iconUrl: '',
    isBundled: true,
    isPremium: false,
    version: 1,
    sortOrder: 2,
    supportedLanguages: allLanguages,
    tiles: [
      { imageUrl: '', labels: { en: 'red', es: 'rojo', pt: 'vermelho', de: 'rot', zh: '红色' } },
      { imageUrl: '', labels: { en: 'blue', es: 'azul', pt: 'azul', de: 'blau', zh: '蓝色' } },
      { imageUrl: '', labels: { en: 'green', es: 'verde', pt: 'verde', de: 'grun', zh: '绿色' } },
      { imageUrl: '', labels: { en: 'yellow', es: 'amarillo', pt: 'amarelo', de: 'gelb', zh: '黄色' } },
      { imageUrl: '', labels: { en: 'orange', es: 'naranja', pt: 'laranja', de: 'orange', zh: '橙色' } },
      { imageUrl: '', labels: { en: 'purple', es: 'morado', pt: 'roxo', de: 'lila', zh: '紫色' } },
      { imageUrl: '', labels: { en: 'pink', es: 'rosa', pt: 'rosa', de: 'rosa', zh: '粉色' } },
      { imageUrl: '', labels: { en: 'brown', es: 'marron', pt: 'marrom', de: 'braun', zh: '棕色' } },
      { imageUrl: '', labels: { en: 'black', es: 'negro', pt: 'preto', de: 'schwarz', zh: '黑色' } },
    ],
  },
  {
    id: 'foods',
    name: 'Foods',
    slug: 'foods',
    iconUrl: '',
    isBundled: true,
    isPremium: false,
    version: 1,
    sortOrder: 3,
    supportedLanguages: allLanguages,
    tiles: [
      { imageUrl: '', labels: { en: 'apple', es: 'manzana', pt: 'maca', de: 'Apfel', zh: '苹果' } },
      { imageUrl: '', labels: { en: 'banana', es: 'banana', pt: 'banana', de: 'Banane', zh: '香蕉' } },
      { imageUrl: '', labels: { en: 'orange', es: 'naranja', pt: 'laranja', de: 'Orange', zh: '橘子' } },
      { imageUrl: '', labels: { en: 'milk', es: 'leche', pt: 'leite', de: 'Milch', zh: '牛奶' } },
      { imageUrl: '', labels: { en: 'bread', es: 'pan', pt: 'pao', de: 'Brot', zh: '面包' } },
      { imageUrl: '', labels: { en: 'cheese', es: 'queso', pt: 'queijo', de: 'Kase', zh: '奶酪' } },
      { imageUrl: '', labels: { en: 'egg', es: 'huevo', pt: 'ovo', de: 'Ei', zh: '鸡蛋' } },
      { imageUrl: '', labels: { en: 'rice', es: 'arroz', pt: 'arroz', de: 'Reis', zh: '米饭' } },
      { imageUrl: '', labels: { en: 'cake', es: 'pastel', pt: 'bolo', de: 'Kuchen', zh: '蛋糕' } },
    ],
  },
];

export const useGameStore = create<GameStoreState>()(
  persist(
    (set, get) => ({
      customGames: [],
      bundledPacks: bundledPacksData,

      addGame: (game) => {
        // Write to local state immediately
        set((state) => ({
          customGames: [...state.customGames, game],
        }));
        // Sync to cloud in background
        const userId = useAuthStore.getState().user?.uid;
        if (userId) {
          syncService.saveGameToCloud(userId, game).catch(() => {});
        }
      },

      updateGame: (gameId, updates) => {
        // Write to local state immediately
        set((state) => ({
          customGames: state.customGames.map((g) =>
            g.id === gameId ? { ...g, ...updates, updatedAt: new Date() } : g,
          ),
        }));
        // Sync to cloud in background
        const userId = useAuthStore.getState().user?.uid;
        if (userId) {
          const updatedGame = get().customGames.find((g) => g.id === gameId);
          if (updatedGame) {
            syncService
              .updateGameInCloud(userId, gameId, updatedGame)
              .catch(() => {});
          }
        }
      },

      deleteGame: (gameId) => {
        // Remove from local state immediately
        set((state) => ({
          customGames: state.customGames.filter((g) => g.id !== gameId),
        }));
        // Delete from cloud in background
        const userId = useAuthStore.getState().user?.uid;
        if (userId) {
          syncService.deleteGameFromCloud(userId, gameId).catch(() => {});
        }
      },

      getGame: (gameId) => {
        return get().customGames.find((g) => g.id === gameId);
      },

      syncFromFirestore: (games) => {
        set({ customGames: games });
      },

      loadBundledPacks: () => {
        set({ bundledPacks: bundledPacksData });
      },
    }),
    {
      name: 'brightsprouts-games',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        customGames: state.customGames,
      }),
    },
  ),
);
