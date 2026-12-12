// Original code-drawn art for Ashes of the Ninth Bell: every enemy, the
// Bellwarden hero and every card illustration is an inline SVG composed
// here from silhouettes, bells, cloaks, wings and ember-glow eyes. No image
// files, no network — the whole bestiary is a few kilobytes of paths.

let uid = 0;
const grad = (id, stops) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;

// Shared body pieces ---------------------------------------------------------
const cloak = (fill) => `<path d="M100 28 C70 40 58 84 52 176 L148 176 C142 84 130 40 100 28Z" fill="${fill}"/>`;
const hood = (fill) => `<path d="M100 14 C76 14 64 36 66 62 C80 50 120 50 134 62 C136 36 124 14 100 14Z" fill="${fill}"/>`;
const eyes = (color, y = 52, gap = 13, r = 4) =>
  `<circle cx="${100 - gap}" cy="${y}" r="${r}" fill="${color}"/><circle cx="${100 + gap}" cy="${y}" r="${r}" fill="${color}"/>`;
const bellBody = (fill, rim) =>
  `<path d="M100 22 C74 22 62 52 60 96 L52 138 L148 138 L140 96 C138 52 126 22 100 22Z" fill="${fill}"/><rect x="48" y="134" width="104" height="12" rx="5" fill="${rim}"/><circle cx="100" cy="160" r="11" fill="${rim}"/>`;
const wings = (fill) =>
  `<path d="M84 66 C40 30 12 44 10 84 C34 76 44 96 30 118 C56 112 76 96 86 84Z" fill="${fill}" opacity=".85"/><path d="M116 66 C160 30 188 44 190 84 C166 76 156 96 170 118 C144 112 124 96 114 84Z" fill="${fill}" opacity=".85"/>`;
const horns = (fill) =>
  `<path d="M74 34 C58 18 52 6 54 -2 C68 8 78 18 84 30Z" fill="${fill}"/><path d="M126 34 C142 18 148 6 146 -2 C132 8 122 18 116 30Z" fill="${fill}"/>`;
const arms = (fill, left = 'M64 92 C44 108 38 132 44 154', right = 'M136 92 C156 108 162 132 156 154') =>
  `<path d="${left}" stroke="${fill}" stroke-width="13" stroke-linecap="round" fill="none"/><path d="${right}" stroke="${fill}" stroke-width="13" stroke-linecap="round" fill="none"/>`;
const groundShadow = '<ellipse cx="100" cy="184" rx="58" ry="9" fill="#000" opacity=".45"/>';

// Enemy portraits, keyed by the `art` field in enemies.js --------------------
const ENEMY_ART = {
  imp: (g) => `${horns('#3a2b2b')}${cloak(g)}${hood('#57403a')}${eyes('#ffb347', 54)}<path d="M84 74 Q100 84 116 74" stroke="#ffb347" stroke-width="3" fill="none"/><path d="M150 150 Q178 128 168 100" stroke="#57403a" stroke-width="7" fill="none"/><path d="M168 100 l6 -16 l8 14 l-14 6Z" fill="#e25822"/>`,
  acolyte: (g) => `${cloak(g)}${hood('#274156')}${eyes('#7fd4ff', 54)}<path d="M52 176 C70 156 130 156 148 176 L148 186 L52 186Z" fill="#1d5f7a" opacity=".8"/><path d="M100 84 v44 M84 100 h32" stroke="#7fd4ff" stroke-width="4"/>`,
  wraith: (g) => `${arms('#4a4360')}<path d="M100 20 C72 30 62 70 66 118 L58 178 L78 162 L92 182 L104 164 L118 182 L130 160 L144 176 L136 116 C140 68 128 28 100 20Z" fill="${g}"/>${hood('#39334f')}${eyes('#c9b8ff', 52)}<path d="M70 120 Q100 140 130 118" stroke="#8f7fd4" stroke-width="5" fill="none"/>`,
  hound: (g) => `<path d="M38 138 C34 104 58 84 92 82 L128 80 C150 80 162 96 160 118 L156 150 L138 150 L136 128 L76 130 L72 152 L52 152Z" fill="${g}"/><path d="M128 82 L146 48 L164 66 L158 96Z" fill="#4c3a2a"/><path d="M146 48 L138 30 L156 40Z" fill="#4c3a2a"/>${eyes('#ffd166', 74, 0, 0)}<circle cx="148" cy="72" r="4" fill="#ffd166"/><path d="M156 92 l16 6 l-14 8Z" fill="#e8e3d8"/><circle cx="104" cy="104" r="13" fill="#c9973f"/><path d="M92 104 h24" stroke="#8a6420" stroke-width="4"/><path d="M40 120 Q14 108 18 84" stroke="#4c3a2a" stroke-width="9" fill="none"/>`,
  spider: (g) => `${[0, 1, 2, 3].map((i) => `<path d="M72 ${96 + i * 16} Q34 ${84 + i * 22} 22 ${128 + i * 14}" stroke="#2e2430" stroke-width="7" fill="none"/><path d="M128 ${96 + i * 16} Q166 ${84 + i * 22} 178 ${128 + i * 14}" stroke="#2e2430" stroke-width="7" fill="none"/>`).join('')}<ellipse cx="100" cy="128" rx="42" ry="38" fill="${g}"/><circle cx="100" cy="88" r="24" fill="#3c2f42"/>${eyes('#a7f36d', 84, 9, 3.5)}<circle cx="100" cy="76" r="3" fill="#a7f36d"/><path d="M88 102 l5 12 M112 102 l-5 12" stroke="#e8e3d8" stroke-width="4"/>`,
  knight: (g) => `${arms('#5a3b2e')}<path d="M62 70 L138 70 L146 178 L54 178Z" fill="${g}"/><path d="M70 22 h60 v40 c0 16 -60 16 -60 0Z" fill="#6e4a36"/><rect x="76" y="42" width="48" height="7" rx="3" fill="#ffb347"/><path d="M100 22 C92 6 104 -4 122 2 C108 8 106 16 108 24Z" fill="#e25822"/><path d="M100 88 v44 M84 104 h32" stroke="#ffb347" stroke-width="5" opacity=".85"/><path d="M150 84 L172 150 L162 156 L142 96Z" fill="#cfd8dc"/><rect x="136" y="78" width="26" height="7" rx="3" transform="rotate(24 149 81)" fill="#c9973f"/><path d="M58 96 h34 v44 c0 14 -34 14 -34 0Z" fill="#7a3b2a"/><circle cx="75" cy="112" r="8" fill="#c9973f"/>`,
  moth: (g) => `${wings('#7a6a9e')}<ellipse cx="100" cy="112" rx="20" ry="52" fill="${g}"/><circle cx="100" cy="56" r="17" fill="#5d4f7d"/>${eyes('#ffe9a8', 54, 7, 3.5)}<path d="M88 42 Q70 16 52 18 M112 42 Q130 16 148 18" stroke="#5d4f7d" stroke-width="4" fill="none"/><circle cx="100" cy="112" r="15" fill="#f4d35e" opacity=".9"/><circle cx="100" cy="112" r="24" fill="#f4d35e" opacity=".25"/>`,
  robber: (g) => `${cloak(g)}${hood('#3d4a3a')}${eyes('#e8e3d8', 54)}<path d="M70 66 h60 l-4 14 h-52Z" fill="#22281f"/><path d="M138 118 q26 -6 24 18 q-2 22 -26 18 q-16 -18 2 -36Z" fill="#8a6420"/><text x="140" y="142" font-size="20" fill="#f4d35e" font-family="serif">◉</text><path d="M56 118 l-22 26" stroke="#cfd8dc" stroke-width="5"/>`,
  eel: (g) => `<path d="M30 168 C60 120 40 96 76 78 C112 60 96 34 132 26 C158 20 172 38 166 60 C161 78 140 84 128 72" stroke="${g}" stroke-width="26" fill="none" stroke-linecap="round"/><circle cx="140" cy="46" r="5" fill="#aef1ff"/><path d="M158 62 l14 4 l-12 8Z" fill="#e8e3d8"/><path d="M60 128 l-16 -22 M92 88 l-8 -26" stroke="#4cc9f0" stroke-width="5"/><circle cx="52" cy="150" r="4" fill="#aef1ff" opacity=".7"/><circle cx="150" cy="120" r="3" fill="#aef1ff" opacity=".7"/>`,
  chorister: (g) => `${cloak(g)}${hood('#4a3550')}<ellipse cx="100" cy="58" rx="17" ry="21" fill="#120e18"/>${eyes('#e6ccff', 52, 7, 3)}<ellipse cx="100" cy="70" rx="6" ry="9" fill="#000"/><path d="M62 118 q38 -18 76 0 l0 34 q-38 -16 -76 0Z" fill="#e8e0cc"/><path d="M100 104 v32 M72 118 q14 -6 28 -2 M72 130 q14 -6 28 -2 M128 118 q-14 -6 -28 -2" stroke="#6b5b73" stroke-width="3" fill="none"/>`,
  golem: (g) => `${arms('#8a6d4f')}<path d="M58 66 C58 40 142 40 142 66 L150 178 L50 178Z" fill="${g}"/><path d="M74 30 h52 l6 34 h-64Z" fill="#9c7d57"/>${eyes('#ffcf87', 48, 12, 4)}<path d="M66 104 q34 14 68 0 M70 140 q30 12 60 0" stroke="#6e5638" stroke-width="6" fill="none"/><path d="M100 76 q8 18 0 34 q-8 -16 0 -34Z" fill="#e25822"/>`,
  mirror: (g) => `${cloak(g)}<ellipse cx="100" cy="58" rx="26" ry="34" fill="#b8c9d9"/><ellipse cx="100" cy="58" rx="26" ry="34" fill="none" stroke="#7d94a8" stroke-width="5"/><path d="M84 34 L112 78 M96 28 L118 62" stroke="#eaf4fb" stroke-width="4" opacity=".8"/>${eyes('#1c2b3a', 54, 9, 3.5)}<path d="M64 130 l-18 30 M136 130 l18 30" stroke="#7d94a8" stroke-width="6"/>`,
  verger: (g) => `${arms('#3a3049')}${cloak(g)}${hood('#2c2438')}${eyes('#f4d35e', 52)}<path d="M146 60 v108" stroke="#8a6420" stroke-width="7"/><circle cx="146" cy="48" r="15" fill="#c9973f"/><path d="M134 48 h24" stroke="#8a6420" stroke-width="4"/><path d="M84 96 h32 v44 h-32Z" fill="#e8e0cc"/><path d="M92 108 h16 M92 120 h16" stroke="#6b5b73" stroke-width="3"/>`,
  sister: (g) => `${wings('#3f5a46')}${cloak(g)}${hood('#2e4234')}${eyes('#a7f36d', 52)}<path d="M82 78 q18 10 36 0" stroke="#a7f36d" stroke-width="3" fill="none"/><path d="M58 140 q-16 24 -4 38 M142 140 q16 24 4 38" stroke="#57cc99" stroke-width="6" fill="none"/>`,
  captain: (g) => `${arms('#274156')}${cloak(g)}<path d="M62 44 Q100 14 138 44 L146 58 Q100 40 54 58Z" fill="#1d3448"/><circle cx="100" cy="34" r="7" fill="#c9973f"/>${eyes('#7fd4ff', 62)}<path d="M78 84 q22 26 44 0 l-6 34 q-16 10 -32 0Z" fill="#33566e"/><path d="M150 96 v62 M136 140 q14 18 28 0" stroke="#8d99ae" stroke-width="7" fill="none"/>`,
  ninthbell: (g) => `${wings('#2c2438')}${arms('#4a3b2a', 'M58 96 C30 116 24 146 34 170', 'M142 96 C170 116 176 146 166 170')}${bellBody(g, '#8a6420')}<path d="M100 30 L92 78 L108 104 L94 138" stroke="#1c1410" stroke-width="5" fill="none"/>${eyes('#ffb347', 72, 17, 6)}<path d="M74 108 Q100 122 126 108" stroke="#ffb347" stroke-width="4" fill="none"/><circle cx="100" cy="160" r="11" fill="#e25822"/>`,
  hero: (g) => `${cloak(g)}${hood('#5a2e35')}<ellipse cx="100" cy="56" rx="16" ry="19" fill="#e8c39e"/>${eyes('#33241c', 54, 7, 3)}<path d="M86 74 q14 8 28 0" stroke="#8a5a44" stroke-width="3" fill="none"/><path d="M64 96 C46 112 42 134 50 152" stroke="#6e3a42" stroke-width="13" stroke-linecap="round" fill="none"/><path d="M136 96 C152 108 158 124 156 140" stroke="#6e3a42" stroke-width="13" stroke-linecap="round" fill="none"/><circle cx="156" cy="152" r="16" fill="#c9973f"/><path d="M142 152 h28 M156 136 v-10" stroke="#8a6420" stroke-width="4"/><path d="M78 104 h44 l-6 52 h-32Z" fill="#7a4450"/><path d="M100 112 v34" stroke="#f4d35e" stroke-width="4"/>`,
};

const ENEMY_PALETTES = {
  imp: ['#7a4a3a', '#4a2c22'], acolyte: ['#33566e', '#1d3448'], wraith: ['#5d5480', '#39334f'],
  hound: ['#6e5138', '#4c3a2a'], spider: ['#4a3a52', '#2e2430'], knight: ['#7a4a36', '#4a2e22'],
  moth: ['#6b5b8f', '#463a63'], robber: ['#4d5c48', '#2e382c'], eel: ['#2e7d9e', '#1d5f7a'],
  chorister: ['#5d4468', '#3a2a44'], golem: ['#a8875f', '#7d6244'], mirror: ['#5d7488', '#3c4f61'],
  verger: ['#4a3f5e', '#2c2438'], sister: ['#3f6a4c', '#26402e'], captain: ['#33566e', '#1d3448'],
  ninthbell: ['#8a6a3a', '#54401f'], hero: ['#7a4450', '#4a2a33'],
};

// enemySvg: a full portrait for an enemy kind (or 'hero').
export function enemySvg(kind) {
  const id = `eg${++uid}`;
  const [top, bottom] = ENEMY_PALETTES[kind] ?? ENEMY_PALETTES.imp;
  const draw = ENEMY_ART[kind] ?? ENEMY_ART.imp;
  return `<svg viewBox="0 0 200 200" class="enemy-art" aria-hidden="true"><defs>${grad(id, [[0, top], [1, bottom]])}</defs>${groundShadow}${draw(`url(#${id})`)}</svg>`;
}

// Card illustration motifs ---------------------------------------------------
// Each motif is drawn in a 120x84 scene; card art keys map onto motifs with
// a palette, so 45 cards share a coherent hand-drawn language.
const MOTIFS = {
  sword: (c) => `<path d="M60 8 L68 52 L60 62 L52 52Z" fill="${c}"/><rect x="42" y="62" width="36" height="6" rx="3" fill="#c9973f"/><rect x="56" y="68" width="8" height="12" fill="#6e4a36"/>`,
  shield: (c) => `<path d="M60 8 L92 18 V44 C92 64 76 76 60 82 C44 76 28 64 28 44 V18Z" fill="${c}"/><path d="M60 16 V74 M36 30 H84" stroke="#00000033" stroke-width="5"/>`,
  bell: (c) => `<path d="M60 12 C42 12 36 34 35 52 L30 64 H90 L85 52 C84 34 78 12 60 12Z" fill="${c}"/><rect x="27" y="63" width="66" height="7" rx="3" fill="#8a6420"/><circle cx="60" cy="78" r="6" fill="#8a6420"/><path d="M22 30 q-8 14 0 28 M98 30 q8 14 0 28" stroke="${c}" stroke-width="4" fill="none"/>`,
  flame: (c) => `<path d="M60 6 C72 26 88 36 86 56 C84 74 72 84 60 84 C48 84 36 74 34 56 C33 42 42 34 46 22 C50 32 56 36 58 30 C60 22 58 14 60 6Z" fill="${c}"/><path d="M60 40 C68 52 72 58 70 68 C68 77 52 77 50 68 C48 58 54 50 60 40Z" fill="#ffd166"/>`,
  arc: (c) => `<path d="M18 70 A56 56 0 0 1 102 70" stroke="${c}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M30 78 A42 42 0 0 1 90 78" stroke="${c}" stroke-width="6" fill="none" opacity=".6"/>`,
  hammer: (c) => `<rect x="30" y="14" width="60" height="26" rx="5" fill="${c}"/><rect x="54" y="40" width="12" height="40" rx="4" fill="#6e4a36"/>`,
  dart: (c) => `<path d="M24 72 L84 20 L72 14 L16 60Z" fill="${c}"/><path d="M84 20 l14 -8 l-4 16Z" fill="#e8e3d8"/><path d="M24 72 l-8 8 M32 64 l-6 10" stroke="#57cc99" stroke-width="5"/>`,
  wall: (c) => `<rect x="18" y="22" width="84" height="52" rx="4" fill="${c}"/><path d="M18 39 H102 M18 56 H102 M42 22 V39 M74 22 V39 M58 39 V56 M30 56 V74 M86 56 V74" stroke="#00000040" stroke-width="4"/>`,
  feather: (c) => `<path d="M84 8 C56 16 36 44 34 78 C66 74 88 46 84 8Z" fill="${c}"/><path d="M80 16 C62 38 48 56 36 76" stroke="#00000033" stroke-width="4" fill="none"/>`,
  spark: (c) => `<path d="M64 4 L34 48 H56 L48 82 L88 34 H64Z" fill="${c}"/>`,
  wave: (c) => `<path d="M8 56 Q28 30 48 52 T88 52 T118 44" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M8 74 Q28 52 48 70 T88 70" stroke="${c}" stroke-width="6" fill="none" opacity=".6"/>`,
  lantern: (c) => `<rect x="42" y="22" width="36" height="48" rx="8" fill="${c}"/><circle cx="60" cy="46" r="13" fill="#ffe9a8"/><path d="M60 22 V10 M48 10 h24" stroke="#8a6420" stroke-width="5"/><path d="M42 70 h36" stroke="#8a6420" stroke-width="6"/>`,
  chime: (c) => `${[36, 60, 84].map((x, i) => `<path d="M${x} 8 v${18 + i * 8}" stroke="#8a6420" stroke-width="3"/><rect x="${x - 8}" y="${26 + i * 8}" width="16" height="30" rx="6" fill="${c}"/>`).join('')}`,
  hands: (c) => `<circle cx="42" cy="48" r="17" fill="${c}"/><circle cx="80" cy="40" r="14" fill="${c}" opacity=".75"/><path d="M30 30 l-8 -14 M48 28 l2 -16 M74 24 l6 -14" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`,
  drop: (c) => `<path d="M60 6 C60 6 32 40 32 58 a28 24 0 0 0 56 0 C88 40 60 6 60 6Z" fill="${c}"/><ellipse cx="50" cy="56" rx="7" ry="11" fill="#ffffff55"/>`,
  boot: (c) => `<path d="M44 8 h24 v38 l30 14 v16 H44Z" fill="${c}"/><rect x="40" y="74" width="62" height="8" rx="3" fill="#3a2b2b"/><path d="M70 30 q22 4 20 22" stroke="#e25822" stroke-width="6" fill="none"/>`,
  smoke: (c) => `<circle cx="44" cy="56" r="20" fill="${c}" opacity=".8"/><circle cx="68" cy="44" r="24" fill="${c}" opacity=".65"/><circle cx="88" cy="60" r="16" fill="${c}" opacity=".8"/>`,
  path: (c) => `<path d="M52 84 C56 58 44 44 58 24 C66 12 60 6 62 2 L78 2 C74 18 84 30 74 48 C64 64 72 74 70 84Z" fill="${c}"/><circle cx="30" cy="66" r="4" fill="${c}"/><circle cx="92" cy="34" r="4" fill="${c}"/>`,
  rings: (c) => `<circle cx="60" cy="44" r="12" fill="none" stroke="${c}" stroke-width="6"/><circle cx="60" cy="44" r="24" fill="none" stroke="${c}" stroke-width="5" opacity=".65"/><circle cx="60" cy="44" r="36" fill="none" stroke="${c}" stroke-width="4" opacity=".35"/>`,
  gate: (c) => `<path d="M26 84 V30 a34 26 0 0 1 68 0 V84" fill="none" stroke="${c}" stroke-width="11"/><path d="M44 84 V36 M60 84 V30 M76 84 V36" stroke="${c}" stroke-width="6"/>`,
  venom: (c) => `<path d="M60 10 C44 10 38 30 37 46 L33 58 H87 L83 46 C82 30 76 10 60 10Z" fill="${c}"/><path d="M48 58 q2 16 -4 22 M72 58 q-2 16 4 22" stroke="#57cc99" stroke-width="5" fill="none"/><circle cx="60" cy="74" r="6" fill="#57cc99"/>`,
  rain: (c) => `${[28, 48, 68, 88].map((x, i) => `<path d="M${x} ${8 + (i % 2) * 10} l-8 26" stroke="${c}" stroke-width="6" stroke-linecap="round"/><circle cx="${x - 10}" cy="${48 + (i % 2) * 10}" r="4" fill="#ffb347"/>`).join('')}<path d="M16 78 H104" stroke="${c}" stroke-width="5" opacity=".5"/>`,
  echo: (c) => `<path d="M38 20 L46 58 L38 66 L30 58Z" fill="${c}"/><path d="M74 14 L84 58 L74 68 L64 58Z" fill="${c}" opacity=".55"/><rect x="24" y="66" width="28" height="5" fill="#c9973f"/><rect x="60" y="68" width="30" height="5" fill="#c9973f" opacity=".7"/>`,
  bellows: (c) => `<path d="M24 30 L76 18 L84 44 L76 70 L24 58Z" fill="${c}"/><path d="M84 44 h22 M24 44 H8" stroke="#6e4a36" stroke-width="8"/><path d="M38 28 L44 60 M56 24 L60 64" stroke="#00000033" stroke-width="5"/>`,
  anvil: (c) => `<path d="M16 26 H86 L104 38 H66 L62 56 H74 V72 H44 V56 H54 L50 38 H16Z" fill="${c}"/><rect x="38" y="72" width="44" height="8" fill="#3a2b2b"/>`,
  thorn: (c) => `<path d="M60 84 C56 56 64 34 60 8" stroke="${c}" stroke-width="7" fill="none"/><path d="M60 58 L36 44 M61 40 L86 28 M59 70 L40 62" stroke="${c}" stroke-width="6"/><path d="M36 44 l-8 -2 l6 8 M86 28 l9 -1 l-7 7" fill="${c}"/>`,
  wind: (c) => `<path d="M14 34 H76 a12 12 0 1 0 -12 -12 M10 54 H92 a12 12 0 1 1 -12 12 M20 72 H58" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  crack: (c) => `<path d="M60 4 L50 30 L68 44 L52 62 L64 84" stroke="${c}" stroke-width="7" fill="none"/><path d="M56 36 L34 30 M60 54 L86 48" stroke="${c}" stroke-width="5"/>`,
  peal: (c) => `${MOTIFS.bell(c)}<path d="M14 16 q-6 28 4 48 M106 16 q6 28 -4 48" stroke="${c}" stroke-width="4" fill="none" opacity=".6"/>`,
  plate: (c) => `<path d="M34 14 H86 L94 44 L86 76 H34 L26 44Z" fill="${c}"/><path d="M34 14 L60 44 L86 14 M26 44 H94" stroke="#00000033" stroke-width="5" fill="none"/>`,
  ritual: (c) => `<circle cx="60" cy="46" r="30" fill="none" stroke="${c}" stroke-width="4"/><path d="M60 18 L84 64 H36Z" fill="none" stroke="${c}" stroke-width="4"/><circle cx="60" cy="46" r="7" fill="#e25822"/>`,
  ropes: (c) => `${[36, 60, 84].map((x) => `<path d="M${x} 4 C${x - 8} 30 ${x + 8} 52 ${x} 80" stroke="${c}" stroke-width="6" fill="none"/>`).join('')}`,
  anchor: (c) => `<circle cx="60" cy="14" r="8" fill="none" stroke="${c}" stroke-width="6"/><path d="M60 22 V76 M36 40 H84 M28 58 a34 30 0 0 0 64 0 M28 58 l-4 -14 M28 58 l14 -4 M92 58 l4 -14 M92 58 l-14 -4" stroke="${c}" stroke-width="7" fill="none"/>`,
  grave: (c) => `<path d="M40 84 V34 a20 18 0 0 1 40 0 V84Z" fill="${c}"/><path d="M60 38 v26 M48 50 h24" stroke="#00000040" stroke-width="5"/><path d="M18 84 H102" stroke="${c}" stroke-width="6"/>`,
  mirror: (c) => `<ellipse cx="60" cy="40" rx="28" ry="34" fill="${c}"/><path d="M44 20 L72 58 M56 14 L78 44" stroke="#ffffff88" stroke-width="6"/><rect x="54" y="74" width="12" height="10" fill="#8a6420"/>`,
  sun: (c) => `<circle cx="60" cy="46" r="20" fill="${c}"/>${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `<path d="M${60 + Math.cos(a) * 27} ${46 + Math.sin(a) * 27} L${60 + Math.cos(a) * 38} ${46 + Math.sin(a) * 38}" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`; }).join('')}`,
  veil: (c) => `<path d="M28 84 C24 44 40 16 60 10 C80 16 96 44 92 84 C76 72 44 72 28 84Z" fill="${c}" opacity=".85"/><circle cx="48" cy="44" r="4" fill="#1c1410"/><circle cx="72" cy="44" r="4" fill="#1c1410"/>`,
  greatbell: (c) => `<path d="M60 6 C36 6 28 36 27 56 L20 70 H100 L93 56 C92 36 84 6 60 6Z" fill="${c}"/><rect x="16" y="69" width="88" height="8" rx="4" fill="#8a6420"/><circle cx="60" cy="84" r="5" fill="#e25822"/><path d="M60 12 L54 40 L66 54" stroke="#1c1410" stroke-width="4" fill="none"/>`,
  dawnbell: (c) => `${MOTIFS.sun('#f4d35e')}<path d="M60 26 C48 26 44 42 43 54 L40 62 H80 L77 54 C76 42 72 26 60 26Z" fill="${c}"/>`,
  noose: (c) => `<path d="M60 2 V26" stroke="${c}" stroke-width="7"/><ellipse cx="60" cy="52" rx="20" ry="26" fill="none" stroke="${c}" stroke-width="7"/><rect x="50" y="22" width="20" height="10" rx="4" fill="${c}"/>`,
  phoenix: (c) => `<path d="M60 30 C50 16 34 12 20 20 C32 24 38 34 38 46 C28 42 18 44 12 52 C28 66 46 70 60 62 C74 70 92 66 108 52 C102 44 92 42 82 46 C82 34 88 24 100 20 C86 12 70 16 60 30Z" fill="${c}"/><circle cx="60" cy="40" r="8" fill="#ffd166"/>`,
  storm: (c) => `${[34, 60, 86].map((x, i) => `<path d="M${x} ${14 + i * 6} C${x - 12} ${14 + i * 6} ${x - 14} ${34 + i * 6} ${x - 15} ${44 + i * 6} L${x - 19} ${52 + i * 6} H${x + 19} L${x + 15} ${44 + i * 6} C${x + 14} ${34 + i * 6} ${x + 12} ${14 + i * 6} ${x} ${14 + i * 6}Z" fill="${c}" opacity="${1 - i * 0.2}"/>`).join('')}`,
  moon: (c) => `<path d="M78 8 A38 38 0 1 0 78 80 A30 30 0 1 1 78 8Z" fill="${c}"/><circle cx="88" cy="26" r="4" fill="#ffe9a8"/><circle cx="98" cy="48" r="3" fill="#ffe9a8"/>`,
  soul: (c) => `<path d="M60 10 C44 10 34 26 36 44 L30 78 L46 64 L58 80 L70 64 L86 78 L82 44 C84 26 76 10 60 10Z" fill="${c}"/><circle cx="51" cy="40" r="4" fill="#1c2b3a"/><circle cx="69" cy="40" r="4" fill="#1c2b3a"/><ellipse cx="60" cy="54" rx="5" ry="7" fill="#1c2b3a"/>`,
  aegis: (c) => `${MOTIFS.shield(c)}<circle cx="60" cy="44" r="13" fill="#f4d35e"/>`,
  plague: (c) => `${MOTIFS.venom(c)}<circle cx="34" cy="66" r="5" fill="#57cc99"/><circle cx="88" cy="72" r="4" fill="#57cc99"/>`,
  scythe: (c) => `<path d="M34 84 L78 16" stroke="#6e4a36" stroke-width="8"/><path d="M78 16 C96 8 108 16 112 30 C96 24 84 28 76 40Z" fill="${c}"/>`,
  oath: (c) => `<path d="M60 8 L66 34 L92 36 L72 52 L78 78 L60 64 L42 78 L48 52 L28 36 L54 34Z" fill="${c}"/>`,
  heart: (c) => `<path d="M60 80 C30 58 22 40 30 26 C38 12 56 14 60 28 C64 14 82 12 90 26 C98 40 90 58 60 80Z" fill="${c}"/><path d="M60 34 q6 14 0 26 q-6 -12 0 -26Z" fill="#ffd166"/>`,
  soot: (c) => `<circle cx="46" cy="52" r="22" fill="${c}"/><circle cx="74" cy="42" r="17" fill="${c}" opacity=".8"/><circle cx="62" cy="66" r="15" fill="${c}" opacity=".65"/>`,
  cracked: (c) => `${MOTIFS.bell(c)}<path d="M60 12 L52 36 L66 50 L56 68" stroke="#1c1410" stroke-width="5" fill="none"/>`,
  drowned: (c) => `${MOTIFS.wave(c)}<circle cx="60" cy="34" r="15" fill="${c}"/><path d="M50 30 h.1 M70 30 h.1" stroke="#1c2b3a" stroke-width="7" stroke-linecap="round"/>`,
  bells: (c) => `${[38, 82].map((x) => `<path d="M${x} 18 C${x - 14} 18 ${x - 17} 38 ${x - 18} 52 L${x - 23} 62 H${x + 23} L${x + 18} 52 C${x + 17} 38 ${x + 14} 18 ${x} 18Z" fill="${c}"/><circle cx="${x}" cy="72" r="6" fill="#8a6420"/>`).join('')}`,
};

// Card art key -> motif + ink colour, by type family.
const CARD_ART = {
  sword: ['sword', '#cfd8dc'], shield: ['shield', '#8d99ae'], bell: ['bell', '#c9973f'],
  flame: ['flame', '#e25822'], arc: ['arc', '#e8b04b'], bells: ['bells', '#c9973f'],
  hammer: ['hammer', '#9aa5b1'], dart: ['dart', '#57cc99'], wall: ['wall', '#7d8a99'],
  feather: ['feather', '#a8dadc'], spark: ['spark', '#f4d35e'], wave: ['wave', '#4cc9f0'],
  lantern: ['lantern', '#c9973f'], chime: ['chime', '#d9c08a'], hands: ['hands', '#e8c39e'],
  drop: ['drop', '#c1121f'], boot: ['boot', '#8a5a44'], smoke: ['smoke', '#adb5bd'],
  path: ['path', '#d9c08a'], rings: ['rings', '#f4a261'], gate: ['gate', '#8d99ae'],
  venom: ['venom', '#57cc99'], rain: ['rain', '#e25822'], echo: ['echo', '#cfd8dc'],
  bellows: ['bellows', '#b08968'], anvil: ['anvil', '#6c757d'], thorn: ['thorn', '#40916c'],
  wind: ['wind', '#a8dadc'], crack: ['crack', '#ffb347'], peal: ['peal', '#c9973f'],
  plate: ['plate', '#9aa5b1'], ritual: ['ritual', '#e76f51'], ropes: ['ropes', '#b08968'],
  anchor: ['anchor', '#5d7488'], grave: ['grave', '#8d99ae'], mirror: ['mirror', '#b8c9d9'],
  sun: ['sun', '#f4d35e'], veil: ['veil', '#9d8fb8'], greatbell: ['greatbell', '#c9973f'],
  dawnbell: ['dawnbell', '#8a6420'], noose: ['noose', '#b08968'], phoenix: ['phoenix', '#e25822'],
  storm: ['storm', '#c9973f'], moon: ['moon', '#e8e3d8'], soul: ['soul', '#a8dadc'],
  aegis: ['aegis', '#d9c08a'], plague: ['plague', '#40916c'], scythe: ['scythe', '#cfd8dc'],
  oath: ['oath', '#f4d35e'], heart: ['heart', '#c1121f'], soot: ['soot', '#3a3a44'],
  cracked: ['cracked', '#6e6259'], drowned: ['drowned', '#2e7d9e'],
};

const RARITY_BACKDROPS = {
  starter: ['#3d4451', '#23272f'], common: ['#46586e', '#26313f'],
  uncommon: ['#2e6e5e', '#173a31'], rare: ['#8a6420', '#4a3410'], curse: ['#3a2b3f', '#1e1626'],
};

// cardArtSvg: the illustration window of a card, tinted by rarity.
export function cardArtSvg(artKey, rarity) {
  const id = `cg${++uid}`;
  const [motif, ink] = CARD_ART[artKey] ?? CARD_ART.bell;
  const [top, bottom] = RARITY_BACKDROPS[rarity] ?? RARITY_BACKDROPS.common;
  return `<svg viewBox="0 0 120 84" class="card-art" aria-hidden="true"><defs>${grad(id, [[0, top], [1, bottom]])}</defs><rect width="120" height="84" fill="url(#${id})"/><circle cx="60" cy="44" r="34" fill="#ffffff" opacity=".07"/>${MOTIFS[motif](ink)}</svg>`;
}

// backdropSvg: the drowned tower interior behind every screen — arches,
// hanging bells of many sizes, a rose window, flood water at the floor.
export function backdropSvg() {
  const bells = [
    [90, 60, 46], [210, 30, 30], [1090, 44, 52], [980, 22, 28], [640, 14, 36],
    [420, 40, 24], [850, 58, 26], [150, 150, 22], [1140, 170, 24],
  ].map(([x, y, s]) => `<path d="M${x} 0 V${y}" stroke="#00000088" stroke-width="3"/><path d="M${x} ${y} c${-s * 0.5} 0 ${-s * 0.62} ${s * 0.7} ${-s * 0.66} ${s * 1.1} l${-s * 0.12} ${s * 0.3} h${s * 1.56} l${-s * 0.12} ${-s * 0.3} c${-s * 0.04} ${-s * 0.4} ${-s * 0.16} ${-s * 1.1} ${-s * 0.66} ${-s * 1.1}Z" fill="#14100d" opacity=".85"/><circle cx="${x}" cy="${y + s * 1.52}" r="${s * 0.16}" fill="#14100d"/>`).join('');
  const arches = [70, 330, 590, 850, 1110].map((x) =>
    `<path d="M${x} 800 V300 a110 150 0 0 1 220 0 V800" fill="none" stroke="#00000055" stroke-width="26"/>`).join('');
  return `<svg viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><radialGradient id="rose" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f4d35e" stop-opacity=".5"/><stop offset="1" stop-color="#f4d35e" stop-opacity="0"/></radialGradient></defs>
    <circle cx="640" cy="190" r="240" fill="url(#rose)"/>
    <circle cx="640" cy="190" r="86" fill="none" stroke="#c9973f" stroke-opacity=".35" stroke-width="5"/>
    <circle cx="640" cy="190" r="52" fill="none" stroke="#c9973f" stroke-opacity=".3" stroke-width="4"/>
    ${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `<path d="M${640 + Math.cos(a) * 52} ${190 + Math.sin(a) * 52} L${640 + Math.cos(a) * 86} ${190 + Math.sin(a) * 86}" stroke="#c9973f" stroke-opacity=".3" stroke-width="4"/>`; }).join('')}
    ${arches}${bells}
    <path d="M0 742 Q160 726 320 742 T640 742 T960 742 T1280 742 V800 H0Z" fill="#0d2436" opacity=".8"/>
    <path d="M0 742 Q160 726 320 742 T640 742 T960 742 T1280 742" fill="none" stroke="#4cc9f0" stroke-opacity=".35" stroke-width="3"/>
  </svg>`;
}
