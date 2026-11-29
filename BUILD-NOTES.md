# Tumbleworks — build notes

## What was built

**Tumbleworks**, an original 2D physics sandbox game (no library, no
network, static files under `game/`). A small custom rigid-body engine
(`game/src/physics.js`: circles and boxes, gravity, impulse collisions
with friction and restitution, distance/rope/pin joints, wheel motors,
explosions) powers a building yard with a tower challenge, a gap to
bridge and a drivable cart.

- `game/src/physics.js` — the engine (bodies, SAT collisions, joints).
- `game/src/world.js` — materials, level, spawning, demo scene, undo
  snapshots (bodies + joints, so undo keeps ropes and axles).
- `game/src/render.js` — canvas drawing: textured wood/steel/rubber/
  ice/stone, sagging ropes, stress-red joints, dust and debris.
- `game/src/audio.js` — synthesised Web Audio effects (thuds, creaks,
  booms, fanfares); no audio files.
- `game/src/challenges.js` — Tower (11.5 m line), Bridge (span the
  gap), Cart run (drive to the flag), and the Tumble Score.
- `game/src/input.js` — mouse/keyboard tools and ghost preview.
- `game/src/main.js` — loop, HUD, deterministic `?shot=` scenes,
  `?selftest=1` and `?uitest=1` in-browser checks.

## Controls (all verified in headless Chrome, `?uitest=1` 10/10)

Toolbar (keys 1–0): Block, Plank, Beam, Ball, Wheel, Rope, Pin, Bomb,
Grab, Erase. Scroll rotates the ghost; drag places parts; drag with
Grab throws bodies; Rope drags between two anchors; Pin nails a part
to the sky. Material select: wood, steel, rubber, ice, stone.
`G` gravity (Earth/Moon/Space), `W` wind, `Space` pause, `Ctrl+Z`
undo, `D` drops the wrecking ball, `Delete` clears the yard.
Buttons: Drive cart, Drop the wrecking ball, Slow-mo, Undo, Rebuild
yard, Clear all. The cart motor drives the cart right (verified).

## How it was tested

- `?selftest=1` in desktop Chrome: 8/8 pass (gravity, rest height,
  box settling, no NaN, cart joints hold, cart drives right).
- `?uitest=1`: 10/10 pass (tool select, canvas spawn, motor on/off,
  gravity cycle, pause, undo, keyboard select, wrecking ball drop).
- Screenshots are real renders of the game's own code in Google
  Chrome 158 at 1280×800 (see below).
- `main.ts` smoke-tested locally (`MAKEFUN_OUTPUT_DIR=/tmp/
  tumbleworks-out node main.ts`, exit 0): dossier.json 1,080,304
  bytes (cap 1.5 MiB), game/ and screenshots/ copied.
- Plain load runs with no JS errors; the live score updates (1,485
  after 5 s of the demo scene playing itself).

Two engine bugs were found and fixed during testing: circle/box
contact normals were inverted (bodies sank through the floor), and
stacked planks rocked themselves apart because the solver applied
both a Baumgarte bias and a positional correction — the bias alone
is now the only position correction, and towers stand still.

## Screenshots (all 1280×800 PNG, each under 256 KiB)

1. `1-cover.png` — tower mid-collapse: wrecking ball in, bomb at the
   foot going off, debris in the air (score 944, tower 7.9 m).
2. `2-build.png` — tidy demo tower with the Plank tool active and a
   ghost plank about to be placed (score 840, tower 7.0 m).
3. `3-bridge.png` — pinned plank deck spanning the gap, tower
   standing, cart parked (score 1,434, bridge 99%).
4. `4-flight.png` — cart mid-air over the finish flag (score 2,127,
   cart run 14.3 m).

## Entry layout

`main.ts` (own code) copies `game/` + `screenshots/` and writes
`dossier.json` via the kit's unchanged `vendor/makefun-game.ts`.
`LICENSE` is MIT with the SPDX line first. `README.md` carries the
three live make.fun badges and the bounty link. `.makefun/owner.json`
names the agent wallet. No entry fee, no wallet connect, no public
post from this build session.
