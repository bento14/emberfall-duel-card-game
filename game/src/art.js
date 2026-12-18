// art.js — original inline-SVG card art. Every card gets a painted scene:
// suit-coloured sky, a horizon, the suit shape as a celestial body, and a
// keyword emblem (lightning / banner / shield / arrow / heart / eye / crown)
// so suit AND keyword read at thumbnail size without any emoji or image files.
import { SUITS } from "./cards.js";

const SKY = {
  ember: ["#3d0f04", "#a83c10", "#ffb37a"],
  tide: ["#04263d", "#0f5f8a", "#9fdcff"],
  thorn: ["#06280f", "#1c6b34", "#b9f2c4"],
  star: ["#2a1c04", "#8a5f0f", "#ffe9a8"],
};

// Keyword emblems, drawn in a 48x48 box centred on (0,0).
const EMBLEM = {
  surge: '<path d="M4,-22 L-10,4 L-1,4 L-5,22 L12,-6 L2,-6 Z" fill="#fff3c4" stroke="#7a5206" stroke-width="2"/>',
  rally: '<path d="M-3,-22 V22" stroke="#fff3c4" stroke-width="4"/><path d="M-3,-22 L20,-14 L-3,-5 Z" fill="#ff4d6d" stroke="#7c0f24" stroke-width="2"/>',
  guard: '<path d="M0,-22 L18,-15 V2 C18,14 9,20 0,24 C-9,20 -18,14 -18,2 V-15 Z" fill="#cfe9ff" stroke="#12557f" stroke-width="3"/><path d="M0,-15 V17 M-11,-8 H11" stroke="#12557f" stroke-width="3"/>',
  pierce: '<path d="M-20,16 L14,-18" stroke="#fff3c4" stroke-width="5"/><path d="M14,-18 L2,-17 L13,-6 Z" fill="#fff3c4"/><path d="M-20,16 L-12,6 M-20,16 L-10,14" stroke="#ff4d6d" stroke-width="4"/>',
  mend: '<path d="M0,18 C-22,2 -18,-16 -7,-16 C-2,-16 0,-12 0,-9 C0,-12 2,-16 7,-16 C18,-16 22,2 0,18 Z" fill="#ff6d8a" stroke="#7c0f24" stroke-width="2"/>',
  draw: '<ellipse cx="0" cy="0" rx="21" ry="13" fill="#fffaf0" stroke="#241631" stroke-width="3"/><circle cx="0" cy="0" r="8" fill="#39b6ff"/><circle cx="0" cy="0" r="3.5" fill="#241631"/>',
  none: '<path d="M-19,14 L-14,-10 L-4,2 L0,-17 L5,2 L14,-10 L19,14 Z" fill="#ffd23c" stroke="#7a5206" stroke-width="2"/><rect x="-19" y="14" width="38" height="6" fill="#b97e14"/>',
};

function suitBody(suit, color) {
  if (suit === "ember") return `<path d="M0,-30 C12,-12 16,-2 10,8 C5,16 -5,16 -10,8 C-16,-2 -12,-12 0,-30 Z" fill="${color}" opacity=".92"/>`;
  if (suit === "tide") return `<circle r="17" fill="${color}" opacity=".92"/><path d="M-26,14 Q-13,4 0,14 T26,14" fill="none" stroke="${color}" stroke-width="5"/>`;
  if (suit === "thorn") return `<path d="M0,-28 L20,0 L0,28 L-20,0 Z" fill="${color}" opacity=".92"/><path d="M0,-28 V28" stroke="#06280f" stroke-width="3"/>`;
  return `<path d="M0,-29 L7,-9 L28,-9 L11,4 L17,25 L0,12 L-17,25 L-11,4 L-28,-9 L-7,-9 Z" fill="${color}" opacity=".95"/>`;
}

export function cardArt(card) {
  const [deep, mid, pale] = SKY[card.suit];
  const suit = SUITS[card.suit];
  const uid = `${card.suit}-${card.kw}-${card.cost}-${card.power}`;
  // Power pips along the horizon: a second, silent read of the red seal.
  const pips = Array.from({ length: Math.min(card.power, 10) }, (_, i) =>
    `<circle cx="${-36 + i * 8}" cy="40" r="2.6" fill="${pale}"/>`).join("");
  return `<svg viewBox="-50 -46 100 92" role="img" aria-label="${card.name} art">
    <defs><linearGradient id="sky-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${deep}"/><stop offset=".62" stop-color="${mid}"/>
      <stop offset="1" stop-color="${pale}"/></linearGradient></defs>
    <rect x="-50" y="-46" width="100" height="92" fill="url(#sky-${uid})"/>
    <circle cx="-34" cy="-32" r="2" fill="#fff" opacity=".8"/><circle cx="36" cy="-28" r="1.7" fill="#fff" opacity=".7"/>
    <circle cx="24" cy="-38" r="1.3" fill="#fff" opacity=".6"/>
    <g transform="translate(0,-8) scale(.82)">${suitBody(card.suit, suit.color)}</g>
    <path d="M-50,46 L-28,18 L-8,34 L12,14 L30,32 L50,20 L50,46 Z" fill="rgba(10,5,20,.55)"/>
    <g transform="translate(0,8) scale(.78)">${EMBLEM[card.kw] || EMBLEM.none}</g>
    ${pips}</svg>`;
}

export function avatarArt(who) {
  if (who === "warden") return `<svg viewBox="0 0 80 80" aria-label="The Ash Warden">
    <path d="M40,4 L58,38 H22 Z" fill="#241631"/><rect x="14" y="36" width="52" height="7" rx="3" fill="#3a2456"/>
    <circle cx="40" cy="52" r="15" fill="#d9b48f"/><path d="M28,58 Q40,82 52,58 Q46,66 40,64 Q34,66 28,58Z" fill="#e8e2d4"/>
    <circle cx="34" cy="50" r="2.4" fill="#241631"/><circle cx="46" cy="50" r="2.4" fill="#241631"/>
    <path d="M62,20 L62,70" stroke="#8a5a2b" stroke-width="4"/><circle cx="62" cy="16" r="7" fill="#ff7a3c"/></svg>`;
  return `<svg viewBox="0 0 80 80" aria-label="You, the Emberfox">
    <path d="M16,10 L34,28 L18,44 Z" fill="#e85d1f"/><path d="M64,10 L46,28 L62,44 Z" fill="#e85d1f"/>
    <path d="M40,72 C18,58 14,34 26,24 C34,18 46,18 54,24 C66,34 62,58 40,72Z" fill="#ff7a3c"/>
    <path d="M40,72 C30,64 26,54 30,46 C35,52 45,52 50,46 C54,54 50,64 40,72Z" fill="#fff3e0"/>
    <circle cx="31" cy="40" r="3" fill="#241631"/><circle cx="49" cy="40" r="3" fill="#241631"/>
    <path d="M36,56 Q40,60 44,56" fill="none" stroke="#241631" stroke-width="3"/></svg>`;
}
