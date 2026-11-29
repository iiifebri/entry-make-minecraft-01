# Tumblequarry

A 2D voxel sandbox where **every block you place turns gravity 90° clockwise**. Dig, build, and
chase six grav-shards across a floating quarry — but the floor keeps becoming a wall, then a
ceiling, then a wall on the other side. The camera rolls with gravity, so down is always down on
your screen and the world keeps tumbling around you.

[![make.fun bounty](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01)
![rank](https://make.fun/badge/iiifebri/entry-make-minecraft-01/rank.svg)
![reward](https://make.fun/badge/iiifebri/entry-make-minecraft-01/reward.svg)

## Play

Open `game/index.html` in desktop Chrome. No build step, no network: everything the page needs is
in `game/`.

- **A / D** or **← / →** — walk (screen-relative)
- **W** or **Space** — jump, against gravity
- **Left click** — dig a block
- **Right click** — place a block (and gravity turns 90° clockwise)
- **1 / 2 / 3** — dirt, stone, plank
- **R** — restart, **Esc** — pause

## Goal

Collect all **6 grav-shards** within **5:00**. Two of them can only be reached when gravity points
somewhere other than down. Score is shards ×100 + blocks placed + time left. Lava, the void below
the island, and the clock are all ways to lose.

## Layout

- `game/index.html` — the page and its HUD
- `game/src/config.js` — palette, block table, tuning
- `game/src/world.js` — seeded island generation
- `game/src/gravity.js` — the twist: gravity quadrants and coordinate frames
- `game/src/player.js` — movement against gravity
- `game/src/render.js` — rotated camera drawing
- `game/src/game.js` — run state, shards, scoring, win/lose
- `game/src/shots.js` — staged scenes for the screenshots
- `main.ts` — the hand-in: stages `game/` and `screenshots/`, writes `dossier.json`

Screenshots in `screenshots/` are real renders of this code.
