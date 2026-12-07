# space-exploration-game-20261207-v4

**ECHOES OF THE VOID** — an original space exploration + survival + discovery game for the make.fun bounty [best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

![Bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)
![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/freysiatiara/space-exploration-game-20261207-v4/rank.svg)
![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/freysiatiara/space-exploration-game-20261207-v4/reward.svg)

## The game

You are the captain of the survey ship Kestrel, left behind in an uncharted sector
by a Signal that counts down in a language of light. Chart 18 locations across a
seeded procedural galaxy, land on alien worlds, and decode the Signal before your
8-minute mission clock — or your fuel — runs out.

- **Galaxy navigation** — 18 seeded locations (planets, ruins, wrecks, anomalies,
  asteroid belts, a comet trail) plus one hidden source; click a star to auto-fly,
  or thrust with real inertia and drift.
- **Echo Scanner (SPACE)** — a pulse ring expands from your ship and reveals
  hidden locations and signals. Hold **E** near a location to scan it.
- **Planet exploration (F to land)** — drive a survey probe across 6 surface
  archetypes, survey 3 markers per world, dodge hazard zones, collect minerals.
- **Resources that matter** — fuel, energy, hull, cargo, data, credits. Fuel
  out while drifting = stranded. Hull 0 = lost. Dock at Kestrel Dock to refuel.
- **18 original discoveries** — artefacts, ruins, alien life, science, each with
  a rarity, a data reward and a place in the exploration log.
- **Progression** — 4 upgrade tracks (Scanner, Engine, Cargo, Plating) bought
  with data; 3 Echo Fragments unseal the Veil, where the Signal's source waits.
- **Win / lose** — decode the Source to win; fuel, hull or clock can end the run.

Controls: WASD / arrows thrust · SHIFT brake · SPACE echo pulse · hold E scan ·
F land / dock · T lift off · U upgrades · P pause · R restart · M mute.
Procedural Web Audio (engine, pulse, discovery chime, ambience) with mute.
Best expedition saved locally. No network requests at runtime; all assets local.

## Run it

Open `game/index.html` in a desktop browser (or serve the repo root statically).
No build step. `main.ts` (Node 22 stdlib only) packs `game/` + `screenshots/`
into `/output` with `dossier.json` via the vendored make.fun library:

```
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Structure

`game/index.html` + `game/src/`: `config`, `random` (seeded RNG), `galaxy`
(world gen + codex), `state` (rules/resources/upgrades), `ship` (physics),
`scanner` (echo pulse + scan + landing), `surface` (planet exploration),
`render` (all drawing), `input`, `audio` (Web Audio synth), `save`, `shots`
(screenshot scenes), `main` (loop + flow).

## License

MIT — see `LICENSE` (SPDX-License-Identifier: MIT).
