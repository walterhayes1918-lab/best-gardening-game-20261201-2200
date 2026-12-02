# Sunpatch Garden

[![make.fun bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/walterhayes1918-lab/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/walterhayes1918-lab/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A tiny gardening game for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).
Grow it. Water it. Sell it. Beat the season!

## How to play

You tend a 4×3 garden through four seasons (Spring, Summer, Autumn, Winter),
five days each. Each season sets a coin goal — earn it before the season ends.

- **Plant** seeds in the beds (tool 1). Four crops, each with its own pace and
  price: Lettuce (fast, cheap), Carrot, Tomato, Pumpkin (slow, valuable).
  The season's favourite crops sell for ×1.5.
- **Water** with the can (tool 2). Crops only grow while the soil is damp;
  the well refills every morning, and overnight rain helps.
- **Hoe** weeds (tool 3) — they slow growth — and clear withered crops.
- **Harvest** ripe crops (tool 4) for coins.
- **Spray** aphids (tool 5) before they wither a crop overnight.

Watch out: weeds sprout and aphids arrive each morning. A crop left dry
stalls; a crop left with pests withers. Reach the season goal to complete the
season with up to 3 stars — beat all four seasons to become Garden Master.

**Controls:** mouse + keys `1–5` select tools, `Q/W/E/R` quick-pick a seed,
`Space` ends the day, `P` pauses, `R` restarts, `M` mutes the sound.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no external assets — plain Canvas 2D,
WebAudio bleeps, and your mouse. `main.ts` (Node 22, standard library only)
copies `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR` and writes
`dossier.json` with the kit's `buildDossier`.

## Screenshots

Deterministic staging: `?shot=start|play|harvest|end&seed=1` rebuilds each
scene from the seeded RNG by playing the real rules forward — see
`game/src/shots.js`.

| Shot | Scene |
| --- | --- |
| `1-start.jpg` | Title screen over a fresh garden |
| `2-play.jpg` | Mid-action watering, mixed growth, weeds + a pest |
| `3-harvest.jpg` | Full garden, ripe crops, harvest in progress |
| `4-end.jpg` | Season-complete screen, 3 stars |

## Layout

- `game/src/config.js` — crops, seasons, tuning
- `game/src/random.js` — seeded RNG
- `game/src/world.js` — rules and state (plant/water/harvest, days, seasons)
- `game/src/render.js` — all Canvas drawing (HUD, beds, crops, overlays)
- `game/src/input.js` — mouse + keyboard
- `game/src/audio.js` — WebAudio sound effects
- `game/src/shots.js` — deterministic screenshot staging
- `game/src/main.js` — boot + game loop
