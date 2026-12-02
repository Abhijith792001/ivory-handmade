import fs from "fs/promises";
import path from "path";
import sharp from "sharp";

const TARGET_DIR = path.join(process.cwd(), "public", "images");
const WIDTHS = [640, 1080, 1600];

// Returns all image files recursively
async function getImages(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await getImages(fullPath)));
    } else {
      const ext = path.extname(entry.name).toLowerCase();
      // Only process original jpg, jpeg, png (skip previously generated -640, -1080, -1600 webp)
      if (
        (ext === ".jpg" || ext === ".jpeg" || ext === ".png") &&
        !entry.name.includes("-640") &&
        !entry.name.includes("-1080") &&
        !entry.name.includes("-1600")
      ) {
        files.push(fullPath);
      }
    }
  }

  return files;
}

function isLogoOrCutout(filepath, metadata) {
  const name = path.basename(filepath).toLowerCase();
  if (
    name.includes("logo") ||
    name.includes("cutout") ||
    name.includes("tag") ||
    name.includes("transparent") ||
    name.includes("item-") ||
    filepath.includes("gift-builder")
  ) {
    return true;
  }
  return metadata.hasAlpha === true;
}

async function optimize() {
  console.log("Searching for images to optimize in public/images/ ...");
  const images = await getImages(TARGET_DIR);

  let totalBeforeBytes = 0;
  let totalAfterBytes = 0;
  let generatedCount = 0;
  let skippedCount = 0;

  const reportRows = [];

  for (const imgPath of images) {
    const stat = await fs.stat(imgPath);
    totalBeforeBytes += stat.size;

    const parsed = path.parse(imgPath);
    const image = sharp(imgPath);
    const metadata = await image.metadata();

    const isCutout = isLogoOrCutout(imgPath, metadata);
    const origWidth = metadata.width || 1600;

    let imgGeneratedBytes = 0;

    for (const w of WIDTHS) {
      // Never upscale
      if (w > origWidth && w !== 640) continue;

      const targetWidth = Math.min(w, origWidth);
      const outName = `${parsed.name}-${w}.webp`;
      const outPath = path.join(parsed.dir, outName);

      let isUpToDate = false;
      try {
        const outStat = await fs.stat(outPath);
        if (outStat.mtime >= stat.mtime) {
          isUpToDate = true;
          totalAfterBytes += outStat.size;
          imgGeneratedBytes += outStat.size;
          skippedCount++;
        }
      } catch {
        // file doesn't exist yet
      }

      if (!isUpToDate) {
        const pipeline = sharp(imgPath).resize({
          width: targetWidth,
          withoutEnlargement: true,
        });

        if (isCutout) {
          // Lossless / near-lossless for logos and cutouts
          await pipeline.webp({ nearLossless: true, quality: 90 }).toFile(outPath);
        } else {
          // Quality 82 for photos
          await pipeline.webp({ quality: 82 }).toFile(outPath);
        }

        const newStat = await fs.stat(outPath);
        totalAfterBytes += newStat.size;
        imgGeneratedBytes += newStat.size;
        generatedCount++;
      }
    }

    const relPath = path.relative(process.cwd(), imgPath);
    reportRows.push({
      file: relPath,
      origKB: (stat.size / 1024).toFixed(1),
      afterKB: (imgGeneratedBytes / 1024).toFixed(1),
    });
  }

  console.log("\n── Image Optimization Report ──");
  console.table(reportRows.slice(0, 15));
  if (reportRows.length > 15) {
    console.log(`... and ${reportRows.length - 15} more images processed.`);
  }

  const beforeMB = (totalBeforeBytes / (1024 * 1024)).toFixed(2);
  const afterMB = (totalAfterBytes / (1024 * 1024)).toFixed(2);
  const savings = totalBeforeBytes > 0
    ? (((totalBeforeBytes - totalAfterBytes) / totalBeforeBytes) * 100).toFixed(1)
    : 0;

  console.log(`\nGenerated / Updated: ${generatedCount} WebP variants`);
  console.log(`Skipped (up-to-date): ${skippedCount}`);
  console.log(`Original total size: ${beforeMB} MB`);
  console.log(`Optimized total size: ${afterMB} MB`);
  console.log(`Bandwidth savings: ${savings}%\n`);
}

optimize().catch((err) => {
  console.error("Optimization failed:", err);
  process.exit(1);
});
