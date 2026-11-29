// challenges.js — the goals beyond free play, and the visible result of
// what the player builds: tower height, bridge span, cart distance, sky
// lift, and a total Tumble Score. Each challenge tracks its best ever
// this session. Balloons never count toward the tower or the bridge:
// they float, so they would hand the player both for free.

import {
  CART_START_X,
  FLAG_X,
  GROUND_Y,
  PIT_LEFT,
  PIT_RIGHT,
  PX_PER_M,
  SKY_LINE_Y,
  TOWER_LINE_Y,
} from './world.js';

export function makeChallenges() {
  return {
    tower: { bestM: 0, done: false, label: 'Tower' },
    bridge: { bestPct: 0, done: false, label: 'Bridge' },
    cart: { bestM: 0, done: false, label: 'Cart run' },
    lift: { bestM: 0, done: false, label: 'Sky lift' },
    siege: { bestPct: 0, done: false, label: 'Siege' },
    score: 0,
    standingSeconds: 0,
    lastStandingAt: 0,
  };
}

// Siege progress: the share of fort blocks toppled. A block counts as
// toppled when it has fallen at least 40 px below where it started
// (off its plinth onto the yard), been knocked more than 70 px sideways
// from where it started, or been removed entirely. The rule is measured
// from each block's starting spot, so rebuilding the yard resets it.
export function siegeProgressPct(world) {
  const blocks = world.bodies.filter((b) => b.isFortBlock);
  if (blocks.length === 0) return 0;
  let toppled = 0;
  for (const b of blocks) {
    const sx = b.fortStartX ?? b.x;
    const sy = b.fortStartY ?? b.y;
    if (
      b.removed ||
      b.y > sy + 40 ||
      Math.abs(b.x - sx) > 70
    ) {
      toppled++;
    }
  }
  return Math.round((toppled / blocks.length) * 100);
}

function highestDynamicTop(world) {
  let top = GROUND_Y;
  for (const b of world.bodies) {
    if (b.static || b.isBalloon || b.isFortBlock) continue;
    const half =
      b.shape === 'circle' ? b.r : Math.hypot(b.w, b.h) / 2;
    const bodyTop = b.y - half;
    if (bodyTop < top) top = bodyTop;
  }
  return top;
}

export function towerHeightM(world) {
  const top = highestDynamicTop(world);
  return Math.max(0, (GROUND_Y - top) / PX_PER_M);
}

export function liftHeightM(world) {
  // How high the highest balloon has floated, in metres above the ground.
  let best = 0;
  for (const b of world.bodies) {
    if (!b.isBalloon) continue;
    best = Math.max(best, (GROUND_Y - (b.y - b.r)) / PX_PER_M);
  }
  return best;
}

export function bridgeSpanPct(world) {
  // A body counts for the bridge when it overlaps the gap horizontally
  // and sits above the pit floor. The span is the covered fraction of
  // the gap's width, measured from the union of body intervals.
  const intervals = [];
  for (const b of world.bodies) {
    if (b.static || b.isBalloon || b.isFortBlock) continue;
    const half =
      b.shape === 'circle'
        ? b.r
        : (Math.abs(Math.cos(b.angle)) * b.w +
            Math.abs(Math.sin(b.angle)) * b.h) /
          2;
    const lo = Math.max(PIT_LEFT, b.x - half);
    const hi = Math.min(PIT_RIGHT, b.x + half);
    const bottom =
      b.y +
      (b.shape === 'circle'
        ? b.r
        : (Math.abs(Math.sin(b.angle)) * b.w +
            Math.abs(Math.cos(b.angle)) * b.h) /
          2);
    if (hi > lo && bottom < GROUND_Y + 40 && b.y < GROUND_Y + 20) {
      intervals.push([lo, hi]);
    }
  }
  if (intervals.length === 0) return 0;
  intervals.sort((p, q) => p[0] - q[0]);
  let covered = 0;
  let curLo = intervals[0][0];
  let curHi = intervals[0][1];
  for (let i = 1; i < intervals.length; i++) {
    const [lo, hi] = intervals[i];
    if (lo <= curHi) {
      curHi = Math.max(curHi, hi);
    } else {
      covered += curHi - curLo;
      curLo = lo;
      curHi = hi;
    }
  }
  covered += curHi - curLo;
  return Math.min(
    100,
    Math.round((covered / (PIT_RIGHT - PIT_LEFT)) * 100),
  );
}

export function cartDistanceM(world) {
  let farthest = 0;
  for (const b of world.bodies) {
    if (!b.isChassis) continue;
    farthest = Math.max(farthest, b.x);
  }
  if (farthest === 0) return 0;
  return Math.max(0, (farthest - CART_START_X) / PX_PER_M);
}

export function updateChallenges(ch, world, now, onComplete) {
  const height = towerHeightM(world);
  if (height > ch.tower.bestM) ch.tower.bestM = height;
  if (!ch.tower.done && height >= (GROUND_Y - TOWER_LINE_Y) / PX_PER_M) {
    ch.tower.done = true;
    onComplete('Tower', `reached the tower line at ${height.toFixed(1)} m!`);
  }
  const span = bridgeSpanPct(world);
  if (span > ch.bridge.bestPct) ch.bridge.bestPct = span;
  if (!ch.bridge.done && span >= 100) {
    ch.bridge.done = true;
    onComplete('Bridge', 'spanned the whole gap!');
  }
  const dist = cartDistanceM(world);
  if (dist > ch.cart.bestM) ch.cart.bestM = dist;
  if (!ch.cart.done && dist >= (FLAG_X - CART_START_X) / PX_PER_M) {
    ch.cart.done = true;
    onComplete('Cart run', `reached the finish flag, ${dist.toFixed(1)} m!`);
  }
  const lift = liftHeightM(world);
  if (lift > ch.lift.bestM) ch.lift.bestM = lift;
  if (!ch.lift.done && lift >= (GROUND_Y - SKY_LINE_Y) / PX_PER_M) {
    ch.lift.done = true;
    onComplete('Sky lift', `a balloon floated past the sky line, ${lift.toFixed(1)} m!`);
  }
  const siege = siegeProgressPct(world);
  if (siege > ch.siege.bestPct) ch.siege.bestPct = siege;
  if (!ch.siege.done && siege >= 100) {
    ch.siege.done = true;
    onComplete('Siege', 'the stone fort is down!');
  }
  // A tower that stays up earns standing time.
  const top = highestDynamicTop(world);
  const standing = top < TOWER_LINE_Y + 120 && height > 4;
  if (standing) {
    ch.standingSeconds += 1 / 60;
  }
  ch.score = Math.round(
    ch.tower.bestM * 120 +
      ch.bridge.bestPct * 6 +
      ch.cart.bestM * 90 +
      ch.lift.bestM * 60 +
      ch.siege.bestPct * 6 +
      Math.min(300, ch.standingSeconds * 4),
  );
  return { height, span, dist, lift, siege };
}

export function resetChallenges(ch) {
  ch.tower.bestM = 0;
  ch.tower.done = false;
  ch.bridge.bestPct = 0;
  ch.bridge.done = false;
  ch.cart.bestM = 0;
  ch.cart.done = false;
  ch.lift.bestM = 0;
  ch.lift.done = false;
  ch.siege.bestPct = 0;
  ch.siege.done = false;
  ch.score = 0;
  ch.standingSeconds = 0;
}
