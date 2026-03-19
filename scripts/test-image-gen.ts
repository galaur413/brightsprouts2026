/**
 * Test image generation with GPT Image 1.5 and Google Imagen 4
 * Generates 4 test subjects with each model for comparison
 * Usage: npx tsx scripts/test-image-gen.ts
 * Requires: OPENAI_API_KEY in .env, gcloud auth application-default login
 */
import OpenAI from 'openai';
import * as fs from 'fs';
import * as path from 'path';
import 'dotenv/config';

const aiplatform = require('@google-cloud/aiplatform');
const { PredictionServiceClient } = aiplatform.v1;
const { helpers } = aiplatform;

const PROJECT_ID = 'brightsprouts-57178';
const LOCATION = 'us-central1';

const OUTPUT_DIR = path.join(__dirname, '..', 'test-outputs');

const TEST_SUBJECTS = [
  {
    label: 'banana',
    details: 'A real bunch of bright yellow ripe bananas with natural skin texture and slight brown spots at the tips.',
  },
  {
    label: 'cucumber',
    details: 'A real whole classic dark green cucumber with natural bumpy texture and small imperfections.',
  },
  {
    label: 'elephant',
    details: 'A real African elephant, full body side profile walking. Grey wrinkled skin with natural texture, large ears, visible tusks.',
  },
  {
    label: 'dragonfly',
    details: 'A real dragonfly specimen with wings fully spread, photographed from above. Iridescent blue-green body with translucent veined wings.',
  },
];

function buildPrompt(subject: typeof TEST_SUBJECTS[0]): string {
  return (
    `${subject.details} ` +
    `Photographed in a professional photography studio on a seamless pure white backdrop. ` +
    `Shot with a DSLR camera, natural studio lighting with soft shadows. ` +
    `Full subject visible, nothing cropped at the edges, filling approximately 75% of the frame. ` +
    `High resolution photograph, razor sharp focus. Real-world textures and natural imperfections visible.`
  );
}

// ─── GPT Image 1.5 ───────────────────────────────────────────────

async function generateOpenAI(subject: typeof TEST_SUBJECTS[0], outputPath: string): Promise<void> {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const prompt = buildPrompt(subject);

  console.log(`  [OpenAI] Generating: ${subject.label}...`);
  console.log(`  Prompt: ${prompt.substring(0, 100)}...`);

  const response = await openai.images.generate({
    model: 'gpt-image-1',
    prompt,
    n: 1,
    size: '1024x1024',
    quality: 'high',
  });

  const imageData = response.data[0];
  if (!imageData) throw new Error(`No image returned for ${subject.label}`);

  // gpt-image-1 returns base64 by default
  if (imageData.b64_json) {
    const buffer = Buffer.from(imageData.b64_json, 'base64');
    fs.writeFileSync(outputPath, buffer);
  } else if (imageData.url) {
    // Fallback to URL download
    const res = await fetch(imageData.url);
    const arrayBuffer = await res.arrayBuffer();
    fs.writeFileSync(outputPath, Buffer.from(arrayBuffer));
  } else {
    throw new Error(`No image data returned for ${subject.label}`);
  }

  console.log(`  [OpenAI] Done: ${outputPath}`);
}

// ─── Google Imagen 4 ─────────────────────────────────────────────

async function generateImagen(subject: typeof TEST_SUBJECTS[0], outputPath: string): Promise<void> {
  const client = new PredictionServiceClient({
    apiEndpoint: `${LOCATION}-aiplatform.googleapis.com`,
  });

  const endpoint = `projects/${PROJECT_ID}/locations/${LOCATION}/publishers/google/models/imagen-4.0-generate-001`;
  const prompt = buildPrompt(subject);

  console.log(`  [Imagen4] Generating: ${subject.label}...`);
  console.log(`  Prompt: ${prompt.substring(0, 100)}...`);

  const instanceValue = helpers.toValue({ prompt });
  const parameters = helpers.toValue({
    sampleCount: 1,
    aspectRatio: '1:1',
    safetyFilterLevel: 'block_some',
  });

  const request = {
    endpoint,
    instances: [instanceValue],
    parameters,
  };

  const [response] = await client.predict(request);

  if (!response.predictions || response.predictions.length === 0) {
    throw new Error(`No image returned for ${subject.label}`);
  }

  const prediction = response.predictions[0];
  const imageBytes = prediction.structValue?.fields?.bytesBase64Encoded?.stringValue;

  if (!imageBytes) {
    throw new Error(`No base64 image data in response for ${subject.label}`);
  }

  const buffer = Buffer.from(imageBytes, 'base64');
  fs.writeFileSync(outputPath, buffer);
  console.log(`  [Imagen4] Done: ${outputPath}`);
}

// ─── Main ────────────────────────────────────────────────────────

async function main() {
  console.log('=== BrightSprouts Image Generation Test ===\n');

  // Create output directories
  const openaiDir = path.join(OUTPUT_DIR, 'gpt-image-1');
  const imagenDir = path.join(OUTPUT_DIR, 'imagen-4');
  fs.mkdirSync(openaiDir, { recursive: true });
  fs.mkdirSync(imagenDir, { recursive: true });

  // Check OpenAI key
  if (!process.env.OPENAI_API_KEY) {
    console.error('Error: OPENAI_API_KEY not found in .env');
    process.exit(1);
  }

  // Generate with GPT Image 1
  console.log('\n--- GPT Image 1 (OpenAI) ---\n');
  for (const subject of TEST_SUBJECTS) {
    const outputPath = path.join(openaiDir, `${subject.label}.png`);
    try {
      await generateOpenAI(subject, outputPath);
    } catch (err: any) {
      console.error(`  [OpenAI] Failed: ${subject.label} — ${err.message}`);
    }
    // Small delay between requests
    await new Promise((r) => setTimeout(r, 2000));
  }

  // Generate with Imagen 4
  console.log('\n--- Imagen 4 (Google) ---\n');
  for (const subject of TEST_SUBJECTS) {
    const outputPath = path.join(imagenDir, `${subject.label}.png`);
    try {
      await generateImagen(subject, outputPath);
    } catch (err: any) {
      console.error(`  [Imagen4] Failed: ${subject.label} — ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }

  console.log('\n=== Done! Compare results in test-outputs/ ===');
  console.log(`  GPT Image 1:  ${openaiDir}/`);
  console.log(`  Imagen 4:     ${imagenDir}/`);
}

main().catch(console.error);
