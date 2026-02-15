/**
 * Generate cartoon tile images using DALL-E 3
 * Usage: npx tsx scripts/generate-images.ts
 * Requires: OPENAI_API_KEY in .env
 */
import OpenAI from 'openai';
import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';
import 'dotenv/config';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const PACKS: Record<string, string[]> = {
  'insects': ['ladybug', 'butterfly', 'bee', 'ant', 'caterpillar', 'dragonfly', 'grasshopper', 'beetle', 'snail'],
  'jungle-animals': ['monkey', 'lion', 'elephant', 'giraffe', 'tiger', 'parrot', 'snake', 'toucan', 'frog'],
  'vegetables': ['broccoli', 'carrot', 'tomato', 'corn', 'pepper', 'potato', 'cucumber', 'peas', 'onion'],
  'nature': ['mountain', 'tree', 'flower', 'sun', 'moon', 'star', 'river', 'cloud', 'rain'],
  'fruits': ['banana', 'apple', 'orange', 'grape', 'strawberry', 'watermelon', 'pineapple', 'peach', 'cherry'],
  'sea-animals': ['fish', 'whale', 'dolphin', 'octopus', 'seahorse', 'crab', 'turtle', 'starfish', 'jellyfish'],
  'farm-animals': ['pig', 'cow', 'chicken', 'horse', 'sheep', 'duck', 'goat', 'rabbit', 'dog'],
  'vehicles': ['car', 'bus', 'truck', 'bicycle', 'airplane', 'boat', 'train', 'helicopter', 'rocket'],
};

const PROMPT_TEMPLATE = (subject: string) =>
  `A cute, simple cartoon illustration of a ${subject} for a toddler educational app. ` +
  `Flat design, bright cheerful colors, white background, rounded soft shapes, ` +
  `no text or words, child-safe kawaii style, centered composition, ` +
  `clean vector-like appearance, suitable for a game tile icon.`;

const OUTPUT_DIR = path.join(__dirname, '..', 'assets', 'game-packs', 'tiles');

function downloadImage(url: string, dest: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302) {
        const redirectUrl = response.headers.location;
        if (redirectUrl) {
          file.close();
          fs.unlinkSync(dest);
          downloadImage(redirectUrl, dest).then(resolve).catch(reject);
          return;
        }
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}

async function generateImage(subject: string, outputPath: string): Promise<void> {
  console.log(`  Generating: ${subject}...`);

  const response = await openai.images.generate({
    model: 'dall-e-3',
    prompt: PROMPT_TEMPLATE(subject),
    n: 1,
    size: '1024x1024',
    quality: 'standard',
    response_format: 'url',
  });

  const imageUrl = response.data[0]?.url;
  if (!imageUrl) throw new Error(`No image URL returned for ${subject}`);

  await downloadImage(imageUrl, outputPath);
  console.log(`  Done: ${outputPath}`);
}

async function main() {
  console.log('=== BrightSprouts Tile Image Generator ===\n');

  if (!process.env.OPENAI_API_KEY) {
    console.error('Error: OPENAI_API_KEY not found in .env');
    process.exit(1);
  }

  let total = 0;
  let completed = 0;
  for (const tiles of Object.values(PACKS)) total += tiles.length;

  for (const [packId, tiles] of Object.entries(PACKS)) {
    const packDir = path.join(OUTPUT_DIR, packId);
    fs.mkdirSync(packDir, { recursive: true });

    console.log(`\n[${packId}] (${tiles.length} tiles)`);

    for (const label of tiles) {
      const outputPath = path.join(packDir, `${label}.png`);

      // Skip if already exists
      if (fs.existsSync(outputPath)) {
        console.log(`  Skipping (exists): ${label}`);
        completed++;
        continue;
      }

      try {
        await generateImage(label, outputPath);
        completed++;
        console.log(`  Progress: ${completed}/${total}`);
      } catch (err: any) {
        console.error(`  Failed: ${label} — ${err.message}`);
        // Rate limit: wait and retry once
        if (err.status === 429) {
          console.log('  Rate limited, waiting 60s...');
          await new Promise((r) => setTimeout(r, 60000));
          try {
            await generateImage(label, outputPath);
            completed++;
          } catch (retryErr: any) {
            console.error(`  Retry failed: ${label} — ${retryErr.message}`);
          }
        }
      }

      // Small delay between requests to avoid rate limits
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  console.log(`\n=== Done! Generated ${completed}/${total} images ===`);
  console.log('Next: run "npx tsx scripts/process-images.ts" to resize and convert to WebP');
}

main().catch(console.error);
