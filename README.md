# Ashes of the Ninth Bell — a roguelike deckbuilder

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/marzukymavlogig-cloud/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/marzukymavlogig-cloud/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Climb 15 floors of the drowned bell-tower, forge a deck of strikes, guards
and tolling bells, read every enemy intent — and silence **THE NINTH BELL**.
Built for the make.fun bounty
**[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)**.

![Mid-combat: hand, energy orb, enemy intents](screenshots/1-combat.jpg)

Everything runs offline in a desktop browser from this repo's own files:
vanilla JavaScript ES modules, no libraries, no network requests. Every
enemy portrait and card illustration is inline SVG drawn in code, and every
sound — card whooshes, block clangs, and struck bells built from inharmonic
partials — is synthesised with WebAudio.

## Play

```sh
node serve.ts          # then open http://localhost:8080
```

Or serve `game/` with any static file server. Node 22, no install step.
Add `?seed=anything` for a reproducible tower; the seed is shown in the HUD.

## The game

- **Branching map** — 15 floors of combat, elites, mystery events, rest
  sites, shops and treasure, capped by the boss. Route choice is the run:
  hunt elites for relics or climb lean and safe.
- **Readable combat** — 3 Energy, draw 5, Block that fades, and an intent
  badge above every enemy showing exactly what it will do. Statuses:
  Vulnerable, Weak, Poison, Burn, Strength, Dexterity, Thorns, Plating,
  Ritual, Regen, Frail.
- **45 cards** — attacks, skills and powers across common/uncommon/rare,
  with Exhaust, Ethereal, Retain and Innate keywords, upgrades, and 3
  curses the tower slips into your deck. Card text is generated from the
  effect data, so a card always does what it says.
- **14 relics, 8 potions**, gold, a shop with card removal, rest sites
  (heal / smith / meditate), and 8 hand-written mystery events.
- **12 foes, 3 elites, one boss** — each with its own intent AI: charge-up
  attacks, summons, a gold-stealing robber who flees, and the Ninth Bell's
  three phases.
- **Seeded runs** — map, encounters, rewards and intents all draw from one
  seeded stream. Victory and defeat summaries score the climb.

## Controls

| Input | Action |
|---|---|
| Click card, click enemy | Play a targeted card |
| `1`–`9`, `←`/`→`, `Enter`, `Esc` | Select card, choose target, play, cancel |
| `Space` | End turn |
| `D` / `Tab` / `H` / `M` | Deck viewer / map / help / mute |
| Click potion (top bar) | Drink it (free action in combat) |

## Layout

```
game/index.html     page shell
game/style.css      presentation: cards, hand fan, intents, map
game/src/cards.js   45 cards + curses, 14 relics, 8 potions (pure data)
game/src/enemies.js bestiary + intent AI + encounter tables
game/src/map.js     branching 15-floor tower generation
game/src/combat.js  pure combat engine (no DOM — unit-tested)
game/src/run.js     run state, rewards, shop, rest, events
game/src/art.js     original inline-SVG portraits & card illustrations
game/src/audio.js   WebAudio synthesis: bells, hits, drone
game/src/ui.js      DOM rendering: cards, fighters, map, overlays
game/src/main.js    state machine, input, ?shot= screenshot scenes
main.ts             hands game/ + screenshots/ + dossier.json to /output
serve.ts            local static server
tests/              headless logic tests (node --test tests/logic.test.mjs)
```

## Tests

```sh
node --test tests/logic.test.mjs
```

10 tests: catalogue/bestiary shape, damage math, map connectivity and seed
determinism, intent AI rules, status ticks, keywords, rewards/shop/events,
and 60 full simulated runs with a greedy bot (it reaches the boss in ~60%
and wins ~35% — a human reading intents does better). The game was also
play-tested end-to-end in headless Chrome with real clicks: a full
victorious run, no page errors.

Screenshot presets: `?shot=combat`, `?shot=map`, `?shot=shop`, `?shot=boss`
(see `shots.json`).

## License

MIT — see [LICENSE](LICENSE).
