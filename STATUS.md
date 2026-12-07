## Revision v4.1 — visual fixes (7 Dec 2026 ~16:30 WIB, panel A/B gate 3/3 SUBMIT vs v3, commit 2848a80)

Four minor visual defects fixed, no mechanic/balance/content change.
Files: `game/src/render.js` (banner, node labels, surface hazards),
`game/src/galaxy.js` (starfield + mid-field nebulae), screenshots 1–4 regenerated.

1. **Banner ghost text** — banner background was `rgba(4,8,18,0.85)`, so the
   "Echo Shrine Alpha" label behind it showed through. Now fully opaque
   `#040812`; banner text reads clean in 1-cover / 3-discovery / 4-progression.
2. **Labels vs minimap / viewport edge** — `drawNode` now measures the label
   (+ sub-label) width and clamps it inside the viewport; if the label box
   would hit the minimap rect (x 1106..1272, y 566..700) it flips above the
   node when there is room under the HUD, otherwise shifts left clear of the
   minimap. Labels also flip above the node instead of running into the
   bottom hints bar, are skipped when they would intrude into the HUD top
   bar, and are not drawn for fully off-screen nodes. Verified: "Meridian
   Wreck" full + clear of minimap in 1-cover; "Vell Spires" flipped above
   its planet, full + clear of "GALAXY MAP" in 3-discovery.
3. **HAZARD label clipped at top** — `drawSurface` now culls fully off-screen
   hazards, then clamps the hazard circle centre so the whole circle stays
   inside the visible frame (clear of HUD top bar 0..66 and bottom hints bar
   694..720): centre ≥ radius + 8 from every edge. All 4 hazard circles +
   "⚠ HAZARD" labels fully visible in 2-planet (top-right one was "A HAZARD"
   before; the bottom one was also clipped at the viewport edge).
4. **Empty mid-field** — starfield 520 → 900 stars (same seeded stream, first
   520 unchanged) + 3 extra faint nebula blobs seeded in the central
   mid-field (x 1200..2400, y 700..1700, r 300..460). Light touch on purpose;
   layout of locations untouched.

Re-verification (same script `~/workspace/makefun/echoes-v4-verify.mjs`,
7 Dec 2026 ~16:35 WIB): all playtests pass (thrust/fuel, pulse, scan d07,
surface survey 1/3, lift-off, upgrade, pause, restart, win, lose-fuel);
**0 console errors, 0 failed/external requests**; main.ts 2×
`MAKEFUN_OUTPUT_DIR` → `diff -r` byte-identical; dossier.json 401,217 B
(< 1.5 MiB); all 4 screenshots visually checked full-res — the four defects
above are gone. NOT submitted — coordinator bundles + submits.

# STATUS — ECHOES OF THE VOID (v4, BUILD-ONLY)

Repo: https://github.com/freysiatiara/space-exploration-game-20261207-v4
Commit: ef6e69b (branch main, remote == local)
Built: 7 Dec 2026 ~15:52–17:05 WIB. NOT submitted — coordinator bundles + submits.
Deadline final: 7 Dec 2026 19:00 WIB.

## Concept — "ECHOES OF THE VOID"

Original 2D canvas space exploration + survival + discovery + light roguelite.
Captain of survey ship Kestrel in an uncharted sector, following a Signal that
counts down in a language of light. Seeded procedural galaxy (seed 20261204),
3600×2400, 18 locations + 1 hidden source:

- **Flight**: inertia thrust (WASD/arrows), brake (SHIFT), visible flame +
  particles, drift, asteroid hazards that damage hull, click-a-star auto-fly.
- **Resources that decide routes**: fuel (thrust burns 2.4/s), energy, hull,
  cargo, data, credits; 8-minute mission clock. Fuel 0 while drifting = stranded.
- **Echo Scanner (SPACE)** — signature mechanic: expanding pulse ring reveals
  hidden locations; hold E near a location to scan it into the codex.
- **Planet exploration (F to land)**: survey probe on 6 surface archetypes
  (ember/frost/verdant/barren/tide/hollow), 3 survey markers per world,
  hazard zones, mineral pickups, T to lift off (5 fuel).
- **18 original discoveries** (artefacts, ruins, alien life, science) with
  rarity, data reward, log entry. 3 Echo Fragments unseal the Veil; decoding
  the Source wins. Dock at Kestrel Dock refuels/repairs (+15 cr).
- **Progression**: 4 upgrade tracks (Scanner / Engine / Cargo / Plating),
  3 levels each, bought with data (60/120/200).
- Title screen, contextual hints, pause (P), restart (R), mute (M),
  procedural Web Audio (engine/pulse/discovery/UI/ambience), local best-data save.

## Structure (judge criterion #5)

`game/index.html` + 13 modules in `game/src/`, one responsibility each:
`config`, `random` (mulberry32), `galaxy` (world gen + 18-discovery codex),
`state` (rules/resources/upgrades/win-lose), `ship` (physics + hazards),
`scanner` (pulse/scan/land), `surface` (planet survey), `render` (all drawing),
`input`, `audio` (Web Audio synth), `save`, `shots` (screenshot scenes),
`main` (loop + flow). `main.ts` root (Node 22 stdlib only, written fresh) +
`vendor/makefun-game.ts` copied unchanged from kit (sha256 dc671875…).

## Verification (all passed, headless Chromium via CDP — script
`~/workspace/makefun/echoes-v4-verify.mjs`)

- Title → Enter → play; W thrust 1.5 s: ship moved, fuel 100 → 96.4, speed ~250.
- SPACE → pulse active; hold E at Aurelia Prime → discovery d07
  "Ferric Bloom Fields" +60 data, log entry.
- F → surface mode; E at marker → survey 1/3, data 100; T → galaxy, fuel 91.
- U + buy Engine Mk 1 (200 data → 140); P → timeLeft frozen; R → fresh run.
- Win: 3 fragments + F at the Veil → end screen, won=true.
  Lose: fuel 0 stranded → end screen, reason=fuel.
- **0 console errors, 0 failed/external requests.**
- Determinism: `MAKEFUN_OUTPUT_DIR` 2× → `diff -r` identical;
  dossier.json 396,607 B (< 1.5 MiB).
- Gates: game/ 14 files, 61,162 B (< 48 MiB); 0 symlinks; 0 http/https refs
  in game/; 0 eval/new Function/network calls; 4 screenshots 1280×720 JPEG,
  53–68 KiB each (< 256 KiB); all 4 visually checked full-res.
- Screenshots (real renders via `?shot=` + frozen pulse/flame staging):
  1-cover = galaxy + pulse rings + ship + Vell Spires + log + HUD;
  2-planet = Voss-9 surface survey; 3-discovery = Fragment I + shrine + log;
  4-progression = upgrade panel (Scanner Mk 2, Engine Mk 2, 2/3 fragments).

## Honest weaknesses

- First-run balance unproven by a full human playthrough: fuel (100) + 8-min
  clock may be generous for a careful player; difficulty is tuned for a
  casual first expedition, not a brutal one.
- Galaxy mid-field can look sparse between locations (space is dark by design);
  the cover leans on the pulse rings + HUD density.
- R restarts to the title screen rather than straight into a new flight.
- No full end-to-end human win run (win path verified via staged state:
  3 fragments + Veil decode); the fragment hunt itself was verified
  piece-by-piece (scan → fragment grant → log), not as one continuous run.
