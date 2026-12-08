/*
 * Plateau moved to https://geogames-tau.vercel.app/plateau/ (the geogames repo).
 * This page is all that's left at mbartonftp.github.io/plateau/: it sends players to the same game at the new
 * address. Browsers keep saved data per site, so it packs Plateau's saved progress (keys starting "plateau:v1:") into
 * the link as #carry=<base64url JSON>, and the new site copies it in (games/plateau/src/carry-over.ts there).
 */
export const NEW_BASE = "https://geogames-tau.vercel.app/plateau/";
export const KEY_PREFIX = "plateau:v1:";
export type Saved = Record<string, string>;

export function encodeCarry(saved: Saved): string {
  const bytes = new TextEncoder().encode(JSON.stringify(saved));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Plateau has one page, so every old path goes to it. */
export function forwardUrl(saved: Saved): string {
  const url = NEW_BASE;
  return Object.keys(saved).length ? `${url}#carry=${encodeCarry(saved)}` : url;
}

export function savedKeys(storage: Pick<Storage, "length" | "key" | "getItem">): Saved {
  const out: Saved = {};
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k === null || !k.startsWith(KEY_PREFIX)) continue;
    const v = storage.getItem(k);
    if (v !== null) out[k] = v;
  }
  return out;
}

export function forward(): void {
  let saved: Saved = {};
  try { saved = savedKeys(localStorage); } catch { /* storage unavailable: forward without progress */ }
  const to = forwardUrl(saved);
  const link = document.getElementById("to");
  if (link instanceof HTMLAnchorElement) link.href = to;
  location.replace(to);
}
