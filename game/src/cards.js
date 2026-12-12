// Card, relic and potion catalogue for Ashes of the Ninth Bell.
//
// Cards are pure data: a cost, a type, a rarity, a target mode and a list of
// effect ops ({dmg:6}, {block:5}, {apply:'poison', n:3}, ...) that the
// combat engine interprets. Upgrades override cost and/or ops. Card text is
// generated from the ops, so what a card says is always what it does.
// 45 playable cards (starter / common / uncommon / rare), 3 curses that
// clog the deck, 14 relics and 8 potions.

// ---- Card definitions -------------------------------------------------------
// target: 'enemy' (pick one), 'all' (every enemy), 'self' (no pick needed).
// kw: keywords — exhaust, ethereal, retain, innate, unplayable.
export const CARDS = [
  // Starter deck — the Bellwarden's first tools.
  { id: 'strike', name: 'Strike', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', art: 'sword', fx: [{ dmg: 6 }], up: { fx: [{ dmg: 9 }] } },
  { id: 'guard', name: 'Guard', cost: 1, type: 'skill', rarity: 'starter', target: 'self', art: 'shield', fx: [{ block: 5 }], up: { fx: [{ block: 8 }] } },
  { id: 'tollmark', name: 'Tollmark', cost: 1, type: 'skill', rarity: 'starter', target: 'enemy', art: 'bell', fx: [{ apply: 'vulnerable', n: 2 }], up: { fx: [{ apply: 'vulnerable', n: 3 }] } },
  { id: 'emberjab', name: 'Ember Jab', cost: 0, type: 'attack', rarity: 'starter', target: 'enemy', art: 'flame', fx: [{ dmg: 4 }, { apply: 'burn', n: 1 }], up: { fx: [{ dmg: 6 }, { apply: 'burn', n: 2 }] } },

  // Commons — the bread and butter of a run.
  { id: 'ashen_cleave', name: 'Ashen Cleave', cost: 1, type: 'attack', rarity: 'common', target: 'all', art: 'arc', fx: [{ dmg: 7 }], up: { fx: [{ dmg: 10 }] } },
  { id: 'twin_peal', name: 'Twin Peal', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'bells', fx: [{ dmg: 4, hits: 2 }], up: { fx: [{ dmg: 5, hits: 2 }] } },
  { id: 'iron_clapper', name: 'Iron Clapper', cost: 2, type: 'attack', rarity: 'common', target: 'enemy', art: 'hammer', fx: [{ dmg: 13 }], up: { fx: [{ dmg: 17 }] } },
  { id: 'soot_dart', name: 'Soot Dart', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', art: 'dart', fx: [{ dmg: 3 }, { apply: 'poison', n: 2 }], up: { fx: [{ dmg: 4 }, { apply: 'poison', n: 3 }] } },
  { id: 'brace', name: 'Brace', cost: 1, type: 'skill', rarity: 'common', target: 'self', art: 'wall', fx: [{ block: 8 }], up: { fx: [{ block: 11 }] } },
  { id: 'sidestep', name: 'Sidestep', cost: 1, type: 'skill', rarity: 'common', target: 'self', art: 'feather', fx: [{ block: 5 }, { draw: 1 }], up: { fx: [{ block: 7 }, { draw: 1 }] } },
  { id: 'kindle', name: 'Kindle', cost: 0, type: 'skill', rarity: 'common', target: 'self', art: 'spark', kw: ['exhaust'], fx: [{ energy: 1 }], up: { fx: [{ energy: 2 }] } },
  { id: 'shove', name: 'Shove', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'wave', fx: [{ dmg: 5 }, { apply: 'weak', n: 1 }], up: { fx: [{ dmg: 7 }, { apply: 'weak', n: 2 }] } },
  { id: 'lantern_swing', name: 'Lantern Swing', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'lantern', fx: [{ dmg: 6 }, { draw: 1 }], up: { fx: [{ dmg: 9 }, { draw: 1 }] } },
  { id: 'ward_chime', name: 'Ward Chime', cost: 1, type: 'skill', rarity: 'common', target: 'all', art: 'chime', fx: [{ block: 4 }, { apply: 'vulnerable', n: 1 }], up: { fx: [{ block: 6 }, { apply: 'vulnerable', n: 1 }] } },
  { id: 'quick_hands', name: 'Quick Hands', cost: 0, type: 'skill', rarity: 'common', target: 'self', art: 'hands', kw: ['exhaust'], fx: [{ draw: 2 }], up: { fx: [{ draw: 3 }] } },
  { id: 'blood_toll', name: 'Blood Toll', cost: 0, type: 'skill', rarity: 'common', target: 'self', art: 'drop', fx: [{ loseHp: 3 }, { energy: 2 }], up: { fx: [{ loseHp: 3 }, { energy: 3 }] } },
  { id: 'cinder_kick', name: 'Cinder Kick', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'boot', fx: [{ dmg: 7 }, { apply: 'burn', n: 2 }], up: { fx: [{ dmg: 9 }, { apply: 'burn', n: 3 }] } },
  { id: 'smoke_veil', name: 'Smoke Veil', cost: 1, type: 'skill', rarity: 'common', target: 'all', art: 'smoke', fx: [{ apply: 'weak', n: 1 }, { block: 3 }], up: { fx: [{ apply: 'weak', n: 2 }, { block: 4 }] } },
  { id: 'pilgrim_step', name: 'Pilgrim Step', cost: 0, type: 'skill', rarity: 'common', target: 'self', art: 'path', kw: ['retain'], fx: [{ block: 4 }], up: { fx: [{ block: 6 }] } },

  // Uncommons — build-defining pieces.
  { id: 'resonance', name: 'Resonance', cost: 2, type: 'power', rarity: 'uncommon', target: 'self', art: 'rings', fx: [{ str: 2 }], up: { fx: [{ str: 3 }] } },
  { id: 'deep_guard', name: 'Deep Guard', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', art: 'gate', fx: [{ block: 14 }], up: { fx: [{ block: 18 }] } },
  { id: 'venom_bell', name: 'Venom Bell', cost: 1, type: 'skill', rarity: 'uncommon', target: 'enemy', art: 'venom', fx: [{ apply: 'poison', n: 5 }], up: { fx: [{ apply: 'poison', n: 7 }] } },
  { id: 'cinder_rain', name: 'Cinder Rain', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', art: 'rain', fx: [{ dmg: 6 }, { apply: 'burn', n: 2 }], up: { fx: [{ dmg: 8 }, { apply: 'burn', n: 3 }] } },
  { id: 'echo_strike', name: 'Echo Strike', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'echo', fx: [{ dmg: 8 }], special: 'drawOnKill', up: { fx: [{ dmg: 11 }] } },
  { id: 'bellows', name: 'Bellows', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: 'bellows', kw: ['exhaust'], fx: [{ draw: 2 }, { energy: 1 }], up: { fx: [{ draw: 3 }, { energy: 1 }] } },
  { id: 'iron_will', name: 'Iron Will', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', art: 'anvil', fx: [{ dex: 1 }], up: { cost: 0 } },
  { id: 'thorn_cloak', name: 'Thorn Cloak', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', art: 'thorn', fx: [{ self: 'thorns', n: 3 }], up: { fx: [{ self: 'thorns', n: 5 }] } },
  { id: 'second_wind', name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: 'wind', kw: ['exhaust'], fx: [{ heal: 6 }], up: { fx: [{ heal: 10 }] } },
  { id: 'shatter', name: 'Shatter', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'crack', fx: [{ dmg: 10 }, { apply: 'vulnerable', n: 2 }], up: { fx: [{ dmg: 13 }, { apply: 'vulnerable', n: 3 }] } },
  { id: 'weakening_peal', name: 'Weakening Peal', cost: 1, type: 'skill', rarity: 'uncommon', target: 'all', art: 'peal', fx: [{ apply: 'weak', n: 2 }], up: { fx: [{ apply: 'weak', n: 3 }] } },
  { id: 'plating', name: 'Bell-Metal Plating', cost: 2, type: 'power', rarity: 'uncommon', target: 'self', art: 'plate', fx: [{ self: 'plating', n: 3 }], up: { fx: [{ self: 'plating', n: 4 }] } },
  { id: 'ritual_of_ash', name: 'Ritual of Ash', cost: 2, type: 'power', rarity: 'uncommon', target: 'self', art: 'ritual', fx: [{ self: 'ritual', n: 1 }], up: { cost: 1 } },
  { id: 'flurry', name: 'Flurry of Ropes', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'ropes', fx: [{ dmg: 3, hits: 3 }], up: { fx: [{ dmg: 4, hits: 3 }] } },
  { id: 'anchor_drop', name: 'Anchor Drop', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'anchor', fx: [{ dmg: 16 }, { self: 'weak', n: 1 }], up: { fx: [{ dmg: 20 }, { self: 'weak', n: 1 }] } },
  { id: 'grave_chime', name: 'Grave Chime', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: 'grave', fx: [{ draw: 2 }], special: 'exhaustRandom', up: { fx: [{ draw: 3 }] } },
  { id: 'mirror_guard', name: 'Mirror Guard', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: 'mirror', fx: [{ block: 4 }], special: 'doubleBlock', up: { fx: [{ block: 7 }] } },
  { id: 'dawn_strike', name: 'Dawn Strike', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'sun', kw: ['innate'], fx: [{ dmg: 9 }], up: { fx: [{ dmg: 12 }] } },
  { id: 'ashen_veil', name: 'Ashen Veil', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: 'veil', kw: ['ethereal'], fx: [{ block: 11 }], up: { fx: [{ block: 14 }] } },

  // Rares — run-warping finishers.
  { id: 'ninth_toll', name: 'The Ninth Toll', cost: 3, type: 'attack', rarity: 'rare', target: 'all', art: 'greatbell', kw: ['exhaust'], fx: [{ dmg: 18 }, { apply: 'vulnerable', n: 2 }], up: { fx: [{ dmg: 24 }, { apply: 'vulnerable', n: 2 }] } },
  { id: 'dawnbell', name: 'Dawnbell', cost: 3, type: 'power', rarity: 'rare', target: 'self', art: 'dawnbell', fx: [{ energyPerTurn: 1 }], up: { cost: 2 } },
  { id: 'executioner', name: "Executioner's Rope", cost: 2, type: 'attack', rarity: 'rare', target: 'enemy', art: 'noose', fx: [{ dmg: 14 }], special: 'doubleVsVulnerable', up: { fx: [{ dmg: 18 }] } },
  { id: 'phoenix_ash', name: 'Phoenix Ash', cost: 2, type: 'power', rarity: 'rare', target: 'self', art: 'phoenix', fx: [{ self: 'regen', n: 4 }], up: { fx: [{ self: 'regen', n: 6 }] } },
  { id: 'storm_of_bells', name: 'Storm of Bells', cost: 2, type: 'attack', rarity: 'rare', target: 'all', art: 'storm', fx: [{ dmg: 5, hits: 3 }], up: { fx: [{ dmg: 6, hits: 3 }] } },
  { id: 'stillwater', name: 'Stillwater', cost: 1, type: 'skill', rarity: 'rare', target: 'self', art: 'moon', kw: ['exhaust'], fx: [{ draw: 3 }, { energy: 1 }], up: { fx: [{ draw: 4 }, { energy: 1 }] } },
  { id: 'soul_bargain', name: 'Soul Bargain', cost: 0, type: 'skill', rarity: 'rare', target: 'self', art: 'soul', kw: ['exhaust'], fx: [{ loseHp: 6 }, { draw: 3 }, { energy: 2 }], up: { fx: [{ loseHp: 4 }, { draw: 3 }, { energy: 2 }] } },
  { id: 'aegis_of_dawn', name: 'Aegis of Dawn', cost: 2, type: 'skill', rarity: 'rare', target: 'self', art: 'aegis', fx: [{ block: 20 }], up: { fx: [{ block: 26 }] } },
  { id: 'plague_bell', name: 'Plague Bell', cost: 2, type: 'skill', rarity: 'rare', target: 'all', art: 'plague', fx: [{ apply: 'poison', n: 6 }], up: { fx: [{ apply: 'poison', n: 9 }] } },
  { id: 'reaper_arc', name: "Reaper's Arc", cost: 2, type: 'attack', rarity: 'rare', target: 'all', art: 'scythe', fx: [{ dmg: 11 }], special: 'healOnKill', up: { fx: [{ dmg: 14 }] } },
  { id: 'wardens_oath', name: "Warden's Oath", cost: 2, type: 'power', rarity: 'rare', target: 'self', art: 'oath', fx: [{ str: 1 }, { dex: 1 }], up: { fx: [{ str: 2 }, { dex: 1 }] } },
  { id: 'ashen_heart', name: 'Ashen Heart', cost: 2, type: 'power', rarity: 'rare', target: 'self', art: 'heart', fx: [{ self: 'aura', n: 3 }], up: { fx: [{ self: 'aura', n: 5 }] } },

  // Curses — dead weight the tower slips into your deck.
  { id: 'soot', name: 'Soot', cost: -1, type: 'curse', rarity: 'curse', target: 'self', art: 'soot', kw: ['unplayable'], fx: [], up: {} },
  { id: 'cracked_toll', name: 'Cracked Toll', cost: -1, type: 'curse', rarity: 'curse', target: 'self', art: 'cracked', kw: ['unplayable'], fx: [], special: 'curseDmg', up: {} },
  { id: 'drowned', name: 'Drowned', cost: -1, type: 'curse', rarity: 'curse', target: 'self', art: 'drowned', kw: ['unplayable', 'ethereal'], fx: [], up: {} },
];

export const cardById = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// makeCard: a deck instance of a card definition (upgraded flag + unique uid).
let nextUid = 1;
export function makeCard(id, upgraded = false) {
  return { uid: nextUid++, id, upgraded };
}

// cardCost / cardFx: resolve a definition through its upgrade, if taken.
export function cardCost(def, upgraded) {
  return upgraded && def.up && def.up.cost !== undefined ? def.up.cost : def.cost;
}
export function cardFx(def, upgraded) {
  return upgraded && def.up && def.up.fx ? def.up.fx : def.fx;
}

// starterDeck: the 10 cards every run begins with.
export function starterDeck() {
  return [
    ...Array.from({ length: 4 }, () => makeCard('strike')),
    ...Array.from({ length: 4 }, () => makeCard('guard')),
    makeCard('tollmark'),
    makeCard('emberjab'),
  ];
}

// rewardPool: cards that can be offered after a fight, by rarity weight.
export function rewardPool() {
  return CARDS.filter((c) => ['common', 'uncommon', 'rare'].includes(c.rarity));
}

// rollCardReward: 3 distinct reward choices; elites and the boss skew rare.
export function rollCardReward(rng, { elite = false, boss = false } = {}) {
  const pool = rewardPool();
  const byRarity = (r) => pool.filter((c) => c.rarity === r);
  const chosen = [];
  while (chosen.length < 3) {
    const rarity = boss
      ? rng.weighted([['rare', 60], ['uncommon', 40]])
      : elite
        ? rng.weighted([['common', 30], ['uncommon', 45], ['rare', 25]])
        : rng.weighted([['common', 62], ['uncommon', 30], ['rare', 8]]);
    const card = rng.pick(byRarity(rarity));
    if (!chosen.some((c) => c.id === card.id)) chosen.push(card);
  }
  return chosen;
}

// STATUS_INFO: display name + rules text for every status, hero and enemy.
export const STATUS_INFO = {
  vulnerable: { name: 'Vulnerable', icon: '💔', text: 'Takes 50% more damage from attacks.' },
  weak: { name: 'Weak', icon: '🪶', text: 'Deals 25% less attack damage.' },
  poison: { name: 'Poison', icon: '☠', text: 'Loses HP equal to Poison at the start of its turn, then Poison drops by 1.' },
  burn: { name: 'Burn', icon: '🔥', text: 'Loses HP equal to Burn at the end of your turn, then Burn halves.' },
  strength: { name: 'Strength', icon: '💪', text: 'Attacks deal that much more damage.' },
  dexterity: { name: 'Dexterity', icon: '🌀', text: 'Cards grant that much more Block.' },
  thorns: { name: 'Thorns', icon: '🌵', text: 'Attackers take damage when they hit.' },
  plating: { name: 'Plating', icon: '🛡', text: 'Gains Block at the start of each turn.' },
  ritual: { name: 'Ritual', icon: '🕯', text: 'Gains Strength at the end of each turn.' },
  regen: { name: 'Regen', icon: '💚', text: 'Heals at the start of each turn.' },
  aura: { name: 'Ashen Aura', icon: '♨', text: 'Deals damage to all enemies at the start of your turn.' },
  frail: { name: 'Frail', icon: '🥀', text: 'Gains 25% less Block from cards.' },
};

// cardText: rules text generated from effect ops — always truthful.
export function cardText(def, upgraded = false) {
  if (def.rarity === 'curse') {
    if (def.id === 'cracked_toll') return 'Unplayable. If this is in your hand at end of turn, lose 2 HP.';
    if (def.id === 'drowned') return 'Unplayable. Ethereal.';
    return 'Unplayable.';
  }
  const parts = [];
  for (const op of cardFx(def, upgraded)) {
    if (op.dmg !== undefined) parts.push(`Deal ${op.dmg}${op.hits > 1 ? ` damage ${op.hits} times` : ' damage'}${def.target === 'all' ? ' to ALL enemies' : ''}.`);
    else if (op.block !== undefined) parts.push(`Gain ${op.block} Block.`);
    else if (op.draw !== undefined) parts.push(`Draw ${op.draw} card${op.draw > 1 ? 's' : ''}.`);
    else if (op.energy !== undefined) parts.push(`Gain ${op.energy} Energy.`);
    else if (op.heal !== undefined) parts.push(`Heal ${op.heal} HP.`);
    else if (op.loseHp !== undefined) parts.push(`Lose ${op.loseHp} HP.`);
    else if (op.str !== undefined) parts.push(`Gain ${op.str} Strength.`);
    else if (op.dex !== undefined) parts.push(`Gain ${op.dex} Dexterity.`);
    else if (op.energyPerTurn !== undefined) parts.push(`Gain ${op.energyPerTurn} extra Energy each turn.`);
    else if (op.apply) parts.push(`Apply ${op.n} ${STATUS_INFO[op.apply].name}${def.target === 'all' ? ' to ALL enemies' : ''}.`);
    else if (op.self) parts.push(op.self === 'weak' ? `Gain ${op.n} Weak.` : `Gain ${op.n} ${STATUS_INFO[op.self].name}.`);
  }
  if (def.special === 'drawOnKill') parts.push('If this kills, draw 1 card.');
  if (def.special === 'healOnKill') parts.push('Heal 3 HP for each enemy this kills.');
  if (def.special === 'doubleVsVulnerable') parts.push('Double damage against Vulnerable enemies.');
  if (def.special === 'doubleBlock') parts.push('Double your current Block.');
  if (def.special === 'exhaustRandom') parts.push('Exhaust a random card in your hand.');
  for (const kw of def.kw ?? []) {
    if (kw === 'exhaust') parts.push('Exhaust.');
    if (kw === 'ethereal') parts.push('Ethereal.');
    if (kw === 'retain') parts.push('Retain.');
    if (kw === 'innate') parts.push('Innate.');
  }
  return parts.join(' ');
}

// ---- Relics -----------------------------------------------------------------
// Hooks are checked by id in combat.js / run.js (start of combat, start of
// turn, gold, shop prices, pickup effects).
export const RELICS = [
  { id: 'ember_locket', name: 'Ember Locket', icon: '🧡', text: 'Gain 1 Energy on the first turn of each combat.' },
  { id: 'pilgrim_boots', name: 'Pilgrim Boots', icon: '🥾', text: 'Draw 1 extra card on the first turn of each combat.' },
  { id: 'iron_tongue', name: 'Iron Tongue', icon: '🔩', text: 'Start each combat with 1 Strength.' },
  { id: 'silk_ward', name: 'Silk Ward', icon: '🧣', text: 'Start each combat with 1 Dexterity.' },
  { id: 'blood_vial', name: 'Blood Vial', icon: '🩸', text: 'Heal 3 HP after each combat.' },
  { id: 'coin_purse', name: 'Coin Purse', icon: '👛', text: 'Gain 25% more gold from combat.' },
  { id: 'merchant_seal', name: "Merchant's Seal", icon: '🪙', text: 'Shop prices are 20% lower.' },
  { id: 'thorn_ring', name: 'Thorn Ring', icon: '💍', text: 'Start each combat with 2 Thorns.' },
  { id: 'bell_rope', name: 'Bell Rope', icon: '🪢', text: 'Your first Attack each combat deals 5 extra damage.' },
  { id: 'ash_heart', name: 'Ash Heart', icon: '🫀', text: 'Raise max HP by 10 and heal 10.' },
  { id: 'potion_belt', name: 'Potion Belt', icon: '🧰', text: 'Gain an extra potion slot.' },
  { id: 'whetstone', name: 'Whetstone', icon: '🪨', text: 'Upgrade a random card in your deck.' },
  { id: 'guardian_bell', name: 'Guardian Bell', icon: '🛎', text: 'Start each combat with 8 Block.' },
  { id: 'echo_charm', name: 'Echo Charm', icon: '📿', text: 'Every 3rd card you play each combat, draw 1 card.' },
];
export const relicById = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// ---- Potions ----------------------------------------------------------------
// target: 'enemy' potions are aimed like attack cards; the rest are instant.
export const POTIONS = [
  { id: 'fire', name: 'Fire Potion', icon: '🧨', color: '#e25822', target: 'enemy', text: 'Deal 20 damage.', fx: [{ dmg: 20 }] },
  { id: 'block', name: 'Stone Potion', icon: '🪨', color: '#8d99ae', target: 'self', text: 'Gain 12 Block.', fx: [{ block: 12 }] },
  { id: 'energy', name: 'Spark Potion', icon: '⚡', color: '#f4d35e', target: 'self', text: 'Gain 2 Energy.', fx: [{ energy: 2 }] },
  { id: 'strength', name: 'Giant Potion', icon: '💪', color: '#ee964b', target: 'self', text: 'Gain 2 Strength.', fx: [{ str: 2 }] },
  { id: 'poison', name: 'Venom Potion', icon: '🧪', color: '#57cc99', target: 'enemy', text: 'Apply 8 Poison.', fx: [{ apply: 'poison', n: 8 }] },
  { id: 'heal', name: 'Mending Draught', icon: '🍶', color: '#ef476f', target: 'self', text: 'Heal 15 HP.', fx: [{ heal: 15 }] },
  { id: 'draw', name: 'Swift Potion', icon: '🪶', color: '#4cc9f0', target: 'self', text: 'Draw 3 cards.', fx: [{ draw: 3 }] },
  { id: 'smoke', name: 'Smoke Bomb', icon: '💨', color: '#adb5bd', target: 'all', text: 'Apply 2 Weak to ALL enemies.', fx: [{ apply: 'weak', n: 2 }] },
];
export const potionById = Object.fromEntries(POTIONS.map((p) => [p.id, p]));
