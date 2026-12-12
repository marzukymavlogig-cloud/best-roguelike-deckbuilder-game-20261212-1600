// Seeded randomness for Ashes of the Ninth Bell.
// Every run is fully determined by its seed: the map, encounters, card
// rewards, shop stock and enemy intents all draw from one mulberry32 stream,
// so ?seed=1234 always climbs the same tower. Screenshot scenes use fixed
// seeds, which keeps the four dossier screenshots byte-stable.

// hashSeed: turn any seed text ("1234", "ninth-bell") into a uint32.
export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// makeRng: a mulberry32 generator with friendly helpers attached.
export function makeRng(seedText) {
  let state = hashSeed(seedText) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    // int(lo, hi): inclusive integer in [lo, hi].
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    // chance(p): true with probability p.
    chance: (p) => next() < p,
    // pick(list): one element, uniformly.
    pick: (list) => list[Math.floor(next() * list.length)],
    // shuffle(list): in-place Fisher-Yates, returns the list.
    shuffle(list) {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    },
    // weighted(pairs): pick a value from [[value, weight], ...].
    weighted(pairs) {
      let total = 0;
      for (const [, w] of pairs) total += w;
      let roll = next() * total;
      for (const [value, w] of pairs) {
        roll -= w;
        if (roll <= 0) return value;
      }
      return pairs[pairs.length - 1][0];
    },
    // sample(list, n): n distinct elements, shuffled copy.
    sample(list, n) {
      return this.shuffle([...list]).slice(0, n);
    },
  };
}
