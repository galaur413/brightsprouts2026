/**
 * Batch generate all tile images using Google Imagen 4
 * Usage: npx tsx scripts/generate-images-imagen4.ts
 * Requires: gcloud auth application-default login
 */
import * as fs from 'fs';
import * as path from 'path';

const aiplatform = require('@google-cloud/aiplatform');
const { PredictionServiceClient } = aiplatform.v1;
const { helpers } = aiplatform;

const PROJECT_ID = 'brightsprouts-57178';
const LOCATION = 'us-central1';
const OUTPUT_DIR = path.join(__dirname, '..', 'assets', 'game-packs', 'tiles');

// ─── Subject-specific prompt details ─────────────────────────────

const SUBJECTS: Record<string, Record<string, string>> = {
  fruits: {
    banana: 'A real bunch of bright yellow ripe bananas with natural skin texture and slight brown spots at the tips.',
    apple: 'A real single bright red apple with a short brown stem, classic shape, smooth shiny skin with natural speckles.',
    orange: 'A real single whole orange, classic round shape, bright orange dimpled peel with natural texture.',
    grape: 'A real small bunch of purple grapes on a short stem, plump and round with natural waxy sheen.',
    strawberry: 'A real single large ripe strawberry, bright red with visible seeds and a green leafy top.',
    watermelon: 'A real whole watermelon, classic oval shape with dark and light green striped rind.',
    pineapple: 'A real single whole pineapple, golden-brown diamond-patterned skin with spiky green crown of leaves on top.',
    peach: 'A real single ripe peach, round with a fuzzy pink-orange skin and a slight crease, distinct from an apple.',
    cherry: 'A real pair of bright red cherries connected by green stems, round and glossy.',
  },
  vegetables: {
    broccoli: 'A real single head of broccoli, dark green florets on a thick pale green stalk.',
    carrot: 'A real single large orange carrot with feathery green tops attached, classic tapered shape.',
    tomato: 'A real single ripe red tomato, round and smooth with a small green stem on top.',
    corn: 'A real single ear of corn with husk partially peeled back showing rows of bright yellow kernels.',
    pepper: 'A real single red bell pepper, classic blocky shape, bright red and glossy.',
    potato: 'A real single russet potato, oval shape with brown skin and natural eyes and imperfections.',
    cucumber: 'A real single whole dark green cucumber with natural bumpy texture, classic elongated shape.',
    peas: 'A real single open green pea pod showing round green peas inside, bright green.',
    onion: 'A real single whole yellow onion, round with golden-brown papery skin and a small root end.',
  },
  'jungle-animals': {
    monkey: 'A real cute capuchin monkey sitting, full body visible, light brown fur, friendly face with big eyes.',
    lion: 'A real male lion standing, full body side profile, golden fur with a large dark mane, muscular build.',
    elephant: 'A real African elephant, full body side profile walking. Grey wrinkled skin with natural texture, large ears, visible tusks.',
    giraffe: 'A real giraffe standing tall, full body visible from hooves to head, long neck, distinctive brown spotted pattern on tan fur.',
    tiger: 'A real Bengal tiger walking, full body side profile, orange and black striped fur, muscular build, white belly.',
    parrot: 'A real scarlet macaw parrot perched, full body visible, bright red body with blue and yellow wing feathers, curved beak.',
    snake: 'A real bright green tree snake coiled in a loose spiral, full body visible, smooth shiny scales, friendly non-threatening pose.',
    toucan: 'A real toco toucan perched, full body visible, black plumage with white chest, large colorful orange-yellow beak.',
    frog: 'A real bright green tree frog sitting, full body visible from above, smooth green skin, large round eyes, orange toe pads.',
  },
  insects: {
    ladybug: 'A real ladybug viewed from above, full body visible, bright red shell with black spots, small black head, six legs visible.',
    butterfly: 'A real monarch butterfly with wings fully spread open, viewed from above, orange and black wing pattern with white spots.',
    bee: 'A real honeybee viewed from the side, full body visible, fuzzy yellow and black striped body, translucent wings spread.',
    ant: 'A real red ant viewed from the side, full body visible, reddish-brown body with three distinct segments, six legs, antennae.',
    caterpillar: 'A real monarch caterpillar, full body visible from the side, yellow black and white striped pattern, plump segmented body.',
    dragonfly: 'A real dragonfly specimen with wings fully spread, photographed from above. Iridescent blue-green body with translucent veined wings.',
    grasshopper: 'A real green grasshopper viewed from the side, full body visible, bright green body with long back legs, antennae.',
    beetle: 'A real shiny green jewel beetle viewed from above, full body visible, iridescent green shell, six legs, antennae.',
    snail: 'A real garden snail viewed from the side, full body visible, brown spiral shell, pale soft body extended, two eye stalks.',
  },
  'farm-animals': {
    pig: 'A real pink piglet standing, full body side profile, clean pink skin, curly tail, cute snout, upright ears.',
    cow: 'A real Holstein dairy cow standing, full body side profile, classic black and white spotted pattern.',
    chicken: 'A real brown hen standing, full body side profile, reddish-brown feathers, red comb and wattle, yellow legs.',
    horse: 'A real brown horse standing, full body side profile, chestnut brown coat with dark mane and tail, strong build.',
    sheep: 'A real woolly white sheep standing, full body side profile, fluffy white wool, black face and legs.',
    duck: 'A real white Pekin duck standing, full body side profile, white feathers, orange beak and feet.',
    goat: 'A real white goat standing, full body side profile, white fur, small curved horns, short beard.',
    rabbit: 'A real fluffy white rabbit sitting, full body visible, soft white fur, long upright ears, pink nose.',
    dog: 'A real golden retriever puppy sitting, full body visible, fluffy golden fur, friendly face, tongue out.',
  },
  'sea-animals': {
    fish: 'A real bright orange clownfish, full body side profile, orange with white and black stripes, small fins.',
    whale: 'A real blue whale, full body side profile, dark blue-grey body, smooth skin, white underside. White background, not underwater.',
    dolphin: 'A real bottlenose dolphin leaping, full body visible, smooth grey skin, curved dorsal fin, smiling face. White background, not underwater.',
    octopus: 'A real red octopus with tentacles spread out, viewed from above, reddish-orange body with visible suction cups. White background, not underwater.',
    seahorse: 'A real seahorse, full body side profile, orange-yellow body, curled tail, elongated snout, textured skin. White background, not underwater.',
    crab: 'A real red crab viewed from above, full body visible, bright red shell, two large claws raised, eight legs spread. White background.',
    turtle: 'A real green sea turtle, full body viewed from above at slight angle, green-brown patterned shell, flippers extended. White background, not underwater.',
    starfish: 'A real orange starfish viewed from above, five arms spread symmetrically, textured bumpy surface, bright orange. White background.',
    jellyfish: 'A real translucent moon jellyfish, full body visible, dome-shaped bell with trailing tentacles, pale blue-white glow. White background, not underwater.',
  },
  nature: {
    mountain: 'A real snow-capped mountain peak, full mountain visible against a pure white sky, rocky grey slopes with white snow on top.',
    tree: 'A real single oak tree, full tree visible from roots to crown, thick brown trunk, full green leafy canopy, standing alone.',
    flower: 'A real single bright red poppy flower, full flower visible, red petals open wide, green stem with leaves.',
    sun: 'A bright glowing yellow sun with warm rays radiating outward, simple and iconic, against a pure white background.',
    moon: 'A real full moon, detailed cratered grey-white surface, perfectly round, glowing softly against a pure white background.',
    star: 'A single bright golden five-pointed star glowing warmly against a pure white background, simple and iconic.',
    river: 'A real winding blue river viewed from above cutting through green banks, clean blue water, against a pure white background.',
    cloud: 'A real single fluffy white cumulus cloud, soft rounded shape with natural texture, bright white with subtle grey shadows.',
    rain: 'A real dark grey rain cloud with visible blue rain drops falling below it, against a pure white background.',
  },
  vehicles: {
    car: 'A real bright red sedan car, full vehicle side profile, classic car shape, shiny red paint, silver wheels.',
    bus: 'A real yellow school bus, full vehicle side profile, classic American school bus, bright yellow with black trim.',
    truck: 'A real red fire truck, full vehicle side profile, bright red with silver ladder on top, big wheels.',
    bicycle: 'A real red bicycle, full bike side profile, classic frame shape, two wheels with spokes, handlebars, seat.',
    airplane: 'A real white commercial airplane, full aircraft side profile, white fuselage, blue tail, wings extended.',
    boat: 'A real small red and white sailboat, full boat side profile, white sail raised, red hull, floating.',
    train: 'A real colorful steam locomotive, full engine side profile, classic red and black steam train with smokestack.',
    helicopter: 'A real red rescue helicopter, full aircraft side profile, red body, spinning rotor blades on top, tail rotor.',
    rocket: 'A real white space rocket standing upright, full rocket visible, white body with red and blue accents, pointed nose cone.',
  },
};

const BASE_PROMPT_SUFFIX =
  'Photographed in a professional photography studio on a seamless pure white backdrop. ' +
  'Shot with a DSLR camera, natural studio lighting with soft shadows. ' +
  'Full subject visible, nothing cropped at the edges, filling approximately 75% of the frame. ' +
  'High resolution photograph, razor sharp focus. Real-world textures and natural imperfections visible.';

// ─── Imagen 4 generation ─────────────────────────────────────────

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
  if (!imageBytes) throw new Error('No base64 image data in response');

  fs.writeFileSync(outputPath, Buffer.from(imageBytes, 'base64'));
}

// ─── Main ────────────────────────────────────────────────────────

async function main() {
  console.log('=== BrightSprouts Imagen 4 Batch Generator ===\n');

  const client = new PredictionServiceClient({
    apiEndpoint: `${LOCATION}-aiplatform.googleapis.com`,
  });
  const endpoint = `projects/${PROJECT_ID}/locations/${LOCATION}/publishers/google/models/imagen-4.0-generate-001`;

  let total = 0;
  let completed = 0;
  let skipped = 0;
  let failed = 0;

  // Count total
  for (const tiles of Object.values(SUBJECTS)) total += Object.keys(tiles).length;
  console.log(`Total images to generate: ${total}\n`);

  for (const [packId, tiles] of Object.entries(SUBJECTS)) {
    const packDir = path.join(OUTPUT_DIR, packId);
    fs.mkdirSync(packDir, { recursive: true });

    console.log(`\n[${packId}] (${Object.keys(tiles).length} tiles)`);

    for (const [label, subjectPrompt] of Object.entries(tiles)) {
      const outputPath = path.join(packDir, `${label}.png`);

      // Skip if .png source already exists (use --force to override)
      if (fs.existsSync(outputPath) && !process.argv.includes('--force')) {
        console.log(`  Skipping (exists): ${label}`);
        skipped++;
        completed++;
        continue;
      }

      const fullPrompt = `${subjectPrompt} ${BASE_PROMPT_SUFFIX}`;

      try {
        console.log(`  Generating: ${label}...`);
        await generateImage(client, endpoint, fullPrompt, outputPath);
        completed++;
        console.log(`  Done: ${label} (${completed}/${total})`);
      } catch (err: any) {
        console.error(`  FAILED: ${label} — ${err.message}`);
        failed++;
        completed++;

        // Rate limit handling
        if (err.code === 8 || err.message?.includes('429') || err.message?.includes('rate')) {
          console.log('  Rate limited, waiting 30s...');
          await new Promise((r) => setTimeout(r, 30000));
          // Retry once
          try {
            console.log(`  Retrying: ${label}...`);
            await generateImage(client, endpoint, fullPrompt, outputPath);
            failed--;
            console.log(`  Retry succeeded: ${label}`);
          } catch (retryErr: any) {
            console.error(`  Retry failed: ${label} — ${retryErr.message}`);
          }
        }
      }

      // Delay between requests to avoid rate limits
      await new Promise((r) => setTimeout(r, 1500));
    }
  }

  console.log(`\n=== Done! ===`);
  console.log(`  Generated: ${completed - skipped - failed}`);
  console.log(`  Skipped: ${skipped}`);
  console.log(`  Failed: ${failed}`);
  console.log(`\nNext: run "npx tsx scripts/process-images.ts" to resize and convert to WebP`);
}

main().catch(console.error);
