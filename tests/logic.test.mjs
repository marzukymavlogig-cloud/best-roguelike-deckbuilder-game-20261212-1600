// Headless play-tests for Ashes of the Ninth Bell (node --test tests/).
// The combat/run/map engines are pure logic, so whole runs can be simulated
// here: a greedy bot climbs the tower on many seeds, and unit tests pin the
// damage math, status ticks, intent AI and map connectivity.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, cardById, makeCard, rollCardReward, RELICS, POTIONS } from '../game/src/cards.js';
import { ENEMIES, chooseIntent, makeEnemy, bossPhase } from '../game/src/enemies.js';
import { generateMap, reachableFrom, nodeKey, FLOORS } from '../game/src/map.js';
import { makeRng } from '../game/src/random.js';
import { startCombat, playCard, endTurn, canPlay, attackDamage, blockGain } from '../game/src/combat.js';
import { newRun, makeReward, makeShop, applyEventChoice, EVENTS, gainRelic } from '../game/src/run.js';

test('catalogue: 45+ playable cards, 3 curses, 14 relics, 8 potions', () => {
  const playable = CARDS.filter((c) => c.rarity !== 'curse');
  assert.ok(playable.length >= 45, `${playable.length} playable cards`);
  assert.equal(CARDS.filter((c) => c.rarity === 'curse').length, 3);
  assert.equal(RELICS.length, 14);
  assert.equal(POTIONS.length, 8);
  for (const rarity of ['common', 'uncommon', 'rare']) {
    assert.ok(playable.some((c) => c.rarity === rarity), `has ${rarity}`);
  }
  for (const type of ['attack', 'skill', 'power']) {
    assert.ok(playable.filter((c) => c.type === type).length >= 8, `has ${type}s`);
  }
  const ids = new Set(CARDS.map((c) => c.id));
  assert.equal(ids.size, CARDS.length, 'card ids unique');
});

test('bestiary: 12 normal foes, 3 elites, 1 boss, all with intent moves', () => {
  const all = Object.values(ENEMIES);
  assert.equal(all.filter((e) => !e.elite && !e.boss).length, 12);
  assert.equal(all.filter((e) => e.elite).length, 3);
  assert.equal(all.filter((e) => e.boss).length, 1);
  for (const enemy of all) assert.ok(enemy.moves.length >= 2, enemy.name);
});

test('damage math: strength, weak, vulnerable, dexterity, frail', () => {
  const plain = { statuses: {} };
  assert.equal(attackDamage(6, plain, plain), 6);
  assert.equal(attackDamage(6, { statuses: { strength: 2 } }, plain), 8);
  assert.equal(attackDamage(8, { statuses: { weak: 1 } }, plain), 6);
  assert.equal(attackDamage(6, plain, { statuses: { vulnerable: 1 } }), 9);
  assert.equal(blockGain(5, { statuses: { dexterity: 1 } }), 6);
  assert.equal(blockGain(8, { statuses: { frail: 1 } }), 6);
});

test('map: every room reachable, boss caps floor 15, seeds deterministic', () => {
  for (const seed of ['a', 'b', 'ninth-bell-7', '123456', 'xyz']) {
    const map = generateMap(makeRng(seed));
    assert.equal(map.length, FLOORS);
    assert.equal(map[FLOORS - 1][0].type, 'boss');
    const seen = new Set(map[0].map(nodeKey));
    for (let floor = 0; floor < FLOORS - 1; floor++) {
      for (const node of map[floor]) {
        assert.ok(node.next.length >= 1, `${nodeKey(node)} leads somewhere`);
        if (seen.has(nodeKey(node))) {
          for (const up of reachableFrom(map, node)) seen.add(nodeKey(up));
        }
      }
      for (const node of map[floor + 1]) {
        assert.ok(seen.has(nodeKey(node)), `${nodeKey(node)} reachable (${seed})`);
      }
    }
    assert.deepEqual(generateMap(makeRng(seed)), map, 'same seed, same map');
  }
});

test('intent AI: never three repeats, charge forces the big hit, boss phases', () => {
  const rng = makeRng('intent');
  const knight = makeEnemy('cinder_knight', rng, 5);
  for (let i = 0; i < 300; i++) {
    const move = chooseIntent(knight, rng);
    const lastTwo = knight.history.slice(-2);
    if (lastTwo.length === 2 && lastTwo[0].name === lastTwo[1].name) {
      assert.notEqual(move.name, lastTwo[0].name);
    }
    if (knight.history.at(-1)?.charge) assert.equal(move.name, 'Overhead Toll');
    knight.history.push(move);
    if (move.once) knight.usedOnce.add(move.name);
  }
  const boss = makeEnemy('the_ninth_bell', rng, 15);
  assert.equal(bossPhase(boss), 1);
  boss.hp = Math.floor(boss.maxHp * 0.5);
  assert.equal(bossPhase(boss), 2);
  boss.hp = Math.floor(boss.maxHp * 0.2);
  assert.equal(bossPhase(boss), 3);
});

test('combat: energy, block, poison and burn ticks, reshuffle, victory', () => {
  const run = newRun('combat-test');
  const { combat } = startCombat(run, ['ash_imp'], 'combat');
  assert.equal(combat.hand.length, 5);
  assert.equal(combat.energy, 3);
  assert.ok(combat.enemies[0].intent, 'intent telegraphed');
  // Force a known hand: Strike, Guard, Venom Bell, Ember Jab, Kindle.
  combat.hand = ['strike', 'guard', 'venom_bell', 'emberjab', 'kindle'].map((id) => makeCard(id));
  combat.enemies[0].hp = 30;
  combat.enemies[0].maxHp = 30;
  playCard(combat, 2, 0); // Venom Bell: 5 poison, 1 energy
  assert.equal(combat.enemies[0].statuses.poison, 5);
  assert.equal(combat.energy, 2);
  playCard(combat, 0, 0); // Strike: 6 damage
  assert.equal(combat.enemies[0].hp, 24);
  playCard(combat, 0, 0); // Guard (hand shifted): +5 block
  assert.equal(combat.hero.block, 5);
  const hpBefore = combat.hero.hp;
  endTurn(combat); // poison ticks for 5 at the imp's turn start
  assert.equal(combat.enemies[0].hp, 19);
  assert.equal(combat.enemies[0].statuses.poison, 4);
  assert.ok(combat.hero.hp <= hpBefore, 'imp acted on its intent');
  assert.equal(combat.energy, 3, 'energy refilled');
  assert.equal(combat.hand.length, 5, 'drew a fresh hand');
  // Burn ticks at end of player turn and halves.
  combat.enemies[0].statuses.burn = 4;
  combat.enemies[0].block = 0;
  const impHp = combat.enemies[0].hp;
  endTurn(combat);
  assert.equal(combat.enemies[0].hp, impHp - 4 - 4, 'burn 4 + poison 4');
  assert.equal(combat.enemies[0].statuses.burn, 2);
  // Lethal damage ends the fight.
  combat.enemies[0].hp = 3;
  combat.hand = [makeCard('strike')];
  combat.energy = 3;
  playCard(combat, 0, 0);
  assert.equal(combat.over, 'win');
});

test('combat: curses unplayable, retain/ethereal/innate honoured', () => {
  const run = newRun('keywords');
  run.deck.push(makeCard('dawn_strike'));
  const { combat } = startCombat(run, ['bell_hound'], 'combat');
  assert.ok(combat.hand.some((c) => c.id === 'dawn_strike'), 'innate in opening hand');
  combat.hand = [makeCard('soot'), makeCard('pilgrim_step'), makeCard('ashen_veil')];
  assert.equal(canPlay(combat, combat.hand[0]), false, 'curse unplayable');
  endTurn(combat);
  assert.ok(combat.hand.some((c) => c.id === 'pilgrim_step'), 'retain stays');
  assert.ok(combat.exhaustPile.some((c) => c.id === 'ashen_veil'), 'ethereal exhausts');
});

test('rewards and shop: 3 distinct cards, prices, removal cost grows', () => {
  const run = newRun('shop-test');
  const reward = makeReward(run, 'elite');
  assert.equal(reward.cards.length, 3);
  assert.equal(new Set(reward.cards.map((c) => c.id)).size, 3);
  assert.ok(reward.relic, 'elite pays a relic');
  const shop = makeShop(run);
  assert.equal(shop.cards.length, 5);
  assert.equal(shop.relics.length, 2);
  assert.equal(shop.potions.length, 2);
  assert.ok(shop.cards.every((i) => i.price > 0));
  gainRelic(run, 'merchant_seal');
  const discounted = makeShop(run);
  assert.equal(discounted.removalPrice, Math.round(run.removalCost * 0.8));
});

test('events: every choice resolves without crashing', () => {
  for (const event of EVENTS) {
    for (const choice of event.choices) {
      const run = newRun(`event-${event.id}`);
      run.gold = 200;
      const { messages } = applyEventChoice(run, choice);
      assert.ok(messages.length >= 1, `${event.id} narrates`);
      assert.ok(run.hp >= 1, 'events never kill outright');
    }
  }
});

// A greedy bot: block when the telegraphed damage is scary, otherwise hit
// the weakest enemy; climb preferring rest when hurt, elites when healthy.
function botFight(run, kind, ids) {
  const { combat } = startCombat(run, ids, kind);
  let guard = 0;
  while (!combat.over && guard++ < 200) {
    let acted = true;
    while (acted && !combat.over) {
      acted = false;
      const incoming = combat.enemies
        .filter((e) => !e.dead && !e.fled && e.intent?.dmg)
        .reduce((sum, e) => sum + e.intent.dmg * (e.intent.hits ?? 1), 0);
      const order = combat.hand.map((card, i) => i).sort((a, b) => {
        const score = (i) => {
          const def = cardById[combat.hand[i].id];
          if (def.type === 'power') return 0;
          if (def.type === 'skill' && incoming > combat.hero.block + 4) return 1;
          if (def.type === 'attack') return 2;
          return 3;
        };
        return score(a) - score(b);
      });
      for (const i of order) {
        if (!canPlay(combat, combat.hand[i])) continue;
        const living = combat.enemies.map((e, j) => j).filter((j) => !combat.enemies[j].dead && !combat.enemies[j].fled);
        const target = living.sort((a, b) => combat.enemies[a].hp - combat.enemies[b].hp)[0];
        playCard(combat, i, target);
        acted = true;
        break;
      }
    }
    if (!combat.over) endTurn(combat);
  }
  run.hp = combat.hero.hp;
  run.gold = Math.max(0, run.gold - combat.goldStolen);
  return combat.over;
}

test('full runs: the bot climbs, fights, loots and reaches the boss', () => {
  let victories = 0;
  let bossReached = 0;
  let floorsTotal = 0;
  const RUNS = 60;
  for (let s = 0; s < RUNS; s++) {
    const run = newRun(`bot-${s}`);
    let node = null;
    let steps = 0;
    while (!run.over && steps++ < 40) {
      const options = reachableFrom(run.map, node);
      const hurt = run.hp < run.maxHp * 0.45;
      node = options.sort((a, b) => {
        const rank = (n) => hurt
          ? { rest: 0, shop: 1, treasure: 2, event: 3, combat: 4, elite: 5, boss: 6 }[n.type]
          : { elite: 0, treasure: 1, combat: 2, event: 3, shop: 4, rest: 5, boss: 6 }[n.type];
        return rank(a) - rank(b);
      })[0];
      run.node = node;
      run.floor = node.floor;
      run.visited.push(nodeKey(node));
      floorsTotal = Math.max(floorsTotal, node.floor);
      if (node.type === 'boss') bossReached++;
      if (['combat', 'elite', 'boss'].includes(node.type)) {
        const ids = node.type === 'boss'
          ? ['the_ninth_bell']
          : node.type === 'elite'
            ? [run.rng.pick(['the_verger', 'sister_of_soot', 'drowned_captain'])]
            : undefined;
        const result = botFight(run, node.type, ids ?? botEncounter(run, node));
        if (result === 'lose') { run.over = 'defeat'; break; }
        if (node.type === 'boss') { run.over = 'victory'; victories++; break; }
        const reward = makeReward(run, node.type);
        run.gold += reward.gold;
        if (reward.relic) gainRelic(run, reward.relic.id);
        const pick = reward.cards.find((c) => c.rarity === 'rare') ?? reward.cards[0];
        if (run.deck.length < 22) run.deck.push(makeCard(pick.id));
        if (run.relics.includes('blood_vial')) run.hp = Math.min(run.maxHp, run.hp + 3);
      } else if (node.type === 'rest') {
        if (hurt) run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
        else {
          const card = run.deck.find((c) => !c.upgraded && cardById[c.id].rarity !== 'curse');
          if (card) card.upgraded = true;
        }
      } else if (node.type === 'treasure') {
        const relic = RELICS.find((r) => !run.relics.includes(r.id));
        if (relic) gainRelic(run, relic.id);
      } else if (node.type === 'shop') {
        const shop = makeShop(run);
        const affordable = shop.cards.filter((i) => i.price <= run.gold && i.card.rarity !== 'common');
        if (affordable.length && run.deck.length < 22) {
          run.gold -= affordable[0].price;
          run.deck.push(makeCard(affordable[0].card.id));
        }
      } else if (node.type === 'event') {
        const event = run.rng.pick(EVENTS);
        applyEventChoice(run, event.choices.at(-1)); // safest choice
      }
    }
    assert.ok(run.over, `run bot-${s} ended (${run.over})`);
  }
  console.log(`bot: ${victories}/${RUNS} victories, boss reached ${bossReached}/${RUNS}`);
  assert.ok(bossReached >= RUNS * 0.4, 'a decent bot reaches the boss often');
});

function botEncounter(run, node) {
  // Same tables the game uses, via a dynamic import-free copy of the bands.
  const early = [['ash_imp'], ['bell_hound'], ['soot_spider', 'soot_spider'], ['lantern_moth', 'ash_imp'], ['drowned_acolyte'], ['rope_wraith']];
  const mid = [['cinder_knight'], ['tide_eel', 'lantern_moth'], ['grave_robber'], ['hollow_chorister', 'ash_imp'], ['mirror_wraith'], ['bell_hound', 'bell_hound']];
  const late = [['wax_golem'], ['cinder_knight', 'lantern_moth'], ['mirror_wraith', 'hollow_chorister'], ['tide_eel', 'tide_eel'], ['wax_golem', 'ash_imp']];
  const table = node.floor < 3 ? early : node.floor < 8 ? mid : late;
  return [...run.rng.pick(table)];
}
