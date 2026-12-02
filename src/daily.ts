import type { Plate } from "./plates";

/** Puzzle No. 1 is this local date. */
export const EPOCH = "2026-12-02";

/** One round climbs from everyday plates to unicorns, two of each tier. */
export const TIER_PLAN = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5] as const;

export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Whole days between two YYYY-MM-DD keys (DST-safe: compares UTC midnights). */
export function daysBetween(a: string, b: string): number {
  const toUtc = (k: string) => {
    const [y, m, d] = k.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(b) - toUtc(a)) / 86_400_000);
}

export function puzzleNumber(key: string): number {
  return daysBetween(EPOCH, key) + 1;
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: readonly T[], seed: number): T[] {
  const rand = mulberry32(seed);
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function pools(plates: readonly Plate[]): Map<number, Plate[]> {
  const byTier = new Map<number, Plate[]>();
  for (const p of plates) {
    const list = byTier.get(p.tier.level) ?? [];
    list.push(p);
    byTier.set(p.tier.level, list);
  }
  // Stable order before shuffling, so adding a plate only nudges the sequence.
  for (const list of byTier.values()) list.sort((a, b) => a.id.localeCompare(b.id));
  return byTier;
}

/** The nearest tier that has plates, preferring easier ones on ties. */
function nearestTier(byTier: Map<number, Plate[]>, want: number): number {
  for (let d = 0; d < 5; d++) {
    for (const t of [want - d, want + d]) if ((byTier.get(t)?.length ?? 0) > 0) return t;
  }
  throw new Error("No plates at all");
}

/**
 * The day's plates. Each tier walks through its own fixed shuffle two plates a
 * day, so a plate doesn't come back until its tier has been used up. No state
 * appears twice in one round.
 */
export function platesForDay(plates: readonly Plate[], dayIndex: number, seed = "plateau"): Plate[] {
  const byTier = pools(plates);
  const decks = new Map<number, Plate[]>();
  const usedRegions = new Set<string>();
  const usedIds = new Set<string>();
  const result: Plate[] = [];
  const perTierToday = new Map<number, number>();

  for (const want of TIER_PLAN) {
    const tier = nearestTier(byTier, want);
    let deck = decks.get(tier);
    if (!deck) {
      deck = shuffled(byTier.get(tier)!, hashString(`${seed}:${tier}`));
      decks.set(tier, deck);
    }
    const nth = perTierToday.get(tier) ?? 0;
    perTierToday.set(tier, nth + 1);
    const perDay = TIER_PLAN.filter((t) => t === want).length;
    const start = (Math.max(0, dayIndex) * perDay + nth) % deck.length;
    let pick: Plate | undefined;
    for (let k = 0; k < deck.length; k++) {
      const p = deck[(start + k) % deck.length];
      if (usedIds.has(p.id)) continue;
      if (usedRegions.has(`${p.country}/${p.region}`) && k < deck.length - 1) continue;
      pick = p;
      break;
    }
    if (!pick) continue;
    usedIds.add(pick.id);
    usedRegions.add(`${pick.country}/${pick.region}`);
    result.push(pick);
  }
  return result;
}

/** A practice round: same climb, random plates. */
export function practicePlates(plates: readonly Plate[], seed: number): Plate[] {
  return platesForDay(plates, Math.floor(mulberry32(seed)() * 10_000), `practice:${seed}`);
}
