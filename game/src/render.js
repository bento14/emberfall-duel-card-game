// render.js — draws the whole table from state: bars, lanes, hands, overlays.
// Cards are DOM so values, suits and costs stay readable at thumbnail size.
// v2 adds the decision layer on screen: lane sigils, a live clash forecast,
// the Warden's telegraphed intent, momentum pips and a card codex.
import { SUITS, POOL } from "./cards.js";
import { LANES, lanePower, forecast, START_LIFE, MODES } from "./state.js";
import { wardenIntent } from "./ai.js";
import { cardArt, avatarArt } from "./art.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function cardHTML(card, small = false, sigilSuit = null) {
  const suit = SUITS[card.suit];
  const lit = sigilSuit && card.suit === sigilSuit;
  return `<div class="card ${card.suit}${small ? " small" : ""}${card.rare ? " rare" : ""}${lit ? " sigilLit" : ""}" data-id="${card.id}">
    <div class="cost" title="energy cost">${card.cost}</div>
    <div class="band"><span class="suitIcon">${suit.shape}</span><span class="cname">${esc(card.name)}</span></div>
    <div class="art">${cardArt(card)}</div>
    <div class="fx">${esc(card.fx)}</div>
    <div class="power" title="power">${card.power}</div>
    ${lit ? `<div class="sigilTag">${suit.shape} SIGIL +2</div>` : ""}
  </div>`;
}

function forecastPill(f) {
  if (f.verdict === "you")
    return `<span class="vs forecast win">YOU WIN +${f.diff}${f.dealt < f.diff ? ` → ${f.dealt}♥` : ` · ${f.dealt}♥`}</span>`;
  if (f.verdict === "foe")
    return `<span class="vs forecast lose">WARDEN +${-f.diff}${f.taken < -f.diff ? ` → ${f.taken}♥` : ` · ${f.taken}♥`}</span>`;
  return `<span class="vs forecast tie">TIED — no damage</span>`;
}

function laneHTML(G, lane, i, fc) {
  const f = fc[i];
  const sigil = SUITS[G.sigils[i]];
  const cls = (a, b) => (a > b ? "win" : a < b ? "lose" : "");
  const foeCards = lane.foe.length
    ? lane.foe.map((c) => cardHTML(c, true, G.sigils[i])).join("")
    : `<div class="emptySlot">Warden<br>has not<br>answered</div>`;
  const youCards = lane.you.length
    ? lane.you.map((c) => cardHTML(c, true, G.sigils[i])).join("")
    : `<div class="emptySlot">play a card<br>here</div>`;
  const hot = G.phase === "play" && G.selected >= 0 && lane.you.length < 3 ? " hot" : "";
  // Hypothetical: what this lane becomes if the selected card lands here.
  let ghost = "";
  if (hot && G.you.hand[G.selected]) {
    const after = lanePower([...lane.you, G.you.hand[G.selected]], G.sigils[i]).total;
    const diff = after - f.theirs;
    ghost = `<div class="ghostForecast">${after} vs ${f.theirs} → ${diff > 0 ? `WIN +${diff}` : diff < 0 ? `lose ${diff}` : "tie"}</div>`;
  }
  const intentHere = G.intent && G.intent.lane === i;
  return `<div class="lane${hot}${intentHere ? " intentLane" : ""}" data-lane="${i}">
    <div class="laneHead"><span class="laneName" style="color:${LANES[i].color}">${LANES[i].name}</span>
      <span class="sigilBadge" style="--sigil:${sigil.color}" title="Cards of this suit here gain +2">${sigil.shape} SIGIL +2</span>
      <span class="laneKey">${LANES[i].key}</span></div>
    <div class="laneCards foe">${foeCards}</div>
    <div class="vsRow"><span class="laneTotal ${cls(f.theirs, f.mine)}">${f.theirs}</span>
      ${forecastPill(f)}
      <span class="laneTotal ${cls(f.mine, f.theirs)}">${f.mine}</span></div>
    ${ghost}
    <div class="laneCards">${youCards}</div>
  </div>`;
}

function pips(n, cls) {
  return Array.from({ length: 3 }, (_, i) =>
    `<span class="pip ${cls}${i < n ? " on" : ""}"></span>`).join("");
}

export function render(G) {
  G.intent = wardenIntent(G);
  const fc = forecast(G);
  $("foeAvatar").innerHTML = avatarArt("warden");
  $("youAvatar").innerHTML = avatarArt("fox");
  $("foeLife").textContent = Math.max(0, G.foe.life);
  $("youLife").textContent = Math.max(0, G.you.life);
  $("foeLifeFill").style.width = `${Math.max(0, G.foe.life) / G.foeMaxLife * 100}%`;
  $("youLifeFill").style.width = `${Math.max(0, G.you.life) / START_LIFE * 100}%`;
  $("foeShield").textContent = G.foe.shield ? `⛨ ${G.foe.shield}` : "";
  $("youShield").textContent = G.you.shield ? `⛨ ${G.you.shield}` : "";
  $("foeDeck").textContent = G.foe.deck.length;
  $("youDeck").textContent = G.you.deck.length;
  $("youDiscard").textContent = G.you.spent;
  $("roundNum").textContent = G.round;
  $("modeLabel").textContent = (MODES[G.mode] || MODES.duel).label;
  $("foeMomentum").innerHTML = pips(G.momentum.foe, "foePip");
  $("youMomentum").innerHTML = pips(G.momentum.you, "youPip");
  $("foeHand").innerHTML = G.foe.hand.map(() => `<div class="back">▲</div>`).join("");
  $("lanes").innerHTML = G.lanes.map((lane, i) => laneHTML(G, lane, i, fc)).join("");
  $("hand").innerHTML = G.you.hand.map((card, i) => {
    const sel = i === G.selected ? " selected" : "";
    const afford = card.cost <= G.energy && G.phase === "play" ? "" : " unaffordable";
    const sigilHint = G.sigils.includes(card.suit) ? card.suit : null;
    return `<div class="handSlot" data-hand="${i}">${cardHTML(card, false, sigilHint).replace('class="card ', `class="card${sel}${afford} `)}
      <div class="keyHint">${i + 1}</div></div>`;
  }).join("");
  $("orbs").innerHTML = Array.from({ length: G.energy + (G.maxEnergy - Math.min(G.energy, G.maxEnergy)) }, (_, i) =>
    `<div class="orb${i < G.energy ? " on" : ""}${i >= G.maxEnergy ? " bonus" : ""}"></div>`).join("");
  $("energyLabel").textContent = G.bonusEnergy ? `Energy ${G.energy} (momentum +1!)` : `Energy ${G.energy}`;
  $("log").innerHTML = G.log.slice(-3).join("<br>");
  $("intent").textContent = G.intent && G.phase === "play" ? `👁 Warden intent: ${G.intent.text}` : "";
  $("intent").style.display = G.intent && G.phase === "play" ? "" : "none";
  $("endTurn").disabled = G.phase !== "play";
  const wins = fc.filter((f) => f.verdict === "you").length;
  $("endTurn").textContent = G.phase === "play"
    ? `End Turn ⚔ Clash! (${wins}/3 lanes${wins >= 2 ? " · momentum!" : ""})`
    : "End Turn ⚔ Clash!";
  $("hint").textContent =
    G.phase === "title" ? "Pick a mode, press Enter or click Start. C = codex." :
    G.phase === "clash" ? "The lanes clash…" :
    G.phase === "win" || G.phase === "loss" ? "Press R for a rematch." :
    G.selected >= 0 ? `Playing ${G.you.hand[G.selected]?.name ?? ""} — click a glowing lane (Q / W / E). Ghost shows the new forecast.` :
    "Pick a card (click or 1–5), match a lane sigil for +2, then clash. Enter = end turn.";
  $("titleScreen").classList.toggle("show", G.phase === "title");
  document.querySelectorAll("[data-mode]").forEach((b) =>
    b.classList.toggle("modeOn", b.dataset.mode === G.mode));
  const ended = G.phase === "win" || G.phase === "loss";
  $("endScreen").classList.toggle("show", ended);
  if (ended) {
    const won = G.phase === "win";
    $("endTrophy").innerHTML = won
      ? `<svg viewBox="0 0 100 100"><path d="M28,12 H72 V34 C72,52 60,62 50,62 C40,62 28,52 28,34Z" fill="#ffd23c" stroke="#7a5206" stroke-width="3"/><path d="M28,20 H12 C12,38 20,46 32,48 M72,20 H88 C88,38 80,46 68,48" fill="none" stroke="#ffd23c" stroke-width="7"/><rect x="44" y="62" width="12" height="14" fill="#b97e14"/><rect x="32" y="76" width="36" height="8" rx="3" fill="#8a5f0f"/></svg>`
      : `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="34" fill="#4a3a6e"/><circle cx="66" cy="40" r="30" fill="#160b24"/><circle cx="34" cy="38" r="4" fill="#6d5a9e"/><circle cx="28" cy="58" r="3" fill="#6d5a9e"/></svg>`;
    $("endTitle").textContent = won ? "VICTORY!" : "DEFEAT";
    $("endTitle").className = `endTitle ${won ? "win" : "loss"}`;
    $("endSub").textContent = won
      ? `The Ash Warden bows. The Emberfall gate is yours, Emberfox. (${(MODES[G.mode] || MODES.duel).label} mode)`
      : "The Warden keeps the gate… this time. Shuffle up and duel again.";
    $("endRounds").textContent = G.round;
    $("endLife").textContent = Math.max(0, G.you.life);
    $("endDamage").textContent = G.damageDealt;
    $("endCombos").textContent = G.combos;
    $("endSigils").textContent = G.sigilHits;
  }
}

// The codex: all 24 cards, grouped by suit — planning depth, one key away.
export function renderCodex() {
  $("codexGrid").innerHTML = POOL.map((c) =>
    `<div class="codexCell">${cardHTML({ ...c, id: `codex-${c.name}` }, true)}</div>`).join("");
}

export function showBanner(text, ms = 1300) {
  const b = $("banner");
  b.textContent = text;
  b.classList.add("show");
  clearTimeout(showBanner.t);
  showBanner.t = setTimeout(() => b.classList.remove("show"), ms);
}
export function floater(text, x, y, color) {
  const el = document.createElement("div");
  el.className = "floater"; el.textContent = text;
  el.style.left = `${x}px`; el.style.top = `${y}px`; el.style.color = color;
  $("app").appendChild(el);
  setTimeout(() => el.remove(), 1550);
}
export function sparkBurst(n = 26) {
  const app = $("app");
  for (let i = 0; i < n; i++) {
    const el = document.createElement("div");
    el.className = "spark"; el.textContent = "✦";
    el.style.left = `${640 + (Math.random() - 0.5) * 220}px`;
    el.style.top = `${330 + (Math.random() - 0.5) * 120}px`;
    el.style.setProperty("--dx", `${(Math.random() - 0.5) * 760}px`);
    el.style.setProperty("--dy", `${(Math.random() - 0.5) * 460 - 90}px`);
    app.appendChild(el);
    setTimeout(() => el.remove(), 1650);
  }
}
