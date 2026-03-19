/**
 * Regenerate specific images with updated prompts
 */
import * as fs from 'fs';
import * as path from 'path';

const aiplatform = require('@google-cloud/aiplatform');
const { PredictionServiceClient } = aiplatform.v1;
const { helpers } = aiplatform;

const PROJECT_ID = 'brightsprouts-57178';
const LOCATION = 'us-central1';
const TILES_DIR = path.join(__dirname, '..', 'assets', 'game-packs', 'tiles');

const SUBJECTS = [
  {
    pack: 'vehicles',
    label: 'rocket',
    prompt:
      'A real modern SpaceX Starship rocket standing upright on a launch pad, full rocket visible from base to tip. ' +
      'Tall sleek stainless steel silver body with black heat shield tiles on the lower half, pointed nose cone. ' +
      'Photographed on a seamless pure white backdrop. Shot with a DSLR camera, natural studio lighting with soft shadows. ' +
      'Full rocket visible, nothing cropped at the edges, filling approximately 75% of the frame. ' +
      'High resolution photograph, razor sharp focus. Real-world textures visible.',
  },
  {
    pack: 'sea-animals',
    label: 'whale',
    prompt:
      'A real humpback whale, complete full body from head to tail fluke, side profile. ' +
      'Dark blue-grey body with white underside, long pectoral fins, distinctive tail fluke fully visible. ' +
      'The whale must fit entirely within the frame with generous margin around it — no part cropped or cut off. ' +
      'White background, not underwater. Filling approximately 60% of the frame to ensure nothing is clipped. ' +
      'High resolution photograph, razor sharp focus. Real-world textures and natural skin details visible.',
  },
];

async function generateImage(
  client: any,
  endpoint: string,
  prompt: string,
  outputPath: string,
): Promise<void> {
  const instanceValue = helpers.toValue({ prompt });
  const parameters = helpers.toValue({
    sampleCount: 1,
    aspectRatio: '1:1',
    safetyFilterLevel: 'block_some',
  });

  const [response] = await client.predict({
    endpoint,
    instances: [instanceValue],
    parameters,
  });

  if (!response.predictions || response.predictions.length === 0) {
    throw new Error('No image returned');
  }

  const imageBytes =
    response.predictions[0].structValue?.fields?.bytesBase64Encoded?.stringValue;
  if (!imageBytes) throw new Error('No base64 data');

  fs.writeFileSync(outputPath, Buffer.from(imageBytes, 'base64'));
}

async function main() {
  const client = new PredictionServiceClient({
    apiEndpoint: LOCATION + '-aiplatform.googleapis.com',
  });
  const endpoint =
    'projects/' + PROJECT_ID + '/locations/' + LOCATION +
    '/publishers/google/models/imagen-4.0-generate-001';

  for (const subject of SUBJECTS) {
    const packDir = path.join(TILES_DIR, subject.pack);
    const outputPath = path.join(packDir, subject.label + '.png');
    console.log('Generating: ' + subject.pack + '/' + subject.label + '...');
    await generateImage(client, endpoint, subject.prompt, outputPath);
    console.log('Done: ' + subject.label);
    await new Promise((r) => setTimeout(r, 1500));
  }
  console.log('All done!');
}

main().catch(console.error);
