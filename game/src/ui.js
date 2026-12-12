// DOM rendering for Ashes of the Ninth Bell: cards with rarity frames,
// fighters with intent badges and status chips, the branching map, the HUD,
// overlays (deck viewer, help, card picker), floating combat numbers and
// every screen. main.js owns the state machine and passes handlers in;
// this file only draws what it is given.

import { cardById, cardCost, cardText, STATUS_INFO, relicById, potionById } from './cards.js';
import { intentSummary } from './combat.js';
import { ROOM_INFO, nodeKey, reachableFrom } from './map.js';
import { enemySvg, cardArtSvg } from './art.js';

// el: tiny element builder — el('div', 'class-name', 'text').
export function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// cardElement: a full card face — cost orb, name, art window, type, rules.
export function cardElement(card, { big = false, keyHint = null, affordable = true } = {}) {
  const def = cardById[card.id];
  const node = el('div', `card rarity-${def.rarity} type-${def.type}${big ? ' big' : ''}${affordable ? '' : ' unaffordable'}`);
  node.dataset.uid = card.uid;
  const banner = el('div', 'card-banner');
  const cost = cardCost(def, card.upgraded);
  banner.append(el('div', `card-cost${cost < 0 ? ' unplayable-cost' : ''}`, cost < 0 ? '✕' : String(cost)));
  const name = el('div', 'card-name');
  name.textContent = def.name;
  if (card.upgraded) name.append(el('span', 'upgraded-mark', ' +'));
  banner.append(name);
  node.append(banner);
  const art = el('div');
  art.innerHTML = cardArtSvg(def.art, def.rarity);
  node.append(art.firstChild);
  node.append(el('div', 'card-type', `${def.rarity === 'starter' ? '' : `${def.rarity} `}${def.type}`));
  node.append(el('div', 'card-text', cardText(def, card.upgraded)));
  if (keyHint !== null) node.append(el('div', 'card-key', keyHint));
  return node;
}

// statusChips: icon + stacks for every status on a fighter, with tooltips.
export function statusChips(statuses) {
  const row = el('div', 'status-row');
  const bad = new Set(['vulnerable', 'weak', 'poison', 'burn', 'frail']);
  for (const [status, n] of Object.entries(statuses)) {
    if (!n) continue;
    const info = STATUS_INFO[status];
    if (!info) continue;
    const chip = el('span', `status-chip ${bad.has(status) ? 'bad' : 'good'}`, `${info.icon} ${n}`);
    chip.title = `${info.name} ${n} — ${info.text}`;
    row.append(chip);
  }
  return row;
}

// fighterElement: portrait, intent badge (enemies), block shield, HP bar,
// nameplate and statuses. `who` is 'hero' or the enemy index.
export function fighterElement(fighter, { who, hero = null, targetable = false } = {}) {
  const isHero = who === 'hero';
  const node = el('div', `fighter${isHero ? ' hero' : ''}${fighter.boss ? ' boss' : ''}${targetable ? ' targetable' : ''}${fighter.dead ? ' dead' : ''}${fighter.fled ? ' fled' : ''}`);
  node.dataset.who = who;
  const portrait = el('div', 'portrait');
  portrait.innerHTML = enemySvg(isHero ? 'hero' : fighter.art);
  if (!isHero && !fighter.dead && !fighter.fled) {
    const intent = intentSummary(fighter);
    const move = fighter.intent ?? {};
    const cls = move.charge ? 'charge' : move.dmg !== undefined ? '' : move.block ? 'defend' : 'buff';
    const badge = el('div', `intent-badge ${cls}`, `${intent.icon} ${intent.label}`);
    badge.title = intent.title;
    portrait.append(badge);
  }
  if (fighter.block > 0) portrait.append(el('div', 'block-badge', String(fighter.block)));
  node.append(portrait);
  const plate = el('div', 'nameplate');
  const fname = el('div', `fname${fighter.elite ? ' elite-name' : ''}${fighter.boss ? ' boss-name' : ''}`,
    isHero ? 'The Bellwarden' : fighter.name);
  plate.append(fname);
  const bar = el('div', `hpbar${isHero ? ' hero-hp' : ''}`);
  const fill = el('div', 'fill');
  fill.style.width = `${Math.max(0, (fighter.hp / fighter.maxHp) * 100)}%`;
  bar.append(fill, el('div', 'hptext', `${fighter.hp} / ${fighter.maxHp}`));
  plate.append(bar);
  plate.append(statusChips(fighter.statuses));
  node.append(plate);
  return node;
}

// renderHud: health, gold, floor, seed, relics, potions, deck count.
export function renderHud(run, { muted = false, armedPotion = -1 } = {}) {
  const hp = document.getElementById('hud-hp');
  hp.textContent = `❤ ${run.hp} / ${run.maxHp}`;
  hp.classList.toggle('hp-low', run.hp <= run.maxHp * 0.3);
  document.getElementById('hud-gold').textContent = `🪙 ${run.gold}`;
  document.getElementById('hud-floor').textContent = run.node
    ? `🗼 Floor ${run.node.floor + 1} / 15`
    : '🗼 The Gatehouse';
  document.getElementById('hud-seed').textContent = `seed ${run.seed}`;
  document.getElementById('hud-deck-count').textContent = run.deck.length;
  document.getElementById('hud-mute').textContent = muted ? '🔇' : '🔊';
  const relics = document.getElementById('hud-relics');
  relics.replaceChildren(...run.relics.map((id) => {
    const chip = el('div', 'relic-chip', relicById[id].icon);
    chip.title = `${relicById[id].name} — ${relicById[id].text}`;
    return chip;
  }));
  const potions = document.getElementById('hud-potions');
  const slots = [];
  for (let i = 0; i < run.potionSlots; i++) {
    const id = run.potions[i];
    const slot = el('button', `potion-slot ${id ? 'filled' : 'empty'}${armedPotion === i ? ' armed' : ''}`,
      id ? potionById[id].icon : '·');
    slot.dataset.potionIndex = i;
    slot.title = id ? `${potionById[id].name} — ${potionById[id].text}` : 'Empty potion slot';
    slots.push(slot);
  }
  potions.replaceChildren(...slots);
}

// mapElement: the branching tower — SVG edges under room nodes, reachable
// rooms pulsing, the travelled path lit, the boss bell at the summit.
export function mapElement(run, onPick) {
  const wrap = el('div', 'map-wrap');
  const W = 880;
  const H = 622;
  const x = (col) => 110 + col * ((W - 220) / 4);
  const y = (floor) => H - 38 - floor * ((H - 82) / 14);
  const reachable = new Set(reachableFrom(run.map, run.node).map(nodeKey));
  const visited = new Set(run.visited);
  let lines = '';
  for (const floorNodes of run.map) {
    for (const node of floorNodes) {
      for (const col of node.next) {
        const up = run.map[node.floor + 1].find((n) => n.col === col);
        const isPath = visited.has(nodeKey(node)) && visited.has(nodeKey(up));
        const isOpen = run.node && nodeKey(node) === nodeKey(run.node) && reachable.has(nodeKey(up));
        const stroke = isPath ? '#f4d35e' : isOpen ? '#c9973f' : '#57493a';
        const width = isPath || isOpen ? 3.5 : 2;
        const opacity = isPath || isOpen ? 0.95 : 0.45;
        lines += `<line x1="${x(node.col)}" y1="${y(node.floor)}" x2="${x(up.col)}" y2="${y(up.floor)}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}" stroke-dasharray="${isOpen ? '7 5' : 'none'}"/>`;
      }
    }
  }
  const svg = el('div');
  svg.innerHTML = `<svg class="map-edges" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${lines}</svg>`;
  wrap.append(svg.firstChild);
  for (const floorNodes of run.map) {
    for (const node of floorNodes) {
      const info = ROOM_INFO[node.type];
      const isReachable = reachable.has(nodeKey(node));
      const isCurrent = run.node && nodeKey(node) === nodeKey(run.node);
      const btn = el('button',
        `map-node${isReachable ? ' reachable' : ''}${visited.has(nodeKey(node)) ? ' visited' : ''}${isCurrent ? ' current' : ''}${node.type === 'boss' ? ' boss-node' : ''}${node.type === 'elite' ? ' elite-node' : ''}`,
        info.icon);
      btn.style.left = `${x(node.col)}px`;
      btn.style.top = `${y(node.floor)}px`;
      btn.title = `${info.name} (floor ${node.floor + 1}) — ${info.text}`;
      if (isReachable || node.type === 'boss') {
        btn.append(el('span', 'node-label', node.type === 'boss' ? 'THE NINTH BELL' : info.name));
      }
      if (isReachable) btn.addEventListener('click', () => onPick(node));
      wrap.append(btn);
    }
  }
  return wrap;
}

// ---- Overlay, toast, banner, floaters ---------------------------------------
export function showOverlay(title, bodyNode) {
  document.getElementById('overlay-title').textContent = title;
  document.getElementById('overlay-body').replaceChildren(bodyNode);
  document.getElementById('overlay').classList.remove('hidden');
}
export function hideOverlay() {
  document.getElementById('overlay').classList.add('hidden');
}
export function overlayOpen() {
  return !document.getElementById('overlay').classList.contains('hidden');
}

let toastTimer = null;
export function toast(message, ms = 2600) {
  const node = document.getElementById('toast');
  node.textContent = message;
  node.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.add('hidden'), ms);
}

// turnBanner: the big centre-screen announcement ("Your Turn", "VICTORY").
export function turnBanner(stage, text) {
  stage.querySelector('.turn-banner')?.remove();
  const banner = el('div', 'turn-banner', text);
  stage.append(banner);
  setTimeout(() => banner.remove(), 1200);
}

// spawnFloater: a rising combat number over an element's centre.
export function spawnFloater(targetEl, text, className = '') {
  if (!targetEl) return;
  const rect = targetEl.getBoundingClientRect();
  const node = el('div', `floater ${className}`, text);
  node.style.left = `${rect.left + rect.width / 2 + (Math.random() * 36 - 18)}px`;
  node.style.top = `${rect.top + rect.height * 0.32}px`;
  document.getElementById('floaters').append(node);
  setTimeout(() => node.remove(), 1100);
}

// deckGrid: every card in a pile, sorted by type then name, for viewers and
// pickers. onPick (optional) makes cards clickable.
export function deckGrid(cards, onPick = null) {
  const grid = el('div', 'deck-grid');
  const typeOrder = { attack: 0, skill: 1, power: 2, curse: 3 };
  const sorted = [...cards].sort((a, b) =>
    typeOrder[cardById[a.id].type] - typeOrder[cardById[b.id].type] ||
    cardById[a.id].name.localeCompare(cardById[b.id].name));
  for (const card of sorted) {
    const node = cardElement(card);
    if (onPick) {
      node.classList.add('pickable');
      node.addEventListener('click', () => onPick(card));
    }
    grid.append(node);
  }
  if (!sorted.length) grid.append(el('p', 'dim', 'Empty.'));
  return grid;
}

// helpBody: how to play — controls, keywords, statuses, the shape of a run.
export function helpBody() {
  const wrap = el('div', 'help-cols');
  wrap.innerHTML = `
    <div>
      <h3>The climb</h3>
      <p>You are the Bellwarden. Climb 15 floors of the drowned bell-tower,
      building your deck as you go, and silence <b>THE NINTH BELL</b> at the
      summit. Die, and the run ends — the tower keeps your deck.</p>
      <h3>Combat</h3>
      <p>Each turn you gain <b>3 Energy</b> and draw <b>5 cards</b>. Click a card
      to play it; attack cards then ask for a target — click an enemy.
      <b>Block</b> absorbs damage and fades at the start of your turn.
      The badge above each enemy is its <b>intent</b>: exactly what it will
      do when you end your turn. Plan around it.</p>
      <h3>Statuses</h3>
      <p>💔 <b>Vulnerable</b>: +50% attack damage taken. 🪶 <b>Weak</b>: −25% attack
      damage dealt. ☠ <b>Poison</b>: ticks at the start of the owner's turn.
      🔥 <b>Burn</b>: ticks at the end of your turn, then halves.
      💪 <b>Strength</b> / 🌀 <b>Dexterity</b>: +damage / +Block per card.</p>
    </div>
    <div>
      <h3>Card keywords</h3>
      <p><b>Exhaust</b>: gone for the rest of the fight. <b>Ethereal</b>: exhausts
      if left in hand. <b>Retain</b>: stays in hand between turns.
      <b>Innate</b>: starts in your opening hand. <b>Power</b>: a permanent
      blessing for the fight. Curses clog your deck until removed.</p>
      <h3>Deckbuilding</h3>
      <p>After each fight, choose 1 of 3 cards (or skip — a lean deck is a
      strong deck). Elites and treasure grant <b>relics</b>. Shops sell cards,
      relics, potions and card removal. Rest sites heal or upgrade a card.
      Potions are free actions in combat — click one in the top bar.</p>
      <h3>Keys</h3>
      <p><kbd>1</kbd>–<kbd>9</kbd> select a card, <kbd>←</kbd><kbd>→</kbd> choose a target,
      <kbd>Enter</kbd> play it, <kbd>Esc</kbd> cancel. <kbd>Space</kbd> ends the turn.
      <kbd>D</kbd> deck, <kbd>Tab</kbd> map, <kbd>H</kbd> help, <kbd>M</kbd> mute.</p>
    </div>`;
  return wrap;
}
