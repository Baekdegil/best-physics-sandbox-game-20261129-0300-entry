// render.js — draws the whole scene on one canvas: sky, yard, materials
// with grain and bolts, ropes that sag, springs that zigzag, balloons,
// impact dust, screen shake on explosions, and the challenge markers
// (tower line, sky line, gap, finish flag) the player is aiming at.

import {
  FLAG_X,
  FORT_PLINTH,
  GROUND_Y,
  PIT_LEFT,
  PIT_RIGHT,
  PIT_FLOOR_Y,
  SKY_LINE_Y,
  TOWER_LINE_Y,
  WORLD_H,
  WORLD_W,
  materialOf,
} from './world.js';

export function makeParticles() {
  return [];
}

export function puff(particles, x, y, n, color, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (speed || 90) * (0.3 + Math.random() * 0.7);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 40,
      life: 0.5 + Math.random() * 0.5,
      age: 0,
      size: 2 + Math.random() * 4,
      color: color || '#cbb98f',
    });
  }
}

export function burst(particles, x, y, n, colors) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 120 + Math.random() * 260;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 80,
      life: 0.6 + Math.random() * 0.7,
      age: 0,
      size: 3 + Math.random() * 5,
      color: colors[i % colors.length],
    });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    if (p.age >= p.life) {
      particles.splice(i, 1);
      continue;
    }
    p.vy += 420 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

function drawGrid(ctx) {
  // Faint 40 px grid, shown while grid snap is on, so the player can
  // see the lines their parts will snap to.
  ctx.strokeStyle = 'rgba(45, 52, 54, 0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 40; x < WORLD_W; x += 40) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WORLD_H);
  }
  for (let y = 40; y < WORLD_H; y += 40) {
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD_W, y);
  }
  ctx.stroke();
}

function drawSky(ctx, storm) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  if (storm) {
    g.addColorStop(0, '#4a6b8a');
    g.addColorStop(0.55, '#7d9ab5');
    g.addColorStop(1, '#c9b489');
  } else {
    g.addColorStop(0, '#7ec3ee');
    g.addColorStop(0.55, '#bfe3f7');
    g.addColorStop(1, '#f6e8c8');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  // Sun, dimmed behind storm cloud.
  ctx.fillStyle = storm ? 'rgba(255, 217, 77, 0.45)' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(1120, 96, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = storm
    ? 'rgba(255, 217, 77, 0.10)'
    : 'rgba(255, 217, 77, 0.25)';
  ctx.beginPath();
  ctx.arc(1120, 96, 66, 0, Math.PI * 2);
  ctx.fill();
  // Clouds — darker and heavier in a storm.
  ctx.fillStyle = storm
    ? 'rgba(90, 104, 122, 0.9)'
    : 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [
    [180, 110, 1],
    [520, 70, 0.7],
    [830, 140, 0.85],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 26 * s, 0, Math.PI * 2);
    ctx.arc(cx + 30 * s, cy - 8 * s, 22 * s, 0, Math.PI * 2);
    ctx.arc(cx + 58 * s, cy, 24 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills.
  ctx.fillStyle = '#9db98a';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(320, 600, 640, GROUND_Y);
  ctx.quadraticCurveTo(960, 620, 1280, GROUND_Y);
  ctx.lineTo(1280, WORLD_H);
  ctx.lineTo(0, WORLD_H);
  ctx.closePath();
  ctx.fill();
}

function drawYard(ctx) {
  // Ground slabs.
  const slab = (x, w, top) => {
    ctx.fillStyle = '#6b7a52';
    ctx.fillRect(x, top, w, WORLD_H - top);
    ctx.fillStyle = '#7d915f';
    ctx.fillRect(x, top, w, 10);
    ctx.fillStyle = '#5d6b47';
    for (let gx = x + 26; gx < x + w; gx += 52) {
      ctx.fillRect(gx, top + 14, 3, 26);
    }
  };
  slab(0, PIT_LEFT, GROUND_Y);
  slab(PIT_RIGHT, WORLD_W - PIT_RIGHT, GROUND_Y);
  // Pit.
  ctx.fillStyle = '#4a4238';
  ctx.fillRect(PIT_LEFT, GROUND_Y, PIT_RIGHT - PIT_LEFT, WORLD_H - GROUND_Y);
  ctx.fillStyle = '#6b5f4c';
  ctx.fillRect(PIT_LEFT, PIT_FLOOR_Y, PIT_RIGHT - PIT_LEFT, 8);
  // Tower target line.
  ctx.strokeStyle = 'rgba(214, 48, 49, 0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(330, TOWER_LINE_Y);
  ctx.lineTo(650, TOWER_LINE_Y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#d63031';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TOWER LINE — 11.5 m', 336, TOWER_LINE_Y - 10);
  // Sky line: float a balloon past here. It starts clear of the
  // toolbar so the label is never hidden behind it.
  ctx.strokeStyle = 'rgba(0, 184, 148, 0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(100, SKY_LINE_Y);
  ctx.lineTo(320, SKY_LINE_Y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#00967c';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SKY LINE — lift a balloon past here', 106, SKY_LINE_Y - 10);
  // Gap label, in the sky above the gap where the action bar cannot hide it.
  ctx.fillStyle = 'rgba(40, 32, 22, 0.75)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE GAP — bridge it!', (PIT_LEFT + PIT_RIGHT) / 2, GROUND_Y - 96);
  // The siege fort's plinth: a stone ledge jutting from the right
  // wall, high enough for the cart to drive underneath it to the
  // finish flag. Its physics body is built with the fort (world.js);
  // this is only the drawing, at the same spot.
  ctx.fillStyle = '#6b6b70';
  ctx.fillRect(
    FORT_PLINTH.x - FORT_PLINTH.w / 2,
    FORT_PLINTH.y - FORT_PLINTH.h / 2,
    WORLD_W - (FORT_PLINTH.x - FORT_PLINTH.w / 2),
    FORT_PLINTH.h,
  );
  ctx.fillStyle = '#8d8d92';
  ctx.fillRect(
    FORT_PLINTH.x - FORT_PLINTH.w / 2,
    FORT_PLINTH.y - FORT_PLINTH.h / 2,
    WORLD_W - (FORT_PLINTH.x - FORT_PLINTH.w / 2),
    4,
  );
  ctx.fillStyle = '#d63031';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SIEGE FORT', FORT_PLINTH.x, FORT_PLINTH.y - FORT_PLINTH.h / 2 - 118);
  // Finish flag.
  ctx.fillStyle = '#2d3436';
  ctx.fillRect(FLAG_X, GROUND_Y - 92, 5, 92);
  ctx.fillStyle = '#00b894';
  ctx.beginPath();
  ctx.moveTo(FLAG_X + 5, GROUND_Y - 92);
  ctx.lineTo(FLAG_X + 42, GROUND_Y - 80);
  ctx.lineTo(FLAG_X + 5, GROUND_Y - 68);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#00b894';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FINISH', FLAG_X + 4, GROUND_Y - 102);
}

function drawWoodGrain(ctx, b, mat) {
  ctx.strokeStyle = mat.dark;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.55;
  const lines = Math.max(2, Math.floor(b.w / 46));
  for (let i = 0; i < lines; i++) {
    const y = -b.h / 2 + ((i + 0.5) * b.h) / lines;
    ctx.beginPath();
    ctx.moveTo(-b.w / 2 + 6, y);
    ctx.bezierCurveTo(
      -b.w / 6,
      y + 3,
      b.w / 6,
      y - 3,
      b.w / 2 - 6,
      y,
    );
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Nails at the corners.
  ctx.fillStyle = mat.dark;
  for (const [nx, ny] of [
    [-b.w / 2 + 10, -b.h / 2 + 10],
    [b.w / 2 - 10, -b.h / 2 + 10],
    [-b.w / 2 + 10, b.h / 2 - 10],
    [b.w / 2 - 10, b.h / 2 - 10],
  ]) {
    ctx.beginPath();
    ctx.arc(nx, ny, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBody(ctx, b) {
  const mat = materialOf(b.material);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.shadowColor = 'rgba(20, 20, 20, 0.28)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  if (b.shape === 'circle') {
    ctx.fillStyle = mat.color;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = mat.dark;
    ctx.lineWidth = 3;
    ctx.stroke();
    if (b.isWheel) {
      // Hub and spokes so spin is visible.
      ctx.fillStyle = mat.light;
      ctx.beginPath();
      ctx.arc(0, 0, b.r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = mat.dark;
      ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * b.r * 0.38, Math.sin(a) * b.r * 0.38);
        ctx.lineTo(Math.cos(a) * (b.r - 3), Math.sin(a) * (b.r - 3));
        ctx.stroke();
      }
      ctx.fillStyle = '#2d3436';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.isBalloon) {
      // A pink balloon: shine, a knot and a string hanging below it.
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(-b.r * 0.32, -b.r * 0.38, b.r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d6307e';
      ctx.beginPath();
      ctx.moveTo(-6, b.r - 2);
      ctx.lineTo(6, b.r - 2);
      ctx.lineTo(0, b.r + 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#2d3436';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, b.r + 8);
      ctx.quadraticCurveTo(6, b.r + 18, 0, b.r + 28);
      ctx.stroke();
    } else if (b.isBomb) {
      ctx.fillStyle = '#f5f6fa';
      ctx.beginPath();
      ctx.arc(0, -b.r * 0.45, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fdcb6e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -b.r);
      ctx.quadraticCurveTo(8, -b.r - 10, 14, -b.r - 6);
      ctx.stroke();
    } else {
      // Shine so balls read as round.
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(-b.r * 0.32, -b.r * 0.38, b.r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (b.material === 'glass') {
      // A bright shine streak across the pane.
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-b.r * 0.55, b.r * 0.45);
      ctx.lineTo(b.r * 0.45, -b.r * 0.55);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = mat.color;
    ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = mat.dark;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
    if (b.material === 'wood') drawWoodGrain(ctx, b, mat);
    if (b.material === 'metal') {
      ctx.fillStyle = mat.light;
      for (const [bx, by] of [
        [-b.w / 2 + 9, -b.h / 2 + 9],
        [b.w / 2 - 9, -b.h / 2 + 9],
        [-b.w / 2 + 9, b.h / 2 - 9],
        [b.w / 2 - 9, b.h / 2 - 9],
      ]) {
        ctx.beginPath();
        ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (b.material === 'stone') {
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.beginPath();
      ctx.arc(-b.w / 5, -b.h / 6, 7, 0, Math.PI * 2);
      ctx.arc(b.w / 4, b.h / 5, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    if (b.isChassis) {
      ctx.fillStyle = '#e17055';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CART', 0, 5);
    }
    if (b.material === 'glass') {
      // A shine streak across the pane, so glass reads as glass.
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-b.w / 2 + 10, b.h / 2 - 6);
      ctx.lineTo(b.w / 2 - 10, -b.h / 2 + 6);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawJoints(ctx, world) {
  for (const j of world.joints) {
    if (j.kind === 'axle') continue;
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
    // Ropes sag; springs zigzag; rods stay straight.
    ctx.strokeStyle =
      j.strain > 0.28
        ? `rgba(214, 48, 49, ${0.5 + j.strain})`
        : j.color || '#3a2f22';
    ctx.lineWidth = j.kind === 'rope' ? 3 : 5;
    ctx.beginPath();
    ctx.moveTo(pax, pay);
    if (j.kind === 'rope') {
      const mx = (pax + pbx) / 2;
      const my = (pay + pby) / 2 + Math.hypot(pbx - pax, pby - pay) * 0.08 + 8;
      ctx.quadraticCurveTo(mx, my, pbx, pby);
    } else if (j.kind === 'spring') {
      // A coil: short straight leads, then a zigzag between the anchors.
      const dx = pbx - pax;
      const dy = pby - pay;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const px = -uy;
      const py = ux;
      const coils = 6;
      const lead = Math.min(14, len * 0.15);
      const sx = pax + ux * lead;
      const sy = pay + uy * lead;
      const ex = pbx - ux * lead;
      const ey = pby - uy * lead;
      ctx.lineTo(sx, sy);
      for (let i = 1; i <= coils * 2; i++) {
        const t = i / (coils * 2);
        const off = (i % 2 === 1 ? 8 : -8) * (i === coils * 2 ? 0 : 1);
        ctx.lineTo(sx + (ex - sx) * t + px * off, sy + (ey - sy) * t + py * off);
      }
      ctx.lineTo(pbx, pby);
    } else {
      ctx.lineTo(pbx, pby);
    }
    ctx.stroke();
  }
  // Axles: small bolt where a wheel meets its chassis.
  for (const j of world.joints) {
    if (j.kind !== 'axle' || !j.b) continue;
    ctx.fillStyle = '#2d3436';
    ctx.beginPath();
    ctx.arc(j.b.x, j.b.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRain(ctx, time) {
  // Diagonal rain streaks, slanted by the wind. Positions are a pure
  // function of the index and the time, so the rain reads the same in
  // a still screenshot as it does live.
  ctx.strokeStyle = 'rgba(174, 214, 241, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 70; i++) {
    const x = ((i * 97.3 + time * 340) % 1420) - 70;
    const y = ((i * 57.7 + time * 760) % 900) - 50;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 9, y + 24);
  }
  ctx.stroke();
}

export function renderScene(ctx, world, particles, ghost, opts = {}) {
  // opts.shake: screen shake in pixels after an explosion, decaying in
  // the caller. opts.snap: draw the placement grid while snap is on.
  // opts.storm: darken the sky and draw rain. opts.time: seconds, for rain.
  const shake = opts.shake || 0;
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }
  ctx.clearRect(-20, -20, WORLD_W + 40, WORLD_H + 40);
  drawSky(ctx, opts.storm);
  if (opts.storm) {
    // A storm darkens the whole yard a little.
    ctx.fillStyle = 'rgba(30, 45, 66, 0.20)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }
  if (opts.snap) drawGrid(ctx);
  drawYard(ctx);
  drawJoints(ctx, world);
  for (const b of world.bodies) {
    if (b.static && !b.isCrane && !b.isRamp) continue;
    if (b.static && b.isCrane) {
      // Crane is drawn as part of the scenery, still a body.
      drawBody(ctx, b);
      continue;
    }
    if (b.static) continue;
    drawBody(ctx, b);
  }
  // Ramp drawn after bodies so its angle reads.
  for (const b of world.bodies) {
    if (b.static && b.isRamp) drawBody(ctx, b);
  }
  drawParticles(ctx, particles);
  if (opts.storm) drawRain(ctx, opts.time || 0);
  if (ghost && ghost.visible) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.translate(ghost.x, ghost.y);
    ctx.rotate(ghost.angle);
    ctx.fillStyle = ghost.balloon ? '#e84393' : '#ffffff';
    ctx.strokeStyle = '#2d3436';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    if (ghost.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, ghost.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (ghost.balloon) {
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(0, ghost.r);
        ctx.quadraticCurveTo(6, ghost.r + 12, 0, ghost.r + 24);
        ctx.stroke();
      }
    } else {
      ctx.fillRect(-ghost.w / 2, -ghost.h / 2, ghost.w, ghost.h);
      ctx.strokeRect(-ghost.w / 2, -ghost.h / 2, ghost.w, ghost.h);
    }
    ctx.restore();
  }
  ctx.restore();
}
