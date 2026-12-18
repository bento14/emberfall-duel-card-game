// ai.js — The Ash Warden (v2): a readable opponent. He defends lanes he is losing,
// presses lanes he can win, chases sigils, saves pierce for shielded rounds
// and mends when low. His INTENT is telegraphed before he acts, so you can
// bluff a lane, bait his guard, and punish the lane he abandons.
import { lanePower, LANE_CAP, LANES, MODES } from "./state.js";

function laneScore(G, laneIndex, extraCard) {
  const lane = G.lanes[laneIndex];
  const foeCards = extraCard ? [...lane.foe, extraCard] : lane.foe;
  const mine = lanePower(foeCards, G.sigils[laneIndex]).total;
  const yours = lanePower(lane.you, G.sigils[laneIndex]).total;
  const diff = mine - yours;
  // Best is flipping a lost lane by a small margin; wasteful overkill scores less.
  if (diff > 0 && diff <= 4) return 30 - diff;
  if (diff > 4) return 18;
  if (diff === 0) return 16;              // a tie denies your damage
  return 8 + diff;                        // still losing: some value, less glory
}

// What the Warden is about to do, in one honest line. Derived from the same
// lane maths he plays by — the forecast plus this intent is the whole game.
export function wardenIntent(G) {
  if (G.phase !== "play" && G.phase !== "clash") return null;
  if (G.foe.life <= 8 && G.foe.hand.some((c) => c.kw === "mend"))
    return { kind: "mend", lane: -1, text: "MEND — he will heal if he can" };
  let guard = null, press = null;
  G.lanes.forEach((lane, i) => {
    const diff = lanePower(lane.foe, G.sigils[i]).total - lanePower(lane.you, G.sigils[i]).total;
    if (diff < 0 && (!guard || diff < guard.diff)) guard = { lane: i, diff };
    if (diff >= 0 && (!press || diff > press.diff)) press = { lane: i, diff };
  });
  if (guard && guard.diff <= -2)
    return { kind: "guard", lane: guard.lane, text: `GUARD ${LANES[guard.lane].name} — bait him, strike elsewhere` };
  if (press)
    return { kind: "press", lane: press.lane, text: `PRESS ${LANES[press.lane].name} — shore it up or concede it` };
  return { kind: "watch", lane: -1, text: "WATCH — he answers your strongest lane" };
}

export function wardenTurn(G) {
  const modeBonus = (MODES[G.mode] || MODES.duel).foeEnergy;
  const momentumBonus = G.momentum.foe > 0 ? 1 : 0;
  if (momentumBonus) G.momentum.foe -= 1;
  let energy = Math.max(1, Math.min(3 + G.round - 1, 8) + modeBonus + momentumBonus);
  const plays = [];
  let guard = 0;
  while (energy > 0 && guard++ < 12) {
    let best = null;
    G.foe.hand.forEach((card, handIndex) => {
      if (card.cost > energy) return;
      for (let laneIndex = 0; laneIndex < 3; laneIndex++) {
        if (G.lanes[laneIndex].foe.length >= LANE_CAP) continue;
        let score = laneScore(G, laneIndex, card) + card.power * 0.6 - card.cost * 0.4;
        if (card.kw === "mend" && G.foe.life <= 10) score += 9;
        if (card.kw === "guard") score += 3;
        if (card.kw === "surge" && G.lanes[laneIndex].foe.some((c) => c.suit === card.suit)) score += 6;
        if (card.kw === "rally") score += G.lanes[laneIndex].foe.length * 2;
        // Chasing the lane sigil is worth real power — he knows it too.
        if (card.suit === G.sigils[laneIndex] &&
            !G.lanes[laneIndex].foe.some((c) => c.suit === card.suit)) score += 5;
        if (!best || score > best.score) best = { handIndex, laneIndex, score, card };
      }
    });
    if (!best || best.score < 4) break;
    energy -= best.card.cost;
    plays.push({ handIndex: best.handIndex, laneIndex: best.laneIndex, name: best.card.name });
    // Apply immediately so the next pick sees the new board; caller animates the list.
    const [played] = G.foe.hand.splice(best.handIndex, 1);
    G.lanes[best.laneIndex].foe.push(played);
    if (played.kw === "mend") G.foe.life = Math.min(G.foeMaxLife, G.foe.life + 3);
    if (played.kw === "draw" && G.foe.deck.length) G.foe.hand.push(G.foe.deck.pop());
  }
  return plays;
}
