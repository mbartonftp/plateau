import { describe, expect, it } from "vitest";
import { emojiRow, guess, isRoundOver, newRound, skip, totalScore } from "../src/game";
import { platesForDay } from "../src/daily";
import { curatedPlates } from "./fixtures";

const plates = platesForDay(curatedPlates(), 0);
const wrong = (region: string) => (region === "TX" ? "OH" : "TX");

describe("game", () => {
  it("scores first, second and missed guesses", () => {
    const s = newRound("daily", "2026-12-02", plates);
    const [a, b, c] = plates;
    guess(s, a, a.region);
    guess(s, b, wrong(b.region));
    guess(s, b, b.region);
    skip(s, c);
    for (const p of plates.slice(3)) {
      guess(s, p, wrong(p.region));
      guess(s, p, wrong(wrong(p.region)) === p.region ? "CA" : wrong(wrong(p.region)));
    }
    expect(isRoundOver(s)).toBe(true);
    expect(totalScore(s)).toBe(a.tier.points + Math.round(b.tier.points / 2));
    expect(emojiRow(s)).toBe("🟩🟨" + "⬛".repeat(8));
  });

  it("ignores a repeated wrong guess", () => {
    const s = newRound("daily", "k", plates);
    const p = plates[0];
    guess(s, p, wrong(p.region));
    const r = guess(s, p, wrong(p.region));
    expect(r.guesses).toHaveLength(1);
  });
});
