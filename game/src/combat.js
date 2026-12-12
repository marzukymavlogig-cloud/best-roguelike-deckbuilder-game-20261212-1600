// The combat engine for Ashes of the Ninth Bell — pure logic, no DOM, so
// the Node test-suite can play whole fights headlessly. The UI calls
// playCard / usePotion / endTurn and animates the returned event list
// (damage numbers, blocks, deaths, status pops) over the rendered scene.
//
// Rules in brief: 3 Energy a turn, draw 5, Block absorbs damage and fades
// at the start of your turn. Vulnerable = +50% attack damage taken,
// Weak = -25% attack damage dealt, Poison ticks at the start of the
// owner's turn, Burn at the end of yours. Enemy intents are chosen ahead
// and shown, so the puzzle is always readable.

import { cardById, cardCost, cardFx, makeCard, potionById } from './cards.js';
import { makeEnemy, chooseIntent } from './enemies.js';

export const BASE_ENERGY = 3;
export const HAND_SIZE = 5;
export const MAX_HAND = 10;

// startCombat: build a fight from the run (deck shuffled, innate cards on
// top, relic hooks applied, first intents telegraphed).
export function startCombat(run, enemyIds, kind = 'combat') {
  const deck = run.rng.shuffle(run.deck.map((c) => ({ ...c })));
  const innate = deck.filter((c) => (cardById[c.id].kw ?? []).includes('innate'));
  const rest = deck.filter((c) => !(cardById[c.id].kw ?? []).includes('innate'));
  const combat = {
    kind,
    rng: run.rng,
    relics: new Set(run.relics),
    hero: { hp: run.hp, maxHp: run.maxHp, block: 0, statuses: {} },
    energy: BASE_ENERGY,
    energyPerTurn: 0,
    drawPile: [...rest, ...innate], // pop() draws; innate sit on top
    hand: [],
    discardPile: [],
    exhaustPile: [],
    powers: [],
    enemies: enemyIds.map((id) => makeEnemy(id, run.rng, run.floor + 1)),
    turn: 1,
    cardsPlayed: 0,
    firstAttackUsed: false,
    goldStolen: 0,
    over: null, // 'win' | 'lose'
    log: [],
  };
  const events = [];
  const s = combat.hero.statuses;
  if (combat.relics.has('iron_tongue')) s.strength = 1;
  if (combat.relics.has('silk_ward')) s.dexterity = 1;
  if (combat.relics.has('thorn_ring')) s.thorns = 2;
  if (combat.relics.has('guardian_bell')) combat.hero.block = 8;
  if (combat.relics.has('ember_locket')) combat.energy += 1;
  for (const enemy of combat.enemies) enemy.intent = chooseIntent(enemy, combat.rng);
  drawCards(combat, HAND_SIZE + (combat.relics.has('pilgrim_boots') ? 1 : 0), events);
  combat.log.push(`Turn 1 — ${combat.enemies.map((e) => e.name).join(', ')}`);
  return { combat, events };
}

// drawCards: draw n, reshuffling the discard pile when the deck runs dry.
export function drawCards(combat, n, events) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= MAX_HAND) break;
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) break;
      combat.drawPile = combat.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      events.push({ kind: 'reshuffle' });
    }
    combat.hand.push(combat.drawPile.pop());
    events.push({ kind: 'draw' });
  }
}

// applyStatus: stack a status on hero or enemy (strength can go negative).
export function applyStatus(target, status, n, events, who) {
  target.statuses[status] = (target.statuses[status] ?? 0) + n;
  if (target.statuses[status] <= 0 && status !== 'strength') delete target.statuses[status];
  events?.push({ kind: 'status', who, status, n });
}

// attackDamage: base + Strength, Weak -25%, Vulnerable +50% (floored).
export function attackDamage(base, attacker, defender) {
  let dmg = base + (attacker.statuses.strength ?? 0);
  if (attacker.statuses.weak) dmg = Math.floor(dmg * 0.75);
  if (defender.statuses.vulnerable) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

// blockGain: base + Dexterity, Frail -25%.
export function blockGain(base, hero) {
  let block = base + (hero.statuses.dexterity ?? 0);
  if (hero.statuses.frail) block = Math.floor(block * 0.75);
  return Math.max(0, block);
}

// damageEnemy: through Block, with thorns blowback and death bookkeeping.
export function damageEnemy(combat, enemy, amount, events, { fromAttack = true } = {}) {
  if (enemy.hp <= 0 || enemy.fled) return 0;
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  events.push({ kind: 'dmg', who: combat.enemies.indexOf(enemy), amount: dealt, blocked });
  if (fromAttack && enemy.statuses.thorns && dealt + blocked > 0) {
    damageHero(combat, enemy.statuses.thorns, events, null);
  }
  if (enemy.hp <= 0) killEnemy(combat, enemy, events);
  return dealt;
}

// killEnemy: mark dead, return stolen gold, check for victory.
export function killEnemy(combat, enemy, events) {
  if (enemy.dead) return;
  enemy.dead = true;
  enemy.hp = 0;
  if (enemy.stolen) combat.goldStolen = Math.max(0, combat.goldStolen - enemy.stolen);
  events.push({ kind: 'die', who: combat.enemies.indexOf(enemy), name: enemy.name });
  combat.log.push(`${enemy.name} is silenced.`);
  checkVictory(combat, events);
}

// damageHero: through Block; attacker eats thorns; death ends the run.
export function damageHero(combat, amount, events, attacker) {
  if (combat.over) return 0;
  const hero = combat.hero;
  const blocked = Math.min(hero.block, amount);
  hero.block -= blocked;
  const dealt = amount - blocked;
  hero.hp -= dealt;
  events.push({ kind: 'dmg', who: 'hero', amount: dealt, blocked });
  if (attacker && hero.statuses.thorns && amount > 0 && attacker.hp > 0) {
    damageEnemy(combat, attacker, hero.statuses.thorns, events, { fromAttack: false });
  }
  if (hero.hp <= 0) {
    hero.hp = 0;
    combat.over = 'lose';
    events.push({ kind: 'heroDie' });
  }
  return dealt;
}

function checkVictory(combat, events) {
  if (!combat.over && combat.enemies.every((e) => e.dead || e.fled)) {
    combat.over = 'win';
    events.push({ kind: 'victory' });
  }
}

const livingEnemies = (combat) => combat.enemies.filter((e) => !e.dead && !e.fled);

// resolveFx: interpret a card/potion effect list against a chosen target.
function resolveFx(combat, fx, target, events, { isAttack = false, cardDef = null } = {}) {
  const hero = combat.hero;
  let kills = 0;
  for (const op of fx) {
    if (combat.over) break;
    if (op.dmg !== undefined) {
      const targets = target === 'all' ? livingEnemies(combat) : target ? [target] : [];
      for (const enemy of targets) {
        for (let hit = 0; hit < (op.hits ?? 1); hit++) {
          if (enemy.dead || enemy.fled) break;
          let base = op.dmg;
          if (isAttack && !combat.firstAttackUsed && combat.relics.has('bell_rope')) {
            base += 5;
            combat.firstAttackUsed = true;
            events.push({ kind: 'relic', text: 'Bell Rope +5' });
          }
          if (cardDef?.special === 'doubleVsVulnerable' && enemy.statuses.vulnerable) base *= 2;
          const wasAlive = !enemy.dead;
          damageEnemy(combat, enemy, attackDamage(base, hero, enemy), events);
          if (wasAlive && enemy.dead) kills++;
        }
      }
      if (isAttack) combat.firstAttackUsed = true;
    } else if (op.block !== undefined) {
      hero.block += blockGain(op.block, hero);
      events.push({ kind: 'block', who: 'hero', amount: blockGain(op.block, hero) });
    } else if (op.draw !== undefined) drawCards(combat, op.draw, events);
    else if (op.energy !== undefined) { combat.energy += op.energy; events.push({ kind: 'energy', amount: op.energy }); }
    else if (op.heal !== undefined) {
      const healed = Math.min(op.heal, hero.maxHp - hero.hp);
      hero.hp += healed;
      events.push({ kind: 'heal', who: 'hero', amount: healed });
    } else if (op.loseHp !== undefined) {
      hero.hp -= op.loseHp;
      events.push({ kind: 'dmg', who: 'hero', amount: op.loseHp, blocked: 0, self: true });
      if (hero.hp <= 0) { hero.hp = 0; combat.over = 'lose'; events.push({ kind: 'heroDie' }); }
    } else if (op.str !== undefined) applyStatus(hero, 'strength', op.str, events, 'hero');
    else if (op.dex !== undefined) applyStatus(hero, 'dexterity', op.dex, events, 'hero');
    else if (op.energyPerTurn !== undefined) combat.energyPerTurn += op.energyPerTurn;
    else if (op.apply) {
      const targets = target === 'all' ? livingEnemies(combat) : target ? [target] : [];
      for (const enemy of targets) {
        if (!enemy.dead && !enemy.fled) applyStatus(enemy, op.apply, op.n, events, combat.enemies.indexOf(enemy));
      }
    } else if (op.self) applyStatus(hero, op.self, op.n, events, 'hero');
  }
  return kills;
}

// canPlay: energy and keyword gate for a hand card.
export function canPlay(combat, card) {
  const def = cardById[card.id];
  if (combat.over) return false;
  if ((def.kw ?? []).includes('unplayable')) return false;
  return cardCost(def, card.upgraded) <= combat.energy;
}

// playCard: pay, resolve, route the card to discard/exhaust/powers.
export function playCard(combat, handIndex, targetIndex = null) {
  const events = [];
  const card = combat.hand[handIndex];
  if (!card || !canPlay(combat, card)) return events;
  const def = cardById[card.id];
  let target = null;
  if (def.target === 'enemy') {
    target = combat.enemies[targetIndex] && !combat.enemies[targetIndex].dead && !combat.enemies[targetIndex].fled
      ? combat.enemies[targetIndex]
      : livingEnemies(combat)[0];
    if (!target) return events;
  } else if (def.target === 'all') target = 'all';
  combat.energy -= cardCost(def, card.upgraded);
  combat.hand.splice(handIndex, 1);
  combat.cardsPlayed++;
  events.push({ kind: 'play', name: def.name, cardType: def.type });
  const kills = resolveFx(combat, cardFx(def, card.upgraded), target, events, { isAttack: def.type === 'attack', cardDef: def });
  if (def.special === 'doubleBlock') {
    const extra = combat.hero.block;
    combat.hero.block += extra;
    events.push({ kind: 'block', who: 'hero', amount: extra });
  }
  if (def.special === 'exhaustRandom' && combat.hand.length) {
    const at = combat.rng.int(0, combat.hand.length - 1);
    const [gone] = combat.hand.splice(at, 1);
    combat.exhaustPile.push(gone);
    events.push({ kind: 'exhaust', name: cardById[gone.id].name });
  }
  if (def.special === 'drawOnKill' && kills > 0) drawCards(combat, 1, events);
  if (def.special === 'healOnKill' && kills > 0) {
    resolveFx(combat, [{ heal: 3 * kills }], null, events);
  }
  if (combat.relics.has('echo_charm') && combat.cardsPlayed % 3 === 0) {
    events.push({ kind: 'relic', text: 'Echo Charm: draw 1' });
    drawCards(combat, 1, events);
  }
  if (def.type === 'power') combat.powers.push(card);
  else if ((def.kw ?? []).includes('exhaust')) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);
  checkVictory(combat, events);
  return events;
}

// usePotion: potions resolve like cards but ignore Strength on damage.
export function usePotion(combat, potionId, targetIndex = null) {
  const events = [];
  const def = potionById[potionId];
  if (!def || combat.over) return events;
  let target = null;
  if (def.target === 'enemy') {
    target = combat.enemies[targetIndex] && !combat.enemies[targetIndex].dead
      ? combat.enemies[targetIndex]
      : livingEnemies(combat)[0];
    if (!target) return events;
  } else if (def.target === 'all') target = 'all';
  events.push({ kind: 'potion', name: def.name });
  // Flat damage: strip Strength/Weak by resolving with a neutral attacker.
  const savedStr = combat.hero.statuses.strength;
  const savedWeak = combat.hero.statuses.weak;
  delete combat.hero.statuses.strength;
  delete combat.hero.statuses.weak;
  resolveFx(combat, def.fx, target, events);
  if (savedStr !== undefined) combat.hero.statuses.strength = savedStr;
  if (savedWeak !== undefined) combat.hero.statuses.weak = savedWeak;
  checkVictory(combat, events);
  return events;
}

// executeIntent: one enemy does what it telegraphed.
function executeIntent(combat, enemy, events) {
  const move = enemy.intent;
  enemy.history.push(move);
  if (move.once) enemy.usedOnce.add(move.name);
  events.push({ kind: 'enemyMove', who: combat.enemies.indexOf(enemy), name: move.name });
  combat.log.push(`${enemy.name}: ${move.name}`);
  if (move.flee) {
    enemy.fled = true;
    events.push({ kind: 'flee', who: combat.enemies.indexOf(enemy), name: enemy.name });
    checkVictory(combat, events);
    return;
  }
  if (move.summon && livingEnemies(combat).length < 4) {
    const minion = makeEnemy(move.summon, combat.rng, 1);
    minion.intent = chooseIntent(minion, combat.rng);
    combat.enemies.push(minion);
    events.push({ kind: 'summon', name: minion.name });
  }
  if (move.block) {
    enemy.block += move.block;
    events.push({ kind: 'block', who: combat.enemies.indexOf(enemy), amount: move.block });
  }
  if (move.str) applyStatus(enemy, 'strength', move.str, events, combat.enemies.indexOf(enemy));
  if (move.buffAll) for (const ally of livingEnemies(combat)) applyStatus(ally, 'strength', move.buffAll, events, combat.enemies.indexOf(ally));
  if (move.selfApply) applyStatus(enemy, move.selfApply.status, move.selfApply.n, events, combat.enemies.indexOf(enemy));
  if (move.heal) {
    const healed = Math.min(move.heal, enemy.maxHp - enemy.hp);
    enemy.hp += healed;
    events.push({ kind: 'heal', who: combat.enemies.indexOf(enemy), amount: healed });
  }
  if (move.steal) {
    enemy.stolen = (enemy.stolen ?? 0) + move.steal;
    combat.goldStolen += move.steal;
    events.push({ kind: 'steal', amount: move.steal });
  }
  if (move.addCard) {
    combat.discardPile.push(makeCard(move.addCard));
    events.push({ kind: 'curse', name: cardById[move.addCard].name });
  }
  if (move.apply) applyStatus(combat.hero, move.apply.status, move.apply.n, events, 'hero');
  if (move.dmg !== undefined) {
    for (let hit = 0; hit < (move.hits ?? 1); hit++) {
      if (combat.over || enemy.dead) break;
      damageHero(combat, attackDamage(move.dmg, enemy, combat.hero), events, enemy);
    }
  }
}

// decayStatuses: Vulnerable/Weak/Frail tick down at the end of the owner's
// opposing phase; called for hero after player turn, enemies after theirs.
function decayStatuses(target) {
  for (const status of ['vulnerable', 'weak', 'frail']) {
    if (target.statuses[status]) {
      target.statuses[status]--;
      if (target.statuses[status] <= 0) delete target.statuses[status];
    }
  }
}

// endTurn: discard hand (Retain stays, Ethereal exhausts, curses bite),
// Burn ticks, enemies act on their intents, then a fresh player turn:
// Block fades, Energy refills, Regen/Aura/Plating fire, draw 5.
export function endTurn(combat) {
  const events = [];
  if (combat.over) return events;
  const hero = combat.hero;
  const kept = [];
  for (const card of combat.hand) {
    const def = cardById[card.id];
    if (def.special === 'curseDmg') {
      hero.hp -= 2;
      events.push({ kind: 'dmg', who: 'hero', amount: 2, blocked: 0, self: true });
      if (hero.hp <= 0) { hero.hp = 0; combat.over = 'lose'; events.push({ kind: 'heroDie' }); }
    }
    if ((def.kw ?? []).includes('retain')) kept.push(card);
    else if ((def.kw ?? []).includes('ethereal')) combat.exhaustPile.push(card);
    else combat.discardPile.push(card);
  }
  combat.hand = kept;
  if (combat.over) return events;
  // Burn: end of your turn, then halves.
  for (const enemy of livingEnemies(combat)) {
    if (enemy.statuses.burn) {
      damageEnemy(combat, enemy, enemy.statuses.burn, events, { fromAttack: false });
      enemy.statuses.burn = Math.floor(enemy.statuses.burn / 2);
      if (!enemy.statuses.burn) delete enemy.statuses.burn;
    }
  }
  if (hero.statuses.ritual) applyStatus(hero, 'strength', hero.statuses.ritual, events, 'hero');
  decayStatuses(hero);
  if (combat.over) return events;
  // Enemy phase.
  events.push({ kind: 'enemyPhase' });
  for (const enemy of [...combat.enemies]) {
    if (combat.over) break;
    if (enemy.dead || enemy.fled) continue;
    enemy.block = 0;
    if (enemy.statuses.poison) {
      damageEnemy(combat, enemy, enemy.statuses.poison, events, { fromAttack: false });
      enemy.statuses.poison--;
      if (!enemy.statuses.poison) delete enemy.statuses.poison;
      if (enemy.dead) continue;
    }
    executeIntent(combat, enemy, events);
    if (!enemy.dead && !enemy.fled) enemy.intent = chooseIntent(enemy, combat.rng);
  }
  for (const enemy of combat.enemies) decayStatuses(enemy);
  if (combat.over) return events;
  // New player turn.
  combat.turn++;
  hero.block = hero.statuses.plating ?? 0;
  combat.energy = BASE_ENERGY + combat.energyPerTurn;
  if (hero.statuses.regen) {
    const healed = Math.min(hero.statuses.regen, hero.maxHp - hero.hp);
    hero.hp += healed;
    events.push({ kind: 'heal', who: 'hero', amount: healed });
  }
  if (hero.statuses.aura) {
    for (const enemy of livingEnemies(combat)) damageEnemy(combat, enemy, hero.statuses.aura, events, { fromAttack: false });
  }
  if (combat.over) return events;
  drawCards(combat, HAND_SIZE, events);
  events.push({ kind: 'newTurn', turn: combat.turn });
  combat.log.push(`Turn ${combat.turn}`);
  return events;
}

// intentSummary: what the intent badge shows — icon, label, tooltip.
export function intentSummary(enemy) {
  const move = enemy.intent;
  if (!move) return { icon: '…', label: '', title: '' };
  if (move.charge) return { icon: '⚠', label: 'Charging!', title: `${move.name} A huge attack comes next turn.` };
  if (move.flee) return { icon: '💨', label: 'Escaping', title: 'It will flee with your gold.' };
  if (move.summon) return { icon: '👥', label: 'Summon', title: `${move.name}: calls an ally.` };
  if (move.dmg !== undefined) {
    const per = attackDamage(move.dmg, enemy, { statuses: {} });
    const hits = move.hits ?? 1;
    return {
      icon: '⚔',
      label: hits > 1 ? `${per}×${hits}` : `${per}`,
      title: `${move.name}: attacks for ${per}${hits > 1 ? ` damage ${hits} times` : ' damage'}${move.apply ? ` and applies ${move.apply.n} ${move.apply.status}` : ''}.`,
    };
  }
  if (move.apply) return { icon: '🌀', label: move.apply.status[0].toUpperCase() + move.apply.status.slice(1), title: `${move.name}: applies ${move.apply.n} ${move.apply.status} to you.` };
  if (move.steal) return { icon: '🪙', label: 'Steal', title: `${move.name}: steals ${move.steal} gold. Kill it to get the gold back.` };
  if (move.heal) return { icon: '💚', label: 'Mend', title: `${move.name}: heals ${move.heal} HP.` };
  if (move.block && move.str) return { icon: '🛡', label: `+${move.block}`, title: `${move.name}: gains ${move.block} Block and ${move.str} Strength.` };
  if (move.block) return { icon: '🛡', label: `+${move.block}`, title: `${move.name}: gains ${move.block} Block.` };
  return { icon: '⬆', label: 'Buff', title: `${move.name}: grows stronger.` };
}
