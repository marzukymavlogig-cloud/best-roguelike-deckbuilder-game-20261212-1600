// Ashes of the Ninth Bell — game controller.
// Owns the run state machine (title -> map -> room -> map ... -> boss ->
// summary), combat interaction (click a card, click a target; or keys
// 1-9 + arrows + Enter), event animation, and the deterministic ?shot=
// scenes used for the dossier screenshots. Rendering lives in ui.js,
// rules in combat.js / run.js / cards.js / enemies.js / map.js.

import { cardById, makeCard, potionById, relicById, rollCardReward } from './cards.js';
import { encounterFor } from './enemies.js';
import { startCombat, playCard, usePotion, endTurn, canPlay } from './combat.js';
import {
  newRun, makeReward, makeShop, restHeal, EVENTS, applyEventChoice,
  gainRelic, randomRelic, gainPotion, hasRelic, runScore,
} from './run.js';
import { ROOM_INFO, nodeKey } from './map.js';
import { backdropSvg } from './art.js';
import {
  el, cardElement, fighterElement, renderHud, mapElement, showOverlay,
  hideOverlay, overlayOpen, toast, turnBanner, spawnFloater, deckGrid, helpBody,
} from './ui.js';
import { ensureAudio, setMuted, isMuted, sfx, bell } from './audio.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

let run = null;
let screen = 'title';
let combat = null;
let combatKind = 'combat';
let selectedCard = -1; // hand index awaiting a target
let armedPotion = -1; // potion index awaiting a target
let targetCursor = 0; // keyboard target selection
let busy = false; // animating events; input locked
let shop = null;
let usedEvents = new Set();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, shotMode ? 0 : ms));

// ---- Boot -------------------------------------------------------------------
function boot() {
  document.getElementById('backdrop').innerHTML = backdropSvg();
  const embers = document.getElementById('embers');
  for (let i = 0; i < 26; i++) {
    const ember = el('div', 'ember');
    const size = 2 + Math.random() * 4;
    ember.style.width = ember.style.height = `${size}px`;
    ember.style.left = `${Math.random() * 100}%`;
    ember.style.setProperty('--drift', `${Math.random() * 120 - 60}px`);
    ember.style.animationDuration = `${7 + Math.random() * 9}s`;
    ember.style.animationDelay = `${-Math.random() * 12}s`;
    embers.append(ember);
  }
  document.getElementById('hud-deck').addEventListener('click', () => { if (run) viewDeck(); });
  document.getElementById('hud-map').addEventListener('click', () => { if (run && screen !== 'map') viewMap(); });
  document.getElementById('hud-help').addEventListener('click', () => showOverlay('How to Play', helpBody()));
  document.getElementById('hud-mute').addEventListener('click', toggleMute);
  document.getElementById('overlay-close').addEventListener('click', hideOverlay);
  document.getElementById('overlay').addEventListener('click', (e) => {
    if (e.target.id === 'overlay') hideOverlay();
  });
  document.getElementById('hud-potions').addEventListener('click', (e) => {
    const slot = e.target.closest('.potion-slot');
    if (slot) onPotionClick(Number(slot.dataset.potionIndex));
  });
  document.addEventListener('keydown', onKey);
  document.addEventListener('pointerdown', () => ensureAudio(), { once: true });
  if (shotMode) setupShot(shotMode);
  else showTitle();
}

function toggleMute() {
  ensureAudio();
  const muted = setMuted(!isMuted());
  if (run) renderHud(run, { muted, armedPotion });
  toast(muted ? 'Sound off' : 'Sound on', 1200);
}

function refreshHud() {
  if (run) renderHud(run, { muted: isMuted(), armedPotion });
}

// ---- Title ------------------------------------------------------------------
function showTitle() {
  screen = 'title';
  document.getElementById('hud').classList.add('hidden');
  const wrap = el('div', 'screen title-screen');
  wrap.append(el('div', 'title-bell', '🔔'));
  const h1 = el('h1');
  h1.innerHTML = 'Ashes of the <span class="ninth">Ninth Bell</span>';
  wrap.append(h1);
  wrap.append(el('p', 'title-sub',
    'A roguelike deckbuilder. Climb 15 floors of the drowned bell-tower, forge a deck of strikes, guards and tolling bells, read every enemy intent — and silence the Ninth Bell.'));
  const actions = el('div', 'title-actions');
  const begin = el('button', 'big-btn', '🔔 Begin the Climb');
  const seedBox = el('label', 'seed-box', 'Seed ');
  const seedInput = document.createElement('input');
  seedInput.value = params.get('seed') ?? String(Math.floor(100000 + Math.random() * 900000));
  seedInput.setAttribute('aria-label', 'Run seed');
  seedBox.append(seedInput);
  const help = el('button', 'ghost-btn', 'How to Play');
  help.addEventListener('click', () => showOverlay('How to Play', helpBody()));
  begin.addEventListener('click', () => { ensureAudio(); bell(392, 0.18, 2); startRun(seedInput.value.trim() || 'ninth-bell'); });
  actions.append(begin, seedBox, help);
  wrap.append(actions);
  const features = el('div', 'title-features');
  for (const [title, text] of [
    ['🃏 45 cards', 'Attacks, skills and powers with Exhaust, Ethereal, Retain and Innate — plus curses the tower slips in.'],
    ['💀 Readable fights', 'Every enemy telegraphs its intent. 12 foes, 3 elites, and a three-phase boss.'],
    ['🗺 One tower, many routes', 'Branching map of fights, shops, rest sites, treasure and mystery events. Every seed a new climb.'],
  ]) {
    const feat = el('div', 'feat');
    feat.append(el('b', '', title), document.createTextNode(text));
    features.append(feat);
  }
  wrap.append(features);
  stage.replaceChildren(wrap);
}

function startRun(seed) {
  run = newRun(seed);
  usedEvents = new Set();
  combat = null;
  document.getElementById('hud').classList.remove('hidden');
  refreshHud();
  showMap('The flooded gatehouse. Choose your first room — every road ends at the belfry.');
}

// ---- Map --------------------------------------------------------------------
function showMap(message = '') {
  screen = 'map';
  combat = null;
  selectedCard = -1;
  armedPotion = -1;
  refreshHud();
  const wrap = el('div', 'screen map-screen');
  wrap.append(el('h2', 'map-title', run.node ? `Floor ${run.node.floor + 1} cleared — choose the next room` : 'The Drowned Bell-Tower'));
  wrap.append(el('p', 'map-sub', message || 'Pulsing rooms are within reach. Elites guard relics; the bell at the summit ends the run.'));
  wrap.append(mapElement(run, enterNode));
  const legend = el('div', 'map-legend');
  for (const info of Object.values(ROOM_INFO)) legend.append(el('span', '', `${info.icon} ${info.name}`));
  wrap.append(legend);
  stage.replaceChildren(wrap);
}

function enterNode(node) {
  ensureAudio();
  sfx.mapStep();
  run.node = node;
  run.floor = node.floor;
  run.visited.push(nodeKey(node));
  run.stats.rooms++;
  refreshHud();
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    startFight(node.type);
  } else if (node.type === 'shop') showShop();
  else if (node.type === 'rest') showRest();
  else if (node.type === 'treasure') showTreasure();
  else showEvent();
}

// ---- Combat -----------------------------------------------------------------
function startFight(kind, enemyIds = null) {
  combatKind = kind;
  const ids = enemyIds ?? encounterFor(run.rng, run.node.floor + 1, kind);
  ({ combat } = startCombat(run, ids, kind));
  screen = 'combat';
  selectedCard = -1;
  armedPotion = -1;
  if (kind === 'boss') { sfx.bossToll(); }
  renderCombat();
  turnBanner(stage, kind === 'boss' ? '🔔 THE NINTH BELL' : kind === 'elite' ? '💀 Elite!' : '⚔ Fight!');
}

function roomTitle() {
  if (combatKind === 'boss') return 'The Belfry — final floor';
  if (combatKind === 'elite') return 'Elite encounter';
  return 'Combat';
}

function renderCombat() {
  refreshHud();
  const wrap = el('div', 'screen combat-screen');
  const top = el('div', 'combat-top');
  const title = el('div', 'room-title');
  title.innerHTML = `${roomTitle()} <span class="floor-tag">· floor ${run.node.floor + 1} · turn ${combat.turn}</span>`;
  const log = el('div', 'combat-log');
  log.innerHTML = combat.log.slice(-5).map((line) => `<div>${line}</div>`).join('');
  top.append(title, log);
  wrap.append(top);

  const field = el('div', 'battlefield');
  const heroSide = el('div', 'hero-side');
  heroSide.append(fighterElement(combat.hero, { who: 'hero' }));
  const enemiesSide = el('div', 'enemies-side');
  const aiming = selectedCard >= 0 || armedPotion >= 0;
  combat.enemies.forEach((enemy, i) => {
    const node = fighterElement(enemy, { who: i, targetable: aiming && !enemy.dead && !enemy.fled });
    node.addEventListener('click', () => onEnemyClick(i));
    enemiesSide.append(node);
  });
  field.append(heroSide, enemiesSide);
  wrap.append(field);

  if (aiming) {
    const what = selectedCard >= 0
      ? cardById[combat.hand[selectedCard].id].name
      : potionById[run.potions[armedPotion]].name;
    wrap.append(el('div', 'target-hint', `🎯 Choose a target for ${what} — click an enemy, or ← → + Enter (Esc cancels)`));
  }

  const zone = el('div', 'hand-zone');
  const orb = el('div', 'energy-orb');
  orb.innerHTML = `<div><div class="energy-num">${combat.energy}</div><div class="energy-label">Energy</div></div>`;
  orb.title = `Energy ${combat.energy} — cards cost Energy to play. Refills each turn.`;
  zone.append(orb);
  zone.append(pileElement('🂠', combat.drawPile.length, 'Draw', () =>
    showOverlay(`Draw Pile (${combat.drawPile.length}) — shuffled order hidden`, deckGrid(combat.drawPile))));

  const hand = el('div', 'hand');
  const mid = (combat.hand.length - 1) / 2;
  combat.hand.forEach((card, i) => {
    const node = cardElement(card, {
      keyHint: i < 9 ? String(i + 1) : null,
      affordable: canPlay(combat, card),
    });
    node.style.transform = `rotate(${(i - mid) * 3.6}deg) translateY(${Math.abs(i - mid) * 7}px)`;
    node.style.zIndex = i + 1;
    const overlap = combat.hand.length > 7 ? -36 : combat.hand.length > 5 ? -20 : -12;
    node.style.margin = `0 ${overlap}px`;
    if (i === selectedCard) node.classList.add('selected');
    node.addEventListener('click', () => onCardClick(i));
    hand.append(node);
  });
  if (!combat.hand.length) hand.append(el('p', 'dim', 'Hand empty — end your turn.'));
  zone.append(hand);
  zone.append(pileElement('♻', combat.discardPile.length, 'Discard', () =>
    showOverlay(`Discard Pile (${combat.discardPile.length})`, deckGrid(combat.discardPile))));
  zone.append(pileElement('🔥', combat.exhaustPile.length + combat.powers.length, 'Exhaust', () =>
    showOverlay('Exhausted & Powers in Play', deckGrid([...combat.exhaustPile, ...combat.powers]))));
  const endBtn = el('button', 'end-turn', 'End Turn ⏭');
  endBtn.disabled = busy || !!combat.over;
  endBtn.title = 'End your turn (Space). Enemies act on their intents.';
  endBtn.addEventListener('click', onEndTurn);
  zone.append(endBtn);
  wrap.append(zone);
  stage.replaceChildren(wrap);
}

function pileElement(icon, count, label, onClick) {
  const node = el('button', 'pile');
  node.innerHTML = `<div class="pile-icon">${icon}</div><div class="pile-count">${count}</div><div class="pile-label">${label}</div>`;
  node.title = `${label} pile: ${count} cards. Click to view.`;
  node.addEventListener('click', onClick);
  return node;
}

function fighterNode(who) {
  return stage.querySelector(`.fighter[data-who="${who}"]`);
}

// animateEvents: floaters, shakes, lunges and sounds for a resolved action.
async function animateEvents(events) {
  for (const event of events) {
    if (event.kind === 'dmg') {
      const node = fighterNode(event.who);
      if (event.amount > 0) {
        spawnFloater(node, `-${event.amount}`, event.amount >= 14 ? 'big' : '');
        node?.classList.add('shake');
        setTimeout(() => node?.classList.remove('shake'), 360);
        if (event.who === 'hero') sfx.hurt(); else if (event.amount >= 14) sfx.bigHit(); else sfx.hit();
        if (event.who === 'hero') run.stats.damageTaken += event.amount;
        else run.stats.damageDealt += event.amount;
      } else if (event.blocked > 0) {
        spawnFloater(node, `🛡 ${event.blocked}`, 'blocked');
        sfx.block();
      }
      await sleep(240);
    } else if (event.kind === 'block') {
      spawnFloater(fighterNode(event.who), `🛡 +${event.amount}`, 'blocked');
      sfx.block();
      await sleep(130);
    } else if (event.kind === 'heal' && event.amount > 0) {
      spawnFloater(fighterNode(event.who), `+${event.amount} ❤`, 'heal');
      sfx.heal();
      await sleep(160);
    } else if (event.kind === 'die') {
      run.stats.kills++;
      spawnFloater(fighterNode(event.who), '💀 Silenced', 'info');
      sfx.die();
      await sleep(320);
    } else if (event.kind === 'flee') {
      spawnFloater(fighterNode(event.who), '💨 Escaped!', 'info');
      await sleep(300);
    } else if (event.kind === 'enemyMove') {
      const node = fighterNode(event.who);
      node?.classList.add('lunge');
      setTimeout(() => node?.classList.remove('lunge'), 420);
      await sleep(300);
    } else if (event.kind === 'status') {
      await sleep(60);
    } else if (event.kind === 'steal') {
      spawnFloater(fighterNode('hero'), `🪙 -${event.amount}`, 'gold');
      sfx.coin();
      await sleep(220);
    } else if (event.kind === 'curse') {
      toast(`🌀 A ${event.name} curse shuffles into your discard pile!`);
      sfx.curse();
      await sleep(220);
    } else if (event.kind === 'summon') {
      toast(`👥 ${event.name} joins the fight!`);
      await sleep(260);
    } else if (event.kind === 'relic') {
      spawnFloater(fighterNode('hero'), event.text, 'gold');
      await sleep(140);
    } else if (event.kind === 'enemyPhase') {
      sfx.enemyTurn();
      turnBanner(stage, 'Enemy Turn');
      await sleep(520);
    } else if (event.kind === 'newTurn') {
      sfx.endTurn();
      turnBanner(stage, `Turn ${event.turn}`);
      await sleep(420);
    } else if (event.kind === 'reshuffle') {
      toast('♻ Discard pile shuffled into the draw pile.', 1400);
    }
  }
}

async function resolveAction(events) {
  busy = true;
  renderCombat();
  await animateEvents(events);
  busy = false;
  if (combat.over) {
    await sleep(650);
    finishCombat();
  } else {
    renderCombat();
  }
}

function onCardClick(index) {
  if (busy || screen !== 'combat' || combat.over) return;
  ensureAudio();
  const card = combat.hand[index];
  const def = cardById[card.id];
  if (!canPlay(combat, card)) {
    toast(def.rarity === 'curse' ? `${def.name} is a curse — unplayable.` : `Not enough Energy for ${def.name}.`, 1500);
    return;
  }
  if (def.target === 'enemy') {
    selectedCard = selectedCard === index ? -1 : index;
    armedPotion = -1;
    targetCursor = combat.enemies.findIndex((e) => !e.dead && !e.fled);
    sfx.select();
    renderCombat();
  } else {
    selectedCard = -1;
    playSelected(index, null);
  }
}

function onEnemyClick(index) {
  if (busy || screen !== 'combat' || combat.over) return;
  const enemy = combat.enemies[index];
  if (enemy.dead || enemy.fled) return;
  if (selectedCard >= 0) {
    const cardIndex = selectedCard;
    selectedCard = -1;
    playSelected(cardIndex, index);
  } else if (armedPotion >= 0) {
    const potionIndex = armedPotion;
    armedPotion = -1;
    drinkPotion(potionIndex, index);
  }
}

function playSelected(handIndex, targetIndex) {
  const def = cardById[combat.hand[handIndex].id];
  ensureAudio();
  if (def.type === 'power') sfx.power();
  else sfx.cardPlay();
  fighterNode('hero')?.classList.add('lunge');
  run.stats.cardsPlayed++;
  const events = playCard(combat, handIndex, targetIndex);
  resolveAction(events);
}

function onPotionClick(index) {
  if (!run || busy) return;
  ensureAudio();
  const id = run.potions[index];
  if (!id) return;
  const def = potionById[id];
  if (screen !== 'combat') {
    if (id === 'heal') {
      run.potions.splice(index, 1);
      run.hp = Math.min(run.maxHp, run.hp + 15);
      sfx.potion();
      toast('🍶 Healed 15 HP.');
      refreshHud();
    } else toast('Potions are for combat — save it for a fight.', 1800);
    return;
  }
  if (combat.over) return;
  if (def.target === 'enemy') {
    armedPotion = armedPotion === index ? -1 : index;
    selectedCard = -1;
    sfx.select();
    renderCombat();
  } else {
    drinkPotion(index, null);
  }
}

function drinkPotion(index, targetIndex) {
  const id = run.potions[index];
  run.potions.splice(index, 1);
  sfx.potion();
  const events = usePotion(combat, id, targetIndex);
  resolveAction(events);
}

function onEndTurn() {
  if (busy || screen !== 'combat' || combat.over) return;
  ensureAudio();
  selectedCard = -1;
  armedPotion = -1;
  const events = endTurn(combat);
  resolveAction(events);
}

function finishCombat() {
  run.hp = combat.hero.hp;
  if (combat.goldStolen > 0) {
    run.gold = Math.max(0, run.gold - combat.goldStolen);
    toast(`🪙 The robber escaped with ${combat.goldStolen} gold.`);
  }
  if (combat.over === 'lose') {
    run.over = 'defeat';
    sfx.defeat();
    showSummary();
    return;
  }
  if (hasRelic(run, 'blood_vial')) run.hp = Math.min(run.maxHp, run.hp + 3);
  if (combatKind === 'elite') run.stats.elites++;
  if (combatKind === 'boss') {
    run.over = 'victory';
    sfx.victory();
    showSummary();
    return;
  }
  sfx.reward();
  showReward(combatKind);
}

// ---- Reward -----------------------------------------------------------------
function showReward(kind) {
  screen = 'reward';
  refreshHud();
  const reward = makeReward(run, kind);
  run.gold += reward.gold;
  run.stats.goldEarned += reward.gold;
  const wrap = el('div', 'screen choice-screen');
  wrap.append(el('h2', '', kind === 'elite' ? '💀 Elite Silenced!' : '⚔ Victory!'));
  wrap.append(el('p', 'choice-sub', 'The tower exhales. Take your spoils, and choose a card to grow your deck — or skip it and stay lean.'));
  const loot = el('div', 'loot-row');
  loot.append(el('div', 'loot-chip', `🪙 +${reward.gold} gold`));
  if (reward.relic) {
    const note = gainRelic(run, reward.relic.id);
    loot.append(el('div', 'loot-chip', `${reward.relic.icon} ${reward.relic.name}`));
    if (note) loot.append(el('div', 'loot-chip', note));
  }
  if (reward.potion) {
    const def = potionById[reward.potion];
    if (gainPotion(run, reward.potion)) loot.append(el('div', 'loot-chip', `${def.icon} ${def.name}`));
    else loot.append(el('div', 'loot-chip', `${def.icon} ${def.name} (slots full — left behind)`));
  }
  if (hasRelic(run, 'blood_vial')) loot.append(el('div', 'loot-chip', '🩸 Blood Vial +3 HP'));
  wrap.append(loot);
  const row = el('div', 'card-row');
  for (const def of reward.cards) {
    const node = cardElement(makeCard(def.id), { big: true });
    node.classList.add('pickable');
    node.addEventListener('click', () => {
      run.deck.push(makeCard(def.id));
      sfx.reward();
      toast(`🃏 Added ${def.name} to your deck (${run.deck.length} cards).`);
      showMap();
    });
    row.append(node);
  }
  wrap.append(row);
  const skip = el('button', 'ghost-btn', 'Skip — keep the deck lean');
  skip.addEventListener('click', () => showMap());
  wrap.append(skip);
  stage.replaceChildren(wrap);
  refreshHud();
}

// ---- Shop -------------------------------------------------------------------
function showShop() {
  screen = 'shop';
  shop = makeShop(run);
  renderShop();
}

function renderShop() {
  refreshHud();
  const wrap = el('div', 'screen choice-screen');
  wrap.append(el('h2', '', '🪙 The Undertow Market'));
  wrap.append(el('p', 'choice-sub', `"Cards, relics, potions — and I'll take that curse off your hands, warden." You carry ${run.gold} gold.`));
  const grid = el('div', 'shop-grid');
  const cardRow = el('div', 'shop-row');
  for (const item of shop.cards) {
    const holder = el('div', `shop-item${item.sold ? ' sold' : ''}`);
    const node = cardElement(makeCard(item.card.id));
    if (!item.sold) {
      node.classList.add('pickable');
      node.addEventListener('click', () => buy(item, () => {
        run.deck.push(makeCard(item.card.id));
        toast(`🃏 Bought ${item.card.name}.`);
      }));
    }
    holder.append(node, priceTag(item.price));
    cardRow.append(holder);
  }
  grid.append(cardRow);
  const wareRow = el('div', 'shop-row');
  for (const item of shop.relics) {
    const ware = wareElement(item.relic.icon, item.relic.name, item.relic.text, item.sold, () =>
      buy(item, () => toast(`${item.relic.icon} ${item.relic.name} — ${gainRelic(run, item.relic.id) || item.relic.text}`)));
    ware.append(priceTag(item.price));
    wareRow.append(ware);
  }
  for (const item of shop.potions) {
    const ware = wareElement(item.potion.icon, item.potion.name, item.potion.text, item.sold, () => {
      if (run.potions.length >= run.potionSlots) { toast('Potion slots full.'); return; }
      buy(item, () => { gainPotion(run, item.potion.id); toast(`${item.potion.icon} Bought ${item.potion.name}.`); });
    });
    ware.append(priceTag(item.price));
    wareRow.append(ware);
  }
  const removal = wareElement('✂', 'Card Removal', 'Remove a card from your deck forever. Curses welcome.', false, () => {
    if (run.gold < shop.removalPrice) { toast('Not enough gold.'); return; }
    pickFromDeck('Remove which card?', run.deck, (card) => {
      run.gold -= shop.removalPrice;
      run.deck = run.deck.filter((c) => c.uid !== card.uid);
      run.removalCost += 25;
      shop.removalPrice = Math.round(run.removalCost * (hasRelic(run, 'merchant_seal') ? 0.8 : 1));
      toast(`✂ Removed ${cardById[card.id].name} from your deck.`);
      renderShop();
    });
  });
  removal.append(priceTag(shop.removalPrice));
  wareRow.append(removal);
  grid.append(wareRow);
  wrap.append(grid);
  const leave = el('button', 'big-btn', 'Leave the Market');
  leave.addEventListener('click', () => showMap());
  wrap.append(leave);
  stage.replaceChildren(wrap);
}

function priceTag(price) {
  return el('div', `price-tag${run.gold < price ? ' cant-afford' : ''}`, `🪙 ${price}`);
}
function wareElement(icon, name, text, sold, onClick) {
  const ware = el('button', 'shop-ware');
  if (sold) ware.style.opacity = '0.32';
  ware.innerHTML = `<div class="ware-icon">${icon}</div><div class="ware-name">${name}</div><div class="ware-text">${text}</div>`;
  if (!sold) ware.addEventListener('click', onClick);
  return ware;
}
function buy(item, apply) {
  ensureAudio();
  if (item.sold) return;
  if (run.gold < item.price) { toast('Not enough gold.'); return; }
  run.gold -= item.price;
  item.sold = true;
  sfx.coin();
  apply();
  renderShop();
}

// ---- Rest / treasure / event -------------------------------------------------
function showRest() {
  screen = 'rest';
  refreshHud();
  const wrap = el('div', 'screen choice-screen');
  wrap.append(el('h2', '', '🔥 Rest Site'));
  wrap.append(el('p', 'choice-sub', 'A brazier burns in a dry alcove, the first dry thing in floors. The tower lets you breathe — once.'));
  const row = el('div', 'option-row');
  const heal = optionCard('🛌', 'Rest', `Heal ${restHeal(run)} HP (30% of max). Currently ${run.hp} / ${run.maxHp}.`, () => {
    run.hp = Math.min(run.maxHp, run.hp + restHeal(run));
    sfx.heal();
    toast(`🛌 Rested. HP ${run.hp} / ${run.maxHp}.`);
    showMap();
  });
  const upgradable = run.deck.filter((c) => !c.upgraded && cardById[c.id].rarity !== 'curse');
  const smith = optionCard('🔨', 'Smith', 'Upgrade a card in your deck — stronger numbers, sometimes cheaper.', () => {
    pickFromDeck('Upgrade which card?', upgradable, (card) => {
      card.upgraded = true;
      sfx.power();
      toast(`🔨 Upgraded ${cardById[card.id].name} +.`);
      showMap();
    });
  });
  smith.disabled = !upgradable.length;
  const curses = run.deck.filter((c) => cardById[c.id].rarity === 'curse');
  const meditate = optionCard('🧘', 'Meditate', curses.length
    ? 'Purge a curse from your deck.'
    : 'Raise max HP by 5 and heal 5.', () => {
    if (curses.length) {
      pickFromDeck('Purge which curse?', curses, (card) => {
        run.deck = run.deck.filter((c) => c.uid !== card.uid);
        toast(`🧘 Purged ${cardById[card.id].name}.`);
        showMap();
      });
    } else {
      run.maxHp += 5;
      run.hp += 5;
      toast('🧘 Max HP +5.');
      showMap();
    }
  });
  row.append(heal, smith, meditate);
  wrap.append(row);
  stage.replaceChildren(wrap);
}

function optionCard(icon, name, text, onClick) {
  const node = el('button', 'option-card');
  node.innerHTML = `<div class="opt-icon">${icon}</div><div class="opt-name">${name}</div><div class="opt-text">${text}</div>`;
  node.addEventListener('click', () => { ensureAudio(); onClick(); });
  return node;
}

function showTreasure() {
  screen = 'treasure';
  refreshHud();
  const relic = randomRelic(run);
  const wrap = el('div', 'screen choice-screen');
  wrap.append(el('h2', '', '🧰 Treasure'));
  if (relic) {
    const box = el('div', 'treasure-relic');
    box.append(el('div', 'relic-big', relic.icon));
    box.append(el('h2', '', relic.name));
    box.append(el('p', 'choice-sub', relic.text));
    wrap.append(box);
    const take = el('button', 'big-btn', `Take the ${relic.name}`);
    take.addEventListener('click', () => {
      const note = gainRelic(run, relic.id);
      sfx.reward();
      toast(`${relic.icon} ${relic.name}${note ? ` — ${note}` : ''}`);
      showMap();
    });
    wrap.append(take);
  } else {
    wrap.append(el('p', 'choice-sub', 'The chest holds only gold — every relic in the tower already answers to you.'));
    const take = el('button', 'big-btn', 'Take 90 gold');
    take.addEventListener('click', () => { run.gold += 90; run.stats.goldEarned += 90; sfx.coin(); showMap(); });
    wrap.append(take);
  }
  stage.replaceChildren(wrap);
}

function showEvent() {
  screen = 'event';
  refreshHud();
  const fresh = EVENTS.filter((e) => !usedEvents.has(e.id));
  const event = run.rng.pick(fresh.length ? fresh : EVENTS);
  usedEvents.add(event.id);
  const icons = { shrine: '⛲', merchant: '🪢', verger: '😴', foundry: '🔥', library: '📚', duelist: '🤺', well: '🕳', altar: '🌊' };
  const wrap = el('div', 'screen choice-screen');
  wrap.append(el('div', 'event-art', icons[event.art] ?? '❓'));
  wrap.append(el('h2', '', event.title));
  wrap.append(el('p', 'choice-sub', event.text));
  const choices = el('div', 'event-choices');
  for (const choice of event.choices) {
    const btn = el('button', 'event-choice');
    btn.innerHTML = `<span>${choice.label}</span><span class="choice-detail">${choice.detail}</span>`;
    const goldCost = choice.fx.find((op) => op.gold < 0);
    if (goldCost && run.gold < -goldCost.gold) btn.disabled = true;
    btn.addEventListener('click', () => {
      ensureAudio();
      const { messages, pending } = applyEventChoice(run, choice);
      refreshHud();
      const after = () => {
        if (pending === 'upgrade') {
          const upgradable = run.deck.filter((c) => !c.upgraded && cardById[c.id].rarity !== 'curse');
          if (upgradable.length) pickFromDeck('Upgrade which card?', upgradable, (card) => {
            card.upgraded = true;
            toast(`🔨 Upgraded ${cardById[card.id].name} +.`);
            showMap();
          });
          else showMap();
        } else if (pending === 'remove' || pending === 'removeForGold') {
          pickFromDeck('Remove which card?', run.deck, (card) => {
            run.deck = run.deck.filter((c) => c.uid !== card.uid);
            if (pending === 'removeForGold') { run.gold += 45; run.stats.goldEarned += 45; }
            toast(`✂ Removed ${cardById[card.id].name}.`);
            showMap();
          });
        } else if (pending === 'fight-elite') {
          startFight('elite');
        } else showMap(messages.join(' '));
      };
      if (pending === 'fight-elite') after();
      else {
        const result = el('div', 'screen choice-screen');
        result.append(el('div', 'event-art', icons[event.art] ?? '❓'));
        result.append(el('h2', '', event.title));
        result.append(el('p', 'choice-sub', messages.join(' ')));
        const cont = el('button', 'big-btn', 'Continue');
        cont.addEventListener('click', after);
        result.append(cont);
        stage.replaceChildren(result);
        refreshHud();
      }
    });
    choices.append(btn);
  }
  wrap.append(choices);
  stage.replaceChildren(wrap);
}

// ---- Summary ------------------------------------------------------------------
function showSummary() {
  screen = 'summary';
  refreshHud();
  const victory = run.over === 'victory';
  const wrap = el('div', 'screen summary-screen');
  wrap.append(el('div', 'title-bell', victory ? '🔔' : '💀'));
  wrap.append(el('h2', victory ? 'victory' : 'defeat', victory ? 'THE BELL IS SILENT' : 'THE TOWER KEEPS YOU'));
  wrap.append(el('p', 'choice-sub', victory
    ? 'The Ninth Bell cracks, tolls once — softly, almost kindly — and is still. Dawn comes up through the floodwater. You are the last Bellwarden, and the first to climb down.'
    : `You fell on floor ${run.node.floor + 1}. Somewhere below, the water takes your deck, card by card. The bell tolls on.`));
  const s = run.stats;
  const grid = el('div', 'stats-grid');
  for (const [num, label] of [
    [runScore(run), 'Score'], [`${run.node.floor + 1} / 15`, 'Floor reached'],
    [s.kills, 'Enemies silenced'], [s.elites, 'Elites slain'],
    [s.cardsPlayed, 'Cards played'], [run.deck.length, 'Deck size'],
    [run.relics.length, 'Relics'], [`🪙 ${run.gold}`, 'Gold carried'],
  ]) {
    const box = el('div', 'stat-box');
    box.innerHTML = `<div class="stat-num">${num}</div><div class="stat-label">${label}</div>`;
    grid.append(box);
  }
  wrap.append(grid);
  const deck = el('div', 'final-deck');
  for (const card of run.deck) deck.append(cardElement(card));
  wrap.append(deck);
  const actions = el('div', 'title-actions');
  const again = el('button', 'big-btn', '🔔 Climb Again (new seed)');
  again.addEventListener('click', () => startRun(String(Math.floor(100000 + Math.random() * 900000))));
  const retry = el('button', 'ghost-btn', `Retry seed ${run.seed}`);
  retry.addEventListener('click', () => startRun(run.seed));
  const title = el('button', 'ghost-btn', 'Title');
  title.addEventListener('click', showTitle);
  actions.append(again, retry, title);
  wrap.append(actions);
  stage.replaceChildren(wrap);
}

// ---- Overlays: deck, map, picker ----------------------------------------------
function viewDeck() {
  showOverlay(`Your Deck (${run.deck.length} cards)`, deckGrid(run.deck));
}
function viewMap() {
  const holder = el('div');
  holder.style.display = 'grid';
  holder.style.placeItems = 'center';
  holder.append(mapElement(run, () => {}));
  showOverlay('The Drowned Bell-Tower', holder);
}
function pickFromDeck(title, cards, onPick) {
  showOverlay(title, deckGrid(cards, (card) => {
    hideOverlay();
    onPick(card);
  }));
}

// ---- Keyboard -------------------------------------------------------------------
function onKey(e) {
  if (e.key === 'Escape') {
    if (overlayOpen()) hideOverlay();
    else if (selectedCard >= 0 || armedPotion >= 0) {
      selectedCard = -1;
      armedPotion = -1;
      if (screen === 'combat') renderCombat();
    }
    return;
  }
  if (overlayOpen() || !run) return;
  const key = e.key.toLowerCase();
  if (key === 'm') { toggleMute(); return; }
  if (key === 'h') { showOverlay('How to Play', helpBody()); return; }
  if (key === 'd') { viewDeck(); return; }
  if (key === 'tab') { e.preventDefault(); if (screen !== 'map') viewMap(); return; }
  if (screen !== 'combat' || busy || combat.over) return;
  if (key === ' ' || key === 'e') { e.preventDefault(); onEndTurn(); return; }
  if (/^[1-9]$/.test(key)) {
    const index = Number(key) - 1;
    if (index < combat.hand.length) onCardClick(index);
    return;
  }
  if (key === 'arrowleft' || key === 'arrowright') {
    const living = combat.enemies.map((enemy, i) => i).filter((i) => !combat.enemies[i].dead && !combat.enemies[i].fled);
    if (!living.length) return;
    const at = Math.max(0, living.indexOf(targetCursor));
    targetCursor = living[(at + (key === 'arrowright' ? 1 : -1) + living.length) % living.length];
    stage.querySelectorAll('.fighter').forEach((node) => node.classList.remove('keyboard-focus'));
    fighterNode(targetCursor)?.classList.add('keyboard-focus');
    toast(`🎯 Target: ${combat.enemies[targetCursor].name}`, 900);
    return;
  }
  if (key === 'enter') {
    if (selectedCard >= 0) onEnemyClick(targetCursor);
    else if (armedPotion >= 0) onEnemyClick(targetCursor);
  }
}

// ---- Screenshot scenes ------------------------------------------------------------
// ?shot=combat|map|shop|boss|title|reward|rest|event&seed=… builds a fixed,
// rich mid-run scene so the dossier screenshots are real renders of the game
// at its most readable: hand + energy + intents, the branching map, the
// shop, and the boss in phase two.
function midRunState() {
  run = newRun(params.get('seed') ?? 'ninth-bell-7');
  usedEvents = new Set();
  run.maxHp = 82;
  run.hp = 57;
  run.gold = 214;
  run.relics = ['ember_locket', 'thorn_ring', 'blood_vial', 'guardian_bell'];
  run.potions = ['fire', 'energy', 'heal'];
  for (const id of ['ashen_cleave', 'twin_peal', 'venom_bell', 'resonance', 'storm_of_bells', 'mirror_guard', 'shatter', 'second_wind']) {
    run.deck.push(makeCard(id));
  }
  run.deck.find((c) => c.id === 'strike').upgraded = true;
  run.deck.find((c) => c.id === 'guard').upgraded = true;
  document.getElementById('hud').classList.remove('hidden');
}

function setupShot(name) {
  if (name === 'title') { showTitle(); return; }
  midRunState();
  if (name === 'map') {
    // Walk a plausible path to floor 9 so visited/current/reachable all show.
    let node = run.map[0][1] ?? run.map[0][0];
    run.visited.push(nodeKey(node));
    while (node.floor < 8) {
      const nextCol = node.next[Math.floor(node.next.length / 2)];
      node = run.map[node.floor + 1].find((n) => n.col === nextCol);
      run.visited.push(nodeKey(node));
    }
    run.node = node;
    run.floor = node.floor;
    showMap('Floor 9 cleared. Pulsing rooms are within reach — the Ninth Bell waits at the summit.');
    return;
  }
  run.node = run.map[8][0];
  run.floor = 8;
  run.visited = run.map.slice(0, 9).map((floor) => nodeKey(floor[0]));
  if (name === 'shop') { showShop(); return; }
  if (name === 'rest') { showRest(); return; }
  if (name === 'event') { showEvent(); return; }
  if (name === 'reward') { showReward('elite'); return; }
  if (name === 'boss') {
    run.node = run.map[14][0];
    run.floor = 14;
    combatKind = 'boss';
    ({ combat } = startCombat(run, ['the_ninth_bell', 'rope_wraith'], 'boss'));
    screen = 'combat';
    const boss = combat.enemies[0];
    boss.hp = 96; // phase two: cracked bronze, wraiths called
    boss.statuses = { vulnerable: 1, poison: 4, strength: 2 };
    boss.intent = { name: 'Crack the Bronze', dmg: 8, hits: 2 };
    combat.enemies[1].hp = 13;
    combat.enemies[1].intent = { name: 'Strangle', dmg: 4, hits: 2 };
    combat.hero.hp = 49;
    combat.hero.block = 11;
    combat.hero.statuses = { strength: 2, dexterity: 1, thorns: 2 };
    combat.energy = 3;
    combat.turn = 6;
    combat.hand = ['ninth_toll', 'storm_of_bells', 'aegis_of_dawn', 'twin_peal', 'emberjab', 'guard']
      .map((id, i) => makeCard(id, i === 3));
    combat.drawPile = run.deck.slice(0, 7);
    combat.discardPile = run.deck.slice(7, 13);
    combat.log = ['Turn 6', 'THE NINTH BELL: Call the Wraiths', 'Rope Wraith joins the fight.'];
    selectedCard = 3; // Twin Peal aimed at the boss
    renderCombat();
    return;
  }
  // Default: mid-combat cover shot — three enemies with intents, a full
  // hand, energy orb, piles, statuses, relics and potions all visible.
  combatKind = 'combat';
  ({ combat } = startCombat(run, ['cinder_knight', 'lantern_moth', 'rope_wraith'], 'combat'));
  screen = 'combat';
  const [knight, moth, wraith] = combat.enemies;
  knight.hp = 27;
  knight.block = 6;
  knight.statuses = { vulnerable: 2, strength: 1 };
  knight.intent = { name: 'Slash', dmg: 11 };
  moth.hp = 11;
  moth.statuses = { burn: 3 };
  moth.intent = { name: 'Dazzle', apply: { status: 'vulnerable', n: 1 }, block: 5 };
  wraith.hp = 18;
  wraith.statuses = { poison: 3 };
  wraith.intent = { name: 'Strangle', dmg: 4, hits: 2 };
  combat.hero.hp = 57;
  combat.hero.block = 9;
  combat.hero.statuses = { strength: 1, thorns: 2 };
  combat.energy = 2;
  combat.turn = 3;
  combat.hand = ['storm_of_bells', 'twin_peal', 'mirror_guard', 'emberjab', 'shatter', 'guard']
    .map((id, i) => makeCard(id, i === 5));
  combat.drawPile = run.deck.slice(0, 6);
  combat.discardPile = run.deck.slice(6, 12);
  combat.exhaustPile = [makeCard('kindle')];
  combat.log = ['Turn 3', 'Cinder Knight: Guard Stance', 'Lantern Moth: Singe'];
  selectedCard = 1; // Twin Peal aimed — enemies glow
  renderCombat();
}

boot();
