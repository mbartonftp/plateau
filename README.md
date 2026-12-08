# Plateau

A daily license plate game. You see a real plate with the state name taped
over and guess which state it's from. Each day's ten plates climb from the
plates you pass every morning to designs almost nobody has seen, and the rare
ones are worth more.

Play it at **https://mbartonftp.github.io/plateau/**.

## How to play

- Ten plates a day, the same for everyone. A new round starts at local midnight.
- Type a state (name, postal code, or a nickname like "washington dc") and pick it.
- Two tries per plate. Right first time scores full points, right second time
  scores half. You can skip a plate.
- After each plate you see the whole plate, its design name, how many are
  roughly on the road, and the photo credit.
- At the end you get a share row: 🟩 first try, 🟨 second try, ⬛ missed.
- Practice rounds (random plates, no stats) are on the results screen.

## Rarity and points

Every plate gets an estimate of how many of that design are on the road today,
which sets its tier:

| Tier     | Estimated on the road | Points |
| -------- | --------------------- | ------ |
| Everyday | 2 million or more     | 100    |
| Common   | 250,000 or more       | 200    |
| Uncommon | 25,000 or more        | 300    |
| Rare     | 3,000 or more         | 500    |
| Unicorn  | fewer than 3,000      | 800    |

A daily round has two plates of each tier, so the best possible score is 3,800.

Most states don't publish counts per design, so the estimate is a heuristic
(`src/rarity.ts`):

- **Current standard plates**: the state's vehicles times the share showing that
  design (set per plate in the curated list, or 50% by default).
- **Retired standard plates**: about 30% of the state's vehicles when the design
  ends, halving roughly every four years after.
- **Specialty, official, commercial, tribal and vintage plates**: a hand-set
  `est` where we have a sense of it (for example Florida's specialty sales or
  famous long-runners like Maryland's Chesapeake Bay plate), otherwise a default
  for the kind.

The estimates are labelled "estimate" in the game. Better numbers (state DMV
reports) can go straight into the curated list.

## Where the plates come from

All photos are from [Wikimedia Commons](https://commons.wikimedia.org/) and
keep their original licences. The game shows the photographer, licence and a
link for every plate. The masked versions are derivatives under the same
licence.

- `data/curated/us.json` is the hand-picked list: state, Commons file name,
  kind, design name, which band hides the state name (`t` top, `b` bottom,
  `tb` both), and an optional `share` or `est`.
- `scripts/fetch-plates.ts` downloads each file through the Commons API, writes
  `public/plates/us/<id>.webp` (the answer) and `<id>-q.webp` (with a strip of
  masking tape over the state name), and writes the credits to
  `src/data/plates.gen.json`.
- The **Fetch plates** GitHub Action runs that script whenever the curated list
  changes and commits the results (Commons isn't reachable from every network,
  so it runs in Actions). Run it by hand with "force" to redo every image.
- `npm run data:remask` re-tapes every question image from the answer images
  already on disk (no download), after changing masks or the band sizes in
  `src/plate-types.ts`. It also drops plates that were removed from the list.
- `npm run data:contact-sheet` makes contact sheets of the masked images so you
  can check no state name peeks out. Every plate was checked this way; plates
  whose state name sits mid-plate (where tape can't hide it) were left out.

To add a plate: add a row to `data/curated/us.json`, push, and let the Action
fetch it. To drop one, delete its row (and its two images).

## Other countries

Regions live in `src/regions/`. A country is a list of regions (code, name,
aliases, population) plus a vehicles-per-person figure. Adding Canada, say,
means a `src/regions/ca.ts`, an entry in `COUNTRIES`, and a
`data/curated/ca.json`.

## Visitor counts

The live site counts visitors with [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/): no cookies, no personal data, free. `src/analytics.ts` loads Cloudflare's beacon, but only on `mbartonftp.github.io` and only once `CF_WEB_ANALYTICS_TOKEN` holds the site token (the same token serves Georilla, which lives on the same host). It never loads in local development.

In the Cloudflare dashboard (Analytics & Logs > Web Analytics, site `mbartonftp.github.io`), Plateau is the path `/plateau/`. You see page views and visits by country, browser and device. It can't show who finished a round, or scores, because Cloudflare Web Analytics has no custom events. Visitors with ad blockers aren't counted, so the real numbers are a bit higher.

## Development

TypeScript everywhere, built with Vite, tested with Vitest.

```sh
npm install
npm run dev        # local server
npm test           # unit tests
npm run typecheck
npm run build      # static site in dist/
```

Pushing to `main` builds and deploys to GitHub Pages.

The daily puzzle numbering starts at No. 1 on 2 December 2026
(`EPOCH` in `src/daily.ts`). Each tier walks through its own fixed shuffle two
plates a day, so a plate doesn't repeat until its tier has been used up, and no
state shows up twice in one round. Scores, streaks and progress are kept in the
browser's local storage.
