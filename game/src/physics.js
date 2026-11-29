// physics.js — a small 2D rigid-body engine for Tumbleworks.
// Circles and boxes, gravity, impulse collisions with friction and
// restitution, distance / rope / pin / spring joints, wheel motors,
// buoyant balloons, explosions.
// No dependencies, no network. Units are pixels, seconds and kilograms-ish.

const VEC_EPS = 1e-9;

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

let nextBodyId = 1;
let nextJointId = 1;

export function makeBody(opts) {
  const shape = opts.shape || 'box';
  const density = opts.density ?? 1;
  const w = opts.w ?? 64;
  const h = opts.h ?? 64;
  const r = opts.r ?? 26;
  const area = shape === 'circle' ? Math.PI * r * r : w * h;
  const mass = opts.static ? 0 : area * density * 0.004;
  const inertia =
    shape === 'circle'
      ? 0.5 * mass * r * r
      : (mass * (w * w + h * h)) / 12;
  return {
    id: nextBodyId++,
    shape,
    x: opts.x ?? 0,
    y: opts.y ?? 0,
    angle: opts.angle ?? 0,
    vx: 0,
    vy: 0,
    angVel: 0,
    w,
    h,
    r,
    mass,
    invMass: mass > 0 ? 1 / mass : 0,
    inertia,
    invInertia: inertia > 0 ? 1 / inertia : 0,
    restitution: opts.restitution ?? 0.1,
    friction: opts.friction ?? 0.5,
    material: opts.material || 'wood',
    color: opts.color || '#b07a3f',
    static: !!opts.static,
    removed: false,
    // per-step scratch, reset by the solver
    spawnAt: 0,
  };
}

export function bodyVertices(b) {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  const hw = b.w / 2;
  const hh = b.h / 2;
  const corners = [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ];
  return corners.map(([lx, ly]) => ({
    x: b.x + lx * c - ly * s,
    y: b.y + lx * s + ly * c,
  }));
}

export function pointInBox(b, px, py, pad) {
  const dx = px - b.x;
  const dy = py - b.y;
  const c = Math.cos(-b.angle);
  const s = Math.sin(-b.angle);
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  return (
    Math.abs(lx) <= b.w / 2 + (pad ?? 0.01) &&
    Math.abs(ly) <= b.h / 2 + (pad ?? 0.01)
  );
}

function boxPenetrationDepth(b, px, py, nx, ny) {
  // How far a point inside box b sits from its nearest face along -normal.
  const dx = px - b.x;
  const dy = py - b.y;
  const c = Math.cos(-b.angle);
  const s = Math.sin(-b.angle);
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const dxn = b.w / 2 - Math.abs(lx);
  const dyn = b.h / 2 - Math.abs(ly);
  // Project the face distances onto the contact normal.
  const nlx = Math.abs(nx * Math.cos(b.angle) + ny * Math.sin(b.angle));
  const nly = Math.abs(-nx * Math.sin(b.angle) + ny * Math.cos(b.angle));
  const denom = Math.max(0.05, nlx + nly);
  return Math.min(dxn, dyn) / denom + 0.5;
}

function circleBoxContact(circle, box) {
  const dx = circle.x - box.x;
  const dy = circle.y - box.y;
  const c = Math.cos(-box.angle);
  const s = Math.sin(-box.angle);
  let lx = dx * c - dy * s;
  let ly = dx * s + dy * c;
  const cx = clamp(lx, -box.w / 2, box.w / 2);
  const cy = clamp(ly, -box.h / 2, box.h / 2);
  let ddx = lx - cx;
  let ddy = ly - cy;
  const inside = ddx === 0 && ddy === 0;
  if (inside) {
    // Centre inside the box: push out along the shallowest face.
    const px = box.w / 2 - Math.abs(lx);
    const py = box.h / 2 - Math.abs(ly);
    if (px < py) {
      lx = Math.sign(lx || 1) * box.w / 2;
      ddx = lx - cx;
      ddy = 0;
    } else {
      ly = Math.sign(ly || 1) * box.h / 2;
      ddx = 0;
      ddy = ly - cy;
    }
  }
  const dist = Math.hypot(ddx, ddy);
  if (dist >= circle.r) return null;
  let nlx = dist > VEC_EPS ? ddx / dist : 1;
  let nly = dist > VEC_EPS ? ddy / dist : 0;
  // Back to world space.
  const cb = Math.cos(box.angle);
  const sb = Math.sin(box.angle);
  const nx = nlx * cb - nly * sb;
  const ny = nlx * sb + nly * cb;
  // Contact point on the box face, in world space.
  const ccx = box.x + cx * cb - cy * sb;
  const ccy = box.y + cx * sb + cy * cb;
  return {
    px: ccx,
    py: ccy,
    nx,
    ny,
    pen: circle.r - dist,
  };
}

function collidePair(a, b) {
  // Returns contact points (normal points from a to b) or null.
  if (a.shape === 'circle' && b.shape === 'circle') {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    const minDist = a.r + b.r;
    if (dist >= minDist || dist < VEC_EPS) {
      if (dist < VEC_EPS) {
        return [{ px: a.x, py: a.y, nx: 1, ny: 0, pen: minDist }];
      }
      return null;
    }
    return [
      {
        px: a.x + (dx / dist) * a.r,
        py: a.y + (dy / dist) * a.r,
        nx: dx / dist,
        ny: dy / dist,
        pen: minDist - dist,
      },
    ];
  }
  if (a.shape === 'circle' && b.shape === 'box') {
    // circleBoxContact's normal runs box -> circle, i.e. b -> a here:
    // flip it so it runs a -> b like every other contact.
    const c = circleBoxContact(a, b);
    if (!c) return null;
    return [{ px: c.px, py: c.py, nx: -c.nx, ny: -c.ny, pen: c.pen }];
  }
  if (a.shape === 'box' && b.shape === 'circle') {
    // Normal already runs box -> circle, i.e. a -> b: keep it.
    const c = circleBoxContact(b, a);
    return c ? [c] : null;
  }
  // Box vs box: the contact normal is the axis of least penetration
  // (SAT), never the centre-to-centre direction, which is near
  // horizontal for a box resting on flat ground. Contacts are the
  // vertices of each box inside the other, plus edge crossings so two
  // planks lying across each other still collide.
  const vertsA = bodyVertices(a);
  const vertsB = bodyVertices(b);
  const axes = boxAxes(a).concat(boxAxes(b));
  let minOverlap = Infinity;
  let minAxis = null;
  for (const ax of axes) {
    const pa = projectBox(a, ax);
    const pb = projectBox(b, ax);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      minAxis = ax;
    }
  }
  let nx = minAxis.x;
  let ny = minAxis.y;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const contacts = [];
  for (const v of vertsA) {
    if (pointInBox(b, v.x, v.y, 0.5)) {
      contacts.push({
        px: v.x,
        py: v.y,
        nx,
        ny,
        pen: boxPenetrationDepth(b, v.x, v.y, nx, ny),
      });
    }
  }
  for (const v of vertsB) {
    if (pointInBox(a, v.x, v.y, 0.5)) {
      contacts.push({
        px: v.x,
        py: v.y,
        nx,
        ny,
        pen: boxPenetrationDepth(a, v.x, v.y, nx, ny),
      });
    }
  }
  // Edge crossings (plus-shaped overlaps have no vertex inside).
  for (let i = 0; i < 4; i++) {
    const p1 = vertsA[i];
    const p2 = vertsA[(i + 1) % 4];
    for (let k = 0; k < 4; k++) {
      const q1 = vertsB[k];
      const q2 = vertsB[(k + 1) % 4];
      const hit = segmentHit(p1, p2, q1, q2);
      if (hit) {
        contacts.push({ px: hit.x, py: hit.y, nx, ny, pen: minOverlap });
      }
    }
  }
  if (contacts.length === 0) return null;
  // Keep the two deepest contacts so stacked boxes stay stable.
  contacts.sort((p, q) => q.pen - p.pen);
  return contacts.slice(0, 2);
}

function boxAxes(b) {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  return [
    { x: c, y: s },
    { x: -s, y: c },
  ];
}

function projectBox(b, ax) {
  const verts = bodyVertices(b);
  let min = Infinity;
  let max = -Infinity;
  for (const v of verts) {
    const p = v.x * ax.x + v.y * ax.y;
    if (p < min) min = p;
    if (p > max) max = p;
  }
  return { min, max };
}

function segmentHit(p1, p2, q1, q2) {
  const d1x = p2.x - p1.x;
  const d1y = p2.y - p1.y;
  const d2x = q2.x - q1.x;
  const d2y = q2.y - q1.y;
  const denom = d1x * d2y - d1y * d2x;
  if (Math.abs(denom) < 1e-9) return null;
  const t = ((q1.x - p1.x) * d2y - (q1.y - p1.y) * d2x) / denom;
  const u = ((q1.x - p1.x) * d1y - (q1.y - p1.y) * d1x) / denom;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { x: p1.x + t * d1x, y: p1.y + t * d1y };
}

function solveContact(c, dt) {
  const { a, b } = c;
  const rxA = c.px - a.x;
  const ryA = c.py - a.y;
  const rxB = c.px - b.x;
  const ryB = c.py - b.y;
  const rvx = b.vx + -b.angVel * ryB - (a.vx + -a.angVel * ryA);
  const rvy = b.vy + b.angVel * rxB - (a.vy + a.angVel * rxA);
  const vn = rvx * c.nx + rvy * c.ny;
  const rnA = rxA * c.ny - ryA * c.nx;
  const rnB = rxB * c.ny - ryB * c.nx;
  const massN =
    a.invMass +
    b.invMass +
    a.invInertia * rnA * rnA +
    b.invInertia * rnB * rnB;
  if (massN <= 0) return 0;
  // Baumgarte bias keeps the bodies from sinking; restitution only on a
  // real impact so resting stacks do not jitter.
  const bias = (0.2 / dt) * Math.max(0, c.pen - 0.5);
  const restitutionBias = vn < -120 ? -c.restitution * vn : 0;
  let jn = (massN > 0 ? 1 / massN : 0) * (-vn + bias + restitutionBias);
  const oldJn = c.jn;
  c.jn = Math.max(0, oldJn + jn);
  jn = c.jn - oldJn;
  const ix = jn * c.nx;
  const iy = jn * c.ny;
  a.vx -= a.invMass * ix;
  a.vy -= a.invMass * iy;
  a.angVel -= a.invInertia * (rxA * iy - ryA * ix);
  b.vx += b.invMass * ix;
  b.vy += b.invMass * iy;
  b.angVel += b.invInertia * (rxB * iy - ryB * ix);

  // Friction, clamped by the normal impulse.
  const tx = -c.ny;
  const ty = c.nx;
  const vt = rvx * tx + rvy * ty;
  const rtA = rxA * ty - ryA * tx;
  const rtB = rxB * ty - ryB * tx;
  const massT =
    a.invMass +
    b.invMass +
    a.invInertia * rtA * rtA +
    b.invInertia * rtB * rtB;
  const mu = Math.sqrt(a.friction * b.friction);
  let jt = (massT > 0 ? 1 / massT : 0) * -vt;
  const maxFriction = mu * c.jn;
  jt = clamp(jt, -maxFriction, maxFriction);
  const jx = jt * tx;
  const jy = jt * ty;
  a.vx -= a.invMass * jx;
  a.vy -= a.invMass * jy;
  a.angVel -= a.invInertia * (rxA * jy - ryA * jx);
  b.vx += b.invMass * jx;
  b.vy += b.invMass * jy;
  b.angVel += b.invInertia * (rxB * jy - ryB * jx);
  return jn;
}

export function makeJoint(kind, opts) {
  return {
    id: nextJointId++,
    kind, // 'distance' | 'rope' | 'pin' | 'axle' | 'spring'
    a: opts.a,
    b: opts.b || null,
    ax: opts.ax ?? 0, // local anchor on a
    ay: opts.ay ?? 0,
    bx: opts.bx ?? 0,
    by: opts.by ?? 0,
    wx: opts.wx ?? 0, // world anchor for pins
    wy: opts.wy ?? 0,
    rest: opts.rest ?? 0,
    breakStrain: opts.breakStrain ?? 0.45,
    strain: 0,
    strainFrames: 0,
    broken: false,
    motor: opts.motor ?? 0, // target angular speed for axle joints
    motorOn: !!opts.motorOn,
    stiffness: opts.stiffness ?? 160, // spring constant for spring joints
    color: opts.color || '#3a2f22',
  };
}

function jointWorldPoints(j) {
  const a = j.a;
  const ca = Math.cos(a.angle);
  const sa = Math.sin(a.angle);
  const pax = a.x + j.ax * ca - j.ay * sa;
  const pay = a.y + j.ax * sa + j.ay * ca;
  let pbx = j.wx;
  let pby = j.wy;
  if (j.b) {
    const b = j.b;
    const cb = Math.cos(b.angle);
    const sb = Math.sin(b.angle);
    pbx = b.x + j.bx * cb - j.by * sb;
    pby = b.y + j.bx * sb + j.by * cb;
  }
  return { pax, pay, pbx, pby };
}

function solveJoint(j) {
  // Springs are force-based, solved in stepOnce: a positional pass
  // would make them rigid, and a spring that cannot stretch is a rod.
  if (j.kind === 'spring') return 0;
  const a = j.a;
  const b = j.b;
  const { pax, pay, pbx, pby } = jointWorldPoints(j);
  let dx = pbx - pax;
  let dy = pby - pay;
  const dist = Math.hypot(dx, dy);
  if (dist < VEC_EPS) return 0;
  const c = dist - j.rest;
  if (j.kind === 'rope' && c <= 0) {
    j.strain = 0;
    return 0;
  }
  // Position-based solve, softened so chains of joints stay springy.
  // Strain is relative for long joints, absolute (30 px = full strain)
  // for zero-rest joints such as pins and axles.
  j.strain = j.rest > 1 ? Math.abs(c) / j.rest : Math.abs(c) / 30;
  const nx = dx / dist;
  const ny = dy / dist;
  const rAx = pax - a.x;
  const rAy = pay - a.y;
  const rBx = b ? pbx - b.x : 0;
  const rBy = b ? pby - b.y : 0;
  const cnA = rAx * ny - rAy * nx;
  const cnB = b ? rBx * ny - rBy * nx : 0;
  const mass =
    a.invMass +
    (b ? b.invMass : 0) +
    a.invInertia * cnA * cnA +
    (b ? b.invInertia * cnB * cnB : 0);
  if (mass <= 0) return 0;
  // Position-based solve, softened so chains of joints stay springy.
  const lambda = (-c * 0.6) / mass;
  const ix = lambda * nx;
  const iy = lambda * ny;
  a.x -= a.invMass * ix;
  a.y -= a.invMass * iy;
  a.angle -= a.invInertia * (rAx * iy - rAy * ix);
  if (b) {
    b.x += b.invMass * ix;
    b.y += b.invMass * iy;
    b.angle += b.invInertia * (rBx * iy - rBy * ix);
  }
  return Math.abs(c);
}

export function makeWorld() {
  return {
    bodies: [],
    joints: [],
    gravity: { x: 0, y: 980 },
    wind: 0,
    time: 0,
    steps: 0,
    impacts: [], // {x, y, strength} for sound + particles, filled per step
    breaks: [], // joints that snapped this step
    shatters: [], // glass bodies that took a hard hit this step
  };
}

export function addBody(world, body) {
  world.bodies.push(body);
  return body;
}

export function addJoint(world, joint) {
  world.joints.push(joint);
  return joint;
}

export function removeBody(world, body) {
  body.removed = true;
  world.joints = world.joints.filter(
    (j) => j.a !== body && j.b !== body,
  );
  world.bodies = world.bodies.filter((b) => b !== body);
}

export function explode(world, x, y, radius, power) {
  for (const b of world.bodies) {
    if (b.static) continue;
    const dx = b.x - x;
    const dy = b.y - y;
    const d = Math.hypot(dx, dy);
    if (d > radius + Math.max(b.w, b.h) / 2) continue;
    const fall = 1 - Math.min(1, d / radius);
    const dir = d > VEC_EPS ? { x: dx / d, y: dy / d } : { x: 0, y: -1 };
    const impulse = power * fall;
    b.vx += dir.x * impulse * b.invMass * 60;
    b.vy += dir.y * impulse * b.invMass * 60 - 140 * fall;
    b.angVel += (Math.random() - 0.5) * 9 * fall;
  }
  world.impacts.push({ x, y, strength: 1 });
}

export function stepWorld(world, dt) {
  world.impacts.length = 0;
  world.breaks.length = 0;
  world.shatters.length = 0;
  const sub = 2;
  const h = dt / sub;
  for (let s = 0; s < sub; s++) {
    stepOnce(world, h);
  }
  world.time += dt;
  world.steps++;
}

// Wind catches light things more: balloons billow, glass panes
// sail, heavy steel barely notices. The factor multiplies the wind
// acceleration, so it stays fair in calm air (wind 0 changes nothing).
export function windFactor(b) {
  if (b.isBalloon) return 2.2;
  if (b.material === 'glass') return 1.7;
  return 1;
}

// Glass shatters on a hard hit: a closing speed above this, in px/s,
// breaks the pane into debris instead of bouncing it.
export const GLASS_SHATTER_SPEED = 380;

function noteGlassShatter(world, a, b, nx, ny) {
  // Closing speed along the contact normal, before the solver runs.
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn >= -GLASS_SHATTER_SPEED) return;
  for (const body of [a, b]) {
    if (body.material !== 'glass' || body.static) continue;
    if (world.shatters.some((s) => s.body === body)) continue;
    world.shatters.push({ body, x: body.x, y: body.y });
  }
}

function stepOnce(world, dt) {
  const bodies = world.bodies;
  // Motors: wheels spin up toward their target speed.
  for (const j of world.joints) {
    if (j.kind === 'axle' && j.motorOn && j.b) {
      const wheel = j.b;
      const target = j.motor;
      const diff = target - wheel.angVel;
      wheel.angVel += clamp(diff, -6 * dt * 60, 6 * dt * 60) * 0.25;
    }
  }
  // Springs: equal and opposite impulses along the spring, so they
  // stretch, oscillate and settle instead of holding rigid. Damping
  // on the relative speed along the spring keeps them from bouncing
  // forever. A spring pinned to the sky (b null) pulls only its body.
  for (const j of world.joints) {
    if (j.kind !== 'spring' || j.broken) continue;
    const { pax, pay, pbx, pby } = jointWorldPoints(j);
    const dx = pbx - pax;
    const dy = pby - pay;
    const dist = Math.hypot(dx, dy);
    if (dist < VEC_EPS) continue;
    const nx = dx / dist;
    const ny = dy / dist;
    const ext = dist - j.rest;
    const a = j.a;
    const b = j.b;
    const rvx = (b ? b.vx : 0) - a.vx;
    const rvy = (b ? b.vy : 0) - a.vy;
    const rel = rvx * nx + rvy * ny;
    const imp = (j.stiffness * ext + 6 * rel) * dt;
    a.vx += imp * nx * a.invMass;
    a.vy += imp * ny * a.invMass;
    if (b) {
      b.vx -= imp * nx * b.invMass;
      b.vy -= imp * ny * b.invMass;
    }
  }
  // Integrate.
  for (const b of bodies) {
    if (b.static) continue;
    b.vy += world.gravity.y * dt;
    b.vx += world.gravity.x * dt + world.wind * dt * 0.4 * windFactor(b);
    if (b.isBalloon) {
      // A balloon lifts against whatever gravity is set: a steady net
      // rise of 520 px/s^2, capped so it drifts up instead of rocketing.
      b.vy -= (world.gravity.y + 520) * dt;
      if (b.vy < -260) b.vy = -260;
      if (b.y < 90) {
        // Ceiling: the balloon floats at the top of the yard.
        b.y = 90;
        b.vy = Math.max(b.vy, 0);
      }
    }
    // Light air drag so chaos settles instead of sliding forever.
    b.vx *= 1 - 0.02 * dt * 60;
    b.vy *= 1 - 0.004 * dt * 60;
    b.angVel *= 1 - 0.03 * dt * 60;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.angle += b.angVel * dt;
  }
  // Collisions.
  const contacts = [];
  const n = bodies.length;
  for (let i = 0; i < n; i++) {
    const a = bodies[i];
    for (let k = i + 1; k < n; k++) {
      const b = bodies[k];
      if (a.static && b.static) continue;
      // Cheap broadphase: bounding circles.
      const rr =
        (a.shape === 'circle' ? a.r : Math.hypot(a.w, a.h) / 2) +
        (b.shape === 'circle' ? b.r : Math.hypot(b.w, b.h) / 2);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (dx * dx + dy * dy > rr * rr) continue;
      const found = collidePair(a, b);
      if (!found) continue;
      for (const f of found) {
        noteGlassShatter(world, a, b, f.nx, f.ny);
        contacts.push({
          a,
          b,
          px: f.px,
          py: f.py,
          nx: f.nx,
          ny: f.ny,
          pen: f.pen,
          restitution: Math.max(a.restitution, b.restitution) * 0.85,
          jn: 0,
        });
      }
    }
  }
  // Velocity iterations. The Baumgarte bias inside solveContact is the
  // only position correction: adding a separate positional pass on top
  // of it double-corrects, and stacked planks rock harder each bounce
  // until the tower walks itself apart.
  for (let it = 0; it < 4; it++) {
    for (const c of contacts) solveContact(c, dt);
  }
  for (const c of contacts) {
    const impactSpeed = Math.abs(
      (c.b.vx - c.a.vx) * c.nx + (c.b.vy - c.a.vy) * c.ny,
    );
    if (impactSpeed > 260 && c.jn > 0.4) {
      world.impacts.push({
        x: c.px,
        y: c.py,
        strength: Math.min(1, impactSpeed / 900),
      });
    }
  }
  // Joints, position based, several passes.
  for (let it = 0; it < 6; it++) {
    for (const j of world.joints) {
      if (j.broken) continue;
      solveJoint(j);
    }
  }
  // Joints under too much strain snap.
  for (const j of world.joints) {
    if (j.broken) continue;
    if (j.strain > j.breakStrain) {
      j.strainFrames++;
      if (j.strainFrames >= 3) {
        j.broken = true;
        const { pax, pay } = jointWorldPoints(j);
        world.breaks.push({ x: pax, y: pay, joint: j });
      }
    } else {
      j.strainFrames = 0;
    }
  }
  world.joints = world.joints.filter((j) => !j.broken);
}
