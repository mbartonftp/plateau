import type { RoundState } from "./game";

const PREFIX = "plateau:v1:";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Private mode or storage full: the game still works, it just forgets.
  }
}

export interface DayRecord {
  score: number;
  max: number;
  row: string;
}

export interface Stats {
  days: Record<string, DayRecord>;
}

export const loadRound = (key: string) => read<RoundState | null>(`round:${key}`, null);
export const saveRound = (s: RoundState) => write(`round:${s.key}`, s);
export const loadStats = () => read<Stats>("stats", { days: {} });
export const saveStats = (s: Stats) => write("stats", s);
export const hasSeenHelp = () => read<boolean>("help", false);
export const markHelpSeen = () => write("help", true);

/** Consecutive days played, counting back from `today` (or yesterday). */
export function streak(stats: Stats, today: string, prevDay: (key: string) => string): number {
  let key = stats.days[today] ? today : prevDay(today);
  let n = 0;
  while (stats.days[key]) {
    n++;
    key = prevDay(key);
  }
  return n;
}
