import type { Country, Region } from "./types";
import { US } from "./us";

export type { Country, Region };

/** Every country the game knows. Add a new one here, plus its plates. */
export const COUNTRIES: Record<string, Country> = { us: US };

export function regionOf(countryCode: string, regionCode: string): Region {
  const country = COUNTRIES[countryCode];
  const region = country?.regions.find((r) => r.code === regionCode);
  if (!region) throw new Error(`Unknown region ${countryCode}/${regionCode}`);
  return region;
}
