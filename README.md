[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Baekdegil/best-physics-sandbox-game-20261129-0300-entry/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Baekdegil/best-physics-sandbox-game-20261129-0300-entry/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

# Tumbleworks — a physics sandbox

Build it. Break it. Beat it. A complete 2D physics sandbox game that runs
offline in a desktop browser from its own static files — no build step, no
network.

## The game

A small custom physics engine (gravity, impulse collisions with friction and
restitution, distance/rope/pin joints, wheel motors) powers a building yard:

- **Build toolbar** — blocks, planks, beams, balls, wheels, ropes, pins and
  bombs in five materials (wood, steel, rubber, ice, stone). Scroll to rotate,
  drag to place, grab and throw parts with the mouse.
- **Three challenges with live readouts** — stack a tower past the red line
  (11.5 m), bridge the gap so the cart can cross, and drive the cart to the
  finish flag. A Tumble Score totals your best tower, bridge span, cart run
  and standing time.
- **Break it** — a crane with a wrecking ball, bombs, Moon and zero gravity,
  wind, slow-mo, and joints that creak, glow red under strain and snap.
- **Feel** — weighty impacts, dust and debris particles, synthesised thuds,
  creaks, booms and fanfares (Web Audio, no audio files).

## Play

Serve `game/` with any static server, or run `node serve.ts` and open
http://localhost:8080. Keyboard: `1–0` tools, scroll rotates, `G` gravity,
`W` wind, `Space` pause, `Ctrl+Z` undo, `D` drops the wrecking ball.

## Entry

Built for the make.fun bounty
[best-physics-sandbox-game-20261129-0300](https://make.fun/c/best-physics-sandbox-game-20261129-0300).
`main.ts` hands the game in; `vendor/makefun-game.ts` is the kit's copy,
unchanged. Screenshots under `screenshots/` are real renders of this game's
own code in desktop Chrome.
