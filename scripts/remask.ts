/**
 * Re-tapes every question image from the answer image already on disk, using
 * the masks in data/curated/<country>.json. No network needed, so mask tweaks
 * can be checked locally (npm run data:remask && npm run data:contact-sheet).
 * Plates dropped from the curated list are dropped from plates.gen.json too.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import type { MaskSpec, PlateRecord } from "../src/plate-types";
import { maskSvg } from "./mask";

const ROOT = join(import.meta.dirname, "..");
const GEN = join(ROOT, "src/data/plates.gen.json");

type Row = [string, string, string, string, MaskSpec, unknown?];

async function main() {
  const records = JSON.parse(readFileSync(GEN, "utf8")) as PlateRecord[];
  const curated = new Map<string, Map<string, MaskSpec>>();
  const masksFor = (country: string) => {
    let m = curated.get(country);
    if (!m) {
      const rows = (JSON.parse(readFileSync(join(ROOT, "data/curated", `${country}.json`), "utf8")) as { plates: Row[] })
        .plates;
      m = new Map(rows.map((r) => [`${r[0]}|${r[3]}`, r[4]]));
      curated.set(country, m);
    }
    return m;
  };

  const kept: PlateRecord[] = [];
  for (const r of records) {
    const mask = masksFor(r.country).get(`${r.region}|${r.name}`);
    if (!mask) {
      console.log(`  dropped ${r.id}`);
      continue;
    }
    const dir = join(ROOT, "public/plates", r.country);
    const png = await sharp(join(dir, `${r.id}.webp`)).png().toBuffer();
    await sharp(png)
      .composite([{ input: maskSvg(r.w, r.h, mask), top: 0, left: 0 }])
      .webp({ quality: 82 })
      .toFile(join(dir, `${r.id}-q.webp`));
    kept.push({ ...r, mask });
  }
  writeFileSync(GEN, JSON.stringify(kept, null, 1) + "\n");
  console.log(`${kept.length} plates re-masked`);
}

main();
