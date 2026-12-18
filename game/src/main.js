// main.js — game loop and input abstraction: mouse clicks and keyboard both
// become the same three actions (pick card, choose lane, end turn).
// State machine: title -> play -> clash -> play … -> win | loss.
import { newDuel, canPlay, playCard, resolveClash, nextRound, stageTable, stageEnd, LANES } from "./state.js";
import { wardenTurn } from "./ai.js";
import { render, showBanner, floater, sparkBurst } from "./render.js";
import { sfx } from "./audio.js";

const params = new URLSearchParams(location.search);
let G = newDuel(params.has("seed") ? Number(params.get("seed")) : undefined);
const wait = (ms) => new Promise((d) => setTimeout(d, ms));
const LANE_X = [330, 640, 950];

function startDuel() {
  G = newDuel();
  G.phase = "play";
  G.log = ["<b>Round 1.</b> You have 3 energy — spend it well.",
           "The Warden answers after you clash."];
  render(G);
  showBanner("⚔ ROUND 1 ⚔", 900);
}
function pickCard(i) {
  if (G.phase !== "play" || !G.you.hand[i]) return;
  G.selected = G.selected === i ? -1 : i;
  sfx.pick(); render(G);
}
function chooseLane(laneIndex) {
  if (G.selected < 0 || !canPlay(G, G.selected, laneIndex)) return;
  const card = G.you.hand[G.selected];
  G.energy -= card.cost;
  playCard(G, "you", G.selected, laneIndex);
  G.selected = -1;
  if (card.kw === "mend") { sfx.heal(); floater("+3 ♥", 210, 520, "#8dff9a"); }
  else sfx.play();
  G.log.push(`You play <b>${card.name}</b> → ${LANES[laneIndex].name}.`);
  render(G);
}
async function endTurn() {
  if (G.phase !== "play") return;
  G.phase = "clash"; G.selected = -1; render(G);
  showBanner("🧙 THE WARDEN ANSWERS…", 950);
  const plays = wardenTurn(G);
  for (const p of plays) {
    sfx.foe();
    G.log.push(`Warden plays <b>${p.name}</b> → ${LANES[p.laneIndex].name}.`);
    render(G);
    await wait(430);
  }
  if (!plays.length) { G.log.push("The Warden holds his cards…"); render(G); await wait(350); }
  showBanner("⚔ CLASH! ⚔", 1000);
  sfx.clash();
  await wait(620);
  const events = resolveClash(G);
  for (const e of events) {
    if (e.winner === "you") {
      floater(`−${e.dealt} ♥`, LANE_X[e.lane] - 30, 128, "#ff8d8d");
      G.log.push(`⚔ ${LANES[e.lane].name}: <span class="good">you win by ${e.margin}, deal ${e.dealt}</span>${e.blocked ? ` (${e.blocked} blocked)` : ""}.`);
    } else if (e.winner === "foe") {
      floater(`−${e.dealt} ♥`, LANE_X[e.lane] - 30, 470, "#ff8d8d");
      G.log.push(`⚔ ${LANES[e.lane].name}: <span class="bad">Warden wins by ${e.margin}, you take ${e.dealt}</span>${e.blocked ? ` (${e.blocked} blocked)` : ""}.`);
      sfx.hurt();
    } else {
      G.log.push(`⚔ ${LANES[e.lane].name}: tied — no damage.`);
    }
    render(G);
    await wait(380);
  }
  if (G.foe.life <= 0 || G.you.life <= 0) {
    const won = G.foe.life <= 0 && G.you.life > 0;
    G.phase = won ? "win" : "loss";
    render(G);
    if (won) { sfx.win(); sparkBurst(34); showBanner("🏆 VICTORY! 🏆", 1600); }
    else { sfx.loss(); showBanner("🌑 DEFEAT 🌑", 1600); }
    return;
  }
  nextRound(G);
  G.phase = "play";
  G.log.push(`<b>Round ${G.round}.</b> Energy refilled to ${G.maxEnergy}.`);
  render(G);
  showBanner(`⚔ ROUND ${G.round} ⚔`, 850);
}

// ---- mouse ----
document.addEventListener("click", (e) => {
  const slot = e.target.closest("[data-hand]");
  if (slot) { pickCard(Number(slot.dataset.hand)); return; }
  const lane = e.target.closest("[data-lane]");
  if (lane) chooseLane(Number(lane.dataset.lane));
});
document.getElementById("endTurn").addEventListener("click", endTurn);
document.getElementById("restart").addEventListener("click", startDuel);
document.getElementById("startBtn").addEventListener("click", startDuel);
document.getElementById("againBtn").addEventListener("click", startDuel);

// ---- keyboard (abstracted to the same actions as the mouse) ----
document.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k >= "1" && k <= "9") pickCard(Number(k) - 1);
  else if (k === "q") chooseLane(0);
  else if (k === "w") chooseLane(1);
  else if (k === "e") chooseLane(2);
  else if (k === "enter" || k === " ") {
    e.preventDefault();
    if (G.phase === "title" || G.phase === "win" || G.phase === "loss") startDuel();
    else endTurn();
  } else if (k === "r") startDuel();
  else if (k === "escape") { G.selected = -1; render(G); }
});

// ---- screenshot staging: real states of the game's own code (?shot=…) ----
function stage(name) {
  if (name === "title") { G = newDuel(7); G.phase = "title"; }
  else if (name === "table") { G = stageTable(newDuel(7)); }
  else if (name === "win") { G = stageEnd(newDuel(7), true); }
  else if (name === "loss") { G = stageEnd(newDuel(7), false); }
  render(G);
  if (name === "win") sparkBurst(20);
  return G.phase;
}
window.__ember = { get G() { return G; }, stage, startDuel, pickCard, chooseLane, endTurn };
stage(params.get("shot") || "title");
