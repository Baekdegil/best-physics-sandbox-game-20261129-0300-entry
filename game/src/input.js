// input.js — mouse and keyboard control for the sandbox.
// Tools: block, plank, beam, ball, wheel, balloon, rope, spring, pin,
// bomb, grab, erase. The mouse places parts (scroll to rotate), drags
// bodies with a spring, draws ropes and springs between two anchors,
// pins parts to the world, and erases. Grid snap lines parts up on a
// 20 px grid and snaps rotation to 15° steps, so towers stand straight.

import { addJoint, makeJoint, removeBody } from './physics.js';
import { spawnPart } from './world.js';

export const TOOLS = [
  { id: 'block', key: '1', label: 'Block', hint: 'Click to place a wooden block' },
  { id: 'plank', key: '2', label: 'Plank', hint: 'Click to place a plank — scroll to rotate' },
  { id: 'beam', key: '3', label: 'Beam', hint: 'Click to place a long beam' },
  { id: 'ball', key: '4', label: 'Ball', hint: 'Click to drop a bouncy ball' },
  { id: 'wheel', key: '5', label: 'Wheel', hint: 'Click to place a wheel — join it to a cart' },
  { id: 'balloon', key: 'b', label: 'Balloon', hint: 'Click to float a balloon — rope it to a crate and lift it' },
  { id: 'rope', key: '6', label: 'Rope', hint: 'Drag from one part to another to tie a rope' },
  { id: 'spring', key: 's', label: 'Spring', hint: 'Drag from one part to another to join them with a spring' },
  { id: 'pin', key: '7', label: 'Pin', hint: 'Click a part to nail it to the sky' },
  { id: 'bomb', key: '8', label: 'Bomb', hint: 'Click to plant a bomb — it blows in a second' },
  { id: 'grab', key: '9', label: 'Grab', hint: 'Drag parts around and throw them' },
  { id: 'erase', key: '0', label: 'Erase', hint: 'Click a part to remove it' },
];

export const SPAWN_TOOLS = ['block', 'plank', 'beam', 'ball', 'wheel', 'bomb', 'balloon'];
export const LINK_TOOLS = ['rope', 'spring'];
export const GRID_PX = 20;

export function pointInBody(b, x, y) {
  if (b.shape === 'circle') {
    const dx = x - b.x;
    const dy = y - b.y;
    return dx * dx + dy * dy <= b.r * b.r;
  }
  return pointInBodyBox(b, x, y);
}

function pointInBodyBox(b, x, y) {
  const dx = x - b.x;
  const dy = y - b.y;
  const c = Math.cos(-b.angle);
  const s = Math.sin(-b.angle);
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  return Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2;
}

export function pickBody(world, x, y) {
  for (let i = world.bodies.length - 1; i >= 0; i--) {
    const b = world.bodies[i];
    if (b.static || b.removed) continue;
    if (pointInBody(b, x, y)) return b;
  }
  return null;
}

function localAnchor(b, x, y) {
  const dx = x - b.x;
  const dy = y - b.y;
  const c = Math.cos(-b.angle);
  const s = Math.sin(-b.angle);
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}

export function bindInput(canvas, ctl) {
  const state = {
    down: false,
    lastSpawnX: 0,
    lastSpawnY: 0,
    ropeStart: null,
    grabBody: null,
    grabLocal: null,
    mouseX: 0,
    mouseY: 0,
  };
  ctl.inputState = state;

  function toWorld(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function spawnAt(x, y) {
    if (ctl.world.bodies.filter((b) => !b.static).length >= 220) {
      ctl.toast('The yard is full — erase something first.');
      return;
    }
    ctl.pushUndo();
    // Grid snap lines parts up on a 20 px grid so towers stand straight.
    if (ctl.snap) {
      x = Math.round(x / GRID_PX) * GRID_PX;
      y = Math.round(y / GRID_PX) * GRID_PX;
    }
    const body = spawnPart(ctl.world, ctl.tool, x, y, ctl.angle, ctl.material);
    if (body) ctl.onSpawn(body);
  }

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    ctl.audioUnlock();
    const p = toWorld(e);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.down = true;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic events (play-tests) have no active pointer to capture.
    }
    if (SPAWN_TOOLS.includes(ctl.tool)) {
      spawnAt(p.x, p.y);
      state.lastSpawnX = p.x;
      state.lastSpawnY = p.y;
      return;
    }
    if (ctl.tool === 'grab') {
      const body = pickBody(ctl.world, p.x, p.y);
      if (body) {
        state.grabBody = body;
        state.grabLocal = localAnchor(body, p.x, p.y);
        ctl.grab = { body, x: p.x, y: p.y };
      }
      return;
    }
    if (ctl.tool === 'erase') {
      const body = pickBody(ctl.world, p.x, p.y);
      if (body) {
        ctl.pushUndo();
        removeBody(ctl.world, body);
        ctl.onErase(body);
      }
      return;
    }
    if (ctl.tool === 'pin') {
      const body = pickBody(ctl.world, p.x, p.y);
      if (body) {
        ctl.pushUndo();
        const a = localAnchor(body, p.x, p.y);
        addJoint(
          ctl.world,
          makeJoint('pin', {
            a: body,
            ax: a.x,
            ay: a.y,
            wx: p.x,
            wy: p.y,
            rest: 0,
            breakStrain: 0.35,
            color: '#6c5ce7',
          }),
        );
        ctl.toast('Pinned to the sky.');
      }
      return;
    }
    if (LINK_TOOLS.includes(ctl.tool)) {
      const body = pickBody(ctl.world, p.x, p.y);
      state.ropeStart = body
        ? { body, anchor: localAnchor(body, p.x, p.y), x: p.x, y: p.y }
        : { body: null, anchor: null, x: p.x, y: p.y };
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = toWorld(e);
    state.mouseX = p.x;
    state.mouseY = p.y;
    ctl.mouse = { x: p.x, y: p.y };
    if (!state.down) return;
    if (SPAWN_TOOLS.includes(ctl.tool)) {
      const d = Math.hypot(p.x - state.lastSpawnX, p.y - state.lastSpawnY);
      if (d > 46) {
        spawnAt(p.x, p.y);
        state.lastSpawnX = p.x;
        state.lastSpawnY = p.y;
      }
      return;
    }
    if (ctl.tool === 'grab' && state.grabBody) {
      ctl.grab = { body: state.grabBody, x: p.x, y: p.y };
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    const p = toWorld(e);
    state.down = false;
    if (LINK_TOOLS.includes(ctl.tool) && state.ropeStart) {
      const start = state.ropeStart;
      const endBody = pickBody(ctl.world, p.x, p.y);
      const startBody = start.body;
      const isSpring = ctl.tool === 'spring';
      const kind = isSpring ? 'spring' : 'rope';
      const rest = Math.hypot(p.x - start.x, p.y - start.y);
      if (startBody && endBody && startBody !== endBody) {
        ctl.pushUndo();
        const ea = localAnchor(endBody, p.x, p.y);
        addJoint(
          ctl.world,
          makeJoint(kind, {
            a: startBody,
            b: endBody,
            ax: start.anchor.x,
            ay: start.anchor.y,
            bx: ea.x,
            by: ea.y,
            rest,
            breakStrain: isSpring ? 10 : 0.5,
            stiffness: 160,
            color: isSpring ? '#0984e3' : '#2e2a24',
          }),
        );
        ctl.toast(isSpring ? 'Spring joined.' : 'Rope tied.');
      } else if (startBody && !endBody) {
        ctl.pushUndo();
        addJoint(
          ctl.world,
          makeJoint(kind, {
            a: startBody,
            ax: start.anchor.x,
            ay: start.anchor.y,
            wx: p.x,
            wy: p.y,
            rest,
            breakStrain: isSpring ? 10 : 0.5,
            stiffness: 160,
            color: isSpring ? '#0984e3' : '#2e2a24',
          }),
        );
        ctl.toast(isSpring ? 'Spring tied to the sky.' : 'Rope tied to the sky.');
      }
      state.ropeStart = null;
    }
    if (ctl.tool === 'grab') {
      state.grabBody = null;
      ctl.grab = null;
    }
  });

  canvas.addEventListener('pointerleave', () => {
    state.down = false;
    state.grabBody = null;
    ctl.grab = null;
    state.ropeStart = null;
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    ctl.angle += (e.deltaY > 0 ? 1 : -1) * (Math.PI / 12);
    // With grid snap on, rotation snaps to 15° steps as well.
    if (ctl.snap) {
      ctl.angle = Math.round(ctl.angle / (Math.PI / 12)) * (Math.PI / 12);
    }
    if (ctl.angle > Math.PI) ctl.angle -= Math.PI * 2;
    if (ctl.angle < -Math.PI) ctl.angle += Math.PI * 2;
  }, { passive: false });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    const tool = TOOLS.find((t) => t.key === e.key.toLowerCase());
    if (tool) {
      ctl.setTool(tool.id);
      return;
    }
    if (e.key === ' ') {
      e.preventDefault();
      ctl.togglePause();
    } else if (e.key === 'g' || e.key === 'G') {
      ctl.cycleGravity();
    } else if (e.key === 'w' || e.key === 'W') {
      ctl.cycleWind();
    } else if (e.key === 't' || e.key === 'T') {
      ctl.toggleStorm();
    } else if (e.key === 'm' || e.key === 'M') {
      ctl.toggleMute();
    } else if (e.key === 'd' || e.key === 'D') {
      ctl.dropBall();
    } else if (e.key === 'r' || e.key === 'R') {
      ctl.resetScene();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      ctl.undo();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      ctl.clearDynamic();
    }
  });

  return state;
}

export function ghostFor(tool, angle, material) {
  if (tool === 'block') return { visible: true, shape: 'box', w: 64, h: 64, angle };
  if (tool === 'plank') return { visible: true, shape: 'box', w: 150, h: 18, angle };
  if (tool === 'beam') return { visible: true, shape: 'box', w: 220, h: 16, angle };
  if (tool === 'ball') return { visible: true, shape: 'circle', r: 27, angle: 0 };
  if (tool === 'wheel') return { visible: true, shape: 'circle', r: 30, angle: 0 };
  if (tool === 'balloon') return { visible: true, shape: 'circle', r: 30, angle: 0, balloon: true };
  if (tool === 'bomb') return { visible: true, shape: 'circle', r: 20, angle: 0 };
  return { visible: false };
}
