import { describe, expect, it } from "vitest";
import { daysBetween, platesForDay, practicePlates, puzzleNumber } from "../src/daily";
import { curatedPlates } from "./fixtures";

const plates = curatedPlates();

describe("daily round", () => {
  it("numbers puzzles from the epoch", () => {
    expect(puzzleNumber("2026-12-02")).toBe(1);
    expect(puzzleNumber("2027-01-01")).toBe(31);
    expect(daysBetween("2027-03-13", "2027-03-15")).toBe(2);
  });

  it("is the same for everyone on a given day", () => {
    const a = platesForDay(plates, 5).map((p) => p.id);
    const b = platesForDay(plates, 5).map((p) => p.id);
    expect(a).toEqual(b);
    expect(platesForDay(plates, 6).map((p) => p.id)).not.toEqual(a);
  });

  it("serves ten plates that get rarer, one per state", () => {
    for (let day = 0; day < 60; day++) {
      const round = platesForDay(plates, day);
      expect(round).toHaveLength(10);
      expect(new Set(round.map((p) => p.region)).size).toBe(10);
      const levels = round.map((p) => p.tier.level);
      expect([...levels].sort()).toEqual(levels);
    }
  });

  it("makes practice rounds too", () => {
    expect(practicePlates(plates, 1234)).toHaveLength(10);
  });
});
