// state.js — one duel's state machine: title -> play -> clash -> win/loss.
// Pure rules live here; render.js draws, ai.js thinks, input.js listens.
import { makeDeck, cardByName } from "./cards.js";

export const LANES = [
  { name: "Ember Lane", key: "Q", color: "#ff7a3c" },
  { name: "Tide Lane",  key: "W", color: "#39b6ff" },
  { name: "Star Lane",  key: "E", color: "#ffd23c" },
];
export const START_LIFE = 20;
export const HAND_SIZE = 5;
export const LANE_CAP = 3;

export function seededRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function newDuel(seed = (Math.random() * 1e9) | 0) {
  const rng = seededRng(seed);
  const you = { life: START_LIFE, shield: 0, deck: makeDeck(rng), hand: [], spent: 0 };
  const foe = { life: START_LIFE, shield: 0, deck: makeDeck(rng), hand: [], spent: 0 };
  for (let i = 0; i < HAND_SIZE; i++) { you.hand.push(you.deck.pop()); foe.hand.push(foe.deck.pop()); }
  return {
    phase: "title", round: 1, energy: 3, maxEnergy: 3, selected: -1,
    you, foe, lanes: LANES.map(() => ({ you: [], foe: [] })),
    log: ["<b>The gate opens.</b> Play cards, then clash!"],
    damageDealt: 0, combos: 0, banner: "", seed,
  };
}

export function lanePower(cards) {
  let total = 0, combos = 0;
  const suits = {};
  for (const c of cards) suits[c.suit] = (suits[c.suit] || 0) + 1;
  for (const c of cards) {
    total += c.power;
    if (c.kw === "surge" && suits[c.suit] > 1) { total += 2; combos++; }
    if (c.kw === "rally") total += cards.length - 1;
  }
  return { total, combos };
}
export function laneShield(cards) {
  return cards.reduce((n, c) => n + (c.kw === "guard" ? 3 : 0), 0);
}
export function lanePierces(cards) { return cards.some((c) => c.kw === "pierce"); }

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
  if (card.kw === "mend") P.life = Math.min(START_LIFE, P.life + 3);
  if (card.kw === "draw" && P.deck.length) P.hand.push(P.deck.pop());
  return card;
}

// Resolve all three lanes. Returns a list of clash events for animation/log.
export function resolveClash(G) {
  const events = [];
  G.you.shield = G.lanes.reduce((n, l) => n + laneShield(l.you), 0);
  G.foe.shield = G.lanes.reduce((n, l) => n + laneShield(l.foe), 0);
  G.lanes.forEach((lane, i) => {
    const mine = lanePower(lane.you), theirs = lanePower(lane.foe);
    G.combos += mine.combos;
    const diff = mine.total - theirs.total;
    if (diff > 0) {
      const raw = diff, blocked = lanePierces(lane.you) ? 0 : Math.min(G.foe.shield, raw);
      G.foe.shield -= blocked;
      const dealt = raw - blocked;
      G.foe.life -= dealt; G.damageDealt += dealt;
      events.push({ lane: i, winner: "you", margin: raw, dealt, blocked });
    } else if (diff < 0) {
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
  return events;
}

export function nextRound(G) {
  G.round++;
  G.maxEnergy = Math.min(3 + G.round - 1, 8);
  G.energy = G.maxEnergy;
  G.selected = -1;
  for (const P of [G.you, G.foe]) {
    while (P.hand.length < HAND_SIZE && P.deck.length) P.hand.push(P.deck.pop());
    if (!P.deck.length && P.hand.length < HAND_SIZE) P.life -= 2; // ember fatigue
  }
}

// A rich, real mid-duel position used by the screenshot staging (?shot=table):
// round 4, both hands live, lanes contested, a combo on the table.
export function stageTable(G) {
  G.phase = "play"; G.round = 4; G.maxEnergy = 6; G.energy = 3; G.selected = 4;
  G.you.life = 14; G.foe.life = 11; G.you.shield = 3; G.foe.shield = 0;
  G.damageDealt = 12; G.combos = 2;
  G.you.hand = ["Nova Dragon", "Phoenix Herald", "Comet Fox", "Mist Oracle", "Briar Wolf"].map(cardByName);
  G.foe.hand = ["Magma Brute", "Tide Serpent", "Venom Sprite", "Moon Priestess"].map(cardByName);
  G.lanes[0].you = ["Cinder Imp", "Ember Knight"].map(cardByName);
  G.lanes[0].foe = ["Ash Archer"].map(cardByName);
  G.lanes[1].you = ["Wave Caller", "Pearl Diver"].map(cardByName);
  G.lanes[1].foe = ["Coral Warden", "Tide Serpent"].map(cardByName);
  G.lanes[2].you = ["Star Lancer"].map(cardByName);
  G.lanes[2].foe = ["Dawn Paladin", "Seedling Bard"].map(cardByName);
  G.you.deck = G.you.deck.slice(0, 13); G.foe.deck = G.foe.deck.slice(0, 12);
  G.you.spent = 7;
  G.log = [
    "<b>Round 4.</b> The Warden guards Tide Lane.",
    "🔥 <span class='good'>SURGE!</span> Cinder Imp +2 beside Ember Knight.",
    "⚔ Last clash: <span class='good'>you dealt 5</span>, took 2.",
    "Pick a card, choose a lane, then <b>Clash!</b>",
  ];
  return G;
}
export function stageEnd(G, won) {
  stageTable(G);
  G.phase = won ? "win" : "loss";
  G.round = won ? 7 : 8;
  G.you.life = won ? 9 : 0; G.foe.life = won ? 0 : 6;
  G.damageDealt = won ? 23 : 17; G.combos = won ? 5 : 3;
  return G;
}
