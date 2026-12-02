import { describe, expect, it } from "vitest";
import { estimateOnRoad, parseEra, tierFor, TIERS } from "../src/rarity";
import { curatedPlates } from "./fixtures";

describe("rarity", () => {
  it("parses eras", () => {
    expect(parseEra("Empire Gold (2010–2020)")).toEqual({ start: 2010, end: 2020 });
    expect(parseEra("Excelsior (2020–present)")).toEqual({ start: 2020, end: "present" });
    expect(parseEra("1955 Ohio")).toEqual({ start: 1955, end: 1955 });
  });

  it("fades retired standard plates with age", () => {
    const base = { kind: "standard" as const, regionVehicles: 10_000_000 };
    const recent = estimateOnRoad({ ...base, name: "Old (2010–2022)" });
    const ancient = estimateOnRoad({ ...base, name: "Older (1980–1990)" });
    expect(recent).toBeGreaterThan(ancient);
  });

  it("lets est win over everything", () => {
    expect(estimateOnRoad({ kind: "standard", name: "x", regionVehicles: 1e7, share: 0.5, est: 42 })).toBe(42);
  });

  it("scores rarer tiers higher", () => {
    expect(tierFor(5_000_000).level).toBe(1);
    expect(tierFor(10).level).toBe(5);
    const pts = TIERS.map((t) => t.points);
    expect([...pts].sort((a, b) => a - b)).toEqual(pts);
  });

  it("has every tier in the curated data", () => {
    const levels = new Set(curatedPlates().map((p) => p.tier.level));
    expect([...levels].sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
