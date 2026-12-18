// state.js — one duel's state machine: title -> play -> clash -> win/loss.
// Pure rules live here; render.js draws, ai.js thinks, main.js listens.
// v2 rules: each lane carries a rotating SIGIL (matching suit there: +2 once),
// winning 2+ lanes earns a MOMENTUM pip (+1 energy next round), and a
// live clash FORECAST predicts every lane before you commit.
import { makeDeck, cardByName } from "./cards.js";

export const LANES = [
  { name: "Ember Lane", key: "Q", color: "#ff7a3c" },
  { name: "Tide Lane",  key: "W", color: "#39b6ff" },
  { name: "Star Lane",  key: "E", color: "#ffd23c" },
];
export const START_LIFE = 20;
export const HAND_SIZE = 5;
export const LANE_CAP = 3;
export const SIGIL_BONUS = 2;
const SIGIL_ORDER = ["ember", "tide", "thorn", "star"];

export const MODES = {
  story: { label: "Story", foeLife: 16, foeEnergy: -1, blurb: "Warden at 16 ♥, −1 energy" },
  duel:  { label: "Duel",  foeLife: 20, foeEnergy: 0,  blurb: "The fair fight: 20 ♥ each" },
  ash:   { label: "Ash",   foeLife: 24, foeEnergy: 1,  blurb: "Warden at 24 ♥, +1 energy" },
};

// Sigils rotate every round so no lane is permanently blessed: lane i in
// round r is blessed for SIGIL_ORDER[(r + i) % 4] — readable a round ahead.
export function sigilsForRound(round) {
  return LANES.map((_, i) => SIGIL_ORDER[(round + i) % SIGIL_ORDER.length]);
}

export function seededRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function newDuel(seed = (Math.random() * 1e9) | 0, mode = "duel") {
  const rng = seededRng(seed);
  const m = MODES[mode] || MODES.duel;
  const you = { life: START_LIFE, shield: 0, deck: makeDeck(rng), hand: [], spent: 0 };
  const foe = { life: m.foeLife, shield: 0, deck: makeDeck(rng), hand: [], spent: 0 };
  for (let i = 0; i < HAND_SIZE; i++) { you.hand.push(you.deck.pop()); foe.hand.push(foe.deck.pop()); }
  return {
    phase: "title", round: 1, energy: 3, maxEnergy: 3, selected: -1, mode,
    foeMaxLife: m.foeLife, sigils: sigilsForRound(1),
    momentum: { you: 0, foe: 0 }, bonusEnergy: 0, sigilHits: 0,
    you, foe, lanes: LANES.map(() => ({ you: [], foe: [] })),
    log: ["<b>The gate opens.</b> Play cards, then clash!"],
    damageDealt: 0, combos: 0, banner: "", seed,
  };
}

// Lane power with every bonus itemised, so the forecast can explain itself:
// base power + SURGE pairs + RALLY spread + SIGIL blessing (once per lane).
export function lanePower(cards, sigilSuit = null) {
  let total = 0, combos = 0, sigil = 0;
  const suits = {};
  for (const c of cards) suits[c.suit] = (suits[c.suit] || 0) + 1;
  for (const c of cards) {
    total += c.power;
    if (c.kw === "surge" && suits[c.suit] > 1) { total += 2; combos++; }
    if (c.kw === "rally") total += cards.length - 1;
  }
  if (sigilSuit && cards.some((c) => c.suit === sigilSuit)) { total += SIGIL_BONUS; sigil = SIGIL_BONUS; }
  return { total, combos, sigil };
}
export function laneShield(cards) {
  return cards.reduce((n, c) => n + (c.kw === "guard" ? 3 : 0), 0);
}
export function lanePierces(cards) { return cards.some((c) => c.kw === "pierce"); }

// The forecast the player sees BEFORE ending the turn: per lane, who wins,
// by how much, and what actually lands after shields (pierce ignores them).
export function forecast(G) {
  const youShield = G.lanes.reduce((n, l) => n + laneShield(l.you), 0);
  const foeShield = G.lanes.reduce((n, l) => n + laneShield(l.foe), 0);
  return G.lanes.map((lane, i) => {
    const mine = lanePower(lane.you, G.sigils[i]).total;
    const theirs = lanePower(lane.foe, G.sigils[i]).total;
    const diff = mine - theirs;
    const dealt = diff > 0 ? (lanePierces(lane.you) ? diff : Math.max(0, diff - foeShield)) : 0;
    const taken = diff < 0 ? (lanePierces(lane.foe) ? -diff : Math.max(0, -diff - youShield)) : 0;
    return { lane: i, mine, theirs, diff, dealt, taken,
             verdict: diff > 0 ? "you" : diff < 0 ? "foe" : "tie" };
  });
}

export function canPlay(G, handIndex, laneIndex) {
  if (G.phase !== "play") return false;
  const card = G.you.hand[handIndex];
  if (!card || card.cost > G.energy) return false;
  return G.lanes[laneIndex].you.length < LANE_CAP;
}

export function playCard(G, side, handIndex, laneIndex) {
  const P = G[side];
  const [card] = P.hand.splice(handIndex, 1);
  G.lanes[laneIndex][side].push(card);
  if (card.kw === "mend") P.life = Math.min(side === "foe" ? G.foeMaxLife : START_LIFE, P.life + 3);
  if (card.kw === "draw" && P.deck.length) P.hand.push(P.deck.pop());
  return card;
}

// Resolve all three lanes. Returns clash events for animation/log, and
// awards momentum: win 2+ lanes and your next round burns brighter.
export function resolveClash(G) {
  const events = [];
  G.you.shield = G.lanes.reduce((n, l) => n + laneShield(l.you), 0);
  G.foe.shield = G.lanes.reduce((n, l) => n + laneShield(l.foe), 0);
  let lanesWon = 0, lanesLost = 0;
  G.lanes.forEach((lane, i) => {
    const mine = lanePower(lane.you, G.sigils[i]), theirs = lanePower(lane.foe, G.sigils[i]);
    G.combos += mine.combos;
    if (mine.sigil) G.sigilHits++;
    const diff = mine.total - theirs.total;
    if (diff > 0) {
      lanesWon++;
      const blocked = lanePierces(lane.you) ? 0 : Math.min(G.foe.shield, diff);
      G.foe.shield -= blocked;
      const dealt = diff - blocked;
      G.foe.life -= dealt; G.damageDealt += dealt;
      events.push({ lane: i, winner: "you", margin: diff, dealt, blocked });
    } else if (diff < 0) {
      lanesLost++;
      const raw = -diff, blocked = lanePierces(lane.foe) ? 0 : Math.min(G.you.shield, raw);
      G.you.shield -= blocked;
      const dealt = raw - blocked;
      G.you.life -= dealt;
      events.push({ lane: i, winner: "foe", margin: raw, dealt, blocked });
    } else {
      events.push({ lane: i, winner: "tie", margin: 0, dealt: 0, blocked: 0 });
    }
    G.you.spent += lane.you.length; G.foe.spent += lane.foe.length;
    lane.you = []; lane.foe = [];
  });
  G.you.shield = 0; G.foe.shield = 0;
  if (lanesWon >= 2) G.momentum.you = Math.min(3, G.momentum.you + 1);
  if (lanesLost >= 2) G.momentum.foe = Math.min(3, G.momentum.foe + 1);
  return events;
}

export function nextRound(G) {
  G.round++;
  G.sigils = sigilsForRound(G.round);
  G.maxEnergy = Math.min(3 + G.round - 1, 8);
  // Each momentum pip converts into one extra energy next round.
  G.bonusEnergy = G.momentum.you > 0 ? 1 : 0;
  if (G.bonusEnergy) G.momentum.you -= 1;
  G.energy = G.maxEnergy + G.bonusEnergy;
  G.selected = -1;
  for (const P of [G.you, G.foe]) {
    while (P.hand.length < HAND_SIZE && P.deck.length) P.hand.push(P.deck.pop());
    if (!P.deck.length && P.hand.length < HAND_SIZE) P.life -= 2; // ember fatigue
  }
}

// A rich, real mid-duel position used by the screenshot staging (?shot=table):
// round 4, sigils lit, forecast split (lose / lose / win), and the selected
// Briar Wolf can flip either losing lane — the decision IS the screenshot.
export function stageTable(G) {
  G.phase = "play"; G.round = 4; G.maxEnergy = 6; G.energy = 3; G.selected = 4;
  G.sigils = ["thorn", "star", "ember"];
  G.momentum = { you: 1, foe: 1 }; G.bonusEnergy = 0;
  G.you.life = 14; G.foe.life = 11; G.you.shield = 3; G.foe.shield = 0;
  G.damageDealt = 12; G.combos = 2; G.sigilHits = 3;
  G.you.hand = ["Nova Dragon", "Phoenix Herald", "Astrolabe Sage", "Thorn Dryad", "Briar Wolf"].map(cardByName);
  G.foe.hand = ["Magma Brute", "Tide Serpent", "Venom Sprite", "Moon Priestess"].map(cardByName);
  G.lanes[0].you = ["Cinder Imp", "Ember Knight"].map(cardByName);
  G.lanes[0].foe = ["Ash Archer", "Magma Brute"].map(cardByName);
  G.lanes[1].you = ["Wave Caller", "Pearl Diver", "Mist Oracle"].map(cardByName);
  G.lanes[1].foe = ["Coral Warden", "Tide Serpent"].map(cardByName);
  G.lanes[2].you = ["Star Lancer", "Comet Fox"].map(cardByName);
  G.lanes[2].foe = ["Dawn Paladin", "Seedling Bard"].map(cardByName);
  G.you.deck = G.you.deck.slice(0, 13); G.foe.deck = G.foe.deck.slice(0, 12);
  G.you.spent = 7;
  G.log = [
    "<b>Round 4.</b> Sigils: ◆ Thorn · ★ Star · ▲ Ember.",
    "Forecast: you lose Ember &amp; Tide, win Star.",
    "Briar Wolf (◆ sigil +2) flips Ember — or overkills Star.",
  ];
  return G;
}
export function stageEnd(G, won) {
  stageTable(G);
  G.phase = won ? "win" : "loss";
  G.round = won ? 7 : 8;
  G.you.life = won ? 9 : 0; G.foe.life = won ? 0 : 6;
  G.damageDealt = won ? 23 : 17; G.combos = won ? 5 : 3; G.sigilHits = won ? 6 : 4;
  G.momentum = { you: won ? 2 : 0, foe: won ? 0 : 2 };
  return G;
}
