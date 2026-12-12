// Enemy bestiary for Ashes of the Ninth Bell: 12 normal foes, 3 elites and
// the boss, each with its own intent AI. A move is pure data — damage, hits,
// block, buffs, debuffs, summons — and chooseIntent() picks the next one
// with weights, a no-three-in-a-row rule, charge-up follow-throughs and, for
// the boss, phase changes at 66% and 33% health. The intent is shown above
// the enemy before it acts, so every fight is a readable puzzle.

// Move fields: dmg/hits (attack), block, str (self Strength), buffAll,
// apply {status, n} (on the hero), selfApply, summon (enemy id), heal,
// steal (gold), flee, charge (telegraph; forces `then`), addCard (curse id
// shuffled into the discard pile), weight, once (only once per fight).
export const ENEMIES = {
  ash_imp: { name: 'Ash Imp', hp: [14, 18], art: 'imp', moves: [
    { name: 'Scratch', dmg: 5, weight: 3 },
    { name: 'Cinder Spit', dmg: 4, apply: { status: 'burn', n: 1 }, weight: 2 },
    { name: 'Hop Away', block: 6, weight: 1 },
  ] },
  drowned_acolyte: { name: 'Drowned Acolyte', hp: [22, 27], art: 'acolyte', moves: [
    { name: 'Lash', dmg: 7, weight: 3 },
    { name: 'Hex', apply: { status: 'weak', n: 1 }, weight: 2 },
    { name: 'Mend', heal: 7, weight: 1 },
    { name: 'Chant', str: 1, block: 4, weight: 1 },
  ] },
  rope_wraith: { name: 'Rope Wraith', hp: [18, 23], art: 'wraith', moves: [
    { name: 'Strangle', dmg: 4, hits: 2, weight: 3 },
    { name: 'Veil', block: 8, apply: { status: 'vulnerable', n: 1 }, weight: 2 },
  ] },
  bell_hound: { name: 'Bell Hound', hp: [16, 21], art: 'hound', moves: [
    { name: 'Bite', dmg: 8, weight: 3 },
    { name: 'Bay', str: 2, weight: 1, once: true },
    { name: 'Pounce', dmg: 5, apply: { status: 'weak', n: 1 }, weight: 2 },
  ] },
  soot_spider: { name: 'Soot Spider', hp: [12, 16], art: 'spider', moves: [
    { name: 'Bite', dmg: 4, apply: { status: 'poison', n: 2 }, weight: 3 },
    { name: 'Web', apply: { status: 'frail', n: 1 }, weight: 2 },
  ] },
  cinder_knight: { name: 'Cinder Knight', hp: [34, 41], art: 'knight', moves: [
    { name: 'Slash', dmg: 11, weight: 3 },
    { name: 'Guard Stance', block: 10, str: 1, weight: 2 },
    { name: 'Raising the Great Bell…', charge: true, then: 'Overhead Toll', weight: 1 },
    { name: 'Overhead Toll', dmg: 18, weight: 0 },
  ] },
  lantern_moth: { name: 'Lantern Moth', hp: [15, 19], art: 'moth', moves: [
    { name: 'Singe', dmg: 6, apply: { status: 'burn', n: 1 }, weight: 3 },
    { name: 'Dazzle', apply: { status: 'vulnerable', n: 1 }, block: 5, weight: 2 },
  ] },
  grave_robber: { name: 'Grave Robber', hp: [24, 29], art: 'robber', moves: [
    { name: 'Stab', dmg: 9, weight: 3 },
    { name: 'Snatch Purse', steal: 12, weight: 2, once: true },
    { name: 'Smoke Escape', flee: true, weight: 1 },
  ] },
  tide_eel: { name: 'Tide Eel', hp: [20, 25], art: 'eel', moves: [
    { name: 'Shock', dmg: 3, hits: 3, weight: 3 },
    { name: 'Coil', block: 7, str: 1, weight: 2 },
  ] },
  hollow_chorister: { name: 'Hollow Chorister', hp: [26, 31], art: 'chorister', moves: [
    { name: 'Dirge', apply: { status: 'weak', n: 2 }, weight: 2 },
    { name: 'Shattering Note', dmg: 8, weight: 3 },
    { name: 'Harmony', buffAll: 1, weight: 1 },
  ] },
  wax_golem: { name: 'Wax Golem', hp: [40, 47], art: 'golem', moves: [
    { name: 'Slam', dmg: 13, weight: 3 },
    { name: 'Melt', apply: { status: 'burn', n: 2 }, dmg: 5, weight: 2 },
    { name: 'Harden', block: 12, weight: 1 },
  ] },
  mirror_wraith: { name: 'Mirror Wraith', hp: [24, 29], art: 'mirror', moves: [
    { name: 'Shard', dmg: 8, weight: 3 },
    { name: 'Reflect', selfApply: { status: 'thorns', n: 3 }, block: 6, weight: 2 },
    { name: 'Shatter Image', dmg: 5, hits: 2, weight: 2 },
  ] },

  // Elites — optional, brutal, and carrying a relic.
  the_verger: { name: 'The Verger', hp: [62, 69], art: 'verger', elite: true, moves: [
    { name: 'Toll', dmg: 10, apply: { status: 'vulnerable', n: 1 }, weight: 3 },
    { name: 'Procession', summon: 'ash_imp', weight: 1, once: true },
    { name: 'Judgement', dmg: 16, weight: 2 },
    { name: 'Ward', block: 14, weight: 1 },
  ] },
  sister_of_soot: { name: 'Sister of Soot', hp: [57, 65], art: 'sister', elite: true, moves: [
    { name: 'Venom Kiss', apply: { status: 'poison', n: 4 }, weight: 2 },
    { name: 'Flurry', dmg: 4, hits: 3, weight: 3 },
    { name: 'Soot Veil', block: 12, apply: { status: 'weak', n: 1 }, weight: 2 },
  ] },
  drowned_captain: { name: 'Drowned Captain', hp: [70, 79], art: 'captain', elite: true, moves: [
    { name: 'Anchor Swing', dmg: 15, weight: 3 },
    { name: 'Broadside', dmg: 6, hits: 2, weight: 2 },
    { name: 'Rally', str: 2, block: 8, weight: 1 },
  ] },

  // The boss. Moves unlock by phase; see bossPhase().
  the_ninth_bell: { name: 'THE NINTH BELL', hp: [168, 168], art: 'ninthbell', boss: true, moves: [
    { name: 'Deep Toll', dmg: 12, weight: 3, phase: 1 },
    { name: 'Resonance', str: 1, block: 10, weight: 1, phase: 1 },
    { name: 'Dirge of the Drowned', apply: { status: 'weak', n: 1 }, addCard: 'drowned', weight: 2, phase: 1 },
    { name: 'Call the Wraiths', summon: 'rope_wraith', weight: 1, phase: 2 },
    { name: 'Crack the Bronze', dmg: 8, hits: 2, weight: 3, phase: 2 },
    { name: 'Final Toll', dmg: 21, weight: 2, phase: 3 },
    { name: 'Enrage', str: 2, weight: 1, phase: 3 },
  ] },
};

// bossPhase: 1 above 66% HP, 2 above 33%, else 3.
export function bossPhase(enemy) {
  const f = enemy.hp / enemy.maxHp;
  return f > 0.66 ? 1 : f > 0.33 ? 2 : 3;
}

// makeEnemy: a combat instance with floor-scaled health.
export function makeEnemy(id, rng, floor = 1) {
  const def = ENEMIES[id];
  const scale = def.boss ? 1 : 1 + Math.max(0, floor - 4) * 0.04;
  const maxHp = Math.round(rng.int(def.hp[0], def.hp[1]) * scale);
  return {
    id, name: def.name, art: def.art, elite: !!def.elite, boss: !!def.boss,
    hp: maxHp, maxHp, block: 0, statuses: {}, intent: null,
    history: [], usedOnce: new Set(), fled: false, phase: 1,
  };
}

// chooseIntent: the enemy's next move, honouring once/charge/phase rules
// and never repeating the same move three times running.
export function chooseIntent(enemy, rng) {
  const def = ENEMIES[enemy.id];
  const last = enemy.history[enemy.history.length - 1];
  if (last && last.charge && last.then) {
    return def.moves.find((m) => m.name === last.then);
  }
  let pool = def.moves.filter((m) => (m.weight ?? 1) > 0);
  if (def.boss) {
    enemy.phase = bossPhase(enemy);
    pool = pool.filter((m) => (m.phase ?? 1) <= enemy.phase);
  }
  pool = pool.filter((m) => !(m.once && enemy.usedOnce.has(m.name)));
  const lastTwo = enemy.history.slice(-2);
  if (lastTwo.length === 2 && lastTwo[0].name === lastTwo[1].name) {
    const filtered = pool.filter((m) => m.name !== lastTwo[0].name);
    if (filtered.length) pool = filtered;
  }
  // The robber only flees once he has your gold.
  if (enemy.id === 'grave_robber' && !enemy.usedOnce.has('Snatch Purse')) {
    pool = pool.filter((m) => !m.flee);
  }
  return rng.weighted(pool.map((m) => [m, m.weight ?? 1]));
}

// encounterFor: who waits in a room, by floor band and room kind.
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['the_ninth_bell'];
  if (kind === 'elite') return [rng.pick(['the_verger', 'sister_of_soot', 'drowned_captain'])];
  const early = [
    ['ash_imp'], ['bell_hound'], ['soot_spider', 'soot_spider'],
    ['lantern_moth', 'ash_imp'], ['drowned_acolyte'], ['rope_wraith'],
  ];
  const mid = [
    ['cinder_knight'], ['tide_eel', 'lantern_moth'], ['grave_robber'],
    ['hollow_chorister', 'ash_imp'], ['mirror_wraith'], ['soot_spider', 'soot_spider', 'soot_spider'],
    ['bell_hound', 'bell_hound'], ['drowned_acolyte', 'rope_wraith'],
  ];
  const late = [
    ['wax_golem'], ['cinder_knight', 'lantern_moth'], ['mirror_wraith', 'hollow_chorister'],
    ['tide_eel', 'tide_eel'], ['grave_robber', 'bell_hound'], ['wax_golem', 'ash_imp'],
    ['hollow_chorister', 'drowned_acolyte'],
  ];
  const table = floor <= 3 ? early : floor <= 8 ? mid : late;
  return [...rng.pick(table)];
}
