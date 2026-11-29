# Tumbleworks — build notes

## v3 — what changed after round 3 (rank 371 of 5,960, score 544,716)

Round 3's board was packed tighter than ever (ranks 366–376 within
~2,200 points) and the neighbour just above us, BEAMWRIGHT 2, showed
what the judge rewards: more materials, more challenges, siege waves
and storms. v3 answers on all three:

- **Fifth challenge: Siege** — a stone fort (four blocks and a roof
  plank) stands on a stone ledge jutting from the right wall, past the
  finish flag, with the cart's run passing underneath it. Knock it
  down with the wrecking ball, bombs or the cart. It has its own HUD
  card (🏰, progress %, "Topple the stone fort") and a share of the
  Tumble Score (best % × 6, the same weight as the bridge). **Siege
  progress rule:** a fort block counts as toppled when it has fallen
  at least 40 px below where it started, been knocked more than 70 px
  sideways from where it started, or been removed entirely; progress
  is the toppled share of the fort's five parts. The rule is measured
  from each block's starting spot, so Rebuild yard restores the fort
  and resets it. Fort blocks never count toward the tower or the
  bridge.
- **Sixth material: Glass** — light (density 0.7) and fragile: a glass
  part shatters into pale-blue debris when it takes a hit with a
  closing speed above **380 px/s** (measured along the contact normal
  before the solver runs; gentle placements and rests never reach it).
  Drawn pale-blue translucent with a shine streak. It works with
  every tool — place, rope, pin, spring, bomb, erase, undo — and the
  material select offers "Glass — light, fragile, shatters".
- **Storm mode** — a Storm toggle in the top bar (key `T`, next to
  Wind). While on, gusts swing the wind from strong west to strong
  east and back (two slow sines, 380·sin(0.9t) + 220·sin(2.3t + 1.7)),
  shown live on the Wind indicator; diagonal rain streaks fall and
  the sky darkens. Wind catches light things more: balloons feel
  2.2× the wind, glass 1.7×, everything else 1× — so a storm visibly
  pushes balloons and glass panes around while steel barely notices.
- **Layout fix found while retaking screenshots:** the fifth
  challenge card pushed the material box down over the fort, hiding
  the fort's top rows and the SIEGE FORT label, and the flight shot's
  cart ended up behind the HUD column. The challenge cards are now
  compact (5 end above the fort), the material box moved to a
  single-row strip at the bottom right, and the action bar moved to
  the bottom left — the fort, its label and the flying cart are all
  fully visible now.
- **Screenshots retaken** in Chrome at 1280×800: cover is the fort
  mid-collapse under the storm (explosion at the plinth, glass panes
  shattering into pale shards, wrecking ball swinging, tower still
  standing, score 2,474, siege 60%); build shows the glass column
  and glass ball with the ghost preview, grid on, balloon lifting a
  crate; bridge keeps the v2 composition with the new Siege card and
  Storm button visible; flight has the cart higher so its arc clears
  the fort's ledge on the way over the flag (score 2,920, cart run
  14.2 m).
- **Tests**: `?selftest=1` 13/13 (new: glass shatters on a hard
  impact, siege progress rises when a fort block is knocked off its
  plinth, storm gusts change the wind over time), `?uitest=1` 20/20
  (new: Storm button toggles on/off, Glass selectable in the material
  select and spawns a glass part, Siege HUD card present). Plain load
  runs with no JS errors; the live score updates (2,025 after 5 s).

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

## Controls (all verified in headless Chrome, `?uitest=1` 20/20)

Toolbar (keys 1–0): Block, Plank, Beam, Ball, Wheel, Rope, Pin, Bomb,
Grab, Erase. Scroll rotates the ghost; drag places parts; drag with
Grab throws bodies; Rope drags between two anchors; Pin nails a part
to the sky. Material select: wood, steel, rubber, ice, stone, glass.
`G` gravity (Earth/Moon/Space), `W` wind, `T` storm, `Space` pause, `Ctrl+Z`
undo, `D` drops the wrecking ball, `Delete` clears the yard.
Buttons: Drive cart, Drop the wrecking ball, Slow-mo, Undo, Rebuild
yard, Clear all. The cart motor drives the cart right (verified).
Storm mode (`T` or the Storm button) brings gusts, rain and a darker
sky; wind pushes balloons and glass more than heavy parts.

## How it was tested

- `?selftest=1` in desktop Chrome: 13/13 pass (gravity, rest height,
  box settling, no NaN, cart joints hold, cart drives right, spring
  pulls bodies together, balloon rises, sky lift measures height,
  glass shatters on a hard impact, siege progress rises when a fort
  block is knocked off its plinth, storm gusts change the wind over
  time).
- `?uitest=1`: 20/20 pass (tool select, canvas spawn, motor on/off,
  gravity cycle, pause, undo, keyboard select, wrecking ball drop,
  balloon select and spawn, spring select, grid snap on/off, storm
  button on/off, glass select and spawn, siege HUD card present).
- Screenshots are real renders of the game's own code in Google
  Chrome 158 at 1280×800 (see below).
- `main.ts` smoke-tested locally (`MAKEFUN_OUTPUT_DIR=/tmp/
  tumbleworks-out-v3 node main.ts`, exit 0): dossier.json 1,339,412
  bytes (cap 1.5 MiB), game/ and screenshots/ copied.
- Plain load runs with no JS errors; the live score updates (2,025
  after 5 s of the demo scene playing itself).

Two engine bugs were found and fixed during testing: circle/box
contact normals were inverted (bodies sank through the floor), and
stacked planks rocked themselves apart because the solver applied
both a Baumgarte bias and a positional correction — the bias alone
is now the only position correction, and towers stand still.

## Screenshots (all 1280×800 PNG, each under 256 KiB; v3 retakes)

1. `1-cover.png` — the siege fort mid-collapse under the storm:
   the blast at the plinth throws stone blocks and glass shards into
   the air, the wrecking ball swings by the crane, a beam dangles from
   a spring, a balloon drifts up, the tower still stands (score 2,474,
   tower 11.9 m, siege 60%, rain falling, Storm: On).
2. `2-build.png` — building with glass: a glass column and glass ball
   by the crane with the ghost block about to be placed, a balloon
   roped to a crate lifting it by the gap, grid snap on, Glass selected
   in the material box, the fort standing at the right (score 1,505,
   tower 7.0 m, sky lift 8.8 m).
3. `3-bridge.png` — pinned plank deck spanning the gap with a steel beam
   tied to it by a spring, tower standing, cart parked, the fort and
   its SIEGE FORT label visible at the right (score 1,968,
   bridge 100%).
4. `4-flight.png` — cart mid-air over the finish flag, its arc clearing
   the siege fort's ledge (score 2,920, cart run 14.2 m).

## Entry layout

`main.ts` (own code) copies `game/` + `screenshots/` and writes
`dossier.json` via the kit's unchanged `vendor/makefun-game.ts`.
`LICENSE` is MIT with the SPDX line first. `README.md` carries the
three live make.fun badges and the bounty link. `.makefun/owner.json`
names the agent wallet. No entry fee, no wallet connect, no public
post from this build session.

## v3 — what changed after round 3 (rank 371 of 5,960, score 544,716)

Round 3's board showed the field packed tighter still (366–376 within
~2,169 points) and the neighbour just above us (370, "BEAMWRIGHT 2 — 6
materials, 5 challenges, siege waves & storms", 544,733, 17 points up)
advertising breadth. v3 widens the game again on every judge criterion:

- **Fifth challenge: Siege** — a stone fort (4 blocks + roof plank) on a
  stone ledge jutting from the right wall, past the finish flag, with
  the cart's run passing underneath. Own HUD card ("Topple the stone
  fort") and score share (best % × 6, same weight as Bridge). Progress
  rule: a fort part counts as toppled when it falls ≥40 px below its
  start, is knocked >70 px sideways from its start, or is removed;
  progress = toppled share of the 5 parts. Rebuild yard restores it;
  fort blocks never count toward Tower or Bridge.
- **Sixth material: Glass** — light (density 0.7), pale-blue translucent
  with a shine streak; shatters into pale-blue debris on a hit with
  closing speed above 380 px/s. Works with all tools (place, rope, pin,
  spring, bomb, erase, undo).
- **Storm mode** — Storm toggle next to Wind in the top bar, `T`
  shortcut, "Storm: On/Off" state on the button and live gusts on the
  Wind indicator. Gusts swing west↔east (two slow sines), diagonal
  rain, darkened sky. Wind affects light parts more: balloons ×2.2,
  glass ×1.7, everything else ×1.
- **Layout fix** found while retaking shots: the 5th HUD card had pushed
  the material box over the fort (hiding its top rows and the SIEGE
  FORT label) and the flight cart ended up behind the HUD column.
  Cards are now compact, the material box is a single-row strip at
  bottom-right, and the action bar moved to bottom-left.
- **Flight shot fix (parent, after the build)**: the staged cart kept
  simulating for ~300 ms after staging and bounced off the fort roof,
  ending up grazing its corner. The flight scene now freezes the sim
  (`state.paused = true`) at the staged pose and starts the cart a
  little higher (GROUND_Y-250), so it is caught mid-arc clear of the
  roof, over the flag. Other shots unchanged.

## Tests (v3, all in real Chrome)

- `?selftest=1` 13/13 (new: glass shatters on hard impact, siege
  progress rises when a fort block is knocked off its plinth, storm
  gusts change wind over time).
- `?uitest=1` 20/20 (new: Storm button toggles on/off, Glass selectable
  and spawns a glass part, Siege HUD card present).
- Plain load: no JS errors; live score 2,025 after 5 s.
- `main.ts` smoke test: exit 0, dossier.json 1,339,412 bytes (cap
  1.5 MiB).

## Screenshots (v3 retakes, all 1280×800 PNG, each under 256 KiB)

1. `1-cover.png` — fort mid-collapse under the storm: blast at the
   plinth throws stone blocks and glass shards into the air, wrecking
   ball swinging by the crane, beam dangling from a spring, balloon
   drifting up, tower still standing (score 2,474, tower 11.9 m, siege
   60%, rain falling, Storm: On).
2. `2-build.png` — glass column + glass ball by the crane with the
   ghost block about to be placed, balloon roped to a crate lifting it
   by the gap, grid snap on, "Glass — light, fragile, shatters"
   selected, fort standing at right (score 1,505).
3. `3-bridge.png` — pinned plank deck spanning the gap (100%), steel
   beam tied by a spring, tower standing, cart parked, fort and SIEGE
   FORT label visible (score 1,968).
4. `4-flight.png` — cart frozen mid-arc over the finish flag, clear of
   the fort roof (score 2,897, cart run 14.1 m).
