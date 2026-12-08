import { describe, expect, it } from "vitest";
import { forwardUrl, savedKeys } from "../src/forward";

const memory = (o: Record<string, string>) => {
  const keys = Object.keys(o);
  return { length: keys.length, key: (i: number) => keys[i] ?? null, getItem: (k: string) => o[k] ?? null };
};
const unpack = (url: string) => {
  const b64 = url.split("#carry=")[1].replace(/-/g, "+").replace(/_/g, "/");
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), c => c.charCodeAt(0))));
};

describe("forwarding to the new address", () => {
  it("goes to the plain page when there's nothing saved", () => {
    expect(forwardUrl({})).toBe("https://geogames-tau.vercel.app/plateau/");
  });
  it("carries only Plateau's saved keys, intact", () => {
    const saved = savedKeys(memory({ "plateau:v1:stats": '{"played":2}', "plateau:v1:help": "true", "gr-stats": "{}" }));
    expect(Object.keys(saved).sort()).toEqual(["plateau:v1:help", "plateau:v1:stats"]);
    expect(unpack(forwardUrl(saved))).toEqual(saved);
  });
});
