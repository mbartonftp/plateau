import curated from "../data/curated/us.json";
import type { MaskSpec, PlateRecord } from "../src/plate-types";
import type { PlateKind } from "../src/rarity";
import { enrich, type Plate } from "../src/plates";

type Row = [string, string, PlateKind, string, MaskSpec, { share?: number; est?: number }?];

/** Every curated plate, as the game would see it once images exist. */
export function curatedPlates(): Plate[] {
  const seen = new Set<string>();
  const records: PlateRecord[] = (curated.plates as unknown as Row[]).map(([region, file, kind, name, mask, extra]) => {
    let id = `${region.toLowerCase()}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
    while (seen.has(id)) id += "-2";
    seen.add(id);
    return {
      id,
      country: "us",
      region,
      kind,
      name,
      mask,
      w: 720,
      h: 360,
      ...extra,
      credit: { artist: "test", license: "CC0", source: file }
    };
  });
  return enrich(records);
}
