// main.js — boots Tumbleworks: the loop, the toolbar and top bar, the
// wrecking-ball demo, cart motor, gravity and wind, toasts, and the
// deterministic ?shot= scenes used for the entry's screenshots.

import {
  buildDemoScene,
  buildCart,
  CART_START_X,
  FLAG_X,
  GROUND_Y,
  PX_PER_M,
  restoreWorld,
  SKY_LINE_Y,
  snapshotWorld,
  spawnPart,
  WORLD_H,
  WORLD_W,
} from './world.js';
import { addJoint, explode, makeJoint, makeWorld, removeBody, stepWorld } from './physics.js';
import {
  burst,
  makeParticles,
  puff,
  renderScene,
  updateParticles,
} from './render.js';
import {
  makeAudio,
  playBoom,
  playCreak,
  playFanfare,
  playPop,
  playThud,
  unlockAudio,
} from './audio.js';
import {
  bridgeSpanPct,
  cartDistanceM,
  liftHeightM,
  makeChallenges,
  resetChallenges,
  towerHeightM,
  updateChallenges,
} from './challenges.js';
import { bindInput, ghostFor, TOOLS } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
const selfTest = params.get('selftest') === '1';
const uiTest = params.get('uitest') === '1';

const world = makeWorld();
const particles = makeParticles();
const audio = makeAudio();
const challenges = makeChallenges();

const undoStack = [];
let demo = buildDemoScene(world);
let cart = demo.cart;

const state = {
  tool: 'block',
  material: 'wood',
  angle: 0,
  paused: false,
  slowMo: false,
  snap: false,
  shake: 0,
  gravityMode: 0, // 0 normal, 1 low, 2 zero
  windMode: 0, // 0 off, 1 left, 2 right
  motorOn: false,
  mouse: { x: 640, y: 400 },
  grab: null,
  toastTimer: 0,
  readouts: { height: 0, span: 0, dist: 0, lift: 0 },
};

const $ = (id) => document.getElementById(id);

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function celebrate(msg) {
  toast(msg);
  playFanfare(audio);
  burst(particles, 640, 260, 60, [
    '#e17055',
    '#fdcb6e',
    '#00b894',
    '#0984e3',
    '#e84393',
  ]);
}

function pushUndo() {
  undoStack.push(snapshotWorld(world));
  if (undoStack.length > 25) undoStack.shift();
}

function undo() {
  const snap = undoStack.pop();
  if (!snap) {
    toast('Nothing to undo.');
    return;
  }
  restoreWorld(world, snap);
  cart = null;
  toast('Undid that.');
}

function setTool(id) {
  state.tool = id;
  document.querySelectorAll('.tool-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === id);
  });
  const tool = TOOLS.find((t) => t.id === id);
  $('hint').textContent = tool ? tool.hint : '';
}

function toggleSnap() {
  state.snap = !state.snap;
  $('grid-btn').textContent = state.snap ? '▦ Grid: On' : '▦ Grid: Off';
  toast(state.snap ? 'Grid snap on — parts line up on the grid.' : 'Grid snap off.');
}

function cycleGravity() {
  state.gravityMode = (state.gravityMode + 1) % 3;
  const g = [980, 380, 0][state.gravityMode];
  world.gravity.y = g;
  $('gravity-btn').textContent = ['Gravity: Earth', 'Gravity: Moon', 'Gravity: Space'][
    state.gravityMode
  ];
  toast(
    ['Gravity back to Earth.', 'Moon gravity — floaty builds!'][state.gravityMode] ||
      'Zero gravity — everything drifts.',
  );
}

function cycleWind() {
  state.windMode = (state.windMode + 1) % 3;
  world.wind = [-0, -260, 260][state.windMode];
  $('wind-btn').textContent = ['Wind: Calm', 'Wind: ← West', 'Wind: East →'][
    state.windMode
  ];
}

function toggleMute() {
  audio.muted = !audio.muted;
  $('sound-btn').textContent = audio.muted ? 'Sound: Off' : 'Sound: On';
}

function togglePause() {
  state.paused = !state.paused;
  $('pause-btn').textContent = state.paused ? '▶ Play' : '⏸ Pause';
}

function dropBall() {
  const ball = world.bodies.find((b) => b.isWreckingBall);
  if (!ball) return;
  ball.vx -= 260;
  ball.vy -= 60;
  playPop(audio);
  toast('Wrecking ball away!');
}

function setMotor(on) {
  state.motorOn = on;
  for (const j of world.joints) {
    if (j.kind === 'axle') j.motorOn = on;
  }
  $('motor-btn').textContent = on ? '■ Stop cart' : '▶ Drive cart';
  if (on) toast('Cart motor on — steer it to the flag!');
}

function resetScene() {
  pushUndo();
  for (const b of [...world.bodies]) {
    if (!b.static) removeBody(world, b);
  }
  particles.length = 0;
  resetChallenges(challenges);
  demo = buildDemoScene(world);
  cart = demo.cart;
  setMotor(false);
  toast('Fresh yard — tower, cart and crane rebuilt.');
}

function clearDynamic() {
  pushUndo();
  for (const b of [...world.bodies]) {
    if (!b.static) removeBody(world, b);
  }
  particles.length = 0;
  toast('Yard cleared — build something new.');
}

const ctl = {
  world,
  particles,
  audio,
  get tool() {
    return state.tool;
  },
  get angle() {
    return state.angle;
  },
  set angle(v) {
    state.angle = v;
  },
  get material() {
    return state.material;
  },
  get snap() {
    return state.snap;
  },
  get mouse() {
    return state.mouse;
  },
  set mouse(v) {
    state.mouse = v;
  },
  get grab() {
    return state.grab;
  },
  set grab(v) {
    state.grab = v;
  },
  toast,
  pushUndo,
  undo,
  setTool,
  togglePause,
  cycleGravity,
  cycleWind,
  toggleMute,
  dropBall,
  resetScene,
  clearDynamic,
  audioUnlock() {
    unlockAudio(audio);
  },
  onSpawn(body) {
    playPop(audio);
    if (body.isBomb) toast('Bomb planted — run!');
  },
  onErase() {
    playPop(audio);
  },
};

bindInput(canvas, ctl);

// Toolbar buttons.
const toolbar = $('toolbar');
for (const tool of TOOLS) {
  const btn = document.createElement('button');
  btn.className = 'tool-btn';
  btn.dataset.tool = tool.id;
  btn.title = `${tool.label} (${tool.key})`;
  btn.innerHTML = `<span class="tool-icon">${toolIcon(tool.id)}</span><span class="tool-label">${tool.label}</span>`;
  btn.addEventListener('click', () => {
    unlockAudio(audio);
    setTool(tool.id);
  });
  toolbar.appendChild(btn);
}

function toolIcon(id) {
  const icons = {
    block: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="1"/></svg>',
    plank:
      '<svg viewBox="0 0 24 24"><rect x="2" y="9" width="20" height="6" rx="1"/></svg>',
    beam: '<svg viewBox="0 0 24 24"><rect x="1" y="10" width="22" height="4" rx="1"/></svg>',
    ball: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/></svg>',
    wheel:
      '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>',
    balloon:
      '<svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="7"/><path d="M12 16l-2 3h4zM12 19q2 2 0 3" fill="none"/></svg>',
    rope: '<svg viewBox="0 0 24 24"><path d="M4 20 Q12 4 20 6" fill="none"/></svg>',
    spring:
      '<svg viewBox="0 0 24 24"><path d="M4 12h3l2-5 3 10 3-10 2 5h3" fill="none"/></svg>',
    pin: '<svg viewBox="0 0 24 24"><path d="M12 3v18M7 8l5-5 5 5" fill="none"/></svg>',
    bomb: '<svg viewBox="0 0 24 24"><circle cx="11" cy="14" r="7"/><path d="M15 8l3-3" fill="none"/></svg>',
    grab: '<svg viewBox="0 0 24 24"><path d="M8 12V6a2 2 0 014 0v5V5a2 2 0 014 0v6V7a2 2 0 014 0v8a7 7 0 01-7 7h-1a7 7 0 01-6-3l-2-4a2 2 0 013-2l1 1z" fill="none"/></svg>',
    erase:
      '<svg viewBox="0 0 24 24"><path d="M5 19h14M7 15l7-7 3 3-5 5H9l-2-1z" fill="none"/></svg>',
  };
  return icons[id] || '';
}

$('material-select').addEventListener('change', (e) => {
  state.material = e.target.value;
});
$('pause-btn').addEventListener('click', togglePause);
$('gravity-btn').addEventListener('click', cycleGravity);
$('wind-btn').addEventListener('click', cycleWind);
$('sound-btn').addEventListener('click', () => {
  unlockAudio(audio);
  toggleMute();
});
$('motor-btn').addEventListener('click', () => setMotor(!state.motorOn));
$('ball-btn').addEventListener('click', dropBall);
$('reset-btn').addEventListener('click', resetScene);
$('clear-btn').addEventListener('click', clearDynamic);
$('undo-btn').addEventListener('click', undo);
$('slowmo-btn').addEventListener('click', () => {
  state.slowMo = !state.slowMo;
  $('slowmo-btn').textContent = state.slowMo ? 'Slow-mo: On' : 'Slow-mo';
});
$('grid-btn').addEventListener('click', toggleSnap);
setTool('block');

function applyGrab(dt) {
  const g = state.grab;
  if (!g || !g.body || g.body.removed) return;
  const body = g.body;
  // Spring the grabbed point toward the pointer.
  const ca = Math.cos(body.angle);
  const sa = Math.sin(body.angle);
  const local = ctl.inputState.grabLocal || { x: 0, y: 0 };
  const px = body.x + local.x * ca - local.y * sa;
  const py = body.y + local.x * sa + local.y * ca;
  const kx = (g.x - px) * 42;
  const ky = (g.y - py) * 42;
  body.vx += kx * dt * body.invMass * 30;
  body.vy += ky * dt * body.invMass * 30;
  body.vx *= 1 - 2.2 * dt;
  body.vy *= 1 - 2.2 * dt;
  body.angVel *= 1 - 2.2 * dt;
}

function tickBombs(dt) {
  for (const b of [...world.bodies]) {
    if (!b.isBomb || b.static) continue;
    b.fuse -= dt;
    if (Math.random() < 0.3) {
      puff(particles, b.x, b.y - 20, 1, '#fdcb6e', 30);
    }
    if (b.fuse <= 0) {
      const { x, y } = b;
      removeBody(world, b);
      explode(world, x, y, 260, 26);
      state.shake = 14;
      burst(particles, x, y, 46, ['#e17055', '#fdcb6e', '#d63031', '#636e72']);
      playBoom(audio);
    }
  }
}

let lastThudAt = 0;
function handleImpacts() {
  for (const hit of world.impacts) {
    puff(particles, hit.x, hit.y, Math.round(2 + hit.strength * 8), '#cbb98f', 80);
    const now = performance.now();
    if (now - lastThudAt > 70) {
      playThud(audio, hit.strength);
      lastThudAt = now;
    }
  }
  for (const br of world.breaks) {
    puff(particles, br.x, br.y, 10, '#8a5a28', 120);
    playCreak(audio);
    toast('Something snapped!');
  }
}

function updateHud() {
  const r = state.readouts;
  $('score-val').textContent = challenges.score;
  $('tower-val').textContent = `${r.height.toFixed(1)} m / ${(11.5).toFixed(1)} m`;
  $('bridge-val').textContent = `${r.span}%`;
  $('cart-val').textContent = `${r.dist.toFixed(1)} m`;
  $('lift-val').textContent = `${r.lift.toFixed(1)} m`;
  $('tower-bar').style.width = `${Math.min(100, (r.height / 11.5) * 100)}%`;
  $('bridge-bar').style.width = `${r.span}%`;
  $('cart-bar').style.width = `${Math.min(100, (r.dist / ((FLAG_X - CART_START_X) / PX_PER_M)) * 100)}%`;
  $('lift-bar').style.width = `${Math.min(100, (r.lift / ((GROUND_Y - SKY_LINE_Y) / PX_PER_M)) * 100)}%`;
  $('tower-card').classList.toggle('done', challenges.tower.done);
  $('bridge-card').classList.toggle('done', challenges.bridge.done);
  $('cart-card').classList.toggle('done', challenges.cart.done);
  $('lift-card').classList.toggle('done', challenges.lift.done);
  $('parts-val').textContent = String(
    world.bodies.filter((b) => !b.static).length,
  );
}

let last = performance.now();
let hudAt = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.paused) {
    const simDt = state.slowMo ? dt * 0.3 : dt;
    applyGrab(simDt);
    stepWorld(world, simDt);
    tickBombs(simDt);
    updateParticles(particles, simDt);
    handleImpacts();
    const r = updateChallenges(challenges, world, now, celebrate);
    state.readouts = r;
  }
  const ghost = ghostFor(state.tool, state.angle, state.material);
  if (ghost.visible) {
    ghost.x = state.mouse.x;
    ghost.y = state.mouse.y;
  }
  state.shake = Math.max(0, state.shake - dt * 30);
  renderScene(ctx, world, particles, ghost, {
    shake: state.shake,
    snap: state.snap,
  });
  if (now - hudAt > 120) {
    updateHud();
    hudAt = now;
  }
  requestAnimationFrame(frame);
}

// ---- Deterministic screenshot scenes (?shot=...) ----
function runShot(name) {
  // Rebuild a fresh world per shot so each image is deliberate.
  for (const b of [...world.bodies]) removeBody(world, b);
  world.joints = [];
  particles.length = 0;
  resetChallenges(challenges);
  const fixed = 1 / 60;
  const settle = () => {
    for (let i = 0; i < 90; i++) stepWorld(world, fixed);
  };
  if (name === 'cover') {
    // Tower mid-collapse, caught in the blast: the wrecking ball
    // smashes in, then a bomb at the tower's foot goes off, and the
    // shot is taken while blocks are still in the air. A beam dangles
    // from a spring tied to the sky, and a balloon drifts up past it.
    demo = buildDemoScene(world);
    cart = demo.cart;
    const beam = spawnPart(world, 'beam', 300, 330, 0.2, 'metal');
    addJoint(
      world,
      makeJoint('spring', {
        a: beam,
        ax: 0,
        ay: 0,
        wx: 300,
        wy: 210,
        rest: 110,
        breakStrain: 10,
        stiffness: 160,
        color: '#0984e3',
      }),
    );
    const ball = world.bodies.find((b) => b.isWreckingBall);
    ball.vx = 560;
    ball.vy = -60;
    for (let i = 0; i < 62; i++) {
      stepWorld(world, fixed);
      if (i === 30) {
        const b2 = world.bodies.find((x) => x.isWreckingBall);
        b2.vx = 620;
      }
      if (i === 40) {
        explode(world, 360, GROUND_Y - 80, 280, 40);
        state.shake = 14;
        burst(particles, 360, GROUND_Y - 80, 40, [
          '#e17055',
          '#fdcb6e',
          '#d63031',
          '#636e72',
        ]);
      }
    }
    updateParticles(particles, 0.5);
    state.readouts = updateChallenges(challenges, world, 0, () => {});
    burst(particles, 360, 420, 26, ['#cbb98f', '#b07a3f', '#8a5a28']);
  } else if (name === 'build') {
    // The build moment, with the new tools: a balloon roped to a crate
    // is lifting it off the ground while the player places the next
    // balloon with grid snap on — toolbar, ghost and grid all visible.
    demo = buildDemoScene(world);
    cart = demo.cart;
    settle();
    // The lift happens clear of the tower (x 700, by the gap), so the
    // rising balloon cannot clip the tower on its way up.
    const balloon = spawnPart(world, 'balloon', 700, 470, 0, 'rubber');
    const crate = spawnPart(world, 'block', 700, 620, 0, 'wood');
    addJoint(
      world,
      makeJoint('rope', {
        a: balloon,
        b: crate,
        ax: 0,
        ay: 26,
        bx: 0,
        by: -30,
        rest: 120,
        breakStrain: 0.5,
        color: '#2e2a24',
      }),
    );
    for (let i = 0; i < 240; i++) stepWorld(world, fixed);
    setTool('balloon');
    state.snap = true;
    $('grid-btn').textContent = '▦ Grid: On';
    state.angle = 0;
    state.mouse = { x: 560, y: 380 };
    state.readouts = updateChallenges(challenges, world, 0, () => {});
    const ghost = ghostFor('balloon', 0, 'wood');
    renderScene(ctx, world, particles, {
      ...ghost,
      x: 560,
      y: 380,
      visible: true,
    }, { snap: true });
    updateHud();
    document.title = 'SHOT-READY';
    return;
  } else if (name === 'bridge') {
    // A pinned plank deck spanning the gap — pins are the game's own
    // pin tool — tower still standing, cart parked at the near end.
    // A spring ties a steel beam to the deck, showing the new tool.
    demo = buildDemoScene(world);
    cart = demo.cart;
    settle();
    // A single plank cannot cantilever across the gap, so the deck is
    // pinned at both ends, exactly as a player pins it. Planks sit
    // 2 px apart so none spawns touching its neighbour.
    const deck = [];
    for (const px of [800, 952, 1104]) {
      const plank = spawnPart(world, 'plank', px, GROUND_Y - 12, 0, 'wood');
      deck.push(plank);
      for (const end of [-70, 70]) {
        addJoint(
          world,
          makeJoint('pin', {
            a: plank,
            ax: end,
            ay: 0,
            wx: px + end,
            wy: GROUND_Y - 12,
            rest: 0,
            breakStrain: 0.35,
            color: '#6c5ce7',
          }),
        );
      }
    }
    const beam = spawnPart(world, 'beam', 952, GROUND_Y - 40, 0, 'metal');
    // The beam is pinned at both ends like the deck, so its weight hangs
    // on the pins — the spring then just ties beam to deck, as a player
    // would rig it, without dragging the deck out of level.
    for (const end of [-105, 105]) {
      addJoint(
        world,
        makeJoint('pin', {
          a: beam,
          ax: end,
          ay: 0,
          wx: 952 + end,
          wy: GROUND_Y - 40,
          rest: 0,
          breakStrain: 0.35,
          color: '#6c5ce7',
        }),
      );
    }
    addJoint(
      world,
      makeJoint('spring', {
        a: beam,
        b: deck[1],
        ax: 0,
        ay: 0,
        bx: 0,
        by: 0,
        rest: 28,
        breakStrain: 10,
        stiffness: 160,
        color: '#0984e3',
      }),
    );
    for (let i = 0; i < 150; i++) stepWorld(world, fixed);
    state.readouts = updateChallenges(challenges, world, 0, () => {});
  } else if (name === 'flight') {
    // The cart launched off the ramp, mid-air over the flag, dust behind.
    demo = buildDemoScene(world);
    cart = demo.cart;
    settle();
    setMotor(true);
    const chassis = world.bodies.find((b) => b.isChassis);
    chassis.x = 1020;
    chassis.y = GROUND_Y - 150;
    chassis.vx = 380;
    chassis.vy = -320;
    for (const w of world.bodies.filter((b) => b.isWheel)) {
      w.x = chassis.x + (w.x > chassis.x ? 48 : -48);
      w.y = chassis.y + 34;
      w.vx = 380;
      w.vy = -320;
    }
    for (let i = 0; i < 30; i++) stepWorld(world, fixed);
    puff(particles, 1060, GROUND_Y - 120, 30, '#cbb98f', 140);
    state.readouts = updateChallenges(challenges, world, 0, () => {});
  } else {
    demo = buildDemoScene(world);
    cart = demo.cart;
    settle();
  }
  updateHud();
  renderScene(ctx, world, particles, null, {
    shake: state.shake,
    snap: state.snap,
  });
  document.title = 'SHOT-READY';
}

// ---- In-browser self-test (?selftest=1) ----
function runSelfTest() {
  const results = [];
  const check = (name, ok, detail) =>
    results.push({ name, ok: !!ok, detail: detail || '' });
  try {
    const w = makeWorld();
    const ground = spawnPart(w, 'block', 640, GROUND_Y + 200, 0, 'stone');
    ground.static = true;
    ground.invMass = 0;
    ground.invInertia = 0;
    ground.w = 1280;
    const ball = spawnPart(w, 'ball', 640, 200, 0, 'rubber');
    for (let i = 0; i < 120; i++) stepWorld(w, 1 / 60);
    check('gravity pulls bodies down', ball.y > 400, `y=${ball.y.toFixed(0)}`);
    check('ball rests on ground', Math.abs(ball.vy) < 60, `vy=${ball.vy.toFixed(1)}`);
    check('ball rests at the right height', ball.y > 800 && ball.y < 880, `y=${ball.y.toFixed(0)}`);
    const box = spawnPart(w, 'block', 200, 200, 0, 'wood');
    for (let i = 0; i < 180; i++) stepWorld(w, 1 / 60);
    check('box settles without sinking', box.y > GROUND_Y - 90 && box.y < GROUND_Y + 200, `y=${box.y.toFixed(0)}`);
    check('no NaN in any body', w.bodies.every((b) => Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.vx)), '');
    check('joints hold a cart together', (() => {
      const w2 = makeWorld();
      const c = buildCart(w2, 400, 300, true);
      for (let i = 0; i < 120; i++) stepWorld(w2, 1 / 60);
      const d = Math.hypot(c.wheelA.x - c.chassis.x, c.wheelA.y - c.chassis.y);
      return d < 120;
    })(), '');
    check('cart motor drives the cart right', (() => {
      const w3 = makeWorld();
      const g3 = spawnPart(w3, 'block', 640, GROUND_Y + 200, 0, 'stone');
      g3.static = true;
      g3.invMass = 0;
      g3.invInertia = 0;
      g3.w = 1280;
      const c3 = buildCart(w3, 400, GROUND_Y - 62, true);
      for (let i = 0; i < 180; i++) stepWorld(w3, 1 / 60);
      return c3.chassis.x > 480;
    })(), '');
    check('spring pulls two bodies together', (() => {
      const w4 = makeWorld();
      const a = spawnPart(w4, 'block', 400, 300, 0, 'wood');
      const b = spawnPart(w4, 'block', 600, 300, 0, 'wood');
      addJoint(w4, makeJoint('spring', {
        a, b, ax: 0, ay: 0, bx: 0, by: 0,
        rest: 40, breakStrain: 10, stiffness: 160,
      }));
      for (let i = 0; i < 120; i++) stepWorld(w4, 1 / 60);
      return Math.hypot(b.x - a.x, b.y - a.y) < 180;
    })(), '');
    check('balloon rises against gravity', (() => {
      const w5 = makeWorld();
      const balloon = spawnPart(w5, 'balloon', 640, 500, 0, 'rubber');
      for (let i = 0; i < 120; i++) stepWorld(w5, 1 / 60);
      return balloon.y < 480 && balloon.y >= 80;
    })(), '');
    check('sky lift measures balloon height', (() => {
      const w6 = makeWorld();
      const balloon = spawnPart(w6, 'balloon', 640, 500, 0, 'rubber');
      for (let i = 0; i < 120; i++) stepWorld(w6, 1 / 60);
      return liftHeightM(w6) > 3;
    })(), '');
  } catch (err) {
    check('self-test ran without throwing', false, String(err));
  }
  const el = document.createElement('div');
  el.id = 'selftest';
  el.textContent = JSON.stringify(results);
  document.body.appendChild(el);
  document.title = results.every((r) => r.ok) ? 'SELFTEST-PASS' : 'SELFTEST-FAIL';
}

// ---- In-browser UI test (?uitest=1): drives the real toolbar buttons,
// canvas clicks and keys, and checks the game answers. ----
function runUiTest() {
  const results = [];
  const check = (name, ok, detail) =>
    results.push({ name, ok: !!ok, detail: detail || '' });
  const dynamicCount = () => world.bodies.filter((b) => !b.static).length;
  try {
    const before = dynamicCount();
    document.querySelector('[data-tool="ball"]').click();
    check('toolbar selects the ball tool', state.tool === 'ball', state.tool);
    const rect = canvas.getBoundingClientRect();
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', {
        clientX: rect.left + 600,
        clientY: rect.top + 300,
        bubbles: true,
        pointerId: 1,
      }),
    );
    check(
      'clicking the canvas spawns a ball',
      dynamicCount() === before + 1,
      `${before} -> ${dynamicCount()}`,
    );
    document.getElementById('motor-btn').click();
    check('motor button turns the cart motor on', state.motorOn === true);
    document.getElementById('motor-btn').click();
    check('motor button turns it off again', state.motorOn === false);
    document.getElementById('gravity-btn').click();
    check(
      'gravity button switches to Moon',
      world.gravity.y === 380,
      `g=${world.gravity.y}`,
    );
    document.getElementById('gravity-btn').click();
    check(
      'gravity button switches to Space',
      world.gravity.y === 0,
      `g=${world.gravity.y}`,
    );
    document.getElementById('pause-btn').click();
    check('pause button pauses', state.paused === true);
    const n2 = dynamicCount();
    document.getElementById('undo-btn').click();
    check(
      'undo removes the spawned part',
      dynamicCount() === n2 - 1,
      `${n2} -> ${dynamicCount()}`,
    );
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: '2', bubbles: true }),
    );
    check('keyboard 2 selects the plank tool', state.tool === 'plank', state.tool);
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'd', bubbles: true }),
    );
    const wrecking = world.bodies.find((b) => b.isWreckingBall);
    check(
      'D key drops the wrecking ball',
      wrecking && Math.abs(wrecking.vx) > 50,
      `vx=${wrecking ? wrecking.vx.toFixed(0) : 'none'}`,
    );
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'b', bubbles: true }),
    );
    check('keyboard B selects the balloon tool', state.tool === 'balloon', state.tool);
    const n3 = dynamicCount();
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', {
        clientX: rect.left + 700,
        clientY: rect.top + 300,
        bubbles: true,
        pointerId: 2,
      }),
    );
    const lastBody = world.bodies[world.bodies.length - 1];
    check(
      'clicking the canvas spawns a balloon',
      dynamicCount() === n3 + 1 && lastBody.isBalloon === true,
      `${n3} -> ${dynamicCount()}`,
    );
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 's', bubbles: true }),
    );
    check('keyboard S selects the spring tool', state.tool === 'spring', state.tool);
    document.getElementById('grid-btn').click();
    check(
      'grid button turns snap on',
      state.snap === true,
      document.getElementById('grid-btn').textContent,
    );
    document.getElementById('grid-btn').click();
    check('grid button turns snap off again', state.snap === false);
  } catch (err) {
    check('ui test ran without throwing', false, String(err));
  }
  const el = document.createElement('div');
  el.id = 'selftest';
  el.textContent = JSON.stringify(results);
  document.body.appendChild(el);
  document.title = results.every((r) => r.ok) ? 'UITEST-PASS' : 'UITEST-FAIL';
}

if (selfTest) {
  runSelfTest();
} else if (uiTest) {
  runUiTest();
} else if (shotMode) {
  runShot(shotMode);
} else {
  requestAnimationFrame(frame);
}

// Expose a little debug surface for play-testing.
window.__tumbleworks = { world, state, challenges, particles };
