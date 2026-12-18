# Emberfall Duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/bento14/emberfall-duel-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/bento14/emberfall-duel-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)


A lane card battler for the desktop browser. Outplay **The Ash Warden** across
three lanes — first to burn the other's 20 ♥ wins the Emberfall gate.

## How to play

Serve `game/` with any static file server and open `index.html` in Chrome
(no network requests; everything is local).

- Each round you get energy (3, growing to 8) and a hand of 5 cards.
- Play cards into the Ember, Tide and Star lanes. Gold coin = energy cost,
  red seal = power. Four suits — ▲ Ember, ● Tide, ◆ Thorn, ★ Star — told
  apart by colour and shape, with painted SVG art per suit + keyword.
- **Lane sigils:** each lane blesses one suit (+2 once, rotating every
  round, shown as a glowing badge). Matching cards light up.
- **Clash forecast:** every lane live-shows who wins, by how much, and what
  lands after shields. Selecting a card ghosts the new forecast per lane.
- Keywords bend the clash: **SURGE** (+2 beside a same-suit ally), **RALLY**
  (+1 to lane allies), **GUARD** (+3 shield), **PIERCE** (damage ignores
  shield), **MEND** (heal 3 ♥), **DRAW** (draw a card).
- **Warden intent:** his next move (guard / press / mend) is telegraphed —
  bait his guard, then strike the lane he abandons. He chases sigils too.
- **Momentum:** win 2+ lanes in a clash for a pip worth +1 energy next
  round (the Warden's momentum feeds him the same way).
- Three modes: **Story** (Warden 16 ♥), **Duel** (fair 20 ♥), **Ash**
  (Warden 24 ♥, +1 energy). Press `C` for the 24-card codex.

Controls: click, or `1–5` pick a card, `Q/W/E` choose a lane, `Enter` end
turn / clash, `C` codex, `R` restart, `Esc` deselect / close codex.

## Structure

- `game/index.html` — page and table styling
- `game/src/cards.js` — the 24-card pool, suits and keywords
- `game/src/state.js` — duel state machine, sigils, forecast, momentum, clash
- `game/src/ai.js` — the Warden's readable AI + telegraphed intent
- `game/src/art.js` — original inline-SVG card art and avatars (no image files)
- `game/src/render.js` — DOM rendering: forecast, sigils, intent, codex, overlays
- `game/src/audio.js` — WebAudio synth effects (no audio files)
- `game/src/main.js` — input abstraction and turn flow
- `main.ts` — hands `game/` + `screenshots/` to `/output` with the dossier
- `vendor/makefun-game.ts` — kit library, unchanged

MIT licensed. Original game, art, names and sounds.
