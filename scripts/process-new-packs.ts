/**
 * Process font character images into 512x512 WebP tiles and 256x256 circular icons
 * for the 6 new number/alphabet game packs.
 *
 * Usage: npx tsx scripts/process-new-packs.ts
 * Requires: sharp
 */
import * as fs from 'fs';
import * as path from 'path';
import sharp from 'sharp';

const PROJECT_ROOT = path.join(__dirname, '..');
const TILES_DIR = path.join(PROJECT_ROOT, 'assets', 'game-packs', 'tiles');
const ICONS_DIR = path.join(PROJECT_ROOT, 'assets', 'game-packs', 'icons');
const NUMBERS_SRC = path.join(
  process.env.HOME!,
  'Desktop',
  'BrightSprouts Fonts',
  'Numbers',
  'ChatGPT Font',
);
const ALPHABET_SRC = path.join(
  process.env.HOME!,
  'Desktop',
  'BrightSprouts Fonts',
  'Alphabet',
  'ChatGPT Font',
);

// Number labels mapped to source filenames
const NUMBER_LABELS: Record<string, string> = {
  '1': 'one',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
};

// Pack definitions: which source files go to which pack directory with which output names
interface PackDef {
  packId: string;
  tiles: { srcFile: string; srcDir: string; outName: string }[];
}

const PACKS: PackDef[] = [
  {
    packId: 'numbers-basic',
    tiles: ['1', '2', '3', '4'].map((n) => ({
      srcFile: `${n}.png`,
      srcDir: NUMBERS_SRC,
      outName: NUMBER_LABELS[n],
    })),
  },
  {
    packId: 'numbers-full',
    tiles: ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => ({
      srcFile: `${n}.png`,
      srcDir: NUMBERS_SRC,
      outName: NUMBER_LABELS[n],
    })),
  },
  {
    packId: 'alphabet-basic',
    tiles: ['A', 'B', 'C', 'D'].map((l) => ({
      srcFile: `${l}.png`,
      srcDir: ALPHABET_SRC,
      outName: l,
    })),
  },
  {
    packId: 'alphabet-a-i',
    tiles: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].map((l) => ({
      srcFile: `${l}.png`,
      srcDir: ALPHABET_SRC,
      outName: l,
    })),
  },
  {
    packId: 'alphabet-j-r',
    tiles: ['J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R'].map((l) => ({
      srcFile: `${l}.png`,
      srcDir: ALPHABET_SRC,
      outName: l,
    })),
  },
  {
    packId: 'alphabet-s-z',
    tiles: [
      ...['S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'].map((l) => ({
        srcFile: `${l}.png`,
        srcDir: ALPHABET_SRC,
        outName: l,
      })),
      { srcFile: 'A.png', srcDir: ALPHABET_SRC, outName: 'A' },
    ],
  },
];

// Icon definitions
interface IconDef {
  packId: string;
  srcFile: string;
  srcDir: string;
  outName: string;
  circleColor: string;
}

const ICONS: IconDef[] = [
  { packId: 'numbers-basic', srcFile: '1.png', srcDir: NUMBERS_SRC, outName: 'number_1_icon', circleColor: '#A8D4E6' },
  { packId: 'alphabet-basic', srcFile: 'A.png', srcDir: ALPHABET_SRC, outName: 'letter_a_icon', circleColor: '#F4B8C1' },
  { packId: 'numbers-full', srcFile: '5.png', srcDir: NUMBERS_SRC, outName: 'number_5_icon', circleColor: '#A8D8B9' },
  { packId: 'alphabet-a-i', srcFile: 'E.png', srcDir: ALPHABET_SRC, outName: 'letter_e_icon', circleColor: '#A8D4E6' },
  { packId: 'alphabet-j-r', srcFile: 'M.png', srcDir: ALPHABET_SRC, outName: 'letter_m_icon', circleColor: '#C5B8D9' },
  { packId: 'alphabet-s-z', srcFile: 'S.png', srcDir: ALPHABET_SRC, outName: 'letter_s_icon', circleColor: '#8ECFC0' },
];

/**
 * Center a small character image on a 512x512 white canvas
 */
async function processTile(srcPath: string, outPath: string): Promise<void> {
  const input = sharp(srcPath);
  const metadata = await input.metadata();
  const srcW = metadata.width!;
  const srcH = metadata.height!;

  // Scale to fit within 380px tall, preserving aspect ratio
  const targetH = 380;
  const scale = targetH / srcH;
  const newW = Math.round(srcW * scale);
  const newH = Math.round(srcH * scale);

  const resized = await input.resize(newW, newH, { fit: 'inside' }).png().toBuffer();

  // Create 512x512 white canvas and composite the character centered
  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    },
  })
    .composite([
      {
        input: resized,
        left: Math.round((512 - newW) / 2),
        top: Math.round((512 - newH) / 2),
      },
    ])
    .webp({ quality: 85 })
    .toFile(outPath);
}

/**
 * Create a 256x256 circular icon with a pastel background and centered character
 */
async function processIcon(srcPath: string, outPath: string, circleColor: string): Promise<void> {
  const input = sharp(srcPath);
  const metadata = await input.metadata();
  const srcW = metadata.width!;
  const srcH = metadata.height!;

  // Scale character to ~110px tall (matches visual size of original pack icons)
  const targetH = 110;
  const scale = targetH / srcH;
  const newW = Math.round(srcW * scale);
  const newH = Math.round(srcH * scale);

  const resized = await input.resize(newW, newH, { fit: 'inside' }).png().toBuffer();

  // Parse hex color
  const r = parseInt(circleColor.slice(1, 3), 16);
  const g = parseInt(circleColor.slice(3, 5), 16);
  const b = parseInt(circleColor.slice(5, 7), 16);

  // Create circular mask
  const circleSvg = Buffer.from(
    `<svg width="256" height="256"><circle cx="128" cy="128" r="128" fill="white"/></svg>`,
  );

  // Create colored background
  const background = await sharp({
    create: {
      width: 256,
      height: 256,
      channels: 4,
      background: { r, g, b, alpha: 255 },
    },
  })
    .composite([
      {
        input: resized,
        left: Math.round((256 - newW) / 2),
        top: Math.round((256 - newH) / 2),
      },
    ])
    .png()
    .toBuffer();

  // Apply circular mask
  await sharp(background)
    .composite([
      {
        input: circleSvg,
        blend: 'dest-in',
      },
    ])
    .png()
    .toFile(outPath);
}

async function main() {
  console.log('=== Processing New Game Packs ===\n');

  // Process tiles
  let tileCount = 0;
  for (const pack of PACKS) {
    const outDir = path.join(TILES_DIR, pack.packId);
    fs.mkdirSync(outDir, { recursive: true });
    console.log(`\n[${pack.packId}]`);

    for (const tile of pack.tiles) {
      const srcPath = path.join(tile.srcDir, tile.srcFile);
      const outPath = path.join(outDir, `${tile.outName}.webp`);

      if (!fs.existsSync(srcPath)) {
        console.log(`  WARNING: Source not found: ${srcPath}`);
        continue;
      }

      await processTile(srcPath, outPath);
      console.log(`  ${tile.srcFile} -> ${tile.outName}.webp`);
      tileCount++;
    }
  }

  // Process icons
  console.log('\n--- Icons ---');
  fs.mkdirSync(ICONS_DIR, { recursive: true });
  let iconCount = 0;

  for (const icon of ICONS) {
    const srcPath = path.join(icon.srcDir, icon.srcFile);
    const outPath = path.join(ICONS_DIR, `${icon.outName}.png`);

    if (!fs.existsSync(srcPath)) {
      console.log(`  WARNING: Source not found: ${srcPath}`);
      continue;
    }

    await processIcon(srcPath, outPath, icon.circleColor);
    console.log(`  ${icon.outName}.png (${icon.circleColor})`);
    iconCount++;
  }

  console.log(`\n=== Done! Tiles: ${tileCount}, Icons: ${iconCount} ===`);
}

main().catch(console.error);
