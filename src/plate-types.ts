import type { PlateKind } from "./rarity";

/** Which bands of the photo are taped over: top, bottom, or both. */
export type MaskSpec = "t" | "b" | "tb";

/** Fractions of the image height. Shared by the image script and the docs. */
export const MASK_BANDS = {
  t: { y: 0, h: 0.26 },
  b: { y: 0.76, h: 0.24 }
} as const;

/** One plate as written to src/data/plates.gen.json by scripts/fetch-plates.ts. */
export interface PlateRecord {
  id: string;
  country: string;
  region: string;
  kind: PlateKind;
  name: string;
  mask: MaskSpec;
  w: number;
  h: number;
  share?: number;
  est?: number;
  credit: {
    artist: string;
    license: string;
    licenseUrl?: string;
    source: string;
  };
}
