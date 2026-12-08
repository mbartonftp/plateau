import "./style.css";
import { startAnalytics } from "./analytics";
import { dateKey, platesForDay, practicePlates, puzzleNumber } from "./daily";
import {
  currentIndex,
  emojiRow,
  guess,
  isRoundOver,
  maxScore,
  newRound,
  skip,
  totalScore,
  MAX_TRIES,
  type RoundState
} from "./game";
import { resolveGuess, suggest } from "./guess";
import { imageUrl, PLATES, type Plate } from "./plates";
import { roundEstimate, TIERS } from "./rarity";
import { COUNTRIES } from "./regions";
import * as store from "./storage";

const COUNTRY = COUNTRIES.us;
const SITE = "https://mbartonftp.github.io/plateau/";
const byId = new Map(PLATES.map((p) => [p.id, p]));
const app = document.getElementById("app")!;

let today = dateKey(new Date());
let round: RoundState;
let roundPlates: Plate[];
/** Index of a finished plate still showing its answer, until "Next". */
let revealing: number | null = null;

// ---------- helpers ----------

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const fmt = (n: number) => n.toLocaleString("en-US");

function prevDay(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return dateKey(new Date(y, m - 1, d - 1));
}

function regionName(code: string): string {
  return COUNTRY.regions.find((r) => r.code === code)?.name ?? code;
}

function toast(msg: string) {
  document.querySelector(".toast")?.remove();
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  document.body.append(el);
  setTimeout(() => el.remove(), 2200);
}

function preload(p: Plate | undefined) {
  if (!p) return;
  new Image().src = imageUrl(p, true);
  new Image().src = imageUrl(p, false);
}

// ---------- round setup ----------

function startDaily() {
  today = dateKey(new Date());
  const fresh = platesForDay(PLATES, puzzleNumber(today) - 1);
  const saved = store.loadRound(today);
  // Keep a saved round only if all its plates still exist.
  if (saved && saved.plateIds.every((id) => byId.has(id))) {
    round = saved;
    roundPlates = saved.plateIds.map((id) => byId.get(id)!);
  } else {
    round = newRound("daily", today, fresh);
    roundPlates = fresh;
  }
  revealing = null;
  render();
}

function startPractice() {
  const seed = Math.floor(Math.random() * 1e9);
  roundPlates = practicePlates(PLATES, seed);
  round = newRound("practice", `practice-${seed}`, roundPlates);
  revealing = null;
  render();
  window.scrollTo({ top: 0 });
}

function persist() {
  if (round.mode !== "daily") return;
  store.saveRound(round);
  if (isRoundOver(round)) {
    const stats = store.loadStats();
    stats.days[round.key] = { score: totalScore(round), max: maxScore(roundPlates), row: emojiRow(round) };
    store.saveStats(stats);
  }
}

// ---------- rendering ----------

function header(): string {
  const label =
    round.mode === "daily"
      ? `No. ${puzzleNumber(round.key)}`
      : `<span class="practice-tag">Practice</span>`;
  return `
    <header class="top">
      <button class="logo" data-act="home" aria-label="Plateau, today's puzzle"><span class="logo-plate">PLATEAU</span></button>
      <div class="top-meta">
        <span>${label}</span>
        <button class="icon-btn" data-act="help" aria-label="How to play">?</button>
      </div>
      <div class="score-pill" aria-label="Score">${fmt(totalScore(round))}</div>
    </header>`;
}

function road(): string {
  const now = revealing ?? currentIndex(round);
  return `<div class="road" aria-hidden="true">${roundPlates
    .map((_, i) => {
      const r = round.results[i];
      let cls = "";
      if (r && (r.correct || r.guesses.length >= MAX_TRIES)) cls = r.correct ? (r.guesses.length === 1 ? "good" : "half") : "bad";
      else if (i === now) cls = "now";
      return `<span class="${cls}"></span>`;
    })
    .join("")}</div>`;
}

function plateImages(p: Plate, revealed: boolean): string {
  return `
    <div class="plate-wrap ${revealed ? "revealed" : ""}" style="aspect-ratio:${p.w}/${p.h}">
      <div class="loading">Loading plate…</div>
      <img class="question" src="${imageUrl(p, true)}" alt="A license plate with the ${COUNTRY.regionNoun} name taped over" draggable="false" />
      <img class="answer" src="${imageUrl(p, false)}" alt="${revealed ? esc(`${p.regionName}: ${p.name}`) : ""}" loading="${revealed ? "eager" : "lazy"}" draggable="false" />
    </div>`;
}

function creditLine(p: Plate): string {
  const lic = p.credit.licenseUrl
    ? `<a href="${esc(p.credit.licenseUrl)}" target="_blank" rel="noopener">${esc(p.credit.license)}</a>`
    : esc(p.credit.license);
  return `Photo: ${esc(p.credit.artist)} · ${lic} · <a href="${esc(p.credit.source)}" target="_blank" rel="noopener">Wikimedia Commons</a> (state name masked)`;
}

function renderPlay() {
  const i = revealing ?? currentIndex(round);
  const p = roundPlates[i];
  const r = round.results[i];
  const revealed = revealing !== null;
  const tierLine = `<span class="tier tier-${p.tier.level}">${p.tier.label}</span><span>${i + 1} / ${roundPlates.length} · ${p.tier.points} pts</span>`;

  let body: string;
  if (!revealed) {
    const wrong = (r?.guesses ?? []).filter((g) => g !== p.region && g !== "-");
    body = `
      <div class="ask">Which ${COUNTRY.regionNoun} is this plate from?</div>
      <form class="guess-row" autocomplete="off">
        <input id="guess" type="text" inputmode="text" enterkeyhint="go" autocapitalize="words" autocorrect="off" spellcheck="false"
          placeholder="Type a ${COUNTRY.regionNoun}…" aria-label="Your guess" />
        <button class="btn" type="submit">Guess</button>
      </form>
      <div class="chips" id="chips">${wrong.map((g) => `<span class="chip wrong">${esc(regionName(g))}</span>`).join("")}</div>
      <div class="hint-line" id="hint">${wrong.length ? `Not ${esc(regionName(wrong[0]))}. One more try for half points.` : ""}</div>
      <button class="skip" data-act="skip">I don't know, show me</button>`;
  } else {
    const correct = !!r?.correct;
    const cls = correct ? (r.guesses.length === 1 ? "good" : "half") : "bad";
    const verdict = correct ? (r.guesses.length === 1 ? "Spot on!" : "Got it on the second try") : `It's ${esc(p.regionName)}`;
    const last = i === roundPlates.length - 1;
    body = `
      <div class="verdict ${cls}"><span>${verdict}</span><span class="pts">+${r?.points ?? 0}</span></div>
      <div class="facts">
        <div class="fact-name">${esc(p.regionName)} · ${esc(p.name)}</div>
        <div class="fact-sub">About ${fmt(roundEstimate(p.estimate))} on the road (estimate) · <span class="tier tier-${p.tier.level}">${p.tier.label}</span></div>
        <div class="credit">${creditLine(p)}</div>
      </div>
      <button class="btn block" data-act="next">${last ? "See results" : "Next plate"}</button>`;
  }

  app.innerHTML = `
    ${header()}
    ${road()}
    <main class="card">
      <div class="card-head">${tierLine}</div>
      ${plateImages(p, revealed)}
      ${body}
    </main>`;

  app.querySelectorAll<HTMLImageElement>(".plate-wrap img.question").forEach((img) => {
    const hide = () => img.parentElement?.querySelector(".loading")?.remove();
    if (img.complete) hide();
    else img.addEventListener("load", hide);
  });

  preload(roundPlates[i + 1]);
  if (!revealed) wireGuessing(p);
}

function wireGuessing(p: Plate) {
  const form = app.querySelector<HTMLFormElement>("form.guess-row")!;
  const input = app.querySelector<HTMLInputElement>("#guess")!;
  const chips = app.querySelector<HTMLDivElement>("#chips")!;
  const wrongChips = chips.innerHTML;
  const tried = new Set(round.results[currentIndex(round)]?.guesses ?? []);

  const options = () => suggest(input.value, COUNTRY, 5).filter((r) => !tried.has(r.code));

  input.addEventListener("input", () => {
    const list = options();
    chips.innerHTML =
      wrongChips +
      list.map((r) => `<button type="button" class="chip" data-code="${r.code}">${esc(r.name)}</button>`).join("");
  });

  chips.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-code]");
    if (btn) submit(p, btn.dataset.code!);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const exact = resolveGuess(input.value, COUNTRY);
    const pick = exact && !tried.has(exact.code) ? exact : options()[0];
    if (pick) submit(p, pick.code);
    else if (input.value.trim()) {
      app.querySelector("#hint")!.textContent = `"${input.value.trim()}" isn't a ${COUNTRY.regionNoun} we know.`;
    }
  });

  // Only grab focus on devices with a real keyboard; on phones it would
  // throw the keyboard up over the plate before the player has seen it.
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) input.focus();
}

function submit(p: Plate, code: string) {
  const idx = currentIndex(round);
  const r = guess(round, p, code);
  persist();
  if (r.correct || r.guesses.length >= MAX_TRIES) {
    (document.activeElement as HTMLElement | null)?.blur();
    revealing = idx;
    render();
  } else {
    render();
    const wrap = app.querySelector(".plate-wrap");
    wrap?.classList.add("shake");
  }
}

function renderResults() {
  const score = totalScore(round);
  const max = maxScore(roundPlates);
  const stats = store.loadStats();
  const played = Object.keys(stats.days).length;
  const avg = played ? Math.round(Object.values(stats.days).reduce((s, d) => s + d.score, 0) / played) : 0;
  const daily = round.mode === "daily";

  const recap = roundPlates
    .map((p, i) => {
      const r = round.results[i];
      const mark = r?.correct ? (r.guesses.length === 1 ? "🟩" : "🟨") : "⬛";
      return `<li>
        <img src="${imageUrl(p, false)}" alt="" loading="lazy" />
        <div class="who"><b>${esc(p.regionName)}</b><span>${esc(p.name)} · <span class="tier tier-${p.tier.level}">${p.tier.label}</span></span></div>
        <div class="p">${mark} ${r?.points ?? 0}</div>
      </li>`;
    })
    .join("");

  app.innerHTML = `
    ${header()}
    ${road()}
    <main class="card results">
      <h2>${daily ? `Plateau No. ${puzzleNumber(round.key)}` : "Practice round"}</h2>
      <div class="big-score">${fmt(score)} <small>/ ${fmt(max)}</small></div>
      <div class="emoji-row">${emojiRow(round)}</div>
      <div class="row-actions">
        <button class="btn" data-act="share">Share</button>
        <button class="btn ghost" data-act="practice">${daily ? "Practice round" : "Another round"}</button>
      </div>
      ${
        daily
          ? `<div class="stats">
              <div><b>${played}</b><span>played</span></div>
              <div><b>${fmt(avg)}</b><span>average</span></div>
              <div><b>${store.streak(stats, today, prevDay)}</b><span>day streak</span></div>
            </div>
            <div class="next-in" id="next-in"></div>`
          : `<div class="next-in"><button class="skip" data-act="home">Back to today's plates</button></div>`
      }
      <ul class="recap">${recap}</ul>
    </main>`;
  if (daily) tickCountdown();
}

let countdownTimer = 0;
function tickCountdown() {
  clearInterval(countdownTimer);
  const el = () => document.getElementById("next-in");
  const update = () => {
    const node = el();
    if (!node) return clearInterval(countdownTimer);
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const s = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
    if (s === 0 && dateKey(now) !== today) return startDaily();
    const hh = Math.floor(s / 3600);
    const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    node.textContent = `New plates in ${hh}:${mm}:${ss}`;
  };
  update();
  countdownTimer = window.setInterval(update, 1000);
}

function render() {
  if (isRoundOver(round) && revealing === null) renderResults();
  else renderPlay();
}

function showHelp() {
  const rows = TIERS.map(
    (t) =>
      `<span class="tier tier-${t.level}">${t.label}</span><span class="desc">${
        t.min ? `${fmt(t.min)}+ on the road` : `fewer than ${fmt(TIERS[3].min)}`
      }</span><span class="pts">${t.points}</span>`
  ).join("");
  const back = document.createElement("div");
  back.className = "sheet-back";
  back.innerHTML = `
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="help-title">
      <h2 id="help-title">How to play</h2>
      <p>Every day there are ten plates. The ${COUNTRY.regionNoun} name is taped over. Name the ${COUNTRY.regionNoun}.</p>
      <p>The plates start with designs you see every day and climb to ones you might spot once in your life. Rarer plates are worth more. A right answer on your second try scores half.</p>
      <div class="tier-table">${rows}</div>
      <p class="credit">Plate photos come from Wikimedia Commons and keep their authors' licences; each one is credited when it's revealed. On-the-road numbers are rough estimates.</p>
      <button class="btn block" data-act="close-help">Let's drive</button>
    </div>`;
  document.body.append(back);
  const close = () => {
    store.markHelpSeen();
    back.remove();
  };
  back.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    if (t === back || t.closest('[data-act="close-help"]')) close();
  });
}

async function share() {
  const daily = round.mode === "daily";
  const text = `${daily ? `Plateau No. ${puzzleNumber(round.key)}` : "Plateau practice"} · ${fmt(totalScore(round))}/${fmt(
    maxScore(roundPlates)
  )}\n${emojiRow(round)}\n${SITE}`;
  try {
    if (navigator.share) {
      await navigator.share({ text });
      return;
    }
  } catch (e) {
    if ((e as DOMException).name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied to clipboard");
  } catch {
    toast("Couldn't copy. Long-press to copy instead.");
  }
}

app.addEventListener("click", (e) => {
  const act = (e.target as HTMLElement).closest<HTMLElement>("[data-act]")?.dataset.act;
  switch (act) {
    case "help":
      showHelp();
      break;
    case "home":
      startDaily();
      break;
    case "skip": {
      const p = roundPlates[currentIndex(round)];
      const idx = currentIndex(round);
      skip(round, p);
      persist();
      revealing = idx;
      render();
      break;
    }
    case "next":
      revealing = null;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
      break;
    case "share":
      void share();
      break;
    case "practice":
      startPractice();
      break;
  }
});

// A new day while the tab sat open in the background.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && round.mode === "daily" && dateKey(new Date()) !== today) startDaily();
});

startDaily();
if (!store.hasSeenHelp()) showHelp();
startAnalytics();
