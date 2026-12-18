// render.js — draws the whole table from state: bars, lanes, hands, overlays.
// Cards are DOM so values, suits and costs stay readable at thumbnail size.
import { SUITS } from "./cards.js";
import { LANES, lanePower, START_LIFE } from "./state.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function cardHTML(card, small = false) {
  const suit = SUITS[card.suit];
  return `<div class="card ${card.suit}${small ? " small" : ""}${card.rare ? " rare" : ""}" data-id="${card.id}">
    <div class="cost" title="energy cost">${card.cost}</div>
    <div class="band"><span class="suitIcon">${suit.shape}</span><span class="cname">${esc(card.name)}</span></div>
    <div class="art">${card.art}</div>
    <div class="fx">${esc(card.fx)}</div>
    <div class="power" title="power">${card.power}</div>
    <div class="kw">${card.kw === "none" ? suit.label : card.kw}</div>
  </div>`;
}

function laneHTML(G, lane, i) {
  const mine = lanePower(lane.you).total, theirs = lanePower(lane.foe).total;
  const cls = (a, b) => (a > b ? "win" : a < b ? "lose" : "");
  const foeCards = lane.foe.length
    ? lane.foe.map((c) => cardHTML(c, true)).join("")
    : `<div class="emptySlot">Warden<br>has not<br>answered</div>`;
  const youCards = lane.you.length
    ? lane.you.map((c) => cardHTML(c, true)).join("")
    : `<div class="emptySlot">play a card<br>here</div>`;
  const hot = G.phase === "play" && G.selected >= 0 && lane.you.length < 3 ? " hot" : "";
  return `<div class="lane${hot}" data-lane="${i}">
    <div class="laneHead"><span class="laneName" style="color:${LANES[i].color}">${LANES[i].name}</span>
      <span class="laneKey">${LANES[i].key}</span></div>
    <div class="laneCards foe">${foeCards}</div>
    <div class="vsRow"><span class="laneTotal ${cls(theirs, mine)}">${theirs}</span>
      <span class="vs">⚔ VS ⚔</span>
      <span class="laneTotal ${cls(mine, theirs)}">${mine}</span></div>
    <div class="laneCards">${youCards}</div>
  </div>`;
}

export function render(G) {
  $("foeLife").textContent = Math.max(0, G.foe.life);
  $("youLife").textContent = Math.max(0, G.you.life);
  $("foeLifeFill").style.width = `${Math.max(0, G.foe.life) / START_LIFE * 100}%`;
  $("youLifeFill").style.width = `${Math.max(0, G.you.life) / START_LIFE * 100}%`;
  $("foeShield").textContent = G.foe.shield ? `⛨ ${G.foe.shield}` : "";
  $("youShield").textContent = G.you.shield ? `⛨ ${G.you.shield}` : "";
  $("foeDeck").textContent = G.foe.deck.length;
  $("youDeck").textContent = G.you.deck.length;
  $("youDiscard").textContent = G.you.spent;
  $("roundNum").textContent = G.round;
  $("foeHand").innerHTML = G.foe.hand.map(() => `<div class="back">▲</div>`).join("");
  $("lanes").innerHTML = G.lanes.map((lane, i) => laneHTML(G, lane, i)).join("");
  $("hand").innerHTML = G.you.hand.map((card, i) => {
    const sel = i === G.selected ? " selected" : "";
    const afford = card.cost <= G.energy && G.phase === "play" ? "" : " unaffordable";
    return `<div class="handSlot" data-hand="${i}">${cardHTML(card).replace('class="card ', `class="card${sel}${afford} `)}
      <div class="keyHint">${i + 1}</div></div>`;
  }).join("");
  $("orbs").innerHTML = Array.from({ length: G.maxEnergy }, (_, i) =>
    `<div class="orb${i < G.energy ? " on" : ""}"></div>`).join("");
  $("log").innerHTML = G.log.slice(-5).join("<br>");
  $("endTurn").disabled = G.phase !== "play";
  $("hint").textContent =
    G.phase === "title" ? "Press Enter or click Start." :
    G.phase === "clash" ? "The lanes clash…" :
    G.phase === "win" || G.phase === "loss" ? "Press R for a rematch." :
    G.selected >= 0 ? `Playing ${G.you.hand[G.selected]?.name ?? ""} — click a glowing lane (Q / W / E).` :
    "Pick a card (click or 1–5), then choose a lane. Enter = clash!";
  $("titleScreen").classList.toggle("show", G.phase === "title");
  const ended = G.phase === "win" || G.phase === "loss";
  $("endScreen").classList.toggle("show", ended);
  if (ended) {
    const won = G.phase === "win";
    $("endTrophy").textContent = won ? "🏆" : "🌑";
    $("endTitle").textContent = won ? "VICTORY!" : "DEFEAT";
    $("endTitle").className = `endTitle ${won ? "win" : "loss"}`;
    $("endSub").textContent = won
      ? "The Ash Warden bows. The Emberfall gate is yours, Emberfox."
      : "The Warden keeps the gate… this time. Shuffle up and duel again.";
    $("endRounds").textContent = G.round;
    $("endLife").textContent = Math.max(0, G.you.life);
    $("endDamage").textContent = G.damageDealt;
    $("endCombos").textContent = G.combos;
  }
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
