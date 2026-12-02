import { describe, expect, it } from "vitest";
import { resolveGuess, suggest } from "../src/guess";
import { COUNTRIES } from "../src/regions";

const us = COUNTRIES.us;

describe("guessing", () => {
  it("accepts names, codes and aliases", () => {
    expect(resolveGuess("New York", us)?.code).toBe("NY");
    expect(resolveGuess("ny", us)?.code).toBe("NY");
    expect(resolveGuess("  washington   dc ", us)?.code).toBe("DC");
    expect(resolveGuess("Washington", us)?.code).toBe("WA");
    expect(resolveGuess("Narnia", us)).toBeUndefined();
  });

  it("suggests while typing", () => {
    expect(suggest("new", us).map((r) => r.code)).toEqual(expect.arrayContaining(["NY", "NJ", "NH", "NM"]));
    expect(suggest("caro", us).map((r) => r.code).sort()).toEqual(["NC", "SC"]);
  });
});
