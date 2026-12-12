// Run structure for Ashes of the Ninth Bell: the persistent state that
// carries between rooms (health, deck, relics, potions, gold, map position,
// stats), plus everything that happens outside combat — card rewards, the
// shop, rest sites, treasure and the eight mystery events. Combat itself
// lives in combat.js; this file is the roguelike around it.

import { makeRng } from './random.js';
import { starterDeck, rollCardReward, rewardPool, makeCard, cardById, RELICS, POTIONS } from './cards.js';
import { generateMap } from './map.js';

// newRun: a fresh climb. The seed drives the map and every roll after it.
export function newRun(seedText) {
  const rng = makeRng(seedText);
  return {
    seed: String(seedText),
    rng,
    hp: 72,
    maxHp: 72,
    gold: 99,
    deck: starterDeck(),
    relics: [],
    potions: ['block'],
    potionSlots: 3,
    map: generateMap(rng),
    node: null, // current map node; null = at the gatehouse
    visited: [],
    floor: 0,
    removalCost: 75,
    stats: { kills: 0, elites: 0, cardsPlayed: 0, goldEarned: 0, damageDealt: 0, damageTaken: 0, rooms: 0 },
    over: null, // 'victory' | 'defeat'
  };
}

// hasRelic / randomRelic / gainRelic: relic ownership and pickup effects.
export function hasRelic(run, id) {
  return run.relics.includes(id);
}
export function randomRelic(run) {
  const unowned = RELICS.filter((r) => !run.relics.includes(r.id));
  return unowned.length ? run.rng.pick(unowned) : null;
}
export function gainRelic(run, id) {
  if (hasRelic(run, id)) return 'Already owned.';
  run.relics.push(id);
  if (id === 'ash_heart') {
    run.maxHp += 10;
    run.hp = Math.min(run.maxHp, run.hp + 10);
    return 'Max HP +10, healed 10.';
  }
  if (id === 'potion_belt') {
    run.potionSlots += 1;
    return 'Potion slots +1.';
  }
  if (id === 'whetstone') {
    const candidates = run.deck.filter((c) => !c.upgraded && cardById[c.id].rarity !== 'curse');
    if (candidates.length) {
      const card = run.rng.pick(candidates);
      card.upgraded = true;
      return `${cardById[card.id].name} upgraded.`;
    }
  }
  return '';
}

// gainPotion: into a free slot, or reported full so the UI can offer a swap.
export function gainPotion(run, id) {
  if (run.potions.length >= run.potionSlots) return false;
  run.potions.push(id);
  return true;
}
export function randomPotion(run) {
  return run.rng.pick(POTIONS).id;
}

// makeReward: what a won fight pays — gold, a choice of 3 cards (or skip),
// sometimes a potion, and a relic from elites.
export function makeReward(run, kind) {
  const goldBase = kind === 'elite' ? run.rng.int(30, 46) : kind === 'boss' ? 0 : run.rng.int(12, 26);
  const gold = Math.round(goldBase * (hasRelic(run, 'coin_purse') ? 1.25 : 1));
  return {
    gold,
    cards: kind === 'boss' ? [] : rollCardReward(run.rng, { elite: kind === 'elite' }),
    potion: kind !== 'boss' && run.rng.chance(0.35) ? randomPotion(run) : null,
    relic: kind === 'elite' ? randomRelic(run) : null,
  };
}

// makeShop: stock and prices for one shop room. The Merchant's Seal takes
// 20% off everything, card removal included.
export function makeShop(run) {
  const discount = hasRelic(run, 'merchant_seal') ? 0.8 : 1;
  const price = (base) => Math.round(base * discount);
  const cards = [];
  const seen = new Set();
  while (cards.length < 5) {
    const [card] = rollCardReward(run.rng, { elite: run.rng.chance(0.4) });
    if (seen.has(card.id)) continue;
    seen.add(card.id);
    const base = card.rarity === 'rare' ? 150 : card.rarity === 'uncommon' ? 78 : 48;
    cards.push({ card, price: price(base + run.rng.int(-6, 10)), sold: false });
  }
  const relics = [];
  const unowned = RELICS.filter((r) => !run.relics.includes(r.id));
  for (const relic of run.rng.sample(unowned, Math.min(2, unowned.length))) {
    relics.push({ relic, price: price(run.rng.int(145, 195)), sold: false });
  }
  const potions = run.rng.sample(POTIONS, 2).map((potion) => ({ potion, price: price(50), sold: false }));
  return { cards, relics, potions, removalPrice: price(run.removalCost) };
}

// restHeal: a rest site heals 30% of max HP.
export function restHeal(run) {
  return Math.floor(run.maxHp * 0.3);
}

// ---- Mystery events ---------------------------------------------------------
// Each choice carries run-level effect ops; applyEventChoice interprets them
// and returns narration plus any pending UI action (card picker, a fight).
export const EVENTS = [
  {
    id: 'flooded_shrine', title: 'The Flooded Shrine', art: 'shrine',
    text: 'A shrine to the First Bell stands knee-deep in black water. Coins glint below the surface, and something older than coins glints back.',
    choices: [
      { label: 'Pray', detail: 'Heal 18 HP.', fx: [{ heal: 18 }], result: 'The water warms. Old wounds close like slow bells.' },
      { label: 'Dive for the coins', detail: 'Gain 85 gold. Take a Soot curse.', fx: [{ gold: 85 }, { curse: 'soot' }], result: 'You surface rich, coughing ash. It stays in your lungs — and your deck.' },
      { label: 'Leave', detail: 'Nothing happens.', fx: [], result: 'Some waters are best left unstirred.' },
    ],
  },
  {
    id: 'rope_merchant', title: 'The Rope Merchant', art: 'merchant',
    text: 'A merchant with too many arms offers to re-knot your fate. "One card, sharpened or severed. First taste is free, warden."',
    choices: [
      { label: 'Sharpen a card', detail: 'Upgrade a card of your choice.', fx: [{ upgrade: 1 }], result: 'Many hands make light work of the whetstone.' },
      { label: 'Sever a card', detail: 'Remove a card of your choice.', fx: [{ remove: 1 }], result: 'Snip. The rope falls away, and so does the memory.' },
      { label: 'Buy a potion', detail: 'Lose 40 gold, gain a random potion.', fx: [{ gold: -40 }, { potion: 1 }], result: 'It bubbles the colour of dusk. Probably fine.' },
    ],
  },
  {
    id: 'sleeping_verger', title: 'The Sleeping Verger', art: 'verger',
    text: 'A verger sleeps against a chest, keys in hand, snoring in perfect four-four time. The chest is certainly trapped. Or certainly not.',
    choices: [
      { label: 'Pick the lock', detail: 'Gain a relic. 50% chance to lose 12 HP.', fx: [{ relic: 1 }, { gambleHp: 12 }], result: 'The lock clicks. So does something else.' },
      { label: 'Wake him politely', detail: 'Heal 10 HP and gain 30 gold.', fx: [{ heal: 10 }, { gold: 30 }], result: 'He thanks you for the company and shares his supper.' },
      { label: 'Sneak past', detail: 'Nothing happens.', fx: [], result: 'His snoring follows you up the stairs.' },
    ],
  },
  {
    id: 'bell_foundry', title: 'The Bell Foundry', art: 'foundry',
    text: 'A cold foundry, moulds shaped like bells of every size. One mould is warden-shaped. The furnace, impossibly, is lit.',
    choices: [
      { label: 'Cast yourself anew', detail: 'Lose 8 HP. Raise max HP by 8.', fx: [{ loseHp: 8 }, { maxHp: 8 }], result: 'Bronze remembers you now. It will not let you fall so easily.' },
      { label: 'Cast a card', detail: 'Gain a random rare card.', fx: [{ rareCard: 1 }], result: 'The bell that comes out rings a note no one taught it.' },
      { label: 'Leave', detail: 'Nothing happens.', fx: [], result: 'The furnace sighs as you go.' },
    ],
  },
  {
    id: 'drowned_library', title: 'The Drowned Library', art: 'library',
    text: 'Books float in slow orbits, pages turning themselves. One opens to a chapter with your name in the margin.',
    choices: [
      { label: 'Read your chapter', detail: 'Upgrade 2 random cards. Take a Cracked Toll curse.', fx: [{ upgradeRandom: 2 }, { curse: 'cracked_toll' }], result: 'You learn much. The last page learns you back.' },
      { label: 'Read the marginalia', detail: 'Gain a random card.', fx: [{ card: 1 }], result: 'Someone annotated the tower itself. Useful.' },
      { label: 'Close the book', detail: 'Heal 6 HP.', fx: [{ heal: 6 }], result: 'Rest, of a kind.' },
    ],
  },
  {
    id: 'ashen_duelist', title: 'The Ashen Duelist', art: 'duelist',
    text: '"One duel, warden. Win, and my hoard is yours. Lose, and the tower keeps another statue." She is already drawing.',
    choices: [
      { label: 'Accept the duel', detail: 'Fight an elite for a relic and gold.', fx: [{ fight: 'elite' }], result: 'Steel sings.' },
      { label: 'Offer 50 gold', detail: 'Lose 50 gold. She teaches you a technique: upgrade a card.', fx: [{ gold: -50 }, { upgrade: 1 }], result: '"Watch the wrist, not the blade."' },
      { label: 'Decline', detail: 'Nothing happens.', fx: [], result: '"Coward," she says, almost fondly.' },
    ],
  },
  {
    id: 'wishing_well', title: 'The Wishing Well', art: 'well',
    text: 'A well at the tower\'s heart, its rope descending past sight. A sign reads: THROW GOLD. RECEIVE. NO REFUNDS.',
    choices: [
      { label: 'Throw 60 gold', detail: 'Lose 60 gold. Gain a relic.', fx: [{ gold: -60 }, { relic: 1 }], result: 'Something rises on the rope, dripping and wonderful.' },
      { label: 'Throw a card', detail: 'Remove a card, gain 45 gold.', fx: [{ removeForGold: 45 }], result: 'The well accepts the memory and pays in coin.' },
      { label: 'Shout into it', detail: 'Heal 4 HP. It echoes nicely.', fx: [{ heal: 4 }], result: 'Your voice comes back braver.' },
    ],
  },
  {
    id: 'tide_altar', title: 'The Tide Altar', art: 'altar',
    text: 'An altar crusted with salt. The tide here rises through the floorboards, patient as debt. An offering bowl waits.',
    choices: [
      { label: 'Offer blood', detail: 'Lose 10 HP. Gain 2 random potions.', fx: [{ loseHp: 10 }, { potion: 2 }], result: 'The tide takes, and gives, and takes the difference.' },
      { label: 'Offer a prayer', detail: 'Remove a curse if you have one; otherwise heal 12.', fx: [{ cleanse: 1 }], result: 'Salt water, then clear water.' },
      { label: 'Leave', detail: 'Nothing happens.', fx: [], result: 'The bowl stays empty. This time.' },
    ],
  },
];

// applyEventChoice: run one event choice. Returns {messages, pending} where
// pending asks the UI for a card picker ('upgrade' | 'remove' |
// 'removeForGold') or a fight ('fight-elite').
export function applyEventChoice(run, choice) {
  const messages = [choice.result];
  let pending = null;
  for (const op of choice.fx) {
    if (op.heal) { run.hp = Math.min(run.maxHp, run.hp + op.heal); messages.push(`Healed ${op.heal} HP.`); }
    else if (op.loseHp) { run.hp = Math.max(1, run.hp - op.loseHp); messages.push(`Lost ${op.loseHp} HP.`); }
    else if (op.maxHp) { run.maxHp += op.maxHp; run.hp += op.maxHp; messages.push(`Max HP +${op.maxHp}.`); }
    else if (op.gold) {
      run.gold = Math.max(0, run.gold + op.gold);
      if (op.gold > 0) run.stats.goldEarned += op.gold;
      messages.push(op.gold > 0 ? `Gained ${op.gold} gold.` : `Paid ${-op.gold} gold.`);
    } else if (op.curse) { run.deck.push(makeCard(op.curse)); messages.push(`Added ${cardById[op.curse].name} to your deck.`); }
    else if (op.relic) {
      const relic = randomRelic(run);
      if (relic) { messages.push(`Gained relic: ${relic.name}. ${gainRelic(run, relic.id)}`); }
      else { run.gold += 60; messages.push('No relics remain; gained 60 gold instead.'); }
    } else if (op.potion) {
      for (let i = 0; i < op.potion; i++) {
        const id = randomPotion(run);
        messages.push(gainPotion(run, id) ? 'Gained a potion.' : 'Potion slots full — potion left behind.');
      }
    } else if (op.card || op.rareCard) {
      const pool = rewardPool().filter((c) => !op.rareCard || c.rarity === 'rare');
      const card = run.rng.pick(pool);
      run.deck.push(makeCard(card.id));
      messages.push(`Added ${card.name} to your deck.`);
    } else if (op.upgradeRandom) {
      for (let i = 0; i < op.upgradeRandom; i++) {
        const candidates = run.deck.filter((c) => !c.upgraded && cardById[c.id].rarity !== 'curse');
        if (!candidates.length) break;
        const card = run.rng.pick(candidates);
        card.upgraded = true;
        messages.push(`Upgraded ${cardById[card.id].name}.`);
      }
    } else if (op.gambleHp) {
      if (run.rng.chance(0.5)) { run.hp = Math.max(1, run.hp - op.gambleHp); messages.push(`A trap! Lost ${op.gambleHp} HP.`); }
    } else if (op.cleanse) {
      const at = run.deck.findIndex((c) => cardById[c.id].rarity === 'curse');
      if (at >= 0) { const [gone] = run.deck.splice(at, 1); messages.push(`Removed ${cardById[gone.id].name} from your deck.`); }
      else { run.hp = Math.min(run.maxHp, run.hp + 12); messages.push('Healed 12 HP.'); }
    } else if (op.upgrade) pending = 'upgrade';
    else if (op.remove) pending = 'remove';
    else if (op.removeForGold) pending = 'removeForGold';
    else if (op.fight) pending = 'fight-elite';
  }
  return { messages, pending };
}

// runScore: the number on the victory/defeat summary.
export function runScore(run) {
  const s = run.stats;
  return Math.round(
    run.floor * 100 + s.kills * 25 + s.elites * 150 + run.gold +
    run.deck.length * 10 + run.relics.length * 40 + (run.over === 'victory' ? 1000 : 0),
  );
}
