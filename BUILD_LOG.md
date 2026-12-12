# BUILD_LOG — best-roguelike-deckbuilder-game-20261212-1600

Game: **Ashes of the Ninth Bell** — original dark-fantasy roguelike deckbuilder.
Bounty: $100, FREE (entryFeeUsd null), opened 2026-12-12T16:00:00Z,
deadline 2026-12-13T16:00:00Z (Sun 13 Dec 2026 23:00 WIB, from `deadline` field).

## Kit / repo
- Official kit downloaded from make.fun (`/c/<slug>/kit` + kit.json);
  all 24 kit files verified against kit.json sha256 — 0 mismatches.
- `makefun init --competition <slug> --license MIT --keypair <keypair>` run in
  the workdir after opening; anchor d06f4e9, drand round 34762770; anchor
  wallet verified == keypair-derived signing wallet.
- `vendor/makefun-game.ts` copied from kit starter unchanged
  (sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129).
- Public repo: https://github.com/marzukymavlogig-cloud/best-roguelike-deckbuilder-game-20261212-1600
  (created 2026-12-12T16:22:00Z, after opening; homepage = bounty URL;
  topic `makefun`; README carries the 3 live badges + bounty link).
- Commits: d06f4e9 anchor, 25e40f1 LICENSE MIT, 2924387 game, + this log.

## Game contents
- Branching 15-floor map (combat/elite/event/rest/shop/treasure/boss),
  seeded RNG (`?seed=`, seed in HUD), victory/defeat summary with score,
  restart / retry-seed.
- Combat: 3 Energy orb, hand of 5 (fan, hover lift), draw/discard/exhaust
  piles with viewers, Block, enemy intent badges with numbers, multi-enemy,
  statuses (Vulnerable/Weak/Poison/Burn/Strength/Dexterity/Thorns/Plating/
  Ritual/Regen/Frail), click-card-then-enemy + keys 1-9/arrows/Enter/Esc,
  Space end turn, floating damage numbers, shake/lunge/death animations,
  WebAudio SFX (inharmonic-partial bells) + drone + mute (M).
- Deckbuilding: 10-card starter, reward choice of 3 + skip, 45 playable
  cards (attack/skill/power, costs 0-3, Exhaust/Ethereal/Retain/Innate,
  upgrades) + 3 curses, 14 relics, 8 potions, gold, shop (cards/relics/
  potions/removal), rest (heal/smith/meditate), 8 mystery events, treasure.
- Enemies: 12 normal types with distinct intent AI (charge-ups, summons,
  gold-steal-and-flee, buffs/debuffs), 3 elites, 1 boss (THE NINTH BELL,
  3 phases, summons wraiths, adds Drowned curses). Floor HP scaling.
- Presentation: DOM/CSS cards with rarity frames, original inline-SVG art
  per card (45 motifs) and per enemy/hero, code-drawn tower backdrop with
  arches/hanging bells/rose window/flood water/embers, title + how-to-play,
  deck/pile/map overlays. No libraries, no network (grep-verified).
- Structure: game/index.html + style.css + src/{random,cards,enemies,map,
  combat,run,art,audio,ui,main}.js with feature-header comments and clear
  declaration names for the judge outline. main.ts writes game/,
  screenshots/, dossier.json to MAKEFUN_OUTPUT_DIR ?? /output.

## Verification
- `node --test tests/logic.test.mjs`: 10/10 pass — catalogue/bestiary shape,
  damage math, map connectivity + seed determinism (5 seeds), intent AI
  (no 3 repeats, charge follow-through, boss phases), poison/burn ticks,
  keywords, rewards/shop/events, 60 full bot runs (boss reached 37/60,
  victories 21/60).
- Browser play-test (headless Chrome via CDP, real clicks, seed
  playtest-42): full run title -> map -> combat/reward/event/shop/elite/
  rest -> boss -> VICTORY summary, 0 page errors.
- Screenshots (real renders via ?shot= scenes, 1280x800 JPEG):
  1-combat.jpg 131,792 B (cover: hand + energy orb + intents + piles),
  2-map.jpg 100,339 B (branching map to the boss),
  3-shop.jpg 122,337 B, 4-boss.jpg 127,827 B. All <= 256 KiB.
- Determinism: main.ts run twice to two output dirs — `diff -r` identical.
  dossier.json 812,556 bytes (cap 1.5 MiB). Source total 173,966 bytes;
  dossier text cap trims only the tail of style.css (all JS in full).

## Not done here (by design)
- No bundle, no kit check, no submit — coordinator does bundle/check/submit
  after this builder run ends (usage row). No claim codes yet.
