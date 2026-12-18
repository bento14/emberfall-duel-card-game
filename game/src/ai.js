// ai.js — The Ash Warden: a readable opponent. He defends lanes he is losing,
// presses lanes he can win, saves pierce for shielded rounds and mends when low.
// Because his logic is legible, you can bluff a lane and punish his answer.
import { lanePower, LANE_CAP } from "./state.js";

function laneScore(G, laneIndex, extraCard) {
  const lane = G.lanes[laneIndex];
  const mine = lanePower(lane.foe).total + (extraCard ? extraCard.power : 0);
  const yours = lanePower(lane.you).total;
  const diff = mine - yours;
  // Best is flipping a lost lane by a small margin; wasteful overkill scores less.
  if (diff > 0 && diff <= 4) return 30 - diff;
  if (diff > 4) return 18;
  if (diff === 0) return 16;              // a tie denies your damage
  return 8 + diff;                        // still losing: some value, less glory
}

export function wardenTurn(G) {
  let energy = Math.min(3 + G.round - 1, 8);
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
        if (!best || score > best.score) best = { handIndex, laneIndex, score, card };
      }
    });
    if (!best || best.score < 4) break;
    energy -= best.card.cost;
    plays.push({ handIndex: best.handIndex, laneIndex: best.laneIndex, name: best.card.name });
    // Apply immediately so the next pick sees the new board; caller animates the list.
    const [played] = G.foe.hand.splice(best.handIndex, 1);
    G.lanes[best.laneIndex].foe.push(played);
    if (played.kw === "mend") G.foe.life = Math.min(20, G.foe.life + 3);
    if (played.kw === "draw" && G.foe.deck.length) G.foe.hand.push(G.foe.deck.pop());
  }
  return plays;
}
