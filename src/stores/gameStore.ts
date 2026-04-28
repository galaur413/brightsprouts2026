import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CustomGame, GamePack, SupportedLanguage } from '../types';
import * as syncService from '../services/firebase/syncService';
import * as sharingService from '../services/firebase/sharingService';
import { useAuthStore } from './authStore';

interface GameStoreState {
  customGames: CustomGame[];
  bundledPacks: GamePack[];

  addGame: (game: CustomGame) => void;
  addGameLocal: (game: CustomGame) => void;
  updateGame: (gameId: string, updates: Partial<CustomGame>) => void;
  deleteGame: (gameId: string) => void;
  getGame: (gameId: string) => CustomGame | undefined;
  syncFromFirestore: (games: CustomGame[]) => void;
  loadBundledPacks: () => void;
}

const allLanguages: SupportedLanguage[] = ['en', 'es', 'pt', 'de', 'zh'];

const bundledPacksData: GamePack[] = [
  {
    id: 'insects',
    name: 'Insects',
    slug: 'insects',
    iconUrl: 'lady_bug_icon',
    isBundled: true,
    isPremium: false,
    version: 1,
    sortOrder: 1,
    supportedLanguages: allLanguages,
    tiles: [
      {
        imageUrl: '',
        labels: { en: 'ladybug', es: 'mariquita', pt: 'joaninha', de: 'Marienkäfer', zh: '瓢虫' },
      },
      {
        imageUrl: '',
        labels: {
          en: 'butterfly',
          es: 'mariposa',
          pt: 'borboleta',
          de: 'Schmetterling',
          zh: '蝴蝶',
        },
      },
      { imageUrl: '', labels: { en: 'bee', es: 'abeja', pt: 'abelha', de: 'Biene', zh: '蜜蜂' } },
      {
        imageUrl: '',
        labels: { en: 'ant', es: 'hormiga', pt: 'formiga', de: 'Ameise', zh: '蚂蚁' },
      },
      {
        imageUrl: '',
        labels: { en: 'caterpillar', es: 'oruga', pt: 'lagarta', de: 'Raupe', zh: '毛毛虫' },
      },
      {
        imageUrl: '',
        labels: { en: 'dragonfly', es: 'libélula', pt: 'libélula', de: 'Libelle', zh: '蜻蜓' },
      },
      {
        imageUrl: '',
        labels: {
          en: 'grasshopper',
          es: 'saltamontes',
          pt: 'gafanhoto',
          de: 'Heuschrecke',
          zh: '蚱蜢',
        },
      },
      {
        imageUrl: '',
        labels: { en: 'beetle', es: 'escarabajo', pt: 'besouro', de: 'Käfer', zh: '甲虫' },
      },
      {
        imageUrl: '',
        labels: { en: 'snail', es: 'caracol', pt: 'caracol', de: 'Schnecke', zh: '蜗牛' },
      },
    ],
  },
  {
    id: 'jungle-animals',
    name: 'Jungle Animals',
    slug: 'jungle-animals',
    iconUrl: 'monkey_icon',
    isBundled: true,
    isPremium: false,
    version: 1,
    sortOrder: 2,
    supportedLanguages: allLanguages,
    tiles: [
      { imageUrl: '', labels: { en: 'monkey', es: 'mono', pt: 'macaco', de: 'Affe', zh: '猴子' } },
      { imageUrl: '', labels: { en: 'lion', es: 'león', pt: 'leão', de: 'Löwe', zh: '狮子' } },
      {
        imageUrl: '',
        labels: { en: 'elephant', es: 'elefante', pt: 'elefante', de: 'Elefant', zh: '大象' },
      },
      {
        imageUrl: '',
        labels: { en: 'giraffe', es: 'jirafa', pt: 'girafa', de: 'Giraffe', zh: '长颈鹿' },
      },
      { imageUrl: '', labels: { en: 'tiger', es: 'tigre', pt: 'tigre', de: 'Tiger', zh: '老虎' } },
      {
        imageUrl: '',
        labels: { en: 'parrot', es: 'loro', pt: 'papagaio', de: 'Papagei', zh: '鹦鹉' },
      },
      {
        imageUrl: '',
        labels: { en: 'snake', es: 'serpiente', pt: 'cobra', de: 'Schlange', zh: '蛇' },
      },
      {
        imageUrl: '',
        labels: { en: 'toucan', es: 'tucán', pt: 'tucano', de: 'Tukan', zh: '巨嘴鸟' },
      },
      { imageUrl: '', labels: { en: 'frog', es: 'rana', pt: 'sapo', de: 'Frosch', zh: '青蛙' } },
    ],
  },
  {
    id: 'vegetables',
    name: 'Vegetables',
    slug: 'vegetables',
    iconUrl: 'broccoli_icon',
    isBundled: true,
    isPremium: false,
    version: 1,
    sortOrder: 3,
    supportedLanguages: allLanguages,
    tiles: [
      {
        imageUrl: '',
        labels: { en: 'broccoli', es: 'brócoli', pt: 'brócolis', de: 'Brokkoli', zh: '西兰花' },
      },
      {
        imageUrl: '',
        labels: { en: 'carrot', es: 'zanahoria', pt: 'cenoura', de: 'Karotte', zh: '胡萝卜' },
      },
      {
        imageUrl: '',
        labels: { en: 'tomato', es: 'tomate', pt: 'tomate', de: 'Tomate', zh: '番茄' },
      },
      { imageUrl: '', labels: { en: 'corn', es: 'maíz', pt: 'milho', de: 'Mais', zh: '玉米' } },
      {
        imageUrl: '',
        labels: { en: 'pepper', es: 'pimiento', pt: 'pimentão', de: 'Paprika', zh: '辣椒' },
      },
      {
        imageUrl: '',
        labels: { en: 'potato', es: 'patata', pt: 'batata', de: 'Kartoffel', zh: '土豆' },
      },
      {
        imageUrl: '',
        labels: { en: 'cucumber', es: 'pepino', pt: 'pepino', de: 'Gurke', zh: '黄瓜' },
      },
      {
        imageUrl: '',
        labels: { en: 'peas', es: 'guisantes', pt: 'ervilhas', de: 'Erbsen', zh: '豌豆' },
      },
      {
        imageUrl: '',
        labels: { en: 'onion', es: 'cebolla', pt: 'cebola', de: 'Zwiebel', zh: '洋葱' },
      },
    ],
  },
  {
    id: 'nature',
    name: 'Nature',
    slug: 'nature',
    iconUrl: 'mountain_icon',
    isBundled: true,
    isPremium: true,
    version: 1,
    sortOrder: 4,
    supportedLanguages: allLanguages,
    tiles: [
      {
        imageUrl: '',
        labels: { en: 'mountain', es: 'montaña', pt: 'montanha', de: 'Berg', zh: '山' },
      },
      { imageUrl: '', labels: { en: 'tree', es: 'árbol', pt: 'árvore', de: 'Baum', zh: '树' } },
      { imageUrl: '', labels: { en: 'flower', es: 'flor', pt: 'flor', de: 'Blume', zh: '花' } },
      { imageUrl: '', labels: { en: 'sun', es: 'sol', pt: 'sol', de: 'Sonne', zh: '太阳' } },
      { imageUrl: '', labels: { en: 'moon', es: 'luna', pt: 'lua', de: 'Mond', zh: '月亮' } },
      {
        imageUrl: '',
        labels: { en: 'volcano', es: 'volcán', pt: 'vulcão', de: 'Vulkan', zh: '火山' },
      },
      { imageUrl: '', labels: { en: 'river', es: 'río', pt: 'rio', de: 'Fluss', zh: '河' } },
      { imageUrl: '', labels: { en: 'cloud', es: 'nube', pt: 'nuvem', de: 'Wolke', zh: '云' } },
      { imageUrl: '', labels: { en: 'rain', es: 'lluvia', pt: 'chuva', de: 'Regen', zh: '雨' } },
    ],
  },
  {
    id: 'fruits',
    name: 'Fruits',
    slug: 'fruits',
    iconUrl: 'banana_icon',
    isBundled: true,
    isPremium: false,
    version: 1,
    sortOrder: 5,
    supportedLanguages: allLanguages,
    tiles: [
      {
        imageUrl: '',
        labels: { en: 'banana', es: 'banana', pt: 'banana', de: 'Banane', zh: '香蕉' },
      },
      { imageUrl: '', labels: { en: 'apple', es: 'manzana', pt: 'maçã', de: 'Apfel', zh: '苹果' } },
      {
        imageUrl: '',
        labels: { en: 'orange', es: 'naranja', pt: 'laranja', de: 'Orange', zh: '橘子' },
      },
      { imageUrl: '', labels: { en: 'grape', es: 'uva', pt: 'uva', de: 'Traube', zh: '葡萄' } },
      {
        imageUrl: '',
        labels: { en: 'strawberry', es: 'fresa', pt: 'morango', de: 'Erdbeere', zh: '草莓' },
      },
      {
        imageUrl: '',
        labels: { en: 'watermelon', es: 'sandía', pt: 'melancia', de: 'Wassermelone', zh: '西瓜' },
      },
      {
        imageUrl: '',
        labels: { en: 'pineapple', es: 'piña', pt: 'abacaxi', de: 'Ananas', zh: '菠萝' },
      },
      {
        imageUrl: '',
        labels: { en: 'peach', es: 'melocotón', pt: 'pêssego', de: 'Pfirsich', zh: '桃子' },
      },
      {
        imageUrl: '',
        labels: { en: 'cherry', es: 'cereza', pt: 'cereja', de: 'Kirsche', zh: '樱桃' },
      },
    ],
  },
  {
    id: 'sea-animals',
    name: 'Sea Animals',
    slug: 'sea-animals',
    iconUrl: 'fish_icon',
    isBundled: true,
    isPremium: true,
    version: 1,
    sortOrder: 6,
    supportedLanguages: allLanguages,
    tiles: [
      { imageUrl: '', labels: { en: 'fish', es: 'pez', pt: 'peixe', de: 'Fisch', zh: '鱼' } },
      { imageUrl: '', labels: { en: 'whale', es: 'ballena', pt: 'baleia', de: 'Wal', zh: '鲸鱼' } },
      {
        imageUrl: '',
        labels: { en: 'dolphin', es: 'delfín', pt: 'golfinho', de: 'Delfin', zh: '海豚' },
      },
      {
        imageUrl: '',
        labels: { en: 'octopus', es: 'pulpo', pt: 'polvo', de: 'Oktopus', zh: '章鱼' },
      },
      {
        imageUrl: '',
        labels: {
          en: 'seahorse',
          es: 'caballito de mar',
          pt: 'cavalo-marinho',
          de: 'Seepferdchen',
          zh: '海马',
        },
      },
      {
        imageUrl: '',
        labels: { en: 'crab', es: 'cangrejo', pt: 'caranguejo', de: 'Krabbe', zh: '螃蟹' },
      },
      {
        imageUrl: '',
        labels: { en: 'turtle', es: 'tortuga', pt: 'tartaruga', de: 'Schildkröte', zh: '海龟' },
      },
      {
        imageUrl: '',
        labels: {
          en: 'starfish',
          es: 'estrella de mar',
          pt: 'estrela-do-mar',
          de: 'Seestern',
          zh: '海星',
        },
      },
      {
        imageUrl: '',
        labels: { en: 'jellyfish', es: 'medusa', pt: 'agua-viva', de: 'Qualle', zh: '水母' },
      },
    ],
  },
  {
    id: 'farm-animals',
    name: 'Farm Animals',
    slug: 'farm-animals',
    iconUrl: 'pig_icon',
    isBundled: true,
    isPremium: true,
    version: 1,
    sortOrder: 7,
    supportedLanguages: allLanguages,
    tiles: [
      { imageUrl: '', labels: { en: 'pig', es: 'cerdo', pt: 'porco', de: 'Schwein', zh: '猪' } },
      { imageUrl: '', labels: { en: 'cow', es: 'vaca', pt: 'vaca', de: 'Kuh', zh: '牛' } },
      { imageUrl: '', labels: { en: 'chicken', es: 'pollo', pt: 'galinha', de: 'Huhn', zh: '鸡' } },
      { imageUrl: '', labels: { en: 'horse', es: 'caballo', pt: 'cavalo', de: 'Pferd', zh: '马' } },
      { imageUrl: '', labels: { en: 'sheep', es: 'oveja', pt: 'ovelha', de: 'Schaf', zh: '羊' } },
      { imageUrl: '', labels: { en: 'duck', es: 'pato', pt: 'pato', de: 'Ente', zh: '鸭' } },
      { imageUrl: '', labels: { en: 'goat', es: 'cabra', pt: 'cabra', de: 'Ziege', zh: '山羊' } },
      {
        imageUrl: '',
        labels: { en: 'rabbit', es: 'conejo', pt: 'coelho', de: 'Kaninchen', zh: '兔子' },
      },
      { imageUrl: '', labels: { en: 'dog', es: 'perro', pt: 'cachorro', de: 'Hund', zh: '狗' } },
    ],
  },
  {
    id: 'vehicles',
    name: 'Vehicles',
    slug: 'vehicles',
    iconUrl: 'car_icon',
    isBundled: true,
    isPremium: true,
    version: 1,
    sortOrder: 8,
    supportedLanguages: allLanguages,
    tiles: [
      { imageUrl: '', labels: { en: 'car', es: 'coche', pt: 'carro', de: 'Auto', zh: '汽车' } },
      {
        imageUrl: '',
        labels: { en: 'bus', es: 'autobús', pt: 'ônibus', de: 'Bus', zh: '公共汽车' },
      },
      {
        imageUrl: '',
        labels: { en: 'truck', es: 'camión', pt: 'caminhão', de: 'Lastwagen', zh: '卡车' },
      },
      {
        imageUrl: '',
        labels: { en: 'bicycle', es: 'bicicleta', pt: 'bicicleta', de: 'Fahrrad', zh: '自行车' },
      },
      {
        imageUrl: '',
        labels: { en: 'airplane', es: 'avión', pt: 'avião', de: 'Flugzeug', zh: '飞机' },
      },
      { imageUrl: '', labels: { en: 'boat', es: 'barco', pt: 'barco', de: 'Boot', zh: '船' } },
      { imageUrl: '', labels: { en: 'train', es: 'tren', pt: 'trem', de: 'Zug', zh: '火车' } },
      {
        imageUrl: '',
        labels: {
          en: 'helicopter',
          es: 'helicóptero',
          pt: 'helicóptero',
          de: 'Hubschrauber',
          zh: '直升机',
        },
      },
      {
        imageUrl: '',
        labels: { en: 'rocket', es: 'cohete', pt: 'foguete', de: 'Rakete', zh: '火箭' },
      },
    ],
  },
  {
    id: 'numbers-basic',
    name: 'Numbers 1–4',
    slug: 'numbers-basic',
    iconUrl: 'number_1_icon',
    isBundled: true,
    isPremium: false,
    version: 1,
    sortOrder: 9,
    supportedLanguages: allLanguages,
    tiles: [
      { imageUrl: '', labels: { en: 'one', es: 'uno', pt: 'um', de: 'eins', zh: '一' } },
      { imageUrl: '', labels: { en: 'two', es: 'dos', pt: 'dois', de: 'zwei', zh: '二' } },
      { imageUrl: '', labels: { en: 'three', es: 'tres', pt: 'três', de: 'drei', zh: '三' } },
      { imageUrl: '', labels: { en: 'four', es: 'cuatro', pt: 'quatro', de: 'vier', zh: '四' } },
    ],
  },
  {
    id: 'alphabet-basic',
    name: 'ABCs A–D',
    slug: 'alphabet-basic',
    iconUrl: 'letter_a_icon',
    isBundled: true,
    isPremium: false,
    version: 1,
    sortOrder: 10,
    supportedLanguages: ['en'] as SupportedLanguage[],
    tiles: [
      { imageUrl: '', labels: { en: 'A' } },
      { imageUrl: '', labels: { en: 'B' } },
      { imageUrl: '', labels: { en: 'C' } },
      { imageUrl: '', labels: { en: 'D' } },
    ],
  },
  {
    id: 'numbers-full',
    name: 'Numbers 1–9',
    slug: 'numbers-full',
    iconUrl: 'number_5_icon',
    isBundled: true,
    isPremium: true,
    version: 1,
    sortOrder: 11,
    supportedLanguages: allLanguages,
    tiles: [
      { imageUrl: '', labels: { en: 'one', es: 'uno', pt: 'um', de: 'eins', zh: '一' } },
      { imageUrl: '', labels: { en: 'two', es: 'dos', pt: 'dois', de: 'zwei', zh: '二' } },
      { imageUrl: '', labels: { en: 'three', es: 'tres', pt: 'três', de: 'drei', zh: '三' } },
      { imageUrl: '', labels: { en: 'four', es: 'cuatro', pt: 'quatro', de: 'vier', zh: '四' } },
      { imageUrl: '', labels: { en: 'five', es: 'cinco', pt: 'cinco', de: 'fünf', zh: '五' } },
      { imageUrl: '', labels: { en: 'six', es: 'seis', pt: 'seis', de: 'sechs', zh: '六' } },
      { imageUrl: '', labels: { en: 'seven', es: 'siete', pt: 'sete', de: 'sieben', zh: '七' } },
      { imageUrl: '', labels: { en: 'eight', es: 'ocho', pt: 'oito', de: 'acht', zh: '八' } },
      { imageUrl: '', labels: { en: 'nine', es: 'nueve', pt: 'nove', de: 'neun', zh: '九' } },
    ],
  },
  {
    id: 'alphabet-a-i',
    name: 'ABCs A–I',
    slug: 'alphabet-a-i',
    iconUrl: 'letter_e_icon',
    isBundled: true,
    isPremium: true,
    version: 1,
    sortOrder: 12,
    supportedLanguages: ['en'] as SupportedLanguage[],
    tiles: [
      { imageUrl: '', labels: { en: 'A' } },
      { imageUrl: '', labels: { en: 'B' } },
      { imageUrl: '', labels: { en: 'C' } },
      { imageUrl: '', labels: { en: 'D' } },
      { imageUrl: '', labels: { en: 'E' } },
      { imageUrl: '', labels: { en: 'F' } },
      { imageUrl: '', labels: { en: 'G' } },
      { imageUrl: '', labels: { en: 'H' } },
      { imageUrl: '', labels: { en: 'I' } },
    ],
  },
  {
    id: 'alphabet-j-r',
    name: 'ABCs J–R',
    slug: 'alphabet-j-r',
    iconUrl: 'letter_m_icon',
    isBundled: true,
    isPremium: true,
    version: 1,
    sortOrder: 13,
    supportedLanguages: ['en'] as SupportedLanguage[],
    tiles: [
      { imageUrl: '', labels: { en: 'J' } },
      { imageUrl: '', labels: { en: 'K' } },
      { imageUrl: '', labels: { en: 'L' } },
      { imageUrl: '', labels: { en: 'M' } },
      { imageUrl: '', labels: { en: 'N' } },
      { imageUrl: '', labels: { en: 'O' } },
      { imageUrl: '', labels: { en: 'P' } },
      { imageUrl: '', labels: { en: 'Q' } },
      { imageUrl: '', labels: { en: 'R' } },
    ],
  },
  {
    id: 'alphabet-s-z',
    name: 'ABCs S–Z',
    slug: 'alphabet-s-z',
    iconUrl: 'letter_s_icon',
    isBundled: true,
    isPremium: true,
    version: 1,
    sortOrder: 14,
    supportedLanguages: ['en'] as SupportedLanguage[],
    tiles: [
      { imageUrl: '', labels: { en: 'S' } },
      { imageUrl: '', labels: { en: 'T' } },
      { imageUrl: '', labels: { en: 'U' } },
      { imageUrl: '', labels: { en: 'V' } },
      { imageUrl: '', labels: { en: 'W' } },
      { imageUrl: '', labels: { en: 'X' } },
      { imageUrl: '', labels: { en: 'Y' } },
      { imageUrl: '', labels: { en: 'Z' } },
      { imageUrl: '', labels: { en: 'A' } },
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

      addGameLocal: (game) => {
        // Write to local state only — no cloud sync
        // Used when caller handles cloud upload separately
        set((state) => ({
          customGames: [...state.customGames, game],
        }));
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
            syncService.updateGameInCloud(userId, gameId, updatedGame).catch(() => {});
          }
        }
      },

      deleteGame: (gameId) => {
        // Remove from local state immediately
        set((state) => ({
          customGames: state.customGames.filter((g) => g.id !== gameId),
        }));
        // Delete from cloud + revoke any active shares in background.
        // Revoking keeps share state tied to the game so old codes can't
        // be added by new parents after the owner deletes the source.
        const userId = useAuthStore.getState().user?.uid;
        if (userId) {
          syncService.deleteGameFromCloud(userId, gameId).catch(() => {});
          sharingService.revokeSharesForGame(userId, gameId).catch(() => {});
        }
      },

      getGame: (gameId) => {
        return get().customGames.find((g) => g.id === gameId);
      },

      syncFromFirestore: (cloudGames) => {
        const localGames = get().customGames;
        const cloudMap = new Map(cloudGames.map((g) => [g.id, g]));
        const localMap = new Map(localGames.map((g) => [g.id, g]));

        // Deduplicate cloud games (multiple Firestore docs with same localId)
        const dedupedCloudGames = Array.from(cloudMap.values());

        // Merge cloud games with local: prefer cloud but preserve local file URIs
        const mergedCloudGames = dedupedCloudGames.map((cloudGame) => {
          const localGame = localMap.get(cloudGame.id);
          if (!localGame) return cloudGame;

          // Preserve local audio/image URIs where cloud has remote URLs
          const mergedTiles = cloudGame.tiles.map((cloudTile) => {
            const localTile = localGame.tiles.find((lt) => lt.index === cloudTile.index);
            if (!localTile) return cloudTile;
            return {
              ...cloudTile,
              // Keep local file URI if it exists (avoids remote URL playback issues)
              audioUrl: localTile.audioUrl || cloudTile.audioUrl,
              imageUrl: localTile.imageUrl || cloudTile.imageUrl,
              imageThumbnailUrl: localTile.imageThumbnailUrl || cloudTile.imageThumbnailUrl,
            };
          });
          return { ...cloudGame, tiles: mergedTiles };
        });

        // Keep local-only games (not yet uploaded to cloud)
        const localOnlyGames = localGames.filter((g) => !cloudMap.has(g.id));

        set({ customGames: [...mergedCloudGames, ...localOnlyGames] });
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
