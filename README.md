# Plateau has moved

Plateau now lives in the **geogames** monorepo (mbartonftp/geogames, private), alongside Georilla, and is served at
**https://geogames-tau.vercel.app/plateau/**.

All of Plateau's code, curated plate list, images and history moved there under `games/plateau/`. This repo keeps its
history, but `main` now only builds a forwarding page for the old address, https://mbartonftp.github.io/plateau/:

- Every old link (`/plateau/`, and any other path via `404.html`) forwards to the new address.
- Browsers keep saved data per site, so the forwarding page packs the player's saved Plateau progress (stats and
  today's round; the `plateau:v1:` keys) into the link as `#carry=...`. The new site copies it in without overwriting
  anything already saved there (`games/plateau/src/carry-over.ts` in geogames).

The forwarding code is `src/forward.ts`, tested in `tests/forward.test.ts`. `npm ci && npm test && npm run build` builds
it, and the existing **Build and deploy** workflow publishes it to GitHub Pages.

Once nobody arrives at the old address any more, this repo can be archived.
