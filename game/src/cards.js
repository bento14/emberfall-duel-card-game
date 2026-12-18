// cards.js — the Emberfall card pool: four suits told apart by colour AND shape,
// every card with a cost, a power and one keyword that bends the clash.
export const SUITS = {
  ember: { label: "Ember", shape: "▲", color: "#ff7a3c" },
  tide:  { label: "Tide",  shape: "●", color: "#39b6ff" },
  thorn: { label: "Thorn", shape: "◆", color: "#57d977" },
  star:  { label: "Star",  shape: "★", color: "#ffd23c" },
};

// keyword: surge +2 with a same-suit ally in the lane · rally +1 to lane allies
// guard +3 shield this clash · pierce damage ignores shield · mend heal 3
// draw draw a card · none plain power
export const POOL = [
  { name: "Cinder Imp",      suit: "ember", cost: 1, power: 2, kw: "surge",  art: "👺", fx: "SURGE: +2 with an Ember ally here." },
  { name: "Ash Archer",      suit: "ember", cost: 2, power: 3, kw: "pierce", art: "🏹", fx: "PIERCE: damage ignores shield." },
  { name: "Magma Brute",     suit: "ember", cost: 4, power: 7, kw: "none",   art: "🌋", fx: "Slow, enormous, very rude." },
  { name: "Phoenix Herald",  suit: "ember", cost: 5, power: 6, kw: "mend",   art: "🔥", fx: "MEND: heal 3 ♥ when played.", rare: true },
  { name: "Ember Knight",    suit: "ember", cost: 3, power: 4, kw: "guard",  art: "🛡", fx: "GUARD: +3 shield this clash." },
  { name: "Spark Squire",    suit: "ember", cost: 1, power: 1, kw: "draw",   art: "✨", fx: "DRAW: draw a card when played." },
  { name: "Tide Serpent",    suit: "tide",  cost: 3, power: 5, kw: "surge",  art: "🐍", fx: "SURGE: +2 with a Tide ally here." },
  { name: "Mist Oracle",     suit: "tide",  cost: 2, power: 2, kw: "draw",   art: "🔮", fx: "DRAW: draw a card when played." },
  { name: "Coral Warden",    suit: "tide",  cost: 2, power: 3, kw: "guard",  art: "🪸", fx: "GUARD: +3 shield this clash." },
  { name: "Maelstrom",       suit: "tide",  cost: 5, power: 8, kw: "none",   art: "🌀", fx: "The sea, arriving all at once.", rare: true },
  { name: "Pearl Diver",     suit: "tide",  cost: 1, power: 2, kw: "none",   art: "🦪", fx: "Finds a pearl. Spends it on armour." },
  { name: "Wave Caller",     suit: "tide",  cost: 3, power: 3, kw: "rally",  art: "🌊", fx: "RALLY: allies here get +1." },
  { name: "Thorn Dryad",     suit: "thorn", cost: 2, power: 3, kw: "mend",   art: "🌿", fx: "MEND: heal 3 ♥ when played." },
  { name: "Briar Wolf",      suit: "thorn", cost: 2, power: 4, kw: "surge",  art: "🐺", fx: "SURGE: +2 with a Thorn ally here." },
  { name: "Oldroot Titan",   suit: "thorn", cost: 5, power: 9, kw: "none",   art: "🌳", fx: "It was here before the gate.", rare: true },
  { name: "Venom Sprite",    suit: "thorn", cost: 1, power: 2, kw: "pierce", art: "🧚", fx: "PIERCE: damage ignores shield." },
  { name: "Moss Golem",      suit: "thorn", cost: 3, power: 4, kw: "guard",  art: "🗿", fx: "GUARD: +3 shield this clash." },
  { name: "Seedling Bard",   suit: "thorn", cost: 1, power: 1, kw: "rally",  art: "🎵", fx: "RALLY: allies here get +1." },
  { name: "Star Lancer",     suit: "star",  cost: 3, power: 5, kw: "pierce", art: "☄", fx: "PIERCE: damage ignores shield." },
  { name: "Comet Fox",       suit: "star",  cost: 2, power: 3, kw: "surge",  art: "🦊", fx: "SURGE: +2 with a Star ally here." },
  { name: "Moon Priestess",  suit: "star",  cost: 3, power: 3, kw: "mend",   art: "🌙", fx: "MEND: heal 3 ♥ when played." },
  { name: "Nova Dragon",     suit: "star",  cost: 6, power: 10, kw: "none",  art: "🐉", fx: "A star that learned to bite.", rare: true },
  { name: "Astrolabe Sage",  suit: "star",  cost: 2, power: 2, kw: "draw",   art: "🔭", fx: "DRAW: draw a card when played." },
  { name: "Dawn Paladin",    suit: "star",  cost: 4, power: 5, kw: "rally",  art: "🌅", fx: "RALLY: allies here get +1." },
];

let uid = 0;
export function makeDeck(rng) {
  const deck = [];
  for (const base of POOL) deck.push({ ...base, id: ++uid });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
export function cardByName(name) {
  const base = POOL.find((c) => c.name === name);
  return { ...base, id: ++uid };
}
