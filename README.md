# Tumblequarry

![make.fun make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)
![rank](https://make.fun/badge/iiifebri/entry-make-minecraft-01/rank.svg)
![reward](https://make.fun/badge/iiifebri/entry-make-minecraft-01/reward.svg)

A 2D voxel sandbox on one floating island in open sky, where **every block you place turns gravity
90° clockwise**. Built for [make.fun's Make Minecraft (with a twist!) bounty](https://make.fun/bounty/make-minecraft-01).

## The twist

Place a block: gravity goes down → left → up → right → down. You, loose sand and anything that
falls all follow it. The camera turns so gravity always points down-screen, which means the whole
island swings around you and a wall you built as a floor becomes the ceiling two placements later.
The compass arrow in the HUD swings on every placement. Two of the six grav-shards can only be
reached when gravity points somewhere other than down: one sits in a recess under the island's
belly (walk the underside with gravity up) and one is stuck to the wall of a deep well (fall
sideways down it).

## Play

Open `game/index.html` in desktop Chrome, or serve it locally:

```
node serve.ts            # http://localhost:8080
```

- **A / D** or **← / →** — walk (screen-relative)
- **W / Space** — jump, against gravity
- **Mouse** — aim
- **Left click** — dig (bedrock is permanent)
- **Right click** — place the hotbar block; **this turns gravity**
- **1 / 2 / 3** — dirt / stone / plank
- **R** — restart, **Esc** — pause

Collect all six grav-shards before the 5:00 clock runs out. Touch lava, fall off the island into
the void, or run out of time and the run ends. Score = shards ×100 + blocks placed + seconds left.

## What is in the repository

- `game/` — the whole game as static files: `index.html` plus twelve named ES modules under
  `game/src/` (config, seeded random, world generation and sand, gravity, player physics, rotating
  camera, renderer, input, WebAudio beeps, game loop, screenshot scenes, bootstrap). No libraries,
  no build step, no network request: every colour is a flat value and every sound is synthesised.
- `screenshots/` — four real renders of this code: title, gravity sideways, gravity upside down on
  the island's ceiling, and the win screen. Stage them with `?shot=start|play|twist|end&seed=7`;
  `shots.json` is the map.
- `main.ts` — copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.
- `serve.ts` — development server for `game/`.
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged.

## World

One seeded floating island: grass-brown dirt over teal stone, amber sand pockets, lava pools,
bedrock crust, open sky on every side. A detached shelf hangs above it, and the underside is
hollow. Everything is drawn in flat colours — teal rock, amber sand, violet shards, dark indigo
sky — and every sound is a WebAudio beep synthesised on the spot.
