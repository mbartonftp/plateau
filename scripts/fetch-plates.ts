/**
 * Builds the plate images and credits from the hand-picked list in
 * data/curated/<country>.json.
 *
 * For each plate it asks Wikimedia Commons for the file's licence and author,
 * downloads a 1000px rendition, and writes two images:
 *   public/plates/<country>/<id>.webp    the plate as photographed (answer)
 *   public/plates/<country>/<id>-q.webp  the same with the state name taped over
 * and a single src/data/plates.gen.json with everything the game needs.
 *
 * Commons is not reachable from every machine (it is blocked from Claude's
 * cloud sandbox), so this normally runs in the "Fetch plates" GitHub Action.
 *
 *   npm run data:plates            only downloads images it doesn't have yet
 *   npm run data:plates -- --force re-downloads and re-masks everything
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { MASK_BANDS, type MaskSpec, type PlateRecord } from "../src/plate-types";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const COUNTRIES = ["us"];
const WIDTH = 720;
const FORCE = process.argv.includes("--force");
const UA = "PlateauGame/1.0 (https://github.com/mbartonftp/plateau; plate quiz)";

type CuratedRow = [string, string, PlateRecord["kind"], string, MaskSpec, { share?: number; est?: number }?];

interface CommonsInfo {
  title: string;
  url: string;
  thumb: string;
  page: string;
  artist: string;
  license: string;
  licenseUrl?: string;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get(url: string, attempt = 0): Promise<Response> {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if ((res.status === 429 || res.status >= 500) && attempt < 6) {
    const wait = 2000 * Math.pow(2, attempt);
    console.warn(`  ${res.status} on ${url.slice(0, 80)}... retrying in ${wait}ms`);
    await sleep(wait);
    return get(url, attempt + 1);
  }
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res;
}

const stripHtml = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

async function commonsInfo(files: string[]): Promise<Map<string, CommonsInfo>> {
  const out = new Map<string, CommonsInfo>();
  for (let i = 0; i < files.length; i += 40) {
    const batch = files.slice(i, i + 40);
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      formatversion: "2",
      redirects: "1",
      prop: "imageinfo",
      iiprop: "url|size|mime|extmetadata",
      iiurlwidth: "1000",
      iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|Credit",
      titles: batch.map((f) => `File:${f}`).join("|")
    });
    const json = (await (await get(`https://commons.wikimedia.org/w/api.php?${params}`)).json()) as {
      query: {
        normalized?: { from: string; to: string }[];
        redirects?: { from: string; to: string }[];
        pages: {
          title: string;
          missing?: boolean;
          imageinfo?: {
            url: string;
            thumburl?: string;
            descriptionurl: string;
            extmetadata?: Record<string, { value: string }>;
          }[];
        }[];
      };
    };
    // Map every spelling we asked for to the final page title.
    const alias = new Map<string, string>();
    for (const n of json.query.normalized ?? []) alias.set(n.to, n.from);
    for (const r of json.query.redirects ?? []) alias.set(r.to, alias.get(r.from) ?? r.from);
    for (const page of json.query.pages) {
      const asked = (alias.get(page.title) ?? page.title).replace(/^File:/, "");
      const ii = page.imageinfo?.[0];
      if (page.missing || !ii) {
        console.warn(`  missing on Commons: ${asked}`);
        continue;
      }
      const em = ii.extmetadata ?? {};
      out.set(asked, {
        title: page.title,
        url: ii.url,
        thumb: ii.thumburl ?? ii.url,
        page: ii.descriptionurl,
        artist: stripHtml(em.Artist?.value ?? "") || stripHtml(em.Credit?.value ?? "") || "Unknown",
        license: stripHtml(em.LicenseShortName?.value ?? "See source"),
        licenseUrl: em.LicenseUrl?.value
      });
    }
    await sleep(500);
  }
  return out;
}

function slug(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

/** Torn masking tape over each band, with a scrawled "?" or two. */
function maskSvg(w: number, h: number, mask: MaskSpec): Buffer {
  const parts: string[] = [];
  for (const key of mask.split("") as ("t" | "b")[]) {
    const band = MASK_BANDS[key];
    const y0 = Math.round(band.y * h);
    const bh = Math.round(band.h * h);
    const teeth = 24;
    const step = w / teeth;
    // Zigzag the inner edge so it reads as torn tape, not a UI box.
    const pts: string[] = [];
    if (key === "t") {
      pts.push(`0,0`, `${w},0`);
      for (let i = teeth; i >= 0; i--) pts.push(`${(i * step).toFixed(1)},${y0 + bh + (i % 2 ? 4 : -3)}`);
    } else {
      for (let i = 0; i <= teeth; i++) pts.push(`${(i * step).toFixed(1)},${y0 + (i % 2 ? 4 : -3)}`);
      pts.push(`${w},${h}`, `0,${h}`);
    }
    const fs = Math.round(bh * 0.56);
    const cy = key === "t" ? y0 + bh / 2 : y0 + bh / 2 + 2;
    parts.push(
      `<polygon points="${pts.join(" ")}" fill="#efe2b8"/>`,
      `<polygon points="${pts.join(" ")}" fill="url(#grain)" opacity="0.35"/>`,
      `<text x="${w / 2}" y="${cy}" font-family="DejaVu Sans, Arial, sans-serif" font-weight="700" font-size="${fs}" fill="#9b8650" text-anchor="middle" dominant-baseline="central" letter-spacing="${fs * 0.6}">? ? ?</text>`
    );
  }
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <defs>
        <pattern id="grain" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="6" height="6" fill="#efe2b8"/><rect width="2" height="6" fill="#d9c894"/>
        </pattern>
      </defs>
      ${parts.join("\n")}
    </svg>`
  );
}

async function processCountry(country: string): Promise<PlateRecord[]> {
  const curated = JSON.parse(readFileSync(join(ROOT, "data/curated", `${country}.json`), "utf8")) as {
    plates: CuratedRow[];
  };
  const outDir = join(ROOT, "public/plates", country);
  mkdirSync(outDir, { recursive: true });

  const info = await commonsInfo(curated.plates.map((r) => r[1]));
  const seen = new Set<string>();
  const records: PlateRecord[] = [];

  for (const [region, file, kind, name, mask, extra] of curated.plates) {
    const meta = info.get(file);
    if (!meta) continue;
    let id = `${region.toLowerCase()}-${slug(name)}`;
    for (let n = 2; seen.has(id); n++) id = `${region.toLowerCase()}-${slug(name)}-${n}`;
    seen.add(id);

    const answerPath = join(outDir, `${id}.webp`);
    const questionPath = join(outDir, `${id}-q.webp`);
    if (FORCE || !existsSync(answerPath) || !existsSync(questionPath)) {
      console.log(`  ${id}  <-  ${file}`);
      const buf = Buffer.from(await (await get(meta.thumb)).arrayBuffer());
      const base = sharp(buf, { density: 200 }).flatten({ background: "#ffffff" }).resize({ width: WIDTH });
      const png = await base.png().toBuffer();
      const { width = WIDTH, height = WIDTH / 2 } = await sharp(png).metadata();
      await sharp(png).webp({ quality: 82 }).toFile(answerPath);
      await sharp(png)
        .composite([{ input: maskSvg(width, height, mask), top: 0, left: 0 }])
        .webp({ quality: 82 })
        .toFile(questionPath);
      await sleep(300);
    }
    const { width = WIDTH, height = WIDTH / 2 } = await sharp(answerPath).metadata();

    records.push({
      id,
      country,
      region,
      kind,
      name,
      mask,
      w: width,
      h: height,
      ...(extra?.share !== undefined ? { share: extra.share } : {}),
      ...(extra?.est !== undefined ? { est: extra.est } : {}),
      credit: {
        artist: meta.artist.slice(0, 120),
        license: meta.license,
        ...(meta.licenseUrl ? { licenseUrl: meta.licenseUrl } : {}),
        source: meta.page
      }
    });
  }
  return records;
}

async function main() {
  const all: PlateRecord[] = [];
  for (const c of COUNTRIES) {
    console.log(`Country: ${c}`);
    all.push(...(await processCountry(c)));
  }
  writeFileSync(join(ROOT, "src/data/plates.gen.json"), JSON.stringify(all, null, 1) + "\n");
  console.log(`Wrote ${all.length} plates.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
