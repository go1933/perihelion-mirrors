// Pure maze rules: parsing, beam tracing with mirrors and a prism splitter,
// walkability, and click-to-walk pathfinding. No DOM in here, so the rules
// can be unit-checked in Node exactly as the browser runs them.

export const DIRS = {
  N: { x: 0, y: -1 },
  E: { x: 1, y: 0 },
  S: { x: 0, y: 1 },
  W: { x: -1, y: 0 },
};

// A '/' mirror turns east to north, north to east, west to south, south to west.
// A '\' mirror turns east to south, south to east, west to north, north to west.
export function reflect(angle, dir) {
  if (angle === '/') return { N: 'E', E: 'N', S: 'W', W: 'S' }[dir];
  return { N: 'W', W: 'N', S: 'E', E: 'S' }[dir];
}

export function turnRight(dir) {
  return { N: 'E', E: 'S', S: 'W', W: 'N' }[dir];
}

export function parseLevel(level) {
  const grid = level.rows.map((row) => [...row]);
  const found = { grid, width: grid[0].length, height: grid.length };
  found.mirrors = [];
  found.receivers = [];
  found.charts = [];
  found.gates = [];
  for (let y = 0; y < found.height; y++) {
    for (let x = 0; x < found.width; x++) {
      const cell = grid[y][x];
      if (cell === 'P') found.start = { x, y };
      if (cell === 'S') found.emitter = { x, y, dir: level.emitterDir };
      if (cell === 'E') found.exit = { x, y };
      if (cell === 'Y') found.prism = { x, y };
      if (cell === 'R') found.receivers.push({ x, y, lit: false });
      if (cell === '*') found.charts.push({ x, y, taken: false });
      if (cell === 'G') found.gates.push({ x, y });
      if (cell === 'm') {
        const angle = level.mirrorAngles[found.mirrors.length] || '/';
        found.mirrors.push({ x, y, angle, spin: 0 });
      }
    }
  }
  return found;
}

export function cellAt(world, x, y) {
  if (x < 0 || y < 0 || x >= world.width || y >= world.height) return '#';
  return world.grid[y][x];
}

export function mirrorAt(world, x, y) {
  return world.mirrors.find((m) => m.x === x && m.y === y) || null;
}

// Trace the star-lamp beam. Returns drawable segments (in cell coordinates),
// the set of beam cells, and which receivers are lit. The prism splits the
// beam: one ray continues straight, a second turns right.
export function traceBeam(world) {
  const segments = [];
  const beamCells = new Set();
  const lit = new Set();
  const seen = new Set();
  const queue = [{ x: world.emitter.x, y: world.emitter.y, dir: world.emitter.dir }];
  while (queue.length > 0) {
    let { x, y, dir } = queue.shift();
    let from = { x, y };
    for (let step = 0; step < 400; step++) {
      const key = `${x},${y},${dir}`;
      if (seen.has(key)) break;
      seen.add(key);
      beamCells.add(`${x},${y}`);
      const next = { x: x + DIRS[dir].x, y: y + DIRS[dir].y };
      const cell = cellAt(world, next.x, next.y);
      if (cell === '#') {
        segments.push({ from, to: { x: x + DIRS[dir].x * 0.5, y: y + DIRS[dir].y * 0.5 } });
        break;
      }
      x = next.x;
      y = next.y;
      beamCells.add(`${x},${y}`);
      if (cell === 'R') lit.add(`${x},${y}`);
      const mirror = mirrorAt(world, x, y);
      if (mirror) {
        segments.push({ from, to: { x, y } });
        dir = reflect(mirror.angle, dir);
        from = { x, y };
      } else if (cell === 'Y') {
        segments.push({ from, to: { x, y } });
        queue.push({ x, y, dir: turnRight(dir) });
        from = { x, y };
      }
    }
  }
  for (const receiver of world.receivers) receiver.lit = lit.has(`${receiver.x},${receiver.y}`);
  return { segments, beamCells, litCount: lit.size, allLit: lit.size === world.receivers.length };
}

export function isWalkable(world, x, y, gatesOpen) {
  const cell = cellAt(world, x, y);
  if (cell === '#' || cell === 'm' || cell === 'S' || cell === 'Y' || cell === 'R') return false;
  if (cell === 'G' && !gatesOpen) return false;
  if (cell === 'E' && !gatesOpen) return false;
  return true;
}

// Breadth-first path for click-to-walk; returns steps excluding the start.
export function findPath(world, from, to, gatesOpen) {
  if (!isWalkable(world, to.x, to.y, gatesOpen)) return [];
  const queue = [from];
  const cameFrom = new Map([[`${from.x},${from.y}`, null]]);
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) break;
    for (const dir of Object.values(DIRS)) {
      const next = { x: cur.x + dir.x, y: cur.y + dir.y };
      const key = `${next.x},${next.y}`;
      if (cameFrom.has(key) || !isWalkable(world, next.x, next.y, gatesOpen)) continue;
      cameFrom.set(key, cur);
      queue.push(next);
    }
  }
  if (!cameFrom.has(`${to.x},${to.y}`)) return [];
  const path = [];
  let cur = to;
  while (cur && !(cur.x === from.x && cur.y === from.y)) {
    path.unshift(cur);
    cur = cameFrom.get(`${cur.x},${cur.y}`);
  }
  return path;
}
