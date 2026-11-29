// world.js — materials, the level, spawning parts and the demo scene.
// Tumbleworks' world: a left building yard, a gap to bridge, a right
// yard with a ramp and a finish flag, and a crane with a wrecking ball.

import {
  addBody,
  addJoint,
  makeBody,
  makeJoint,
  makeWorld,
} from './physics.js';

export const WORLD_W = 1280;
export const WORLD_H = 800;
export const GROUND_Y = 700;
export const PIT_LEFT = 760;
export const PIT_RIGHT = 1040;
export const PIT_FLOOR_Y = 786;
export const FLAG_X = 1215;
export const TOWER_LINE_Y = 240;
export const SKY_LINE_Y = 180;
export const CART_START_X = 560;
export const PX_PER_M = 40;

export const MATERIALS = {
  wood: {
    label: 'Wood',
    density: 1,
    friction: 0.55,
    restitution: 0.08,
    color: '#b07a3f',
    dark: '#8a5a28',
    light: '#d9a55e',
  },
  metal: {
    label: 'Steel',
    density: 2.6,
    friction: 0.35,
    restitution: 0.18,
    color: '#8d97a8',
    dark: '#5f6878',
    light: '#c3ccd9',
  },
  rubber: {
    label: 'Rubber',
    density: 0.8,
    friction: 0.95,
    restitution: 0.78,
    color: '#c0392b',
    dark: '#8e2318',
    light: '#e8705f',
  },
  ice: {
    label: 'Ice',
    density: 0.9,
    friction: 0.04,
    restitution: 0.12,
    color: '#a8dcf0',
    dark: '#6fb3d1',
    light: '#dcf3fb',
  },
  stone: {
    label: 'Stone',
    density: 2.1,
    friction: 0.7,
    restitution: 0.04,
    color: '#7e7e82',
    dark: '#565659',
    light: '#a9a9ad',
  },
  glass: {
    label: 'Glass',
    density: 0.7,
    friction: 0.3,
    restitution: 0.15,
    color: 'rgba(190, 225, 245, 0.72)',
    dark: '#7fb8d9',
    light: 'rgba(255, 255, 255, 0.85)',
  },
};

export function materialOf(name) {
  return MATERIALS[name] || MATERIALS.wood;
}

export function buildLevel(world) {
  // Ground: left yard, pit floor, right yard. Walls keep parts in frame.
  const ground = (x, y, w, h) =>
    addBody(
      world,
      makeBody({
        shape: 'box',
        x,
        y,
        w,
        h,
        static: true,
        material: 'stone',
        color: '#5d6b52',
        friction: 0.8,
        restitution: 0,
      }),
    );
  ground(PIT_LEFT / 2, GROUND_Y + 50, PIT_LEFT, 100);
  ground(
    (PIT_RIGHT + WORLD_W) / 2,
    GROUND_Y + 50,
    WORLD_W - PIT_RIGHT,
    100,
  );
  ground(
    (PIT_LEFT + PIT_RIGHT) / 2,
    PIT_FLOOR_Y + 14,
    PIT_RIGHT - PIT_LEFT,
    28,
  );
  // Walls.
  addBody(
    world,
    makeBody({
      shape: 'box',
      x: -20,
      y: WORLD_H / 2,
      w: 40,
      h: WORLD_H * 2,
      static: true,
      material: 'stone',
      color: '#5d6b52',
      friction: 0.4,
    }),
  );
  addBody(
    world,
    makeBody({
      shape: 'box',
      x: WORLD_W + 20,
      y: WORLD_H / 2,
      w: 40,
      h: WORLD_H * 2,
      static: true,
      material: 'stone',
      color: '#5d6b52',
      friction: 0.4,
    }),
  );
  // Launch ramp on the right yard.
  const ramp = addBody(
    world,
    makeBody({
      shape: 'box',
      x: 1120,
      y: GROUND_Y - 42,
      w: 190,
      h: 20,
      angle: -0.42,
      static: true,
      material: 'stone',
      color: '#6b7a63',
      friction: 0.5,
    }),
  );
  ramp.isRamp = true;
  // Crane on the left: a post, a jib, and the wrecking ball on a rope.
  const post = addBody(
    world,
    makeBody({
      shape: 'box',
      x: 96,
      y: GROUND_Y - 190,
      w: 26,
      h: 380,
      static: true,
      material: 'metal',
      color: '#e0a52e',
      friction: 0.5,
    }),
  );
  post.isCrane = true;
  const jib = addBody(
    world,
    makeBody({
      shape: 'box',
      x: 190,
      y: GROUND_Y - 360,
      w: 220,
      h: 18,
      static: true,
      material: 'metal',
      color: '#e0a52e',
      friction: 0.5,
    }),
  );
  jib.isCrane = true;
  const ball = addBody(
    world,
    makeBody({
      shape: 'circle',
      x: 200,
      y: GROUND_Y - 240,
      r: 30,
      material: 'metal',
      density: 2.6,
      friction: 0.4,
      restitution: 0.25,
      color: '#3d4450',
    }),
  );
  ball.isWreckingBall = true;
  addJoint(
    world,
    makeJoint('rope', {
      a: ball,
      wx: 200,
      wy: GROUND_Y - 360,
      rest: 170,
      breakStrain: 0.9,
      color: '#2e2a24',
    }),
  );
  return { ball };
}

export function spawnPart(world, kind, x, y, angle, material) {
  const mat = materialOf(material || 'wood');
  const base = {
    material: mat.label.toLowerCase(),
    density: mat.density,
    friction: mat.friction,
    restitution: mat.restitution,
    color: mat.color,
  };
  let body = null;
  if (kind === 'block') {
    body = makeBody({ shape: 'box', x, y, w: 64, h: 64, angle, ...base });
  } else if (kind === 'plank') {
    body = makeBody({ shape: 'box', x, y, w: 150, h: 18, angle, ...base });
  } else if (kind === 'ball') {
    body = makeBody({ shape: 'circle', x, y, r: 27, angle, ...base });
  } else if (kind === 'wheel') {
    body = makeBody({
      shape: 'circle',
      x,
      y,
      r: 30,
      angle,
      material: 'rubber',
      density: 0.9,
      friction: 1.0,
      restitution: 0.4,
      color: '#c0392b',
    });
    body.isWheel = true;
  } else if (kind === 'beam') {
    body = makeBody({ shape: 'box', x, y, w: 220, h: 16, angle, ...base });
  } else if (kind === 'balloon') {
    body = makeBody({
      shape: 'circle',
      x,
      y,
      r: 30,
      angle,
      material: 'rubber',
      density: 0.2,
      friction: 0.3,
      restitution: 0.6,
      color: '#e84393',
    });
    body.isBalloon = true;
  } else if (kind === 'bomb') {
    body = makeBody({
      shape: 'circle',
      x,
      y,
      r: 20,
      angle,
      material: 'stone',
      density: 1.4,
      friction: 0.6,
      restitution: 0.1,
      color: '#22242a',
    });
    body.isBomb = true;
    body.fuse = 0.9;
  }
  if (!body) return null;
  body.spawnAt = world.time;
  addBody(world, body);
  return body;
}

export function buildCart(world, x, y, motorOn) {
  const chassis = spawnPart(world, 'plank', x, y, 0, 'wood');
  chassis.w = 150;
  chassis.h = 22;
  chassis.isChassis = true;
  const wheelA = spawnPart(world, 'wheel', x - 48, y + 34, 0, 'rubber');
  const wheelB = spawnPart(world, 'wheel', x + 48, y + 34, 0, 'rubber');
  for (const wheel of [wheelA, wheelB]) {
    addJoint(
      world,
      makeJoint('axle', {
        a: chassis,
        b: wheel,
        ax: wheel.x - chassis.x,
        ay: wheel.y - chassis.y,
        bx: 0,
        by: 0,
        rest: 0,
        breakStrain: 0.8,
        motor: 11,
        motorOn: !!motorOn,
      }),
    );
  }
  return { chassis, wheelA, wheelB };
}

export function buildDemoTower(world) {
  // A tidy little tower, ready to be knocked over. It stands clear of
  // the cart's run to the gap, and the wrecking ball can reach its left.
  // Rows sit 84 px apart so the planks between them clear the row above.
  const parts = [];
  const cx = 360;
  const baseY = GROUND_Y - 32;
  for (let row = 0; row < 3; row++) {
    const y = baseY - row * 84;
    parts.push(spawnPart(world, 'block', cx - 66, y, 0, 'wood'));
    parts.push(spawnPart(world, 'block', cx, y, 0, 'wood'));
    parts.push(spawnPart(world, 'block', cx + 66, y, 0, 'wood'));
    if (row < 2) {
      parts.push(spawnPart(world, 'plank', cx, y - 41, 0, 'wood'));
    }
  }
  parts.push(spawnPart(world, 'ball', cx, baseY - 3 * 84 - 30, 0, 'rubber'));
  // A couple of loose blocks and a beam on the yard for the player.
  spawnPart(world, 'block', 620, GROUND_Y - 32, 0.2, 'stone');
  spawnPart(world, 'plank', 660, GROUND_Y - 10, 0.5, 'metal');
  return parts;
}

// The siege fort: a small stone fort on its own plinth at the far
// right of the yard, past the finish flag, with the cart's run passing
// underneath the plinth. The plinth is drawn as scenery (render.js);
// the fort itself is dynamic stone the player knocks down with the
// wrecking ball, bombs or the cart. Its blocks are flagged so the
// siege challenge can track them and the tower/bridge challenges
// ignore them.
export const FORT_PLINTH = { x: 1235, y: GROUND_Y - 120, w: 100, h: 20 };

export function buildFort(world) {
  const parts = [];
  // The plinth the fort stands on: a static ledge (drawn in render.js),
  // high enough for the cart to drive underneath it to the flag.
  addBody(
    world,
    makeBody({
      shape: 'box',
      x: FORT_PLINTH.x,
      y: FORT_PLINTH.y,
      w: FORT_PLINTH.w,
      h: FORT_PLINTH.h,
      static: true,
      material: 'stone',
      color: '#6b6b70',
      friction: 0.7,
    }),
  );
  const top = FORT_PLINTH.y - FORT_PLINTH.h / 2; // plinth top, GROUND_Y-130
  const block = (x, y) => {
    const b = spawnPart(world, 'block', x, y, 0, 'stone');
    b.w = 44;
    b.h = 44;
    b.isFortBlock = true;
    b.fortStartX = x;
    b.fortStartY = y;
    parts.push(b);
    return b;
  };
  // Two rows of two, then a roof plank across the top.
  block(1213, top - 22);
  block(1257, top - 22);
  block(1213, top - 66);
  block(1257, top - 66);
  const roof = spawnPart(world, 'plank', 1235, top - 96, 0, 'wood');
  roof.w = 110;
  roof.h = 14;
  roof.isFortBlock = true;
  roof.fortStartX = 1235;
  roof.fortStartY = top - 96;
  parts.push(roof);
  return parts;
}

export function buildDemoScene(world) {
  buildLevel(world);
  buildFort(world);
  buildDemoTower(world);
  // The cart starts right of the tower, with a clear run to the gap.
  const cart = buildCart(world, CART_START_X, GROUND_Y - 62, false);
  // Two planks already reaching into the gap, inviting a bridge.
  spawnPart(world, 'plank', 800, GROUND_Y - 60, -0.18, 'wood');
  spawnPart(world, 'plank', 900, GROUND_Y - 110, 0.12, 'wood');
  // One free balloon drifting up by the crane, showing the lift.
  spawnPart(world, 'balloon', 150, 420, 0, 'rubber');
  return { cart };
}

export function snapshotWorld(world) {
  // Bodies and the joints between them, so an undo restores the whole
  // scene: the wrecking ball keeps its rope and the cart its axles.
  const dyn = world.bodies.filter((b) => !b.static);
  return {
    bodies: dyn.map((b) => ({
      shape: b.shape,
      x: b.x,
      y: b.y,
      angle: b.angle,
      w: b.w,
      h: b.h,
      r: b.r,
      material: b.material,
      color: b.color,
      isWheel: !!b.isWheel,
      isBomb: !!b.isBomb,
      isBalloon: !!b.isBalloon,
      isChassis: !!b.isChassis,
      isWreckingBall: !!b.isWreckingBall,
      isFortBlock: !!b.isFortBlock,
      fortStartX: b.fortStartX ?? b.x,
      fortStartY: b.fortStartY ?? b.y,
    })),
    joints: world.joints
      .map((j) => ({
        kind: j.kind,
        a: dyn.indexOf(j.a),
        b: j.b ? dyn.indexOf(j.b) : -1,
        ax: j.ax,
        ay: j.ay,
        bx: j.bx,
        by: j.by,
        wx: j.wx,
        wy: j.wy,
        rest: j.rest,
        breakStrain: j.breakStrain,
        motor: j.motor,
        motorOn: j.motorOn,
        color: j.color,
      }))
      .filter((j) => j.a >= 0 && j.b >= -1),
  };
}

export function restoreWorld(world, snap) {
  for (const b of [...world.bodies]) {
    if (!b.static) {
      world.bodies = world.bodies.filter((x) => x !== b);
    }
  }
  world.joints = [];
  const restored = (snap.bodies || snap).map((s) => {
    const mat = materialOf(s.material);
    const body = makeBody({
      shape: s.shape,
      x: s.x,
      y: s.y,
      angle: s.angle,
      w: s.w,
      h: s.h,
      r: s.r,
      material: s.material,
      density: mat.density,
      friction: mat.friction,
      restitution: mat.restitution,
      color: s.color,
    });
    body.isWheel = s.isWheel;
    body.isBomb = s.isBomb;
    body.isBalloon = s.isBalloon;
    body.isChassis = s.isChassis;
    body.isWreckingBall = s.isWreckingBall;
    body.isFortBlock = s.isFortBlock;
    body.fortStartX = s.fortStartX;
    body.fortStartY = s.fortStartY;
    addBody(world, body);
    return body;
  });
  for (const js of snap.joints || []) {
    const a = restored[js.a];
    const b = js.b >= 0 ? restored[js.b] : null;
    if (!a || (js.b >= 0 && !b)) continue;
    addJoint(
      world,
      makeJoint(js.kind, {
        a,
        b,
        ax: js.ax,
        ay: js.ay,
        bx: js.bx,
        by: js.by,
        wx: js.wx,
        wy: js.wy,
        rest: js.rest,
        breakStrain: js.breakStrain,
        motor: js.motor,
        motorOn: js.motorOn,
        color: js.color,
      }),
    );
  }
}

export function newWorld() {
  return makeWorld();
}
