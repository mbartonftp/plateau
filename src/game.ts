import type { Plate } from "./plates";

/** Guesses allowed per plate. The second right guess scores half. */
export const MAX_TRIES = 2;

export interface PlateResult {
  /** Region codes guessed, in order. */
  guesses: string[];
  correct: boolean;
  points: number;
}

export interface RoundState {
  mode: "daily" | "practice";
  /** Date key for daily rounds, seed for practice rounds. */
  key: string;
  plateIds: string[];
  results: PlateResult[];
}

export function pointsFor(tierPoints: number, attempt: number): number {
  return attempt === 0 ? tierPoints : Math.round(tierPoints / 2);
}

export function newRound(mode: RoundState["mode"], key: string, plates: Plate[]): RoundState {
  return { mode, key, plateIds: plates.map((p) => p.id), results: [] };
}

/** Index of the plate being played, or plateIds.length when the round is over. */
export function currentIndex(s: RoundState): number {
  const last = s.results[s.results.length - 1];
  if (last && !isPlateDone(last)) return s.results.length - 1;
  return s.results.length;
}

export function isPlateDone(r: PlateResult): boolean {
  return r.correct || r.guesses.length >= MAX_TRIES;
}

export function isRoundOver(s: RoundState): boolean {
  return currentIndex(s) >= s.plateIds.length;
}

/** Records a guess for the current plate. Returns the plate's updated result. */
export function guess(s: RoundState, plate: Plate, regionCode: string): PlateResult {
  const i = currentIndex(s);
  if (s.plateIds[i] !== plate.id) throw new Error("Guess for the wrong plate");
  let r = s.results[i];
  if (!r) {
    r = { guesses: [], correct: false, points: 0 };
    s.results[i] = r;
  }
  if (isPlateDone(r) || r.guesses.includes(regionCode)) return r;
  r.guesses.push(regionCode);
  if (regionCode === plate.region) {
    r.correct = true;
    r.points = pointsFor(plate.tier.points, r.guesses.length - 1);
  }
  return r;
}

/** Gives up on the current plate (counts as a miss). */
export function skip(s: RoundState, plate: Plate): PlateResult {
  const i = currentIndex(s);
  if (s.plateIds[i] !== plate.id) throw new Error("Skip for the wrong plate");
  const r = s.results[i] ?? { guesses: [], correct: false, points: 0 };
  while (r.guesses.length < MAX_TRIES) r.guesses.push("-");
  s.results[i] = r;
  return r;
}

export function totalScore(s: RoundState): number {
  return s.results.reduce((sum, r) => sum + r.points, 0);
}

export function maxScore(plates: Plate[]): number {
  return plates.reduce((sum, p) => sum + p.tier.points, 0);
}

/** 🟩 first try, 🟨 second try, ⬛ missed. */
export function emojiRow(s: RoundState): string {
  return s.results
    .map((r) => (r.correct ? (r.guesses.length === 1 ? "🟩" : "🟨") : "⬛"))
    .join("");
}
