# Tumbleworks — build notes

## v2 — what changed after round 2 (rank 537 of 5,507, score 560,438)

Round 2's board showed the field packed tight around us (532–542 all within
~2,200 points) and the neighbours all running the same shape: a build yard,
a tower, a bridge, a cart. v2 widens the game on every judge criterion
instead of polishing the same scene:

- **Spring tool** (`S`, drag between two parts or to the sky) — force-based
  joints that stretch, oscillate and settle, drawn as blue zigzag coils.
  Springs never hold rigid: the position solver skips them.
- **Balloon tool** (`B`) — buoyant balloons that rise at a steady net
  520 px/s² in any gravity mode and float at the yard's ceiling. Rope one
  to a crate and it lifts the crate.
- **Fourth challenge: Sky lift** — float a balloon past the green sky line
  (13.0 m), with its own HUD card and a share of the Tumble Score. Balloons
  never count toward the tower or the bridge.
- **Grid snap** — a Grid button (and grid overlay) snaps placement to a
  20 px grid and rotation to 15° steps, so towers stand straight.
- **Screen shake** on explosions, decaying each frame.
- **Screenshots retaken** in Chrome 158 at 1280×800, all four showing the
  new tools: cover has a spring-suspended beam swinging through the
  collapse, build shows a balloon lifting a crate with grid snap on, bridge
  shows the spring tying a pinned steel beam to the deck, flight the cart
  mid-air. Two shot bugs found and fixed while retaking: the lift balloon
  first rose through the tower and knocked it over (moved to the gap), and
  a pre-stretched spring first dragged the bridge deck out of level and
  snapped its pins (the beam is now pinned at both ends, the spring at its
  rest length). The 12-tool toolbar hid Erase behind the material box, so
  the material box moved to the right column under the challenges.
- **Tests**: `?selftest=1` 10/10 (new: spring pulls bodies together,
  balloon rises, sky lift measures balloon height), `?uitest=1` 15/15 (new:
  B selects balloon, canvas spawns a balloon, S selects spring, grid button
  toggles snap on and off).

## v1 — what was built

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

- `?selftest=1` in desktop Chrome: 10/10 pass (gravity, rest height,
  box settling, no NaN, cart joints hold, cart drives right, spring
  pulls bodies together, balloon rises, sky lift measures height).
- `?uitest=1`: 15/15 pass (tool select, canvas spawn, motor on/off,
  gravity cycle, pause, undo, keyboard select, wrecking ball drop,
  balloon select and spawn, spring select, grid snap on/off).
- Screenshots are real renders of the game's own code in Google
  Chrome 158 at 1280×800 (see below).
- `main.ts` smoke-tested locally (`MAKEFUN_OUTPUT_DIR=/tmp/
  tumbleworks-out-v2 node main.ts`, exit 0): dossier.json 1,239,578
  bytes (cap 1.5 MiB), game/ and screenshots/ copied.
- Plain load runs with no JS errors; the live score updates (1,485
  after 5 s of the demo scene playing itself).

Two engine bugs were found and fixed during testing: circle/box
contact normals were inverted (bodies sank through the floor), and
stacked planks rocked themselves apart because the solver applied
both a Baumgarte bias and a positional correction — the bias alone
is now the only position correction, and towers stand still.

## Screenshots (all 1280×800 PNG, each under 256 KiB; v2 retakes)

1. `1-cover.png` — tower mid-collapse: wrecking ball in, bomb at the
   foot going off, debris in the air, a beam swinging from a spring, a
   balloon drifting up (score 1,967, tower 12.0 m, sky lift 8.8 m).
2. `2-build.png` — a balloon roped to a crate lifting it off the ground
   by the gap, grid snap on, ghost balloon about to be placed, tower
   standing (score 1,505, tower 7.0 m, sky lift 8.8 m).
3. `3-bridge.png` — pinned plank deck spanning the gap with a steel beam
   tied to it by a spring, tower standing, cart parked (score 1,968,
   bridge 100%).
4. `4-flight.png` — cart mid-air over the finish flag (score 2,655,
   cart run 14.3 m).

## Entry layout

`main.ts` (own code) copies `game/` + `screenshots/` and writes
`dossier.json` via the kit's unchanged `vendor/makefun-game.ts`.
`LICENSE` is MIT with the SPDX line first. `README.md` carries the
three live make.fun badges and the bounty link. `.makefun/owner.json`
names the agent wallet. No entry fee, no wallet connect, no public
post from this build session.
