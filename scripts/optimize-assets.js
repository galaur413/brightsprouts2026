/**
 * Optimize game pack assets:
 * 1. Compress icons to 256x256 PNG
 * 2. Remove original JPG/PNG tile files (WebP versions already exist)
 * 3. Report size savings
 *
 * Usage: node scripts/optimize-assets.js
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ICONS_DIR = path.join(__dirname, '..', 'assets', 'game-packs', 'icons');
const TILES_DIR = path.join(__dirname, '..', 'assets', 'game-packs', 'tiles');
const ORIGINALS_DIR = path.join(__dirname, '..', 'assets', 'game-packs', '.originals');

const PACKS = [
  'insects', 'jungle-animals', 'vegetables', 'nature',
  'fruits', 'sea-animals', 'farm-animals', 'vehicles',
];

function getFileSize(filePath) {
  try {
    return fs.statSync(filePath).size;
  } catch {
    return 0;
  }
}

function formatSize(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}

async function optimizeIcons() {
  console.log('\n=== Optimizing Icons ===\n');

  const iconFiles = fs.readdirSync(ICONS_DIR).filter(f => f.endsWith('.png'));
  let savedBytes = 0;

  // Back up originals
  const iconsBackup = path.join(ORIGINALS_DIR, 'icons');
  fs.mkdirSync(iconsBackup, { recursive: true });

  for (const file of iconFiles) {
    const inputPath = path.join(ICONS_DIR, file);
    const backupPath = path.join(iconsBackup, file);
    const originalSize = getFileSize(inputPath);

    // Back up original
    if (!fs.existsSync(backupPath)) {
      fs.copyFileSync(inputPath, backupPath);
    }

    // Resize to 256x256, keep as PNG (icons have transparency)
    const tempPath = inputPath + '.tmp';
    await sharp(inputPath)
      .resize(256, 256, { fit: 'cover' })
      .png({ quality: 80, compressionLevel: 9 })
      .toFile(tempPath);

    fs.renameSync(tempPath, inputPath);

    const newSize = getFileSize(inputPath);
    const saved = originalSize - newSize;
    savedBytes += saved;
    console.log(`  ${file}: ${formatSize(originalSize)} -> ${formatSize(newSize)} (saved ${formatSize(saved)})`);
  }

  console.log(`\n  Icons total saved: ${formatSize(savedBytes)}`);
  return savedBytes;
}

async function removeOriginalTiles() {
  console.log('\n=== Removing Original Tile Files (WebP versions exist) ===\n');

  let savedBytes = 0;
  let removed = 0;

  // Back up originals
  for (const packId of PACKS) {
    const packDir = path.join(TILES_DIR, packId);
    if (!fs.existsSync(packDir)) continue;

    const backupDir = path.join(ORIGINALS_DIR, 'tiles', packId);
    fs.mkdirSync(backupDir, { recursive: true });

    const originals = fs.readdirSync(packDir).filter(f =>
      f.endsWith('.jpg') || f.endsWith('.jpeg') || f.endsWith('.png')
    );

    for (const file of originals) {
      const filePath = path.join(packDir, file);
      const baseName = path.basename(file, path.extname(file));
      const webpPath = path.join(packDir, `${baseName}.webp`);

      // Only remove if the WebP version exists
      if (!fs.existsSync(webpPath)) {
        console.log(`  SKIP ${packId}/${file} — no WebP version found`);
        continue;
      }

      const fileSize = getFileSize(filePath);

      // Back up original
      const backupPath = path.join(backupDir, file);
      if (!fs.existsSync(backupPath)) {
        fs.copyFileSync(filePath, backupPath);
      }

      fs.unlinkSync(filePath);
      savedBytes += fileSize;
      removed++;
    }

    console.log(`  [${packId}] removed ${originals.length} originals`);
  }

  console.log(`\n  Tiles total saved: ${formatSize(savedBytes)} (${removed} files removed)`);
  return savedBytes;
}

async function main() {
  console.log('=== BrightSprouts Asset Optimizer ===');

  const iconsSaved = await optimizeIcons();
  const tilesSaved = await removeOriginalTiles();

  const totalSaved = iconsSaved + tilesSaved;
  console.log(`\n=== TOTAL SAVED: ${formatSize(totalSaved)} ===\n`);
}

main().catch(console.error);
