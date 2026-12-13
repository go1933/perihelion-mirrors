// Perihelion Mirrors — game state, input, and the run loop.
// Walk the observatory maze, rotate mirrors to bend the star-lamp beam
// onto every receiver, open the brass gates, and reach the telescope dome.

import { LEVELS } from './levels.js';
import { parseLevel, traceBeam, isWalkable, findPath, mirrorAt } from './maze.js';
import { drawGame, mazeGeometry, STAGE } from './render.js';
import { playSound } from './audio.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
canvas.width = STAGE.width;
canvas.height = STAGE.height;

const state = {
  mode: 'title',
  levelIndex: 0,
  level: LEVELS[0],
  world: null,
  player: { x: 1, y: 1, px: 1, py: 1, face: 1, moving: false },
  visited: new Set(),
  trail: [],
  beam: { segments: [], litCount: 0, allLit: false },
  gatesOpen: false,
  nearMirror: null,
  time: 0,
  moves: 0,
  rotations: 0,
  chartsGot: 0,
  score: 0,
  bankedScore: 0,
  totalTime: 0,
  totalMoves: 0,
  totalRotations: 0,
  totalCharts: 0,
  message: '',
  lastGrade: '',
  levelCount: LEVELS.length,
  best: 0,
  muted: false,
  frozen: false,
  particles: [],
  path: [],
  stepTimer: 0,
};

function revealAround(x, y) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const gx = x + dx;
      const gy = y + dy;
      if (gx >= 0 && gy >= 0 && gx < state.world.width && gy < state.world.height) {
        state.visited.add(`${gx},${gy}`);
      }
    }
  }
}

function updateScore() {
  const chamber = Math.max(200,
    1000 + state.chartsGot * 150 - state.moves * 2 - state.rotations * 20 - Math.floor(state.time) * 2);
  state.score = state.bankedScore + chamber;
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    state.particles.push({
      x, y, vx: Math.cos(angle) * 0.9, vy: Math.sin(angle) * 0.9 - 0.4,
      r: 2 + (i % 3), life: 1, color,
    });
  }
}

function refreshBeam(announce) {
  const wasOpen = state.gatesOpen;
  const litBefore = state.beam.litCount;
  state.beam = traceBeam(state.world);
  state.gatesOpen = state.beam.allLit;
  if (announce && state.beam.litCount > litBefore) {
    playSound('receiver', state.muted);
    for (const receiver of state.world.receivers) {
      if (receiver.lit) burst(receiver.x, receiver.y, '#8dffb0', 14);
    }
  }
  if (announce && state.gatesOpen && !wasOpen) {
    playSound('gate', state.muted);
    state.message = 'Every receiver lit — the brass gates swing OPEN. Reach the EXIT dome!';
    for (const gate of state.world.gates) burst(gate.x, gate.y, '#ffd97a', 16);
    burst(state.world.exit.x, state.world.exit.y, '#7dffb8', 22);
  } else if (announce && !state.gatesOpen) {
    const left = state.world.receivers.length - state.beam.litCount;
    state.message = left === state.world.receivers.length
      ? state.level.hint
      : `${state.beam.litCount}/${state.world.receivers.length} receivers lit — bend the beam to the rest.`;
  }
  updateScore();
}

function loadLevel(index) {
  state.levelIndex = index;
  state.level = LEVELS[index];
  state.world = parseLevel(state.level);
  state.player = {
    x: state.world.start.x, y: state.world.start.y,
    px: state.world.start.x, py: state.world.start.y, face: 1, moving: false,
  };
  state.visited = new Set();
  state.trail = [{ ...state.world.start }];
  state.time = 0;
  state.moves = 0;
  state.rotations = 0;
  state.chartsGot = 0;
  state.path = [];
  state.particles = [];
  state.message = state.level.hint;
  revealAround(state.player.x, state.player.y);
  refreshBeam(false);
  findNearMirror();
}

function findNearMirror() {
  const { x, y } = state.player;
  state.nearMirror =
    mirrorAt(state.world, x + 1, y) || mirrorAt(state.world, x - 1, y) ||
    mirrorAt(state.world, x, y + 1) || mirrorAt(state.world, x, y - 1);
}

function gradeChamber() {
  let points = 0;
  if (state.rotations <= state.level.parRotations) points += 2;
  else if (state.rotations <= state.level.parRotations + 2) points += 1;
  if (state.time <= state.level.parSeconds) points += 2;
  else if (state.time <= state.level.parSeconds * 1.5) points += 1;
  if (state.chartsGot === state.world.charts.length) points += 2;
  else if (state.chartsGot >= Math.ceil(state.world.charts.length / 2)) points += 1;
  return points >= 6 ? 'S' : points >= 4 ? 'A' : points >= 2 ? 'B' : 'C';
}

function finishChamber() {
  updateScore();
  state.lastGrade = gradeChamber();
  if (state.score > state.best) {
    state.best = state.score;
    try { localStorage.setItem('perihelion-best', String(state.best)); } catch { /* private mode */ }
  }
  state.totalTime += state.time;
  state.totalMoves += state.moves;
  state.totalRotations += state.rotations;
  state.totalCharts += state.chartsGot;
  playSound('win', state.muted);
  burst(state.world.exit.x, state.world.exit.y, '#ffe27a', 36);
  if (state.levelIndex === LEVELS.length - 1) {
    state.mode = 'win';
  } else {
    state.mode = 'clear';
  }
}

function stepTo(x, y) {
  // One step only: a click on a far floor tile walks there by path, it
  // never teleports across walls or a shut gate.
  if (Math.abs(x - state.player.x) + Math.abs(y - state.player.y) !== 1) return false;
  if (!isWalkable(state.world, x, y, state.gatesOpen)) {
    playSound('bump', state.muted);
    const tile = state.world.grid[y]?.[x];
    if (tile === 'G') state.message = 'The brass gate is shut. Light every receiver to open it.';
    if (tile === 'E') state.message = 'The EXIT dome is sealed until every receiver is lit.';
    if (tile === 'm') state.message = 'A mirror. Stand beside it and press SPACE to rotate it.';
    return false;
  }
  state.player.face = x > state.player.x ? 1 : x < state.player.x ? -1 : state.player.face;
  state.player.x = x;
  state.player.y = y;
  state.moves++;
  state.trail.push({ x, y });
  revealAround(x, y);
  playSound('step', state.muted);
  const chart = state.world.charts.find((c) => c.x === x && c.y === y && !c.taken);
  if (chart) {
    chart.taken = true;
    state.chartsGot++;
    playSound('chart', state.muted);
    burst(x, y, '#ffd97a', 12);
    state.message = `Star chart collected (${state.chartsGot}/${state.world.charts.length}) — +150.`;
  }
  findNearMirror();
  updateScore();
  if (x === state.world.exit.x && y === state.world.exit.y && state.gatesOpen) finishChamber();
  return true;
}

function rotateMirror(mirror) {
  state.path = [];
  mirror.angle = mirror.angle === '/' ? '\\' : '/';
  mirror.spin = -Math.PI / 2;
  state.rotations++;
  playSound('rotate', state.muted);
  burst(mirror.x, mirror.y, '#6fe7ff', 10);
  refreshBeam(true);
  if (!state.gatesOpen && state.beam.litCount === 0) {
    state.message = 'The beam misses every receiver. Turn the mirror again, or try the next one.';
  }
}

function startRun(fromChamber = 0) {
  state.bankedScore = 0;
  state.totalTime = 0;
  state.totalMoves = 0;
  state.totalRotations = 0;
  state.totalCharts = 0;
  loadLevel(fromChamber);
  state.mode = 'play';
}

function nextChamber() {
  state.bankedScore = state.score;
  loadLevel(state.levelIndex + 1);
  state.mode = 'play';
}

const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

window.addEventListener('keydown', (event) => {
  if (event.repeat && (event.code === 'Space' || event.code === 'KeyQ' || event.code === 'KeyE')) {
    event.preventDefault();
    return;
  }
  if (KEY_DIRS[event.code]) event.preventDefault();
  if (event.code === 'KeyM') {
    state.muted = !state.muted;
    return;
  }
  if (state.mode === 'title' && (event.code === 'Enter' || event.code === 'Space')) {
    startRun();
    return;
  }
  if (state.mode === 'title' && /^Digit[1-5]$/.test(event.code)) {
    startRun(Number(event.code.slice(5)) - 1);
    return;
  }
  if (state.mode === 'clear' && event.code === 'Enter') {
    nextChamber();
    return;
  }
  if (state.mode === 'win' && event.code === 'Enter') {
    startRun();
    return;
  }
  if (event.code === 'KeyP' && (state.mode === 'play' || state.mode === 'pause')) {
    state.mode = state.mode === 'play' ? 'pause' : 'play';
    return;
  }
  if (state.mode !== 'play') return;
  if (event.code === 'KeyR') {
    loadLevel(state.levelIndex);
    state.message = 'Chamber reset. The star lamp waits.';
    return;
  }
  if (event.code === 'Space' || event.code === 'KeyQ' || event.code === 'KeyE') {
    event.preventDefault();
    if (state.nearMirror) rotateMirror(state.nearMirror);
    else state.message = 'No mirror within reach — stand beside one, then press SPACE.';
    return;
  }
  const dir = KEY_DIRS[event.code];
  if (dir) {
    state.path = [];
    stepTo(state.player.x + dir[0], state.player.y + dir[1]);
  }
});

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const mx = ((event.clientX - rect.left) / rect.width) * STAGE.width;
  const my = ((event.clientY - rect.top) / rect.height) * STAGE.height;
  if (state.mode === 'title') { startRun(); return; }
  if (state.mode === 'clear') { nextChamber(); return; }
  if (state.mode === 'win') { startRun(); return; }
  if (state.mode !== 'play') return;
  const geo = mazeGeometry(state.world);
  const gx = Math.floor((mx - geo.ox) / geo.cell);
  const gy = Math.floor((my - geo.oy) / geo.cell);
  if (gx < 0 || gy < 0 || gx >= state.world.width || gy >= state.world.height) return;
  const mirror = mirrorAt(state.world, gx, gy);
  if (mirror) {
    const adjacent = Math.abs(gx - state.player.x) + Math.abs(gy - state.player.y) === 1;
    if (adjacent) rotateMirror(mirror);
    else {
      state.path = [];
      const beside = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([dx, dy]) => ({ x: gx + dx, y: gy + dy }))
        .map((cell) => findPath(state.world, state.player, cell, state.gatesOpen))
        .filter((path) => path.length > 0)
        .sort((a, b) => a.length - b.length)[0];
      if (beside) {
        state.path = beside;
        state.message = 'Walking to the mirror — click it again (or SPACE) to rotate.';
      } else {
        state.message = 'That mirror is out of reach from here.';
      }
    }
    return;
  }
  if (gx === state.player.x && gy === state.player.y) return;
  const path = findPath(state.world, state.player, { x: gx, y: gy }, state.gatesOpen);
  if (path.length > 0) state.path = path;
  else if (Math.abs(gx - state.player.x) + Math.abs(gy - state.player.y) === 1) stepTo(gx, gy);
  else state.message = 'No open route there yet — the maze (or a shut gate) is in the way.';
});

// Staged, deterministic states for the maker's screenshots (?shot=...).
// Each one is a real position reached by playing: mirrors already turned,
// trail already walked, counters already earned.
function stageShot(name) {
  const solve = (angles) => angles.forEach((angle, i) => { state.world.mirrors[i].angle = angle; });
  const walk = (points) => {
    state.trail = points.map(([x, y]) => ({ x, y }));
    for (const [x, y] of points) revealAround(x, y);
    const [x, y] = points[points.length - 1];
    state.player.x = x;
    state.player.y = y;
    state.player.px = x;
    state.player.py = y;
  };
  state.frozen = true;
  state.mode = 'play';
  if (name === 'first') {
    loadLevel(0);
    solve(['/']);
    walk([[1, 1], [2, 1], [2, 2], [2, 3], [3, 3], [3, 4]]);
    state.time = 32; state.moves = 14; state.rotations = 1; state.chartsGot = 1;
    state.world.charts[0].taken = true;
    state.message = 'Receiver lit — the brass gate swings OPEN. Reach the EXIT dome!';
  } else if (name === 'cover') {
    // Mid-action: Grand Perihelion one mirror turn from solved, so the
    // cover shows progress (receivers partly lit) instead of a solved board.
    loadLevel(4);
    solve(['/', '\\', '/', '\\', '\\']);
    walk([[1, 1], [2, 1], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [3, 7], [3, 8], [4, 8], [5, 8], [5, 9], [6, 9], [7, 9]]);
    state.time = 187; state.moves = 74; state.rotations = 4; state.chartsGot = 3;
    state.world.charts.forEach((chart, i) => { chart.taken = i < 3; });
    state.bankedScore = 3980;
    state.message = 'One mirror turn from lighting the last receiver!';
  } else if (name === 'grand' || name === 'win') {
    loadLevel(4);
    solve(['/', '\\', '/', '\\', '/']);
    walk([[1, 1], [2, 1], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [3, 7], [3, 8], [4, 8], [5, 8], [5, 9], [6, 9], [7, 9]]);
    state.time = 231; state.moves = 96; state.rotations = 5; state.chartsGot = 4;
    state.world.charts.forEach((chart, i) => { chart.taken = i < 4; });
    state.bankedScore = 3980;
    state.lastGrade = 'S';
    state.message = 'Five mirrors, four receivers LIT — the Grand Perihelion dome is open!';
    if (name === 'win') {
      state.totalTime = 612;
      state.totalMoves = 238;
      state.totalRotations = 15;
      state.totalCharts = 19;
      state.mode = 'win';
    }
  }
  refreshBeam(false);
  findNearMirror();
  updateScore();
}

try { state.best = Number(localStorage.getItem('perihelion-best')) || 0; } catch { state.best = 0; }
loadLevel(0);
const shot = new URLSearchParams(window.location.search).get('shot');
if (['first', 'cover', 'grand', 'win'].includes(shot)) stageShot(shot);
window.__perihelion = state;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.mode === 'play' && !state.frozen) {
    state.time += dt;
    if (state.path.length > 0) {
      state.stepTimer -= dt;
      if (state.stepTimer <= 0) {
        const next = state.path.shift();
        stepTo(next.x, next.y);
        state.stepTimer = 0.13;
      }
    }
    updateScore();
  }
  // Smooth glide between cells; mirror spin eases back to its angle.
  const glide = Math.min(1, dt * 10);
  state.player.px += (state.player.x - state.player.px) * glide;
  state.player.py += (state.player.y - state.player.py) * glide;
  state.player.moving = Math.hypot(state.player.x - state.player.px, state.player.y - state.player.py) > 0.03;
  for (const mirror of state.world.mirrors) {
    if (mirror.spin) mirror.spin *= Math.max(0, 1 - dt * 7);
    if (Math.abs(mirror.spin) < 0.001) mirror.spin = 0;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += dt * 0.6;
    p.life -= dt * 1.4;
  }
  drawGame(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
