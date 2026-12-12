// The branching tower map: 15 floors of rooms, from the flooded gatehouse
// to the belfry where the Ninth Bell waits. Each floor holds 2-4 rooms in
// columns; edges link a room to the nearest rooms on the floor above, so
// every run is a route-planning choice — hunt elites for relics, detour to
// shops and rest sites, or climb fast and lean. The boss caps the map and
// ends the run, win or lose.

export const FLOORS = 15; // floors 0..14; floor 14 is the boss
export const COLUMNS = 5;

export const ROOM_INFO = {
  combat: { icon: '⚔', name: 'Combat', text: 'Fight for gold and a card reward.' },
  elite: { icon: '💀', name: 'Elite', text: 'A brutal fight. Win a relic.' },
  event: { icon: '❓', name: 'Mystery', text: 'Something stirs in the dark…' },
  rest: { icon: '🔥', name: 'Rest Site', text: 'Heal, upgrade a card, or meditate.' },
  shop: { icon: '🪙', name: 'Shop', text: 'Cards, relics, potions, card removal.' },
  treasure: { icon: '🧰', name: 'Treasure', text: 'A relic, free for the taking.' },
  boss: { icon: '🔔', name: 'THE NINTH BELL', text: 'Silence it, or be silenced. The run ends here.' },
};

// roomTypeFor: weighted room kinds by floor, with fixed landmarks —
// treasure halfway, a rest site below the boss, no elites too early.
function roomTypeFor(rng, floor) {
  if (floor === 0) return 'combat';
  if (floor === FLOORS - 1) return 'boss';
  if (floor === 7) return rng.chance(0.75) ? 'treasure' : 'combat';
  if (floor === FLOORS - 2) return rng.weighted([['rest', 55], ['shop', 20], ['combat', 25]]);
  const eliteW = floor >= 5 ? 14 : 0;
  return rng.weighted([
    ['combat', 46], ['event', 18], ['rest', 12], ['shop', 10], ['elite', eliteW],
  ]);
}

// generateMap: nodes[floor] = [{floor, col, type, next:[cols on floor+1]}].
// Every node is reachable from the floor below and leads somewhere above:
// columns are chosen first, then each node links to the 1-2 nearest columns
// on the next floor, and orphans get adopted by their nearest neighbour.
export function generateMap(rng) {
  const floors = [];
  for (let floor = 0; floor < FLOORS; floor++) {
    if (floor === FLOORS - 1) {
      floors.push([{ floor, col: 2, type: 'boss', next: [] }]);
      continue;
    }
    const count = floor === 0 ? 3 : rng.int(2, 4);
    const cols = rng.sample([0, 1, 2, 3, 4], count).sort((a, b) => a - b);
    floors.push(cols.map((col) => ({ floor, col, type: roomTypeFor(rng, floor), next: [] })));
  }
  for (let floor = 0; floor < FLOORS - 1; floor++) {
    const here = floors[floor];
    const above = floors[floor + 1];
    for (const node of here) {
      const sorted = [...above].sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      const links = [sorted[0].col];
      if (sorted[1] && Math.abs(sorted[1].col - node.col) <= 1 && rng.chance(0.65)) links.push(sorted[1].col);
      node.next = [...new Set(links)].sort((a, b) => a - b);
    }
    // Adopt orphans: every room above needs at least one way in.
    for (const up of above) {
      if (!here.some((n) => n.next.includes(up.col))) {
        const nearest = [...here].sort((a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        nearest.next = [...new Set([...nearest.next, up.col])].sort((a, b) => a - b);
      }
    }
  }
  return floors;
}

// reachableFrom: the nodes a player standing on `node` may enter next.
// At the start (node = null) every floor-0 room is open.
export function reachableFrom(map, node) {
  if (!node) return map[0];
  return map[node.floor + 1].filter((n) => node.next.includes(n.col));
}

// nodeKey: stable identity for visited/path bookkeeping.
export function nodeKey(node) {
  return `${node.floor}:${node.col}`;
}
