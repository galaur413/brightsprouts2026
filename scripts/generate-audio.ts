/**
 * Generate word-only TTS audio clips using OpenAI TTS
 * Usage: npx tsx scripts/generate-audio.ts
 * Requires: OPENAI_API_KEY in .env
 */
import OpenAI from 'openai';
import * as fs from 'fs';
import * as path from 'path';
import 'dotenv/config';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

type LangKey = 'en' | 'es' | 'pt' | 'de' | 'zh';
const LANGUAGES: LangKey[] = ['en', 'es', 'pt', 'de', 'zh'];

// All pack data with translations (mirrors gameStore.ts)
const PACK_DATA: Record<string, Array<Record<LangKey, string>>> = {
  'insects': [
    { en: 'ladybug', es: 'mariquita', pt: 'joaninha', de: 'Marienkafer', zh: '瓢虫' },
    { en: 'butterfly', es: 'mariposa', pt: 'borboleta', de: 'Schmetterling', zh: '蝴蝶' },
    { en: 'bee', es: 'abeja', pt: 'abelha', de: 'Biene', zh: '蜜蜂' },
    { en: 'ant', es: 'hormiga', pt: 'formiga', de: 'Ameise', zh: '蚂蚁' },
    { en: 'caterpillar', es: 'oruga', pt: 'lagarta', de: 'Raupe', zh: '毛毛虫' },
    { en: 'dragonfly', es: 'libelula', pt: 'libelula', de: 'Libelle', zh: '蜻蜓' },
    { en: 'grasshopper', es: 'saltamontes', pt: 'gafanhoto', de: 'Heuschrecke', zh: '蚱蜢' },
    { en: 'beetle', es: 'escarabajo', pt: 'besouro', de: 'Kafer', zh: '甲虫' },
    { en: 'snail', es: 'caracol', pt: 'caracol', de: 'Schnecke', zh: '蜗牛' },
  ],
  'jungle-animals': [
    { en: 'monkey', es: 'mono', pt: 'macaco', de: 'Affe', zh: '猴子' },
    { en: 'lion', es: 'leon', pt: 'leao', de: 'Lowe', zh: '狮子' },
    { en: 'elephant', es: 'elefante', pt: 'elefante', de: 'Elefant', zh: '大象' },
    { en: 'giraffe', es: 'jirafa', pt: 'girafa', de: 'Giraffe', zh: '长颈鹿' },
    { en: 'tiger', es: 'tigre', pt: 'tigre', de: 'Tiger', zh: '老虎' },
    { en: 'parrot', es: 'loro', pt: 'papagaio', de: 'Papagei', zh: '鹦鹉' },
    { en: 'snake', es: 'serpiente', pt: 'cobra', de: 'Schlange', zh: '蛇' },
    { en: 'toucan', es: 'tucan', pt: 'tucano', de: 'Tukan', zh: '巨嘴鸟' },
    { en: 'frog', es: 'rana', pt: 'sapo', de: 'Frosch', zh: '青蛙' },
  ],
  'vegetables': [
    { en: 'broccoli', es: 'brocoli', pt: 'brocolis', de: 'Brokkoli', zh: '西兰花' },
    { en: 'carrot', es: 'zanahoria', pt: 'cenoura', de: 'Karotte', zh: '胡萝卜' },
    { en: 'tomato', es: 'tomate', pt: 'tomate', de: 'Tomate', zh: '番茄' },
    { en: 'corn', es: 'maiz', pt: 'milho', de: 'Mais', zh: '玉米' },
    { en: 'pepper', es: 'pimiento', pt: 'pimentao', de: 'Paprika', zh: '辣椒' },
    { en: 'potato', es: 'patata', pt: 'batata', de: 'Kartoffel', zh: '土豆' },
    { en: 'cucumber', es: 'pepino', pt: 'pepino', de: 'Gurke', zh: '黄瓜' },
    { en: 'peas', es: 'guisantes', pt: 'ervilhas', de: 'Erbsen', zh: '豌豆' },
    { en: 'onion', es: 'cebolla', pt: 'cebola', de: 'Zwiebel', zh: '洋葱' },
  ],
  'nature': [
    { en: 'mountain', es: 'montana', pt: 'montanha', de: 'Berg', zh: '山' },
    { en: 'tree', es: 'arbol', pt: 'arvore', de: 'Baum', zh: '树' },
    { en: 'flower', es: 'flor', pt: 'flor', de: 'Blume', zh: '花' },
    { en: 'sun', es: 'sol', pt: 'sol', de: 'Sonne', zh: '太阳' },
    { en: 'moon', es: 'luna', pt: 'lua', de: 'Mond', zh: '月亮' },
    { en: 'volcano', es: 'volcán', pt: 'vulcão', de: 'Vulkan', zh: '火山' },
    { en: 'river', es: 'rio', pt: 'rio', de: 'Fluss', zh: '河' },
    { en: 'cloud', es: 'nube', pt: 'nuvem', de: 'Wolke', zh: '云' },
    { en: 'rain', es: 'lluvia', pt: 'chuva', de: 'Regen', zh: '雨' },
  ],
  'fruits': [
    { en: 'banana', es: 'banana', pt: 'banana', de: 'Banane', zh: '香蕉' },
    { en: 'apple', es: 'manzana', pt: 'maca', de: 'Apfel', zh: '苹果' },
    { en: 'orange', es: 'naranja', pt: 'laranja', de: 'Orange', zh: '橘子' },
    { en: 'grape', es: 'uva', pt: 'uva', de: 'Traube', zh: '葡萄' },
    { en: 'strawberry', es: 'fresa', pt: 'morango', de: 'Erdbeere', zh: '草莓' },
    { en: 'watermelon', es: 'sandia', pt: 'melancia', de: 'Wassermelone', zh: '西瓜' },
    { en: 'pineapple', es: 'pina', pt: 'abacaxi', de: 'Ananas', zh: '菠萝' },
    { en: 'peach', es: 'melocoton', pt: 'pessego', de: 'Pfirsich', zh: '桃子' },
    { en: 'cherry', es: 'cereza', pt: 'cereja', de: 'Kirsche', zh: '樱桃' },
  ],
  'sea-animals': [
    { en: 'fish', es: 'pez', pt: 'peixe', de: 'Fisch', zh: '鱼' },
    { en: 'whale', es: 'ballena', pt: 'baleia', de: 'Wal', zh: '鲸鱼' },
    { en: 'dolphin', es: 'delfin', pt: 'golfinho', de: 'Delfin', zh: '海豚' },
    { en: 'octopus', es: 'pulpo', pt: 'polvo', de: 'Oktopus', zh: '章鱼' },
    { en: 'seahorse', es: 'caballito de mar', pt: 'cavalo-marinho', de: 'Seepferdchen', zh: '海马' },
    { en: 'crab', es: 'cangrejo', pt: 'caranguejo', de: 'Krabbe', zh: '螃蟹' },
    { en: 'turtle', es: 'tortuga', pt: 'tartaruga', de: 'Schildkrote', zh: '海龟' },
    { en: 'starfish', es: 'estrella de mar', pt: 'estrela-do-mar', de: 'Seestern', zh: '海星' },
    { en: 'jellyfish', es: 'medusa', pt: 'agua-viva', de: 'Qualle', zh: '水母' },
  ],
  'farm-animals': [
    { en: 'pig', es: 'cerdo', pt: 'porco', de: 'Schwein', zh: '猪' },
    { en: 'cow', es: 'vaca', pt: 'vaca', de: 'Kuh', zh: '牛' },
    { en: 'chicken', es: 'pollo', pt: 'galinha', de: 'Huhn', zh: '鸡' },
    { en: 'horse', es: 'caballo', pt: 'cavalo', de: 'Pferd', zh: '马' },
    { en: 'sheep', es: 'oveja', pt: 'ovelha', de: 'Schaf', zh: '羊' },
    { en: 'duck', es: 'pato', pt: 'pato', de: 'Ente', zh: '鸭' },
    { en: 'goat', es: 'cabra', pt: 'cabra', de: 'Ziege', zh: '山羊' },
    { en: 'rabbit', es: 'conejo', pt: 'coelho', de: 'Kaninchen', zh: '兔子' },
    { en: 'dog', es: 'perro', pt: 'cachorro', de: 'Hund', zh: '狗' },
  ],
  'vehicles': [
    { en: 'car', es: 'coche', pt: 'carro', de: 'Auto', zh: '汽车' },
    { en: 'bus', es: 'autobus', pt: 'onibus', de: 'Bus', zh: '公共汽车' },
    { en: 'truck', es: 'camion', pt: 'caminhao', de: 'Lastwagen', zh: '卡车' },
    { en: 'bicycle', es: 'bicicleta', pt: 'bicicleta', de: 'Fahrrad', zh: '自行车' },
    { en: 'airplane', es: 'avion', pt: 'aviao', de: 'Flugzeug', zh: '飞机' },
    { en: 'boat', es: 'barco', pt: 'barco', de: 'Boot', zh: '船' },
    { en: 'train', es: 'tren', pt: 'trem', de: 'Zug', zh: '火车' },
    { en: 'helicopter', es: 'helicoptero', pt: 'helicoptero', de: 'Hubschrauber', zh: '直升机' },
    { en: 'rocket', es: 'cohete', pt: 'foguete', de: 'Rakete', zh: '火箭' },
  ],
};

const OUTPUT_DIR = path.join(__dirname, '..', 'assets', 'audio');
const REQUIRE_MAP_PATH = path.join(__dirname, '..', 'src', 'assets', 'tileAudio.ts');

async function generateAudio(text: string, outputPath: string): Promise<void> {
  const response = await openai.audio.speech.create({
    model: 'tts-1-hd',
    voice: 'nova',
    input: text,
    response_format: 'mp3',
    speed: 0.9,
  });

  const buffer = Buffer.from(await response.arrayBuffer());
  fs.writeFileSync(outputPath, buffer);
}

async function main() {
  console.log('=== BrightSprouts Audio Generator ===\n');

  if (!process.env.OPENAI_API_KEY) {
    console.error('Error: OPENAI_API_KEY not found in .env');
    process.exit(1);
  }

  let total = 0;
  let completed = 0;
  for (const tiles of Object.values(PACK_DATA)) total += tiles.length * LANGUAGES.length;

  const requireEntries: Record<string, Record<string, Record<string, string>>> = {};

  for (const [packId, tiles] of Object.entries(PACK_DATA)) {
    requireEntries[packId] = {};
    console.log(`\n[${packId}]`);

    for (const lang of LANGUAGES) {
      const langDir = path.join(OUTPUT_DIR, packId, lang);
      fs.mkdirSync(langDir, { recursive: true });
      requireEntries[packId][lang] = {};

      for (const tile of tiles) {
        const enLabel = tile.en;
        const spokenWord = tile[lang];
        const outputPath = path.join(langDir, `${enLabel}.mp3`);

        requireEntries[packId][lang][enLabel] =
          `require('../../assets/audio/${packId}/${lang}/${enLabel}.mp3')`;

        if (fs.existsSync(outputPath)) {
          console.log(`  [${lang}] ${enLabel} (exists)`);
          completed++;
          continue;
        }

        try {
          await generateAudio(spokenWord, outputPath);
          completed++;
          console.log(`  [${lang}] ${enLabel} ("${spokenWord}") — ${completed}/${total}`);
        } catch (err: any) {
          console.error(`  Failed [${lang}] ${enLabel} — ${err.message}`);
          if (err.status === 429) {
            console.log('  Rate limited, waiting 30s...');
            await new Promise((r) => setTimeout(r, 30000));
            try {
              await generateAudio(spokenWord, outputPath);
              completed++;
            } catch (retryErr: any) {
              console.error(`  Retry failed: ${enLabel} — ${retryErr.message}`);
            }
          }
        }

        // Small delay between requests
        await new Promise((r) => setTimeout(r, 200));
      }
    }
  }

  // Generate require map
  let mapContent = '// Auto-generated by scripts/generate-audio.ts — do not edit manually\n\n';
  mapContent += 'export const TILE_AUDIO: Record<string, Record<string, Record<string, number>>> = {\n';

  for (const [packId, langs] of Object.entries(requireEntries)) {
    mapContent += `  '${packId}': {\n`;
    for (const [lang, labels] of Object.entries(langs)) {
      mapContent += `    '${lang}': {\n`;
      for (const [label, req] of Object.entries(labels)) {
        mapContent += `      '${label}': ${req},\n`;
      }
      mapContent += '    },\n';
    }
    mapContent += '  },\n';
  }

  mapContent += '};\n';

  fs.writeFileSync(REQUIRE_MAP_PATH, mapContent);
  console.log(`\nRequire map written to ${REQUIRE_MAP_PATH}`);
  console.log(`\n=== Done! Generated ${completed}/${total} audio clips ===`);
}

main().catch(console.error);
