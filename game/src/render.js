// Canvas rendering for Perihelion Mirrors: the observatory, the beam,
// the astronomer, the filling star-map, and every HUD readout.
// One 1280x720 stage; the maze fills the left, the map and objectives
// the right, so a single screenshot reads as a complete maze game.

export const STAGE = { width: 1280, height: 720 };
const MAZE_BOX = { x: 24, y: 88, w: 884, h: 552 };
const PANEL = { x: 928, y: 88, w: 328, h: 552 };

const INK = '#f4ead2';
const GOLD = '#e8b34b';
const BEAM = '#ffe27a';
const CYAN = '#6fe7ff';

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function seededStars(count) {
  const stars = [];
  let seed = 20261212;
  for (let i = 0; i < count; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const x = seed % STAGE.width;
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const y = seed % STAGE.height;
    stars.push({ x, y, r: 0.6 + (seed % 10) / 7, tw: (seed % 628) / 100 });
  }
  return stars;
}
const STARS = seededStars(170);

export function mazeGeometry(world) {
  const cell = Math.min(MAZE_BOX.w / world.width, MAZE_BOX.h / world.height);
  return {
    cell,
    ox: MAZE_BOX.x + (MAZE_BOX.w - cell * world.width) / 2,
    oy: MAZE_BOX.y + (MAZE_BOX.h - cell * world.height) / 2,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, STAGE.height);
  grad.addColorStop(0, '#0a1230');
  grad.addColorStop(0.55, '#101b42');
  grad.addColorStop(1, '#0a0f28');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  for (const star of STARS) {
    const alpha = 0.35 + 0.4 * Math.abs(Math.sin(now / 900 + star.tw));
    ctx.fillStyle = `rgba(230,238,255,${alpha})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // The great dome arc over the whole observatory.
  ctx.strokeStyle = 'rgba(232,179,75,0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 760, 720, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(111,231,255,0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(640, 760, 688, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
}

function drawHudChip(ctx, x, label, value, accent) {
  roundRect(ctx, x, 14, 118, 48, 10);
  ctx.fillStyle = 'rgba(10,16,44,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = '700 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + 59, 32);
  ctx.fillStyle = INK;
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(value, x + 59, 55);
}

function drawTopBar(ctx, state) {
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '700 27px Georgia, serif';
  ctx.fillText('PERIHELION MIRRORS', 24, 40);
  ctx.fillStyle = '#b9c6ee';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText(state.level.name, 25, 63);
  const chips = [
    ['TIME', formatTime(state.time), CYAN],
    ['MOVES', String(state.moves), INK],
    ['MIRROR TURNS', String(state.rotations), GOLD],
    ['STAR CHARTS', `${state.chartsGot}/${state.world.charts.length}`, '#ffd97a'],
    ['SCORE', String(state.score), '#8dffb0'],
  ];
  chips.forEach(([label, value, accent], i) => drawHudChip(ctx, 640 + i * 124, label, value, accent));
}

function drawFloorAndWalls(ctx, state, geo) {
  const { world } = state;
  const { cell, ox, oy } = geo;
  for (let y = 0; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) {
      const px = ox + x * cell;
      const py = oy + y * cell;
      const tile = world.grid[y][x];
      if (tile === '#') {
        const grad = ctx.createLinearGradient(px, py, px, py + cell);
        grad.addColorStop(0, '#54401e');
        grad.addColorStop(0.5, '#40300f');
        grad.addColorStop(1, '#2c2009');
        ctx.fillStyle = grad;
        ctx.fillRect(px, py, cell, cell);
        ctx.strokeStyle = 'rgba(255,214,140,0.28)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 2.5, py + 2.5, cell - 5, cell - 5);
        ctx.fillStyle = 'rgba(255,230,170,0.75)';
        for (const [rx, ry] of [[6, 6], [cell - 6, 6], [6, cell - 6], [cell - 6, cell - 6]]) {
          ctx.beginPath();
          ctx.arc(px + rx, py + ry, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#21377c' : '#1a2c66';
        ctx.fillRect(px, py, cell, cell);
        if (state.visited.has(`${x},${y}`)) {
          ctx.fillStyle = 'rgba(255,200,80,0.30)';
          ctx.fillRect(px, py, cell, cell);
        }
        ctx.strokeStyle = 'rgba(111,231,255,0.10)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
      }
    }
  }
  // The walked trail: the map fills gold behind the astronomer.
  ctx.fillStyle = 'rgba(255,217,122,0.85)';
  for (const step of state.trail) {
    ctx.beginPath();
    ctx.arc(ox + (step.x + 0.5) * cell, oy + (step.y + 0.5) * cell, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGate(ctx, state, geo, gate) {
  const { cell, ox, oy } = geo;
  const px = ox + gate.x * cell;
  const py = oy + gate.y * cell;
  ctx.fillStyle = state.gatesOpen ? 'rgba(80,220,150,0.20)' : 'rgba(220,90,80,0.22)';
  ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
  ctx.strokeStyle = state.gatesOpen ? '#5fe3a1' : '#ff8a7a';
  ctx.lineWidth = 3;
  const lift = state.gatesOpen ? cell * 0.62 : 0;
  for (let i = 0; i < 4; i++) {
    const bx = px + cell * (0.18 + i * 0.21);
    ctx.beginPath();
    ctx.moveTo(bx, py + 4 + lift * 0.2);
    ctx.lineTo(bx, py + cell - 4 - lift);
    ctx.stroke();
  }
  ctx.fillStyle = state.gatesOpen ? '#5fe3a1' : '#ffb0a4';
  ctx.font = `700 ${Math.max(9, cell * 0.2)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(state.gatesOpen ? 'OPEN' : 'GATE', px + cell / 2, py + cell * 0.32);
}

function drawExit(ctx, state, geo, now) {
  const { cell, ox, oy } = geo;
  const { exit } = state.world;
  const px = ox + exit.x * cell;
  const py = oy + exit.y * cell;
  const open = state.gatesOpen;
  const pulse = 0.5 + 0.5 * Math.sin(now / 280);
  ctx.fillStyle = open ? `rgba(70,230,150,${0.3 + pulse * 0.25})` : 'rgba(120,130,170,0.28)';
  ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
  // Beacon column so the goal reads at thumbnail size.
  const beaconTop = Math.max(oy, py - cell * 1.6);
  const beamGrad = ctx.createLinearGradient(0, beaconTop, 0, py + cell);
  beamGrad.addColorStop(0, 'rgba(125,255,184,0)');
  beamGrad.addColorStop(1, open ? 'rgba(125,255,184,0.55)' : 'rgba(170,182,221,0.35)');
  ctx.fillStyle = beamGrad;
  ctx.fillRect(px + cell * 0.2, beaconTop, cell * 0.6, py + cell - beaconTop);
  ctx.strokeStyle = open ? '#7dffb8' : '#aab6dd';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(px + cell / 2, py + cell / 2, cell * (0.52 + pulse * 0.1), 0, Math.PI * 2);
  ctx.stroke();
  // Telescope dome arch.
  ctx.strokeStyle = open ? '#7dffb8' : '#aab6dd';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(px + cell / 2, py + cell * 0.78, cell * 0.36, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(px + cell * 0.14, py + cell * 0.78);
  ctx.lineTo(px + cell * 0.14, py + cell * 0.94);
  ctx.moveTo(px + cell * 0.86, py + cell * 0.78);
  ctx.lineTo(px + cell * 0.86, py + cell * 0.94);
  ctx.stroke();
  // Telescope tube pointing out of the slit.
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(px + cell * 0.38, py + cell * 0.8);
  ctx.lineTo(px + cell * 0.72, py + cell * 0.34);
  ctx.stroke();
  const labelY = py - oy < cell * 1.2 ? py + cell * 1.08 : py - cell * 0.34;
  ctx.fillStyle = open ? '#0a3d24' : '#232c52';
  roundRect(ctx, px - cell * 0.28, labelY, cell * 1.56, cell * 0.4, 7);
  ctx.fill();
  ctx.strokeStyle = open ? '#7dffb8' : '#aab6dd';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = open ? '#baffd6' : '#d7def5';
  ctx.font = `700 ${Math.max(15, cell * 0.36)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(open ? 'EXIT →' : 'EXIT 🔒', px + cell / 2, labelY + cell * 0.3);
}

function drawEmitter(ctx, state, geo, now) {
  const { cell, ox, oy } = geo;
  const e = state.world.emitter;
  const cx = ox + (e.x + 0.5) * cell;
  const cy = oy + (e.y + 0.5) * cell;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 0.85);
  glow.addColorStop(0, 'rgba(255,240,170,0.95)');
  glow.addColorStop(0.4, 'rgba(255,200,80,0.45)');
  glow.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2c10';
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 0.15 + Math.sin(now / 160) * 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `700 ${Math.max(8, cell * 0.17)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('STAR LAMP', cx, cy + cell * 0.52);
}

function drawMirror(ctx, geo, mirror, selected, now) {
  const { cell, ox, oy } = geo;
  const cx = ox + (mirror.x + 0.5) * cell;
  const cy = oy + (mirror.y + 0.5) * cell;
  ctx.fillStyle = '#241a08';
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = selected ? CYAN : GOLD;
  ctx.lineWidth = selected ? 4 : 3;
  ctx.stroke();
  const base = mirror.angle === '/' ? -Math.PI / 4 : Math.PI / 4;
  const angle = base + (mirror.spin || 0);
  const len = cell * 0.4;
  const grad = ctx.createLinearGradient(cx - len, cy - len, cx + len, cy + len);
  grad.addColorStop(0, '#eafcff');
  grad.addColorStop(0.5, '#7fd8f2');
  grad.addColorStop(1, '#eafcff');
  ctx.strokeStyle = grad;
  ctx.lineWidth = cell * 0.17;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(angle) * len, cy - Math.sin(angle) * len);
  ctx.lineTo(cx + Math.cos(angle) * len, cy + Math.sin(angle) * len);
  ctx.stroke();
  ctx.lineCap = 'butt';
  if (selected) {
    ctx.strokeStyle = `rgba(111,231,255,${0.5 + 0.4 * Math.sin(now / 180)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.47, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPrismAndReceivers(ctx, state, geo, now) {
  const { cell, ox, oy } = geo;
  const prism = state.world.prism;
  if (prism) {
    const cx = ox + (prism.x + 0.5) * cell;
    const cy = oy + (prism.y + 0.5) * cell;
    ctx.fillStyle = 'rgba(150,240,255,0.5)';
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - cell * 0.36);
    ctx.lineTo(cx + cell * 0.34, cy + cell * 0.3);
    ctx.lineTo(cx - cell * 0.34, cy + cell * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dff8ff';
    ctx.font = `700 ${Math.max(8, cell * 0.17)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('PRISM', cx, cy + cell * 0.55);
  }
  for (const receiver of state.world.receivers) {
    const cx = ox + (receiver.x + 0.5) * cell;
    const cy = oy + (receiver.y + 0.5) * cell;
    if (receiver.lit) {
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 0.8);
      glow.addColorStop(0, 'rgba(140,255,190,0.9)');
      glow.addColorStop(1, 'rgba(140,255,190,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = receiver.lit ? '#5fe3a1' : '#8a6224';
    ctx.strokeStyle = receiver.lit ? '#eafff2' : '#ffd97a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy - cell * 0.44);
    ctx.lineTo(cx + cell * 0.27, cy);
    ctx.lineTo(cx, cy + cell * 0.44);
    ctx.lineTo(cx - cell * 0.27, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = receiver.lit ? '#baffd6' : '#aab6dd';
    ctx.font = `700 ${Math.max(10, cell * 0.21)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(receiver.lit ? 'LIT ✓' : 'LIGHT ME', cx, cy + cell * 0.62);
  }
}

function drawCharts(ctx, state, geo, now) {
  const { cell, ox, oy } = geo;
  for (const chart of state.world.charts) {
    if (chart.taken) continue;
    const cx = ox + (chart.x + 0.5) * cell;
    const cy = oy + (chart.y + 0.5) * cell + Math.sin(now / 320 + chart.x) * 2;
    ctx.fillStyle = '#ffd97a';
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? cell * 0.24 : cell * 0.1;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawBeam(ctx, state, geo, now) {
  const { cell, ox, oy } = geo;
  const point = (p) => [ox + (p.x + 0.5) * cell, oy + (p.y + 0.5) * cell];
  ctx.lineCap = 'round';
  for (const [width, style] of [
    [cell * 0.52, 'rgba(255,170,40,0.20)'],
    [cell * 0.3, 'rgba(255,210,80,0.55)'],
    [cell * 0.15, '#fff3b0'],
    [cell * 0.06, '#ffffff'],
  ]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const seg of state.beam.segments) {
      const [x1, y1] = point(seg.from);
      const [x2, y2] = point(seg.to);
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();
  }
  // Travelling sparks so the beam reads as live light, not a painted line.
  ctx.fillStyle = '#ffffff';
  for (const seg of state.beam.segments) {
    const [x1, y1] = point(seg.from);
    const [x2, y2] = point(seg.to);
    const length = Math.hypot(x2 - x1, y2 - y1);
    const count = Math.max(1, Math.floor(length / 46));
    for (let i = 0; i < count; i++) {
      const t = ((now / 420 + i / count) % 1);
      ctx.beginPath();
      ctx.arc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.lineCap = 'butt';
}

function drawAstronomer(ctx, state, geo, now) {
  const { cell, ox, oy } = geo;
  const cx = ox + (state.player.px + 0.5) * cell;
  const cy = oy + (state.player.py + 0.5) * cell;
  const bob = state.player.moving ? Math.abs(Math.sin(now / 90)) * 3 : Math.sin(now / 500) * 1;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 0.95);
  glow.addColorStop(0, 'rgba(255,220,140,0.5)');
  glow.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 0.95, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = '#c23a7e';
  ctx.beginPath();
  ctx.moveTo(cx, cy - cell * 0.2 - bob);
  ctx.lineTo(cx + cell * 0.42, cy + cell * 0.5);
  ctx.lineTo(cx - cell * 0.42, cy + cell * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Head and pointed observatory hat.
  ctx.fillStyle = '#f2c99a';
  ctx.beginPath();
  ctx.arc(cx, cy - cell * 0.2 - bob, cell * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#26357a';
  ctx.beginPath();
  ctx.moveTo(cx - cell * 0.3, cy - cell * 0.3 - bob);
  ctx.lineTo(cx + cell * 0.3, cy - cell * 0.3 - bob);
  ctx.lineTo(cx + cell * 0.06, cy - cell * 0.72 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(cx + cell * 0.06, cy - cell * 0.72 - bob, 3, 0, Math.PI * 2);
  ctx.fill();
  // Lantern in the facing hand.
  const lx = cx + state.player.face * cell * 0.34;
  const ly = cy + cell * 0.16 - bob;
  ctx.fillStyle = '#ffe9a8';
  roundRect(ctx, lx - 5, ly - 7, 10, 14, 3);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#7a2e5a';
  roundRect(ctx, cx - cell * 0.34, cy + cell * 0.52, cell * 0.68, cell * 0.3, 6);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${Math.max(11, cell * 0.22)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('YOU', cx, cy + cell * 0.75);
}

function drawParticles(ctx, state, geo) {
  const { cell, ox, oy } = geo;
  for (const p of state.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath();
    ctx.arc(ox + (p.x + 0.5) * cell, oy + (p.y + 0.5) * cell, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMinimap(ctx, state, x, y, w, h) {
  const { world } = state;
  const cell = Math.min(w / world.width, h / world.height);
  const ox = x + (w - cell * world.width) / 2;
  const oy = y + (h - cell * world.height) / 2;
  for (let gy = 0; gy < world.height; gy++) {
    for (let gx = 0; gx < world.width; gx++) {
      const seen = state.visited.has(`${gx},${gy}`);
      const tile = world.grid[gy][gx];
      if (tile === '#') ctx.fillStyle = seen ? '#8a6224' : '#2a3468';
      else ctx.fillStyle = seen ? '#3d5aa8' : '#141f4a';
      ctx.fillRect(ox + gx * cell, oy + gy * cell, cell - 0.5, cell - 0.5);
    }
  }
  const dot = (gx, gy, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (gx + 0.5) * cell, oy + (gy + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const receiver of world.receivers) dot(receiver.x, receiver.y, receiver.lit ? '#5fe3a1' : '#93a5d8', cell * 0.3);
  dot(world.exit.x, world.exit.y, state.gatesOpen ? '#7dffb8' : '#aab6dd', cell * 0.34);
  dot(state.player.x, state.player.y, '#ffffff', cell * 0.32);
  ctx.strokeStyle = 'rgba(232,179,75,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox - 3, oy - 3, cell * world.width + 6, cell * world.height + 6);
}

function drawSidePanel(ctx, state) {
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.fillStyle = 'rgba(9,14,40,0.86)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const x = PANEL.x + 18;
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('STAR-MAP — fills as you walk', x, PANEL.y + 30);
  drawMinimap(ctx, state, x, PANEL.y + 42, PANEL.w - 36, 196);
  const explored = Math.round((state.visited.size / (state.world.width * state.world.height)) * 100);
  ctx.fillStyle = '#b9c6ee';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Explored ${explored}%  ·  gold trail = your route`, x, PANEL.y + 262);

  ctx.fillStyle = GOLD;
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('OBJECTIVE', x, PANEL.y + 294);
  const lit = state.beam.litCount;
  const total = state.world.receivers.length;
  const lines = [
    [lit === total, `Light every receiver  (${lit}/${total} lit)`],
    [state.gatesOpen, state.gatesOpen ? 'Brass gates are OPEN' : 'Gates open when all receivers light'],
    [state.gatesOpen, state.gatesOpen ? 'Reach the EXIT dome →' : 'EXIT dome is sealed 🔒'],
    [state.chartsGot === state.world.charts.length, `Collect star charts  (${state.chartsGot}/${state.world.charts.length})`],
  ];
  ctx.font = '15px Georgia, serif';
  lines.forEach(([done, text], i) => {
    ctx.fillStyle = done ? '#8dffb0' : '#d7def5';
    ctx.fillText(`${done ? '✓' : '○'}  ${text}`, x, PANEL.y + 320 + i * 24);
  });

  ctx.fillStyle = GOLD;
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('HOW TO PLAY — 3 STEPS', x, PANEL.y + 436);
  const steps = [
    ['1', 'WALK', 'WASD / arrows / click'],
    ['2', 'ROTATE MIRRORS', 'SPACE or click a mirror'],
    ['3', 'LIGHT ALL → EXIT', 'beam opens the dome'],
  ];
  steps.forEach(([num, head, sub], i) => {
    const sy = PANEL.y + 452 + i * 34;
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(x + 13, sy - 6, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241a08';
    ctx.font = '700 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(num, x + 13, sy);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText(head, x + 36, sy - 2);
    ctx.fillStyle = '#b9c6ee';
    ctx.font = '12.5px Georgia, serif';
    ctx.fillText(sub, x + 36, sy + 13);
  });
  ctx.fillStyle = '#8fa3dd';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText(`Par: ${state.level.parRotations} turn${state.level.parRotations === 1 ? '' : 's'} · ${formatTime(state.level.parSeconds)}`, x, PANEL.y + 414);
}

function drawBottomBar(ctx, state) {
  roundRect(ctx, 24, 654, 1232, 48, 12);
  ctx.fillStyle = 'rgba(9,14,40,0.86)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(111,231,255,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText(state.message, 42, 686);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fa3dd';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(state.muted ? 'sound off (M)' : 'sound on (M)', 1238, 684);
}

function drawOverlay(ctx, state) {
  if (state.mode === 'play') return;
  ctx.fillStyle = 'rgba(5,8,26,0.62)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  const w = 640;
  const h = state.mode === 'title' ? 430 : 360;
  const x = (STAGE.width - w) / 2;
  const y = (STAGE.height - h) / 2;
  roundRect(ctx, x, y, w, h, 20);
  ctx.fillStyle = 'rgba(12,18,52,0.96)';
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  if (state.mode === 'title') {
    ctx.fillStyle = GOLD;
    ctx.font = '700 46px Georgia, serif';
    ctx.fillText('PERIHELION MIRRORS', 640, y + 78);
    ctx.fillStyle = '#d7def5';
    ctx.font = '18px Georgia, serif';
    const lines = [
      'A laser-mirror maze inside a star observatory.',
      'Walk the brass corridors, rotate the mirrors,',
      'bend the star-lamp beam onto every receiver,',
      'and the gates — and the telescope dome — will open.',
      '',
      'WASD / arrows walk · SPACE or click rotates a mirror',
      'Five chambers · keys 1–5 jump to a chamber · S/A/B/C grades',
      state.best > 0 ? `Best score so far: ${state.best}` : 'Collect every star chart for an S grade',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 640, y + 128 + i * 30));
    const steps = [['1', 'WALK'], ['2', 'ROTATE MIRRORS'], ['3', 'LIGHT ALL → EXIT']];
    steps.forEach(([num, head], i) => {
      const sx = 640 + (i - 1) * 210;
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(sx, y + h - 96, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#241a08';
      ctx.font = '700 20px Georgia, serif';
      ctx.fillText(num, sx, y + h - 89);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 16px Georgia, serif';
      ctx.fillText(head, sx, y + h - 62);
    });
    ctx.fillStyle = '#8dffb0';
    ctx.font = '700 24px Georgia, serif';
    ctx.fillText('Press ENTER or click to begin', 640, y + h - 28);
  } else if (state.mode === 'clear') {
    ctx.fillStyle = '#8dffb0';
    ctx.font = '700 42px Georgia, serif';
    ctx.fillText('CHAMBER CLEARED ✦', 640, y + 84);
    ctx.fillStyle = '#d7def5';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`${state.level.name}  ·  time ${formatTime(state.time)}  ·  moves ${state.moves}`, 640, y + 140);
    ctx.fillText(`mirror turns ${state.rotations} (par ${state.level.parRotations})  ·  charts ${state.chartsGot}/${state.world.charts.length}`, 640, y + 178);
    ctx.fillStyle = GOLD;
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText(`Score ${state.score}  ·  grade ${state.lastGrade || '—'}`, 640, y + 238);
    ctx.fillStyle = '#8dffb0';
    ctx.font = '700 22px Georgia, serif';
    ctx.fillText('Press ENTER for the next chamber', 640, y + h - 44);
  } else if (state.mode === 'win') {
    ctx.fillStyle = GOLD;
    ctx.font = '700 44px Georgia, serif';
    ctx.fillText('THE DOME OPENS ✦', 640, y + 84);
    ctx.fillStyle = '#d7def5';
    ctx.font = '20px Georgia, serif';
    ctx.fillText('Every receiver lit. The telescope finds its star.', 640, y + 138);
    ctx.fillText(`Total time ${formatTime(state.totalTime)}  ·  moves ${state.totalMoves}  ·  mirror turns ${state.totalRotations}`, 640, y + 182);
    ctx.fillText(`Star charts ${state.totalCharts}  ·  chambers ${state.levelCount}/${state.levelCount}  ·  final grade ${state.lastGrade || '—'}`, 640, y + 220);
    ctx.fillStyle = '#8dffb0';
    ctx.font = '700 34px Georgia, serif';
    ctx.fillText(`Final score ${state.score}`, 640, y + 282);
    ctx.font = '700 21px Georgia, serif';
    ctx.fillText('Press ENTER to play again', 640, y + h - 36);
  } else if (state.mode === 'pause') {
    ctx.fillStyle = GOLD;
    ctx.font = '700 42px Georgia, serif';
    ctx.fillText('PAUSED', 640, y + 120);
    ctx.fillStyle = '#d7def5';
    ctx.font = '20px Georgia, serif';
    ctx.fillText('Press P to resume', 640, y + 190);
  }
}

export function drawGame(ctx, state, now) {
  drawBackground(ctx, now);
  const geo = mazeGeometry(state.world);
  roundRect(ctx, MAZE_BOX.x - 8, MAZE_BOX.y - 8, MAZE_BOX.w + 16, MAZE_BOX.h + 16, 14);
  ctx.fillStyle = 'rgba(7,11,34,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawFloorAndWalls(ctx, state, geo);
  for (const gate of state.world.gates) drawGate(ctx, state, geo, gate);
  drawExit(ctx, state, geo, now);
  drawCharts(ctx, state, geo, now);
  drawBeam(ctx, state, geo, now);
  drawEmitter(ctx, state, geo, now);
  drawPrismAndReceivers(ctx, state, geo, now);
  const near = state.nearMirror;
  for (const mirror of state.world.mirrors) drawMirror(ctx, geo, mirror, mirror === near, now);
  drawAstronomer(ctx, state, geo, now);
  drawParticles(ctx, state, geo);
  // Objective banner: lit progress + goal, readable at thumbnail size.
  {
    const lit = state.beam.litCount;
    const total = state.world.receivers.length;
    const label = state.gatesOpen
      ? 'ALL LIT — RUN TO THE EXIT!'
      : `LIGHT THE RECEIVERS  ${'◆'.repeat(lit)}${'◇'.repeat(total - lit)}  ${lit}/${total}`;
    ctx.font = '700 23px Georgia, serif';
    const w = ctx.measureText(label).width + 44;
    const bx = MAZE_BOX.x + (MAZE_BOX.w - w) / 2;
    roundRect(ctx, bx, MAZE_BOX.y + MAZE_BOX.h - 46, w, 40, 20);
    ctx.fillStyle = state.gatesOpen ? 'rgba(10,61,36,0.92)' : 'rgba(20,16,52,0.92)';
    ctx.fill();
    ctx.strokeStyle = state.gatesOpen ? '#7dffb8' : GOLD;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = state.gatesOpen ? '#baffd6' : '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(label, MAZE_BOX.x + MAZE_BOX.w / 2, MAZE_BOX.y + MAZE_BOX.h - 18);
  }
  drawTopBar(ctx, state);
  drawSidePanel(ctx, state);
  drawBottomBar(ctx, state);
  drawOverlay(ctx, state);
}
