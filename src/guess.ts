import type { Country, Region } from "./regions";

export function normalize(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function names(r: Region): string[] {
  return [r.name, r.code, ...r.aliases].map(normalize);
}

/** The region the player definitely meant, if the text names exactly one. */
export function resolveGuess(text: string, country: Country): Region | undefined {
  const q = normalize(text);
  if (!q) return undefined;
  return country.regions.find((r) => names(r).includes(q));
}

/**
 * Regions to suggest while typing, best first: exact names, then names that
 * start with the text, then names with a word that starts with it.
 */
export function suggest(text: string, country: Country, limit = 5): Region[] {
  const q = normalize(text);
  if (!q) return [];
  const scored: [number, Region][] = [];
  for (const r of country.regions) {
    const all = names(r);
    let score = -1;
    if (all.includes(q)) score = 3;
    else if (all.some((n) => n.startsWith(q))) score = 2;
    else if (all.some((n) => n.split(" ").some((w) => w.startsWith(q)))) score = 1;
    if (score >= 0) scored.push([score, r]);
  }
  scored.sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name));
  return scored.slice(0, limit).map(([, r]) => r);
}
