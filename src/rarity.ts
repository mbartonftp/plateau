/**
 * How rare is a plate? We estimate how many of that design are on US roads
 * today, then bucket the estimate into five tiers. Rarer tiers score more.
 *
 * Most states don't publish per-design counts (Florida's specialty plate
 * sales are the notable exception), so the estimate is a heuristic:
 *  - standard issue: the state's vehicles x the share still showing that
 *    design (given per plate when known, otherwise it decays with the age
 *    of the design);
 *  - everything else: a hand-set `est` on the curated entry, or a default
 *    for its kind.
 */

export type PlateKind =
  | "standard"
  | "specialty"
  | "special"
  | "official"
  | "commercial"
  | "tribal"
  | "vintage";

export interface RarityInput {
  kind: PlateKind;
  /** Display name; years like "(1998–2010)" or a leading "1955" are parsed. */
  name: string;
  /** Registered vehicles in the plate's region. */
  regionVehicles: number;
  /** Fraction of the region's vehicles showing this design. */
  share?: number;
  /** Direct estimate of plates on the road. Wins over everything else. */
  est?: number;
}

/** The year the estimates describe. Fixed so tiers don't drift on their own. */
export const DATA_YEAR = 2026;

const KIND_DEFAULTS: Record<Exclude<PlateKind, "standard" | "vintage">, number> = {
  specialty: 4000,
  special: 8000,
  official: 500,
  commercial: 10000,
  tribal: 2000
};

/** Parses "(1998–2010)", "(2017–present)" or a leading "1955". */
export function parseEra(name: string): { start?: number; end?: number | "present" } {
  const range = name.match(/(\d{4})s?\s*[–-]\s*(\d{4}s?|present)/i);
  if (range) {
    const end = /present/i.test(range[2]) ? "present" : parseInt(range[2], 10);
    return { start: parseInt(range[1], 10), end };
  }
  const lead = name.match(/^(\d{4})\b/);
  if (lead) {
    const y = parseInt(lead[1], 10);
    return { start: y, end: y };
  }
  return {};
}

export function estimateOnRoad(p: RarityInput): number {
  if (p.est !== undefined) return p.est;
  if (p.share !== undefined) return Math.round(p.regionVehicles * p.share);

  const era = parseEra(p.name);
  switch (p.kind) {
    case "standard": {
      if (era.end === "present") return Math.round(p.regionVehicles * 0.5);
      if (typeof era.end === "number") {
        // A retired design fades: ~30% of cars just after it ends,
        // roughly halving every four years after that.
        const age = Math.max(0, DATA_YEAR - era.end);
        const share = 0.3 * Math.pow(0.55, age / 4);
        return Math.max(50, Math.round(p.regionVehicles * share));
      }
      return Math.round(p.regionVehicles * 0.01);
    }
    case "vintage": {
      // Collector and antique cars only.
      const year = typeof era.start === "number" ? era.start : 1960;
      return year < 1950 ? 150 : 400;
    }
    default:
      return KIND_DEFAULTS[p.kind];
  }
}

export interface Tier {
  level: 1 | 2 | 3 | 4 | 5;
  label: string;
  points: number;
  /** Smallest estimate that still lands in this tier. */
  min: number;
}

export const TIERS: Tier[] = [
  { level: 1, label: "Everyday", points: 100, min: 2_000_000 },
  { level: 2, label: "Common", points: 200, min: 250_000 },
  { level: 3, label: "Uncommon", points: 300, min: 25_000 },
  { level: 4, label: "Rare", points: 500, min: 3_000 },
  { level: 5, label: "Unicorn", points: 800, min: 0 }
];

export function tierFor(estimate: number): Tier {
  return TIERS.find((t) => estimate >= t.min) ?? TIERS[TIERS.length - 1];
}

/** Rounds an estimate for display: "about 60,000" rather than "61,342". */
export function roundEstimate(n: number): number {
  if (n < 100) return Math.max(1, Math.round(n / 10) * 10 || n);
  const mag = Math.pow(10, Math.floor(Math.log10(n)) - 1);
  return Math.round(n / mag) * mag;
}
