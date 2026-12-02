/**
 * Renders every masked plate into grid images (contact-sheet-1.png, ...) so a
 * person can check at a glance that no state name peeks out from the tape.
 *
 *   npm run data:contact-sheet            masked images
 *   npm run data:contact-sheet -- answer  unmasked images
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import type { PlateRecord } from "../src/plate-types";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const answer = process.argv.includes("answer");
const plates = JSON.parse(readFileSync(join(ROOT, "src/data/plates.gen.json"), "utf8")) as PlateRecord[];

const COLS = 6;
const PER_PAGE = 48;
const CELL_W = 300;
const CELL_H = 170;

async function main() {
  for (let page = 0; page * PER_PAGE < plates.length; page++) {
    const slice = plates.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
    const rows = Math.ceil(slice.length / COLS);
    const composites: sharp.OverlayOptions[] = [];
    for (let i = 0; i < slice.length; i++) {
      const p = slice[i];
      const file = join(ROOT, "public/plates", p.country, `${p.id}${answer ? "" : "-q"}.webp`);
      const img = await sharp(file).resize({ width: CELL_W - 10, height: CELL_H - 30, fit: "contain", background: "#222" }).png().toBuffer();
      const x = (i % COLS) * CELL_W;
      const y = Math.floor(i / COLS) * CELL_H;
      composites.push({ input: img, left: x + 5, top: y + 5 });
      const label = `${page * PER_PAGE + i} ${p.id}`.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      composites.push({
        input: Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="${CELL_W}" height="22"><text x="5" y="16" font-family="sans-serif" font-size="13" fill="#fff">${label}</text></svg>`
        ),
        left: x,
        top: y + CELL_H - 24
      });
    }
    const out = join(ROOT, `contact-sheet-${page + 1}.png`);
    await sharp({ create: { width: COLS * CELL_W, height: rows * CELL_H, channels: 3, background: "#222" } })
      .composite(composites)
      .png()
      .toFile(out);
    console.log(out);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
