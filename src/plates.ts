import raw from "./data/plates.gen.json";
import type { PlateRecord } from "./plate-types";
import { COUNTRIES, regionOf } from "./regions";
import { estimateOnRoad, tierFor, type Tier } from "./rarity";

export interface Plate extends PlateRecord {
  /** Estimated plates of this design on the road today. */
  estimate: number;
  tier: Tier;
  regionName: string;
}

export function enrich(records: PlateRecord[]): Plate[] {
  return records.map((r) => {
    const country = COUNTRIES[r.country];
    const region = regionOf(r.country, r.region);
    const estimate = estimateOnRoad({
      kind: r.kind,
      name: r.name,
      regionVehicles: region.population * country.vehiclesPerPerson,
      share: r.share,
      est: r.est
    });
    return { ...r, estimate, tier: tierFor(estimate), regionName: region.name };
  });
}

export const PLATES: Plate[] = enrich(raw as PlateRecord[]);

export function imageUrl(p: PlateRecord, masked: boolean): string {
  return `${import.meta.env.BASE_URL}plates/${p.country}/${p.id}${masked ? "-q" : ""}.webp`;
}
