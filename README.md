[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Baekdegil/best-physics-sandbox-game-20261129-0300-entry/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Baekdegil/best-physics-sandbox-game-20261129-0300-entry/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

# Tumbleworks — a physics sandbox

Build it. Break it. Beat it. A complete 2D physics sandbox game that runs
offline in a desktop browser from its own static files — no build step, no
network.

## The game

A small custom physics engine (gravity, impulse collisions with friction and
restitution, distance/rope/pin/spring joints, wheel motors, buoyant
balloons) powers a building yard:

- **Build toolbar** — blocks, planks, beams, balls, wheels, balloons,
  ropes, springs, pins and bombs in six materials (wood, steel, rubber,
  ice, stone, glass — glass shatters on a hard hit). Scroll to rotate, drag to place, grab and throw parts with
  the mouse. Grid snap lines parts up on a 20 px grid with 15° rotation
  steps, so towers stand straight.
- **Five challenges with live readouts** — stack a tower past the red line
  (11.5 m), bridge the gap so the cart can cross, drive the cart to the
  finish flag, float a balloon past the sky line, and topple the stone
  fort on its ledge past the flag. A Tumble Score totals
  your best tower, bridge span, cart run, sky lift, siege progress and standing time.
  Balloons never count toward the tower or the bridge — they float, so
  they would hand you both for free.
- **Break it** — a crane with a wrecking ball, bombs, Moon and zero gravity,
  wind, a storm mode with gusts and rain that pushes light parts around,
  slow-mo, screen shake on explosions, and joints that creak, glow
  red under strain and snap. Springs stretch, oscillate and settle; ropes
  sag; balloons lift whatever you tie to them.
- **Feel** — weighty impacts, dust and debris particles, synthesised thuds,
  creaks, booms and fanfares (Web Audio, no audio files).

## Play

Serve `game/` with any static server, or run `node serve.ts` and open
http://localhost:8080. Keyboard: `1–0` tools, `B` balloon, `S` spring,
scroll rotates, `G` gravity, `W` wind, `T` storm, `Space` pause, `Ctrl+Z` undo,
`D` drops the wrecking ball.

## Entry

Built for the make.fun bounty
[best-physics-sandbox-game-20261129-0300](https://make.fun/c/best-physics-sandbox-game-20261129-0300).
`main.ts` hands the game in; `vendor/makefun-game.ts` is the kit's copy,
unchanged. Screenshots under `screenshots/` are real renders of this game's
own code in desktop Chrome.
