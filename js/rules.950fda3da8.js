/*! Làng Quê. Copyright (c) 2026 Ly Thanh Phan. All rights reserved. See index.html and LICENSE. */
LQ.chunk('rules', '0.0.0-bc7bf1687c', function (__shared) {
'use strict';
// core/iso.js
const TILE_W = 64;
const TILE_H = 32;
const ELEV = 16; // pixels per height unit
const GRID = 18;
const ORIGIN_X = (GRID * TILE_W) / 2 + 44; // the diamond's left corner sits 44 px inside the buffer, so props and shadows that spill sideways still fit
const ORIGIN_Y = 120; // room above tile (0, 0) for tall scenery (karst, trees, the tower)
const WORLD_W = GRID * TILE_W + 88;
const WORLD_H = ORIGIN_Y + GRID * TILE_H + 16 + 3 * ELEV + 24; // the far corner, the edge faces (3 height units) and a little ground
const HOME_ORIGIN_X = 480;
const HOME_ORIGIN_Y = 96;
const SPOT_TILES = [[8, 9], [9, 7], [7, 8]];

function project(gx, gy, gz = 0) {
  return [ORIGIN_X + (gx - gy) * (TILE_W / 2), ORIGIN_Y + (gx + gy + 1) * (TILE_H / 2) - gz * ELEV];
}

function homeProject(gx, gy, gz = 0) {
  return [HOME_ORIGIN_X + (gx - gy) * (TILE_W / 2), HOME_ORIGIN_Y + (gx + gy + 1) * (TILE_H / 2) - gz * ELEV];
}

const inDiamond = (dx, dy) => Math.abs(dx) * (TILE_H / 2) + Math.abs(dy) * (TILE_W / 2) <= (TILE_W / 2) * (TILE_H / 2);

function tileOrder(size = GRID) {
  const out = [];
  for (let sum = 0; sum <= 2 * (size - 1); sum++) for (let gx = 0; gx < size; gx++) { const gy = sum - gx; if (gy >= 0 && gy < size) out.push([gx, gy]); }
  return out;
}

let RANKS = null;
function tileRank(gx, gy) {
  if (!RANKS) { RANKS = new Uint16Array(GRID * GRID); tileOrder(GRID).forEach(([x, y], i) => { RANKS[y * GRID + x] = i + 1; }); }
  return RANKS[gy * GRID + gx];
}

function pickTile(px, py, heights, size = GRID) {
  const order = tileOrder(size);
  for (let i = order.length - 1; i >= 0; i--) {
    const [gx, gy] = order[i];
    const [cx, cy] = project(gx, gy, heights[gy * size + gx]);
    if (inDiamond(px - cx, py - cy)) return { gx, gy };
  }
  return null;
}

function homePickTile(px, py, size) {
  for (const [gx, gy] of tileOrder(size).reverse()) {
    const [cx, cy] = homeProject(gx, gy, 0);
    if (inDiamond(px - cx, py - cy)) return { gx, gy };
  }
  return null;
}

// sim/walk.js
const MAX_STEP = 1;
const START_TILE = [7, 9];
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const DIR_NAMES = ['NE', 'SE', 'SW', 'NW']; // on screen: gy-1 goes up-right, gx+1 down-right, gy+1 down-left, gx-1 up-left
const KEY_DIRS = { arrowup: 0, w: 0, arrowright: 1, d: 1, arrowdown: 2, s: 2, arrowleft: 3, a: 3 };

const BLOCKING_KINDS = new Set(['water', 'wall']);
const at = (x, y) => y * GRID + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < GRID && y < GRID;
const isSpot = (x, y, world = null) => SPOT_TILES.some(([sx, sy], i) => sx === x && sy === y && !(world && world.retired && world.retired.includes(i)));

function walkable(world, x, y) {
  if (!inside(x, y) || BLOCKING_KINDS.has(world.kind[at(x, y)]) || isSpot(x, y, world)) return false;
  if (world.occupied && world.occupied.has(at(x, y))) return false;
  return !world.decor.some((d) => d.gx === x && d.gy === y);
}

function stepFrom(world, x, y, d, maxStep = MAX_STEP) {
  const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
  if (!walkable(world, nx, ny)) return null;
  return Math.abs(world.h[at(nx, ny)] - world.h[at(x, y)]) <= maxStep ? [nx, ny] : null;
}

function bfs(world, from, goal, maxStep = MAX_STEP) {
  if (goal(from[0], from[1])) return [];
  const prev = new Int16Array(GRID * GRID).fill(-2);
  prev[at(from[0], from[1])] = -1;
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    for (let d = 0; d < 4; d++) {
      const n = stepFrom(world, x, y, d, maxStep);
      if (!n || prev[at(n[0], n[1])] !== -2) continue;
      prev[at(n[0], n[1])] = at(x, y);
      if (goal(n[0], n[1])) {
        const path = [];
        for (let i = at(n[0], n[1]); i !== at(from[0], from[1]); i = prev[i]) path.push([i % GRID, Math.floor(i / GRID)]);
        return path.reverse();
      }
      queue.push(n);
    }
  }
  return null;
}

function findPath(world, from, to) {
  if (!walkable(world, to[0], to[1])) return null;
  return bfs(world, from, (x, y) => x === to[0] && y === to[1]);
}

function spotApproaches(world, index) {
  const [sx, sy] = SPOT_TILES[index];
  return DIRS.map(([dx, dy]) => [sx + dx, sy + dy]).filter(([x, y]) => walkable(world, x, y));
}

function findSpotPath(world, from, index) {
  const [sx, sy] = SPOT_TILES[index];
  return bfs(world, from, (x, y) => Math.abs(x - sx) + Math.abs(y - sy) === 1);
}

function findBesidePath(world, from, [px, py]) {
  return bfs(world, from, (x, y) => Math.abs(x - px) + Math.abs(y - py) === 1);
}

function nearestWalkable(world, from) {
  if (walkable(world, from[0], from[1])) return [from[0], from[1]];
  let best = null, bestD = Infinity;
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
    if (!walkable(world, x, y)) continue;
    const dist = Math.abs(x - from[0]) + Math.abs(y - from[1]);
    if (dist < bestD) { best = [x, y]; bestD = dist; }
  }
  return best ?? [from[0], from[1]];
}

function planWalk(world, from, target) {
  if (target.type === 'place') {
    const path = (target.stand ? findPath(world, from, target.stand) : null) ?? findBesidePath(world, from, [target.gx, target.gy]);
    return path ? { path, then: { type: 'visit', kind: target.kind, id: target.id, gx: target.gx, gy: target.gy } } : null;
  }
  if (target.type === 'spot') {
    const path = findSpotPath(world, from, target.index);
    return path ? { path, then: { type: 'tend', index: target.index } } : null;
  }
  const si = SPOT_TILES.findIndex(([sx, sy], i) => sx === target.gx && sy === target.gy && !(world.retired && world.retired.includes(i)));
  if (si >= 0) return planWalk(world, from, { type: 'spot', index: si });
  const path = findPath(world, from, [target.gx, target.gy]);
  return path ? { path, then: null } : null;
}

const BLOCK_REASONS = ['water', 'wall', 'house', 'scenery', 'occupied', 'steep', 'cutoff'];
const BUILDINGS = new Set(['house', 'station', 'booth', 'landmark', 'footprint']);

function tileBlock(world, x, y) {
  if (!inside(x, y)) return 'cutoff';
  const k = world.kind[at(x, y)];
  if (k === 'water') return 'water';
  if (k === 'wall') return 'wall';
  const d = world.decor.find((e) => e.gx === x && e.gy === y);
  if (d) return BUILDINGS.has(d.kind) ? 'house' : 'scenery';
  if (world.occupied && world.occupied.has(at(x, y))) return 'occupied';
  return null;
}

function whyBlocked(world, from, target) {
  const reason = (goal) => (bfs(world, from, goal, 99) !== null ? 'steep' : 'cutoff');
  if (target.type === 'place') return reason((x, y) => Math.abs(x - target.gx) + Math.abs(y - target.gy) === 1);
  if (target.type === 'spot') { const [sx, sy] = SPOT_TILES[target.index]; return reason((x, y) => Math.abs(x - sx) + Math.abs(y - sy) === 1); }
  const own = tileBlock(world, target.gx, target.gy);
  if (own) return own;
  const si = SPOT_TILES.findIndex(([sx, sy], i) => sx === target.gx && sy === target.gy && !(world.retired && world.retired.includes(i)));
  if (si >= 0) return whyBlocked(world, from, { type: 'spot', index: si });
  return reason((x, y) => x === target.gx && y === target.gy);
}

function whyStepBlocked(world, x, y, d) {
  const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
  return tileBlock(world, nx, ny) ?? (isSpot(nx, ny, world) ? 'scenery' : 'steep');
}

// sim/walker.js
const STEP_MS = 250; // 4 tiles per second
const MARKER_LINGER_MS = 450;
const MAX_DT_MS = 100; // a background tab does not teleport the villager

const createWalker = (tile = START_TILE) => ({ x: tile[0], y: tile[1], dir: 1, seg: null, path: [], then: /** @type {any} */ (null), queued: null, dest: null, markerMs: 0 });
const isWalking = (w) => w.seg !== null;
const dirOf = (fx, fy, tx, ty) => Math.max(0, DIRS.findIndex(([dx, dy]) => dx === tx - fx && dy === ty - fy));
const begin = (w, tile) => ({ ...w, dir: dirOf(w.x, w.y, tile[0], tile[1]), seg: { fx: w.x, fy: w.y, tx: tile[0], ty: tile[1], ms: 0 } });

const walkerTile = (w) => (w.seg ? [w.seg.tx, w.seg.ty] : [w.x, w.y]);

function walkerReplace(w, world) {
  if (walkable(world, w.x, w.y) && (!w.seg || walkable(world, w.seg.tx, w.seg.ty))) return w;
  const [x, y] = nearestWalkable(world, [w.x, w.y]);
  return { ...createWalker([x, y]), dir: w.dir };
}

const walkerHalt = (w) => ({ ...walkerStop(w), x: w.seg ? w.seg.tx : w.x, y: w.seg ? w.seg.ty : w.y, seg: null });

const walkerStop = (w) => ({ ...w, path: [], then: null, queued: null, dest: null, markerMs: 0 });

function walkerCommand(w, world, cmd) {
  if (cmd.type === 'key') {
    const d = KEY_DIRS[String(cmd.key).toLowerCase()];
    if (d === undefined) return { w, cue: null, done: null };
    const free = { ...w, path: [], then: null, dest: null, markerMs: 0 };
    if (w.seg) return { w: { ...free, queued: d }, cue: null, done: null };
    const n = stepFrom(world, w.x, w.y, d);
    if (!n) return { w: { ...free, dir: d, queued: null }, cue: 'blocked', done: null };
    return { w: begin({ ...free, queued: null }, n), cue: null, done: null };
  }
  const from = walkerTile(w);
  const plan = planWalk(world, from, cmd.target);
  if (!plan) return { w, cue: 'blocked', done: null };
  const dest = plan.then ? (plan.then.type === 'visit' ? [plan.then.gx, plan.then.gy] : SPOT_TILES[plan.then.index]) : plan.path.length ? plan.path[plan.path.length - 1] : null; // the marker sits on the item being walked to
  if (w.seg) return { w: { ...w, path: plan.path, then: plan.then, queued: null, dest, markerMs: 0 }, cue: null, done: null }; // finish this step, then follow the new route
  if (!plan.path.length) return { w: { ...w, then: null, queued: null, dest: null, markerMs: 0 }, cue: null, done: plan.then }; // already there
  const [first, ...rest] = plan.path;
  return { w: begin({ ...w, path: rest, then: plan.then, queued: null, dest, markerMs: 0 }, first), cue: null, done: null };
}

function walkerAdvance(w, world, dtMs, instant = false) {
  let s = w, done = null, left = instant ? Infinity : Math.min(dtMs, MAX_DT_MS);
  if (!s.seg && s.markerMs > 0) return { w: { ...s, markerMs: Math.max(0, s.markerMs - dtMs), dest: s.markerMs - dtMs > 0 ? s.dest : null }, done };
  while (s.seg) {
    const need = STEP_MS - s.seg.ms;
    if (left < need) { s = { ...s, seg: { ...s.seg, ms: s.seg.ms + left } }; break; }
    left -= need;
    s = { ...s, x: s.seg.tx, y: s.seg.ty, seg: null };
    if (s.path.length) { s = begin({ ...s, path: s.path.slice(1) }, s.path[0]); continue; }
    if (s.queued !== null) { // a held key: take one more step if it is open
      const n = stepFrom(world, s.x, s.y, s.queued);
      s = { ...s, dir: s.queued, queued: null };
      if (n) { s = begin(s, n); continue; }
    }
    if (s.then) { done = s.then; s = { ...s, then: null }; }
    s = { ...s, markerMs: s.dest ? MARKER_LINGER_MS : 0 };
    if (!s.dest) s = { ...s, markerMs: 0 };
  }
  return { w: s, done };
}

function sameDestination(w, target) {
  const th = w.then;
  if (!th || !target) return false;
  if (th.type === 'tend') return target.type === 'spot' && target.index === th.index;
  if (th.type === 'visit') return target.type === 'place' && target.kind === th.kind && target.id === th.id;
  return false;
}

// core/tree.js
const freezeAll = (o) => { Object.values(o).forEach((v) => { if (v && typeof v === 'object') freezeAll(v); }); return Object.freeze(o); };

const TREE_BRANCHES = Object.freeze(['land', 'grove', 'water', 'craft', 'home', 'village']);
const TOOL_FAMILIES = Object.freeze(['hoe', 'can', 'scythe', 'pruner', 'axe', 'line', 'net']);
const REAL_MATERIALS = Object.freeze(['reed', 'rice', 'fish', 'thread', 'herb', 'wood', 'fruit']);
const PENDING_MATERIALS = Object.freeze(['silk_piece']);
const COUNTER_KEYS = Object.freeze(['weeds', 'harvests', 'netsMended', 'treesFruiting', 'compost']);
const NODE_FAMILIES = Object.freeze(['tool', 'bag', 'other']);

const TREE_NODES = freezeAll([
  { id: 'LA0', branch: 'land', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'water.well', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'free' },
  { id: 'LA1', branch: 'land', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'land.patch.1', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'free' },
  { id: 'LA2', branch: 'land', tier: 1, needs: ['LA1'], any: [], milestone: null, coins: 40, materials: {}, effect: 'land.patch.2', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'LA3', branch: 'land', tier: 2, needs: ['LA2'], any: [], milestone: null, coins: 90, materials: { wood: 3 }, effect: 'land.raised', tool: null, bagTier: null, regions: ['mekong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'LA4', branch: 'land', tier: 1, needs: ['LA1'], any: [], milestone: null, coins: 25, materials: {}, effect: 'tool.can', tool: { id: 'can', tier: 1 }, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'LA5', branch: 'land', tier: 2, needs: ['LA0', 'LA4'], any: [], milestone: null, coins: 60, materials: { wood: 2, reed: 2 }, effect: 'well.pulley', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'LA6', branch: 'land', tier: 3, needs: ['LA3', 'LA5'], any: [], milestone: null, coins: 120, materials: { reed: 6 }, effect: 'land.ditch', tool: null, bagTier: null, regions: ['mekong', 'sapa'], cosmetic: [], buy: 'now' },
  { id: 'LA7', branch: 'land', tier: 1, needs: ['LA1'], any: [], milestone: null, coins: 20, materials: {}, effect: 'tool.hoe', tool: { id: 'hoe', tier: 1 }, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'LA8', branch: 'land', tier: 2, needs: ['LA7'], any: [], milestone: { kind: 'counter', key: 'harvests', min: 10 }, coins: 80, materials: { wood: 2 }, effect: 'tool.scythe', tool: { id: 'scythe', tier: 2 }, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'LA9', branch: 'land', tier: 2, needs: [], any: [], milestone: { kind: 'counter', key: 'weeds', min: 10 }, coins: 50, materials: {}, effect: 'land.compost', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'LA10', branch: 'land', tier: 1, needs: ['LA1'], any: [], milestone: null, coins: 20, materials: { reed: 2 }, effect: 'fence.stake', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'LA11', branch: 'land', tier: 2, needs: ['LA10'], any: [], milestone: null, coins: 50, materials: { wood: 3 }, effect: 'fence.woven', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'LA12', branch: 'land', tier: 3, needs: ['LA11'], any: [], milestone: { kind: 'friend', min: 2 }, coins: 120, materials: { wood: 4 }, effect: 'fence.gate', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'LA13', branch: 'land', tier: 2, needs: ['LA3'], any: [], milestone: { kind: 'visited', region: 'sapa' }, coins: 70, materials: { wood: 4 }, effect: 'land.terrace', tool: null, bagTier: null, regions: ['sapa'], cosmetic: [], buy: 'now' },
  { id: 'LA14', branch: 'land', tier: 2, needs: ['LA7'], any: [], milestone: null, coins: 60, materials: { wood: 2 }, effect: 'tool.broadhoe', tool: { id: 'hoe', tier: 2 }, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'GR1', branch: 'grove', tier: 1, needs: [], any: [], milestone: null, coins: 30, materials: {}, effect: 'grove.saplings', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'GR2', branch: 'grove', tier: 1, needs: ['GR1'], any: [], milestone: null, coins: 25, materials: {}, effect: 'tool.pruner', tool: { id: 'pruner', tier: 1 }, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'GR3', branch: 'grove', tier: 2, needs: ['GR1'], any: [], milestone: { kind: 'counter', key: 'treesFruiting', min: 1 }, coins: 80, materials: { wood: 3 }, effect: 'grove.orchard', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'GR4', branch: 'grove', tier: 3, needs: ['GR3'], any: [], milestone: null, coins: 150, materials: { fruit: 4 }, effect: 'grove.graft', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'GR5', branch: 'grove', tier: 2, needs: ['GR2'], any: [], milestone: null, coins: 60, materials: { wood: 4 }, effect: 'grove.shed', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'GR6', branch: 'grove', tier: 1, needs: [], any: [], milestone: null, coins: 20, materials: {}, effect: 'grove.hedge', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'GR7', branch: 'grove', tier: 2, needs: ['GR2'], any: [], milestone: null, coins: 45, materials: { wood: 2 }, effect: 'tool.axe', tool: { id: 'axe', tier: 2 }, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'WA1', branch: 'water', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'water.pier', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'free' },
  { id: 'WA2', branch: 'water', tier: 1, needs: ['WA1'], any: [], milestone: null, coins: 12, materials: {}, effect: 'tool.handline', tool: { id: 'line', tier: 1 }, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'WA3', branch: 'water', tier: 2, needs: ['WA2'], any: [], milestone: null, coins: 45, materials: { reed: 1 }, effect: 'tool.rod', tool: { id: 'line', tier: 2 }, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'WA4', branch: 'water', tier: 1, needs: ['WA2'], any: [], milestone: null, coins: 20, materials: { rice: 1 }, effect: 'water.bait', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'WA5', branch: 'water', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'water.basket', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'free' },
  { id: 'WA6', branch: 'water', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'net.basic', tool: null, bagTier: null, regions: ['halong'], cosmetic: ['mekong', 'sapa', 'hue'], buy: 'free' },
  { id: 'WA7', branch: 'water', tier: 1, needs: ['WA6'], any: [], milestone: { kind: 'counter', key: 'netsMended', min: 1 }, coins: 45, materials: { thread: 2 }, effect: 'tool.net', tool: { id: 'net', tier: 1 }, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'WA8', branch: 'water', tier: 2, needs: ['WA7'], any: [], milestone: null, coins: 70, materials: { thread: 4, reed: 2 }, effect: 'tool.widenet', tool: { id: 'net', tier: 2 }, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'WA9', branch: 'water', tier: 3, needs: [], any: [], milestone: null, coins: 120, materials: {}, effect: 'boat.skiff', tool: null, bagTier: null, regions: ['mekong', 'halong'], cosmetic: [], buy: 'now' },
  { id: 'WA10', branch: 'water', tier: 2, needs: ['WA9', 'WA7'], any: [], milestone: null, coins: 90, materials: { wood: 4 }, effect: 'boat.sampan', tool: null, bagTier: null, regions: ['mekong', 'halong'], cosmetic: [], buy: 'now' },
  { id: 'WA11', branch: 'water', tier: 3, needs: ['WA10'], any: [], milestone: null, coins: 200, materials: { wood: 6, silk_piece: 1 }, effect: 'boat.junk', tool: null, bagTier: null, regions: ['halong'], cosmetic: [], buy: 'soon' },
  { id: 'WA12', branch: 'water', tier: 1, needs: ['WA5'], any: [], milestone: null, coins: 50, materials: { reed: 3 }, effect: 'water.dryingrack', tool: null, bagTier: null, regions: ['mekong', 'halong'], cosmetic: [], buy: 'now' },
  { id: 'WA13', branch: 'water', tier: 2, needs: ['WA3', 'LA2'], any: [], milestone: null, coins: 80, materials: { wood: 3 }, effect: 'water.pond', tool: null, bagTier: null, regions: ['mekong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'WA14', branch: 'water', tier: 3, needs: ['WA13', 'LA3'], any: [], milestone: { kind: 'species', region: 'mekong', id: 'heron' }, coins: 150, materials: { rice: 4, fish: 2 }, effect: 'water.ricefish', tool: null, bagTier: null, regions: ['mekong'], cosmetic: [], buy: 'now' },
  { id: 'CR1', branch: 'craft', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'craft.station.print', tool: null, bagTier: null, regions: ['mekong'], cosmetic: [], buy: 'free' },
  { id: 'CR2', branch: 'craft', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'craft.station.silk', tool: null, bagTier: null, regions: ['halong'], cosmetic: [], buy: 'free' },
  { id: 'CR3', branch: 'craft', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'craft.station.cloth', tool: null, bagTier: null, regions: ['sapa'], cosmetic: [], buy: 'free' },
  { id: 'CR4', branch: 'craft', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'craft.station.lacquer', tool: null, bagTier: null, regions: ['hue'], cosmetic: [], buy: 'free' },
  { id: 'CR5', branch: 'craft', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'craft.kitchen', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'free' },
  { id: 'CR6', branch: 'craft', tier: 1, needs: ['CR5'], any: [], milestone: null, coins: 30, materials: { herb: 2 }, effect: 'craft.spice', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'CR7', branch: 'craft', tier: 1, needs: [], any: ['CR1', 'CR2', 'CR3', 'CR4'], milestone: null, coins: 60, materials: { wood: 2 }, effect: 'craft.workshop.1', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'CR8', branch: 'craft', tier: 2, needs: ['CR7'], any: [], milestone: null, coins: 140, materials: { wood: 3, thread: 3 }, effect: 'craft.workshop.2', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'CR9', branch: 'craft', tier: 3, needs: ['CR8'], any: [], milestone: { kind: 'festival', id: null }, coins: 300, materials: { wood: 5, thread: 4 }, effect: 'craft.workshop.3', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'CR10', branch: 'craft', tier: 1, needs: ['CR7'], any: [], milestone: null, coins: 40, materials: { thread: 2 }, effect: 'craft.patterns.1', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'CR11', branch: 'craft', tier: 2, needs: ['CR10'], any: [], milestone: null, coins: 90, materials: { thread: 4 }, effect: 'craft.patterns.2', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'CR13', branch: 'craft', tier: 1, needs: [], any: ['CR1', 'CR2', 'CR3', 'CR4'], milestone: null, coins: 30, materials: { wood: 1 }, effect: 'craft.rack', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'HO1', branch: 'home', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'home.floor', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'free' },
  { id: 'HO2', branch: 'home', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'home.furniture.basic', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'free' },
  { id: 'HO3', branch: 'home', tier: 1, needs: ['HO2'], any: [], milestone: null, coins: 30, materials: { wood: 2 }, effect: 'home.furniture.carved', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'HO4', branch: 'home', tier: 2, needs: ['HO3'], any: [], milestone: null, coins: 80, materials: { wood: 4, thread: 2 }, effect: 'home.furniture.fine', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'HO5', branch: 'home', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'home.lantern', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'free' },
  { id: 'HO6', branch: 'home', tier: 1, needs: ['HO5'], any: [], milestone: { kind: 'festival', id: 'trung_thu' }, coins: 40, materials: { thread: 2 }, effect: 'home.lantern.festival', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'HO7', branch: 'home', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'home.regional', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'free' },
  { id: 'HO8', branch: 'home', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'home.house.1', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'free' },
  { id: 'HO9', branch: 'home', tier: 1, needs: ['HO8'], any: [], milestone: null, coins: 100, materials: { wood: 4 }, effect: 'home.house.2', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'HO10', branch: 'home', tier: 2, needs: ['HO9'], any: [], milestone: null, coins: 200, materials: { wood: 8 }, effect: 'home.house.3', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'HO11', branch: 'home', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'home.wall.4', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'free' },
  { id: 'HO12', branch: 'home', tier: 1, needs: ['HO11'], any: [], milestone: null, coins: 40, materials: { wood: 2 }, effect: 'home.wall.8', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'HO13', branch: 'home', tier: 2, needs: ['HO12'], any: [], milestone: null, coins: 90, materials: { wood: 3 }, effect: 'home.wall.12', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'HO14', branch: 'home', tier: 1, needs: ['HO11'], any: [], milestone: null, coins: 40, materials: { thread: 2 }, effect: 'home.frames', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'HO16', branch: 'home', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'home.chest', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'free' },
  { id: 'HO17', branch: 'home', tier: 1, needs: ['HO16'], any: [], milestone: null, coins: 40, materials: { wood: 2 }, effect: 'home.cupboard', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'HO18', branch: 'home', tier: 1, needs: ['HO16'], any: [], milestone: null, coins: 30, materials: { wood: 2 }, effect: 'home.pantry', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'HO19', branch: 'home', tier: 2, needs: ['HO18'], any: [], milestone: null, coins: 80, materials: { wood: 4 }, effect: 'home.cellar', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'HO15', branch: 'home', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'home.cushion', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'free' },
  { id: 'HO20', branch: 'home', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'bag.tier.0', tool: null, bagTier: 0, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'free' },
  { id: 'HO21', branch: 'home', tier: 1, needs: ['HO20'], any: [], milestone: null, coins: 30, materials: { thread: 2 }, effect: 'bag.tier.1', tool: null, bagTier: 1, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'HO22', branch: 'home', tier: 2, needs: ['HO21'], any: [], milestone: null, coins: 80, materials: { thread: 3, wood: 2 }, effect: 'bag.tier.2', tool: null, bagTier: 2, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'VI1', branch: 'village', tier: 0, needs: [], any: [], milestone: null, coins: 0, materials: {}, effect: 'village.stall', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'free' },
  { id: 'VI2', branch: 'village', tier: 1, needs: ['VI1'], any: [], milestone: null, coins: 60, materials: { wood: 2 }, effect: 'village.market', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'VI3', branch: 'village', tier: 1, needs: ['HO11'], any: [], milestone: { kind: 'crafted', min: 1 }, coins: 50, materials: { wood: 2 }, effect: 'village.gallery.3', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'VI4', branch: 'village', tier: 2, needs: ['VI3'], any: [], milestone: null, coins: 120, materials: { wood: 4 }, effect: 'village.gallery.6', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'VI5', branch: 'village', tier: 1, needs: ['VI3'], any: [], milestone: { kind: 'friend', min: 1 }, coins: 30, materials: {}, effect: 'village.commission', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'VI6', branch: 'village', tier: 1, needs: ['HO5'], any: [], milestone: null, coins: 40, materials: {}, effect: 'village.lanterns', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'VI7', branch: 'village', tier: 2, needs: ['VI4'], any: [], milestone: null, coins: 80, materials: {}, effect: 'village.tet', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'VI8', branch: 'village', tier: 2, needs: ['VI6', 'HO6'], any: [], milestone: null, coins: 80, materials: { thread: 3 }, effect: 'village.trungthu', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'VI10', branch: 'village', tier: 1, needs: ['VI2'], any: [], milestone: null, coins: 40, materials: { thread: 2 }, effect: 'village.cords', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'VI11', branch: 'village', tier: 2, needs: ['VI10'], any: [], milestone: { kind: 'friend', min: 2 }, coins: 90, materials: {}, effect: 'village.pride', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
  { id: 'VI9', branch: 'village', tier: 1, needs: [], any: [], milestone: null, coins: 25, materials: { wood: 1 }, effect: 'village.bench', tool: null, bagTier: null, regions: ['mekong', 'halong', 'sapa', 'hue'], cosmetic: [], buy: 'now' },
]);

const availableIn = (node, region) => node.regions.includes(region) || node.cosmetic.includes(region);
const NODE_IDS = TREE_NODES.map((n) => n.id);
const NODE_BY_ID = Object.freeze(Object.fromEntries(TREE_NODES.map((n) => [n.id, n])));
const FREE_NODE_IDS = Object.freeze(TREE_NODES.filter((n) => n.buy === 'free').map((n) => n.id));
const nodesOfBranch = (branch) => TREE_NODES.filter((n) => n.branch === branch);
const familyOf = (node) => (node.tool ? 'tool' : node.bagTier !== null ? 'bag' : 'other');
const toolNode = (id, tier) => TREE_NODES.find((n) => n.tool && n.tool.id === id && n.tool.tier === tier) ?? null;

// core/content.js
const deepFreeze = (o) => { Object.values(o).forEach((v) => { if (v && typeof v === 'object') deepFreeze(v); }); return Object.freeze(o); };

const REGION_LIST = ['mekong', 'halong', 'sapa', 'hue'];

const START_PRESSURE = 200; // permille
const G = 60; // pressure rise per played day, permille
const C = 15; // pressure fall per tending action, permille
const T_MAX = 8;
const RETURN_H = 800; // habitat permille needed
const RETURN_DAYS = 3;
const CATCHUP_MAX_DAYS = 14;
const JOBS_PER_DAY = 3;

const weeds = { feature: null, grow: 0 };
const CONTENT = deepFreeze({
  mekong: {
    features: ['reed', 'channel'],
    tend: { clearWeeds: weeds, repairBund: { feature: 'channel', grow: 0 }, plantReed: { feature: 'reed', grow: 2 } },
    species: [
      { id: 'warbler', feature: 'channel', need: 1, after: [] },
      { id: 'grebe', feature: 'reed', need: 6, after: [] },
      { id: 'heron', feature: 'reed', need: 12, after: ['warbler'] },
      { id: 'crane', feature: 'reed', need: 20, after: ['warbler', 'grebe', 'heron'] },
    ],
    jobs: ['carryWater', 'hangPrints', 'moveBoat', 'gatherReeds'],
  },
  halong: {
    features: ['tree', 'shore'],
    tend: { clearWeeds: weeds, cleanShore: { feature: 'shore', grow: 0 }, plantTree: { feature: 'tree', grow: 2 } },
    species: [
      { id: 'kingfisher', feature: 'shore', need: 1, after: [] },
      { id: 'gull', feature: 'shore', need: 6, after: [] },
      { id: 'sea_eagle', feature: 'tree', need: 10, after: ['kingfisher'] },
      { id: 'langur', feature: 'tree', need: 20, after: ['kingfisher', 'gull', 'sea_eagle'] },
    ],
    jobs: ['rowBoat', 'dryFish', 'hangSilk', 'mendNet'],
  },
  sapa: {
    features: ['channel', 'forest'],
    tend: { clearWeeds: weeds, repairChannel: { feature: 'channel', grow: 0 }, plantTree: { feature: 'forest', grow: 2 } },
    species: [
      { id: 'frog', feature: 'channel', need: 1, after: [] },
      { id: 'dragonfly', feature: 'channel', need: 8, after: ['frog'] },
      { id: 'bulbul', feature: 'forest', need: 8, after: [] },
      { id: 'hawk_eagle', feature: 'forest', need: 16, after: ['frog', 'dragonfly', 'bulbul'] },
    ],
    jobs: ['carryWater', 'spinThread', 'gatherHerbs', 'mendFence'],
  },
  hue: {
    features: ['lotus', 'garden'],
    tend: { clearWeeds: weeds, tendLotus: { feature: 'lotus', grow: 0 }, mendGarden: { feature: 'garden', grow: 2 } },
    species: [
      { id: 'swallow', feature: 'lotus', need: 1, after: [] },
      { id: 'egret', feature: 'lotus', need: 6, after: [] },
      { id: 'lotus_bee', feature: 'garden', need: 8, after: ['swallow'] },
      { id: 'swift', feature: 'garden', need: 16, after: ['swallow', 'egret', 'lotus_bee'] },
    ],
    jobs: ['sweepCourtyard', 'trimLotus', 'polishTray', 'lightLamp'],
  },
});

const FISH = deepFreeze({
  ca_loc: { sell: 4, finer: false }, ca_ro: { sell: 3, finer: false }, ca_linh: { sell: 2, finer: false }, ca_tra: { sell: 8, finer: true },
  ca_nuc: { sell: 4, finer: false }, ca_muc: { sell: 4, finer: false }, ca_com: { sell: 2, finer: false }, ca_song: { sell: 8, finer: true },
  ca_suoi: { sell: 3, finer: false }, ca_chep: { sell: 4, finer: false }, ca_tre: { sell: 3, finer: false }, ca_hoi: { sell: 8, finer: true },
  ca_dieu_hong: { sell: 4, finer: false }, ca_bong: { sell: 2, finer: false }, ca_chinh: { sell: 8, finer: true },
});
const FISH_IDS = Object.keys(FISH);
const REGION_FISH = deepFreeze({
  mekong: { common: [{ id: 'ca_loc', parts: [0, 1], phases: [0, 1, 2, 3] }, { id: 'ca_ro', parts: [1, 2], phases: [0, 1, 2, 3] }, { id: 'ca_linh', parts: [0, 2], phases: [2, 3] }], finer: 'ca_tra', bait: { grain: 'ca_loc', greens: 'ca_ro' } },
  halong: { common: [{ id: 'ca_nuc', parts: [0, 1], phases: [0, 1, 2, 3] }, { id: 'ca_muc', parts: [2], phases: [0, 1, 2, 3] }, { id: 'ca_com', parts: [0, 1, 2], phases: [1, 2] }], finer: 'ca_song', bait: { grain: 'ca_nuc', greens: 'ca_com' } },
  sapa: { common: [{ id: 'ca_suoi', parts: [0, 1, 2], phases: [0, 3] }, { id: 'ca_chep', parts: [0, 1, 2], phases: [1, 2] }, { id: 'ca_tre', parts: [1, 2], phases: [0, 1, 2, 3] }], finer: 'ca_hoi', bait: { grain: 'ca_suoi', greens: 'ca_tre' } },
  hue: { common: [{ id: 'ca_chep', parts: [0, 1, 2], phases: [0, 1, 2] }, { id: 'ca_dieu_hong', parts: [0, 1], phases: [0, 1, 2, 3] }, { id: 'ca_bong', parts: [1, 2], phases: [1, 2, 3] }], finer: 'ca_chinh', bait: { grain: 'ca_chep', greens: 'ca_dieu_hong' } },
});
const BAIT_KINDS = Object.freeze(['grain', 'greens']);
const BAIT_ITEM = deepFreeze({ grain: 'rice', greens: 'veg' });
const FINER_SHARE = deepFreeze({ base: 100, span: 300, middayDiv: 2 });
const NET_FISH = deepFreeze([0, 2, 3]);
const FISH_SHY = deepFreeze({ after: 12, factor: 3 });

const ITEMS = deepFreeze({
  reed: { sell: 3 }, rice: { sell: 5 }, fish: { sell: 4 }, thread: { sell: 6 }, herb: { sell: 5 }, lotus_seed: { sell: 7 },
  veg: { sell: 4 }, fruit: { sell: 6 }, wood: { sell: 4 },
  seaweed: { sell: 5 }, oyster: { sell: 6 }, tea: { sell: 6 },
  fish_dried: { sell: 8 }, // phase 6 (WA12): a fish that hung on the drying rack through a part of the day
  ...Object.fromEntries(Object.entries(FISH).map(([id, f]) => [id, { sell: f.sell }])),
  rice_seed: { sell: 0 }, spinach_seed: { sell: 0 }, herb_seed: { sell: 0 }, sapling: { sell: 0 },
  veg_seed: { sell: 0 }, seaweed_seed: { sell: 0 }, oyster_seed: { sell: 0 }, lotus_tuber: { sell: 0 }, tea_seed: { sell: 0 },
});
const SHOP = deepFreeze({
  lantern: { buy: 15 }, cushion: { buy: 10 }, ticket: { buy: 20 },
  reed: { buy: 9 }, // phase 7 (docs/balance-phase7.md): Hạ Long and Huế have no reed job, yet the rod, the fence stakes and the drying rack ask for reed; three times its sell price, a valve only

  rice_seed: { buy: 10, per: 4 }, spinach_seed: { buy: 10, per: 4 }, herb_seed: { buy: 10, per: 4 },
  veg_seed: { buy: 10, per: 4 }, seaweed_seed: { buy: 10, per: 4 }, oyster_seed: { buy: 10, per: 4 }, lotus_tuber: { buy: 10, per: 4 }, tea_seed: { buy: 10, per: 4 }, sapling: { buy: 15, per: 1 }, wood: { buy: 12, per: 1 },
});
const SELLABLE_IDS = Object.freeze(Object.keys(ITEMS).filter((i) => ITEMS[i].sell > 0));
const JOB_REWARD = deepFreeze({
  carryWater: 'rice', hangPrints: 'thread', moveBoat: 'fish', gatherReeds: 'reed', rowBoat: 'fish', dryFish: 'fish', hangSilk: 'thread', mendNet: 'thread',
  spinThread: 'thread', gatherHerbs: 'herb', mendFence: 'reed', sweepCourtyard: 'lotus_seed', trimLotus: 'lotus_seed', polishTray: 'thread', lightLamp: 'lotus_seed',
});

const COUNTER_JOBS = deepFreeze({ netsMended: 'mendNet' });

const TASKS = deepFreeze({
  mekong: {
    carryWater: { giver: 'old_fisher', steps: [{ spot: 'well', prop: 'bucket' }, { spot: 'field', prop: 'paddy' }], carry: { prop: 'bucket', from: 1 } },
    hangPrints: { giver: 'print_maker', steps: [{ spot: 'pole1', prop: 'pole' }, { spot: 'pole2', prop: 'pole' }, { spot: 'pole3', prop: 'pole' }], carry: null },
    moveBoat: { giver: 'ferry_woman', steps: [{ spot: 'boat', prop: 'boat' }, { spot: 'landing', prop: 'landing' }], carry: null },
    gatherReeds: { giver: 'reed_boy', steps: [{ spot: 'reed1', prop: 'reeds' }, { spot: 'reed2', prop: 'reeds' }, { spot: 'reed3', prop: 'reeds' }], carry: { prop: 'reeds', from: 1 } },
  },
  halong: { // amendment 37: on the plank piers around the island
    rowBoat: { giver: 'boat_child', steps: [{ spot: 'skiff', prop: 'skiff' }, { spot: 'buoy1', prop: 'buoy' }, { spot: 'buoy2', prop: 'buoy' }, { spot: 'buoy3', prop: 'buoy' }], carry: { prop: 'skiff', from: 1 } },
    dryFish: { giver: 'lamp_keeper', steps: [{ spot: 'basket', prop: 'basket' }, { spot: 'rack1', prop: 'rack' }, { spot: 'rack2', prop: 'rack' }, { spot: 'rack3', prop: 'rack' }], carry: { prop: 'fish', from: 1 } },
    hangSilk: { giver: 'silk_painter', steps: [{ spot: 'bolts', prop: 'bolts' }, { spot: 'frame1', prop: 'frame' }, { spot: 'frame2', prop: 'frame' }, { spot: 'frame3', prop: 'frame' }], carry: { prop: 'silk', from: 1 } },
    mendNet: { giver: 'net_mender', steps: [{ spot: 'net1', prop: 'net' }, { spot: 'net2', prop: 'net' }, { spot: 'net3', prop: 'net' }], carry: null },
  },
  sapa: { // amendment 38: on the stepped terraces. carryWater is the same job id as the Mekong one, so its words are shared (a well and a paddy are in both villages)
    carryWater: { giver: 'terrace_farmer', steps: [{ spot: 'well', prop: 'stonewell' }, { spot: 'field', prop: 'terrace' }], carry: { prop: 'bucket', from: 1 } },
    spinThread: { giver: 'weaver', steps: [{ spot: 'hemp', prop: 'hemp' }, { spot: 'wheel', prop: 'wheel' }, { spot: 'line', prop: 'threadline' }], carry: { prop: 'hemp', from: 1 } },
    gatherHerbs: { giver: 'herb_girl', steps: [{ spot: 'herb1', prop: 'herbs' }, { spot: 'herb2', prop: 'herbs' }, { spot: 'herb3', prop: 'herbs' }], carry: { prop: 'herbs', from: 1 } },
    mendFence: { giver: 'village_elder', steps: [{ spot: 'bamboo', prop: 'bamboo' }, { spot: 'fence1', prop: 'fence' }, { spot: 'fence2', prop: 'fence' }, { spot: 'fence3', prop: 'fence' }], carry: { prop: 'bamboo', from: 1 } },
  },
  hue: { // amendment 39: the imperial courtyard, the lotus pond, the lacquer shelves and the lantern path (the last region)
    sweepCourtyard: { giver: 'tea_seller', steps: [{ spot: 'broom', prop: 'broomstand' }, { spot: 'sweep1', prop: 'leaves' }, { spot: 'sweep2', prop: 'leaves' }, { spot: 'sweep3', prop: 'leaves' }], carry: { prop: 'broom', from: 1 } },
    trimLotus: { giver: 'garden_keeper', steps: [{ spot: 'shears', prop: 'shearstand' }, { spot: 'lotus1', prop: 'lotusplant' }, { spot: 'lotus2', prop: 'lotusplant' }, { spot: 'lotus3', prop: 'lotusplant' }], carry: { prop: 'shears', from: 1 } },
    polishTray: { giver: 'lacquer_maker', steps: [{ spot: 'cloth', prop: 'bench' }, { spot: 'tray1', prop: 'tray' }, { spot: 'tray2', prop: 'tray' }, { spot: 'tray3', prop: 'tray' }], carry: { prop: 'cloth', from: 1 } },
    lightLamp: { giver: 'lantern_maker', steps: [{ spot: 'taper', prop: 'taperstand' }, { spot: 'lamp1', prop: 'lantern' }, { spot: 'lamp2', prop: 'lantern' }, { spot: 'lamp3', prop: 'lantern' }], carry: { prop: 'taper', from: 1 } },
  },
});
const INVENTORY_IDS = [...new Set([...Object.keys(ITEMS), ...Object.keys(SHOP)])];

const HOME_GRID = 8;
const HOME_PARTS = deepFreeze({
  stool: { w: 1, h: 1, region: null, craft: null },
  table: { w: 2, h: 1, region: null, craft: null },
  mat: { w: 2, h: 2, region: null, craft: null },
  lantern: { w: 1, h: 1, region: null, craft: null },
  landing: { w: 2, h: 2, region: 'mekong', craft: null },
  reed_screen: { w: 2, h: 1, region: 'mekong', craft: null },
  loom: { w: 2, h: 1, region: 'sapa', craft: null },
  herb_rack: { w: 1, h: 2, region: 'sapa', craft: null },
  print: { w: 1, h: 1, region: 'mekong', craft: 'print' },
  cloth: { w: 2, h: 1, region: 'sapa', craft: 'cloth' },
  silk: { w: 2, h: 1, region: 'halong', craft: 'silk' },
  lacquer: { w: 1, h: 1, region: 'hue', craft: 'lacquer' },
  junk_boat: { w: 2, h: 1, region: 'halong', craft: null },
  net_rack: { w: 1, h: 2, region: 'halong', craft: null },
  lotus_pot: { w: 1, h: 1, region: 'hue', craft: null },
  lacquer_screen: { w: 2, h: 1, region: 'hue', craft: null },
  bench: { w: 2, h: 1, region: null, craft: null, node: 'HO3' }, // phase 6: the carved furniture (HO3) brings a bench; the node is checked where a part is placed
  chest: { w: 2, h: 1, region: null, craft: null, box: 'chest' },
  pantry: { w: 1, h: 1, region: null, craft: null, box: 'pantry', node: 'HO18' },
  cupboard: { w: 2, h: 1, region: null, craft: null, box: 'cupboard', node: 'HO17' },
});
const HOME_PART_IDS = Object.keys(HOME_PARTS);
const CRAFT_OF_REGION = deepFreeze({ mekong: 'print', halong: 'silk', sapa: 'cloth', hue: 'lacquer' });
const CRAFT_KINDS = ['print', 'cloth', 'silk', 'lacquer'];

const COOK_STEPS = ['wash', 'chop', 'mix', 'fry', 'simmer', 'steam', 'plate'];
const DISHES = deepFreeze({
  banh_xeo: { region: 'mekong', festival: null, steps: ['mix', 'fry', 'plate'], needs: { rice: 1, fish: 1 } },
  cha_ca: { region: 'halong', festival: null, steps: ['chop', 'mix', 'fry', 'plate'], needs: { fish: 1, herb: 1 } },
  xoi_ngu_sac: { region: 'sapa', festival: null, steps: ['wash', 'steam', 'plate'], needs: { rice: 1, herb: 1 } },
  bun_bo_hue: { region: 'hue', festival: null, steps: ['wash', 'chop', 'simmer', 'plate'], needs: { rice: 1, lotus_seed: 1 } },
  banh_chung: { region: null, festival: 'tet', steps: ['wash', 'mix', 'steam', 'plate'], needs: { rice: 2, reed: 1 } },
  banh_trung_thu: { region: null, festival: 'trung_thu', steps: ['mix', 'steam'], needs: { rice: 1, lotus_seed: 1 } },
});
const DISH_IDS = Object.keys(DISHES);
const DISH_PRICE = deepFreeze({ banh_xeo: 14, cha_ca: 14, xoi_ngu_sac: 15, bun_bo_hue: 18, banh_chung: 20, banh_trung_thu: 18 });
const DISH_FAV_PERCENT = 50;
const DISH_SALE_FRIEND = 1;

const FESTIVALS = deepFreeze({ tet: { dayOfYear: 1 }, trung_thu: { dayOfYear: 36 } });

const VILLAGERS = deepFreeze({
  mekong: [{ id: 'ferry_woman', fav: 'banh_xeo' }, { id: 'print_maker', fav: 'banh_chung' }, { id: 'reed_boy', fav: 'banh_trung_thu' }, { id: 'old_fisher', fav: 'cha_ca' }],
  halong: [{ id: 'net_mender', fav: 'cha_ca' }, { id: 'silk_painter', fav: 'xoi_ngu_sac' }, { id: 'boat_child', fav: 'banh_trung_thu' }, { id: 'lamp_keeper', fav: 'banh_xeo' }],
  sapa: [{ id: 'weaver', fav: 'xoi_ngu_sac' }, { id: 'terrace_farmer', fav: 'banh_chung' }, { id: 'herb_girl', fav: 'bun_bo_hue' }, { id: 'village_elder', fav: 'banh_xeo' }],
  hue: [{ id: 'lantern_maker', fav: 'bun_bo_hue' }, { id: 'lacquer_maker', fav: 'banh_chung' }, { id: 'garden_keeper', fav: 'banh_trung_thu' }, { id: 'tea_seller', fav: 'cha_ca' }],
});
const VILLAGER_IDS = REGION_LIST.flatMap((r) => VILLAGERS[r].map((v) => v.id));
const ARC_POINTS = [0, 6, 14, 24];
const GIFT_FAV = 5;
const GIFT_OTHER = 2;
const TALK_POINTS = 1;
const HOME_REGION = 'mekong';
const TRAVEL_MILESTONE_LETTER = 'milestone:travel';
const LETTER_VARIANTS = 6;

const BAG_TIERS = deepFreeze([{ slots: 12 }, { slots: 18 }, { slots: 24 }]);
const BAG_UPGRADE_COST = deepFreeze([0, 30, 80]);
const STACK_LIMITS = deepFreeze({ item: 20, good: 20, seed: 40, dish: 6, wood: 20 });
const SEED_IDS = ['rice_seed', 'spinach_seed', 'herb_seed', 'veg_seed', 'seaweed_seed', 'oyster_seed', 'lotus_tuber', 'tea_seed', 'sapling'];
const STACK_CLASS = deepFreeze({
  ...Object.fromEntries(Object.keys(SHOP).map((i) => [i, 'good'])),
  ...Object.fromEntries(Object.keys(ITEMS).map((i) => [i, 'item'])),
  ...Object.fromEntries(SEED_IDS.map((i) => [i, 'seed'])),
  wood: 'wood',
  ...Object.fromEntries(Object.keys(DISHES).map((i) => [i, 'dish'])),
});
const ALL_CLASSES = ['item', 'good', 'seed', 'dish', 'wood'];
const FOOD_CLASSES = ['item', 'seed', 'dish'];
const CONTAINER_KINDS = deepFreeze({
  bag: { slots: 12, classes: ALL_CLASSES, pieces: true },
  chest: { slots: 24, classes: ALL_CLASSES, pieces: true },
  cupboard: { slots: 24, classes: ALL_CLASSES, pieces: true },
  pantry: { slots: 24, classes: FOOD_CLASSES, pieces: false },
  cellar: { slots: 72, classes: FOOD_CLASSES, pieces: false },
  rack: { slots: 16, classes: ['item', 'wood'], pieces: true, pieceCap: 8 },
  wall: { slots: 12, classes: [], pieces: true },
  gallery: { slots: 6, classes: [], pieces: true },
  dryingRack: { slots: 8, classes: ['item'], only: [...FISH_IDS, 'fish', 'fish_dried'], pieces: false },
  doorstep: { slots: null, classes: ALL_CLASSES, pieces: true },
});
const STACK_IDS = [...INVENTORY_IDS, ...DISH_IDS];
const MAX_PIECES = 250;
const MAX_TRACES_PER_REGION = 16;
const TRACE_LIFE_MAX = 3;
const TRACE_CAP_BONUS = 4;

const TRACE_KINDS = deepFreeze([...new Set(Object.values(CONTENT).flatMap((c) => c.jobs))]);
const TRACE_LIFE = deepFreeze({
  carryWater: 1, hangPrints: 2, moveBoat: 2, gatherReeds: 2, rowBoat: 1, dryFish: 2, hangSilk: 2, mendNet: 2,
  spinThread: 2, gatherHerbs: 2, mendFence: 2, sweepCourtyard: 1, trimLotus: 2, polishTray: 2, lightLamp: 1,
});
const TRACE_STEPS = deepFreeze({
  mekong: { carryWater: [1], hangPrints: [0, 1, 2], moveBoat: [1], gatherReeds: [0, 1, 2] },
  halong: { rowBoat: [1, 2, 3], dryFish: [1, 2, 3], hangSilk: [1, 2, 3], mendNet: [0, 1, 2] },
  sapa: { carryWater: [1], spinThread: [2], gatherHerbs: [0, 1, 2], mendFence: [1, 2, 3] },
  hue: { sweepCourtyard: [1, 2, 3], trimLotus: [1, 2, 3], polishTray: [1, 2, 3], lightLamp: [1, 2, 3] },
});
const SOIL_STATES = ['wild', 'cleared', 'worked', 'planted', 'fallow'];
const LAND_CLASSES = ['fertile', 'barren', 'salty', 'waterlogged', 'shaded'];

const CROPS = deepFreeze({
  rice: { seed: 'rice_seed', item: 'rice', grow: 4, yield: 2, phases: [0, 1], regions: ['mekong'], ground: 'soil' },
  water_spinach: { seed: 'spinach_seed', item: 'veg', grow: 3, yield: 2, phases: [0, 1, 2, 3], regions: ['mekong'], ground: 'soil' },
  herbs: { seed: 'herb_seed', item: 'herb', grow: 3, yield: 1, phases: [0, 1, 2, 3], regions: ['mekong', 'halong', 'sapa', 'hue'], ground: 'soil' },
  vegetables: { seed: 'veg_seed', item: 'veg', grow: 3, yield: 2, phases: [0, 1, 2, 3], regions: ['halong', 'hue'], ground: 'soil' },
  terrace_veg: { seed: 'veg_seed', item: 'veg', grow: 3, yield: 2, phases: [0, 1, 2], regions: ['sapa'], ground: 'soil' },
  terrace_rice: { seed: 'rice_seed', item: 'rice', grow: 0, yield: 4, phases: [0, 1], regions: ['sapa'], ground: 'soil', calendar: { ripePhase: 2 }, rain: true, rests: true },
  seaweed: { seed: 'seaweed_seed', item: 'seaweed', grow: 5, yield: 2, phases: [0, 1], regions: ['halong'], ground: 'raft' },
  oysters: { seed: 'oyster_seed', item: 'oyster', grow: 5, yield: 2, phases: [2, 3], regions: ['halong'], ground: 'raft' },
  lotus: { seed: 'lotus_tuber', item: 'lotus_seed', grow: 5, yield: 2, phases: [0, 1], regions: ['hue'], ground: 'pot' },
  tea: { seed: 'tea_seed', item: 'tea', grow: 4, yield: 2, phases: [2, 3], regions: ['hue'], ground: 'soil' },
});
const CROP_IDS = Object.keys(CROPS);
const REGION_CROPS = deepFreeze({
  mekong: ['rice', 'water_spinach', 'herbs'],
  halong: ['seaweed', 'oysters', 'herbs', 'vegetables'],
  sapa: ['terrace_rice', 'terrace_veg', 'herbs'],
  hue: ['lotus', 'tea', 'herbs', 'vegetables'],
});
const UNUSED_GOODS = Object.freeze(['lantern', 'cushion']);
function goodRegions(item) {
  if (UNUSED_GOODS.includes(item)) return [];
  const grows = REGION_LIST.filter((r) => REGION_CROPS[r].some((c) => CROPS[c].seed === item));
  return grows.length || Object.values(CROPS).some((c) => c.seed === item) ? grows : [...REGION_LIST];
}
const GROUND_KINDS = Object.freeze(['soil', 'raft', 'pot']);
const STARTER_SEEDS = 4;
const FALLOW_AFTER = 2;
const ORCHARD = deepFreeze({
  kind: 'fruit', youngDays: 3, matureDays: 7, fruitEvery: 14, fruitYield: 3,
  pruneWood: 1, coppiceWood: 4, branchesMax: 2, baseTrees: 4, groveTrees: 8, habitatCap: 4,
  feature: { mekong: null, halong: 'tree', sapa: 'forest', hue: 'garden' },
});
const TREE_KINDS = [ORCHARD.kind];
const WEED_CAP = 5;
const WEED_TRIES = 2;
const WILD_BRANCHES = deepFreeze({ perDay: 3, cap: 8, first: 8 });
const TOOL_IDS = TOOL_FAMILIES;
const BELT_TIERS = deepFreeze([{ slots: TOOL_FAMILIES.length }]);
const PIECE_LOCATIONS = ['container', 'floor', 'wall', 'trace', 'gifted'];

const PIECE_BASE_PRICE = deepFreeze({ print: 10, cloth: 12, silk: 14, lacquer: 16 });
const PIECE_PRICE_TENTHS = deepFreeze([10, 15, 20, 30]);
const PIECE_PALETTES = deepFreeze({ base: 1, workshop1: 2 });
const PIECE_PATTERNS = deepFreeze({ base: 1, book1: 3, book2: 6 });
const PIECE_MARKET_CAP = null;
const COMMISSION_RULES = deepFreeze({ pay: 2, friend: 3, openMax: 6, everyDays: 2, firstOnBuy: 2 });
const GALLERY_RULES = deepFreeze({ friend: 1, perPieceMax: 4 });
const PIECE_FAVOURITES = deepFreeze({
  ferry_woman: ['cloth', 'print'], print_maker: ['lacquer', 'silk'], reed_boy: ['print', 'cloth'], old_fisher: ['silk', 'cloth'],
  net_mender: ['cloth', 'lacquer'], silk_painter: ['print', 'lacquer'], boat_child: ['print', 'silk'], lamp_keeper: ['lacquer', 'cloth'],
  weaver: ['silk', 'lacquer'], terrace_farmer: ['print', 'silk'], herb_girl: ['cloth', 'print'], village_elder: ['lacquer', 'silk'],
  lantern_maker: ['silk', 'print'], lacquer_maker: ['cloth', 'silk'], garden_keeper: ['print', 'cloth'], tea_seller: ['lacquer', 'print'],
});
const PIECE_GIFT_POINTS = deepFreeze({ exact: 4, liked: 3, other: 1 });
const GIFT_LOG_MAX = 64;
const GIFT_REACTIONS = deepFreeze({ exact: [0, 1, 2], liked: [3, 4, 5], other: [6, 7, 8] });
const GALLERY_COMMENTS = 6;
const DISPLAY_KINDS = Object.freeze(['wall', 'gallery']);

const PIECE_KINDS = Object.freeze([...CRAFT_KINDS, 'sketch']);
const SKETCH_VIEWS = Object.freeze(['landmark', 'home', 'well', 'bench']);
const SKETCH_PRICE = 5;
const SKETCHES_PER_DAY = 3;
const SKETCH_PAINTING_TENTHS = Object.freeze({ home: 15, away: 18 });

// core/model.js
const BAG_ID = 1;
const CHEST_ID = 2;
const DOORSTEP_ID = 3;
const FIRST_FREE_ID = 2 + 2 * REGION_LIST.length;

const OVERFLOW_REASONS = ['toChest', 'toDoorstep'];
const MOVE_REASONS = ['partial', 'notEnough', 'destinationFull', 'wrongKind', 'notThere', 'noSuchContainer', 'same', 'unknownThing', 'badCount', 'placed'];

function allocId(state) {
  return { state: { ...state, ids: { ...state.ids, next: state.ids.next + 1 } }, id: state.ids.next };
}

function newContainer(id, kind, at, tier = 0) {
  const def = kind === 'bag' ? BAG_TIERS[tier] : CONTAINER_KINDS[kind];
  return { id, type: 'container', kind, at, tier, slots: def.slots, stacks: [] };
}

const containerById = (state, id) => state.containers.list.find((c) => c.id === id) ?? null;
const containerOfKind = (state, kind, at = state.player.region) => state.containers.list.find((c) => c.kind === kind && c.at === at) ?? null;
const bagOf = (state) => containerById(state, BAG_ID);
const chestOf = (state, at = state.player.region) => containerOfKind(state, 'chest', at);
const doorstepOf = (state, at = state.player.region) => containerOfKind(state, 'doorstep', at);
const isHere = (state, c) => !!c && (c.id === BAG_ID || c.at === state.player.region);
const containersHere = (state) => [bagOf(state), ...state.containers.list.filter((c) => c.id !== BAG_ID && c.at === state.player.region)];
const houseOf = (state, region = state.player.region) => state.home.houses[region];
const withHouse = (state, house, region = state.player.region) => ({ ...state, home: { ...state.home, houses: { ...state.home.houses, [region]: house } } });

const limitOf = (item) => STACK_LIMITS[STACK_CLASS[item]];
const qtyIn = (c, item) => c.stacks.reduce((n, s) => (s.item === item ? n + s.qty : n), 0);
function acceptsItem(c, item) {
  const def = CONTAINER_KINDS[c.kind];
  return !!def && Object.hasOwn(STACK_CLASS, item) && def.classes.includes(STACK_CLASS[item]) && (!def.only || def.only.includes(item));
}
const acceptsPiece = (c) => !!CONTAINER_KINDS[c.kind]?.pieces;

const slotsUsed = (state, c) => c.stacks.length + state.pieces.list.filter((p) => p.at === c.id).length;
const piecesIn = (state, c) => state.pieces.list.filter((p) => p.at === c.id).length;
const isDisplay = (c) => !!c && DISPLAY_KINDS.includes(c.kind);
const slotsFree = (state, c) => (c.slots === null ? Infinity : Math.max(0, c.slots - slotsUsed(state, c)));
const bagLine = (state) => { const b = bagOf(state); return { used: slotsUsed(state, b), slots: b.slots, tier: b.tier }; };

function roomFor(state, c, item) {
  if (!acceptsItem(c, item)) return 0;
  if (c.slots === null) return Infinity;
  const L = limitOf(item);
  const mine = c.stacks.reduce((n, s) => n + (s.item === item ? 1 : 0), 0);
  return Math.max(0, (slotsFree(state, c) + mine) * L - qtyIn(c, item));
}

function countOf(state, item) {
  return containersHere(state).reduce((n, c) => n + qtyIn(c, item), 0);
}
function storedElsewhere(state, item) {
  const ids = item === 'fish' ? ['fish', ...FISH_IDS] : [item]; // a need for 'fish' takes any fish
  return REGION_LIST.filter((r) => r !== state.player.region)
    .map((region) => ({ region, n: state.containers.list.filter((c) => c.at === region).reduce((n, c) => n + ids.reduce((m, i) => m + qtyIn(c, i), 0), 0) })).filter((x) => x.n > 0);
}
const dishCount = (state, item) => (item === 'fish' ? ['fish', ...FISH_IDS].reduce((n, i) => n + countOf(state, i), 0) : countOf(state, item));
function dishDeltas(state, needs) {
  const out = {};
  for (const [item, n] of Object.entries(needs)) {
    if (dishCount(state, item) < n) return null;
    let left = n;
    for (const id of item === 'fish' ? ['fish', ...[...FISH_IDS].sort()] : [item]) {
      const take = Math.min(left, countOf(state, id) + (out[id] ?? 0)); // what is still there after earlier needs took theirs
      if (take > 0) { out[id] = (out[id] ?? 0) - take; left -= take; }
      if (left === 0) break;
    }
  }
  return out;
}
const carriedOf = (state, item) => qtyIn(bagOf(state), item);

const itemCounts = (state) => Object.fromEntries(STACK_IDS.map((i) => [i, countOf(state, i)]));

const withContainer = (state, c) => ({ ...state, containers: { ...state.containers, list: state.containers.list.map((x) => (x.id === c.id ? c : x)) } });
function canonicalStacks(stacks) {
  const totals = new Map();
  for (const s of stacks) totals.set(s.item, (totals.get(s.item) ?? 0) + s.qty);
  const out = [];
  for (const id of [...totals.keys()].sort()) {
    const L = limitOf(id);
    for (let left = totals.get(id); left > 0; left -= L) out.push({ item: id, qty: Math.min(L, left) });
  }
  return out;
}
const setQty = (c, item, qty) => ({ ...c, stacks: canonicalStacks([...c.stacks.filter((s) => s.item !== item), ...(qty > 0 ? [{ item, qty }] : [])]) });
const putQty = (state, c, item, delta) => withContainer(state, setQty(c, item, qtyIn(c, item) + delta));

function addItem(state, item, delta) {
  if (!STACK_IDS.includes(item) || !Number.isInteger(delta) || delta === 0) return state;
  if (delta > 0) {
    const bag = bagOf(state);
    return roomFor(state, bag, item) >= delta ? putQty(state, bag, item, delta) : state;
  }
  if (countOf(state, item) < -delta) return state;
  let left = -delta;
  let s = state;
  for (const c of containersHere(state)) {
    const take = Math.min(qtyIn(c, item), left);
    if (take > 0) { s = putQty(s, containerById(s, c.id), item, -take); left -= take; }
    if (left === 0) break;
  }
  return s;
}

function addItems(state, deltas) {
  let s = state;
  for (const [item, d] of Object.entries(deltas)) { const n = addItem(s, item, d); if (n === s && d !== 0) return state; s = n; }
  return s;
}

function pickUp(state, item, n) {
  if (!STACK_IDS.includes(item) || !Number.isInteger(n) || n < 1) return { state, taken: 0, reason: 'unknownThing' };
  const k = Math.min(n, roomFor(state, bagOf(state), item));
  return { state: k > 0 ? putQty(state, bagOf(state), item, k) : state, taken: k, reason: k < n ? 'bagFull' : null };
}

function addWithOverflow(state, item, n, region = state.player.region) {
  const placed = { bag: 0, chest: 0, doorstep: 0 };
  if (!STACK_IDS.includes(item) || !Number.isInteger(n) || n < 1) return { state, ok: false, reason: 'unknownThing', placed };
  let s = state;
  let left = n;
  for (const [key, c] of [['bag', region === state.player.region ? bagOf(state) : null], ['chest', chestOf(state, region)], ['doorstep', doorstepOf(state, region)]]) { // the bag only when the player is in that village
    if (!c || left === 0) continue;
    const k = Math.min(left, roomFor(s, containerById(s, c.id), item));
    if (k > 0) { s = putQty(s, containerById(s, c.id), item, k); placed[key] = k; left -= k; }
  }
  if (left > 0) return { state, ok: false, reason: 'bagFull', placed: { bag: 0, chest: 0, doorstep: 0 } }; // no doorstep (a damaged save): refuse, lose nothing
  return { state: s, ok: true, reason: placed.doorstep ? 'toDoorstep' : placed.chest ? 'toChest' : null, placed };
}

const stockIn = (c) => !!c && !isDisplay(c);
const piecesOfKind = (state, kind) => state.pieces.list.filter((p) => { const c = containerById(state, p.at); return p.kind === kind && p.loc !== 'gifted' && isHere(state, c) && stockIn(c); });
const piecesElsewhere = (state, kind) => state.pieces.list.filter((p) => { const c = containerById(state, p.at); return p.kind === kind && p.loc !== 'gifted' && !!c && !isHere(state, c) && stockIn(c); }).length;
const floorCount = (state, kind, region) => (houseOf(state, region)?.items ?? []).filter((i) => HOME_PARTS[i.kind]?.craft === kind).length;
function leaveFloorPieces(state, region) {
  let s = state;
  for (const kind of CRAFT_KINDS) {
    let short = floorCount(s, kind, region) - s.pieces.list.filter((p) => { const c = containerById(s, p.at); return p.kind === kind && !!c && c.at === region && stockIn(c); }).length;
    for (const p of s.pieces.list.filter((x) => x.kind === kind && x.at === BAG_ID)) {
      if (short <= 0) break;
      const chest = chestOf(s, region);
      const to = chest && slotsFree(s, chest) > 0 ? chest : doorstepOf(s, region);
      if (!to) break;
      s = { ...s, pieces: { ...s.pieces, list: s.pieces.list.map((x) => (x.id === p.id ? { ...x, at: to.id } : x)) } };
      short--;
    }
  }
  return s;
}
const pieceById = (state, id) => (Number.isInteger(id) ? state.pieces.list.find((p) => p.id === id) ?? null : null);
function removePiece(state, id) {
  return pieceById(state, id) ? { ...state, pieces: { ...state.pieces, list: state.pieces.list.filter((p) => p.id !== id) } } : state;
}
const floorFree = (state, kind) => piecesOfKind(state, kind).length - floorCount(state, kind, state.player.region);

const pieceRecord = (id, rec, at) => ({ id, type: 'piece', kind: rec.kind, region: rec.region, q: rec.q, pal: rec.pal ?? 0, pat: rec.pat ?? 0, day: rec.day, shown: 0, at, loc: 'container', to: null, ...(rec.kind === 'sketch' ? { view: rec.view, season: rec.season, time: rec.time, r: rec.r } : {}) });
const withPiece = (state, piece) => ({ ...state, pieces: { ...state.pieces, list: [...state.pieces.list, piece] } });
const pieceRoom = (state, c) => (c && acceptsPiece(c) ? Math.min(slotsFree(state, c), (CONTAINER_KINDS[c.kind].pieceCap ?? Infinity) - piecesIn(state, c)) : 0);
const validPiece = (state, rec) => PIECE_KINDS.includes(rec.kind) && state.pieces.list.length < MAX_PIECES;

function addPiece(state, rec) {
  if (!validPiece(state, rec) || pieceRoom(state, bagOf(state)) < 1) return state;
  const { state: s, id } = allocId(state);
  return withPiece(s, pieceRecord(id, rec, BAG_ID));
}

function addPieceWithOverflow(state, rec) {
  if (!validPiece(state, rec)) return { state, ok: false, reason: state.pieces.list.length >= MAX_PIECES ? 'piecesFull' : 'unknownThing', id: null };
  for (const [reason, c] of [[null, bagOf(state)], ['toChest', chestOf(state)], ['toDoorstep', doorstepOf(state)]]) {
    if (c && pieceRoom(state, c) >= 1) { const { state: s, id } = allocId(state); return { state: withPiece(s, pieceRecord(id, rec, c.id)), ok: true, reason, id }; }
  }
  return { state, ok: false, reason: 'bagFull', id: null };
}

function move(state, fromId, toId, what, n = 1) {
  const fail = (reason) => ({ state, ok: false, moved: 0, reason, inverse: null });
  const from = containerById(state, fromId);
  const to = containerById(state, toId);
  if (!from || !to) return fail('noSuchContainer');
  if (from.id === to.id) return fail('same');
  if (!isHere(state, from) || !isHere(state, to)) return fail('notThere'); // another village's storage is out of reach
  if (typeof what === 'number') {
    const piece = Number.isInteger(what) ? state.pieces.list.find((p) => p.id === what) : null;
    if (!piece || piece.at !== from.id) return fail('notThere');
    if (!acceptsPiece(to)) return fail('wrongKind');
    if (pieceRoom(state, to) < 1) return fail('destinationFull');
    if (isDisplay(to) && !isDisplay(from) && floorFree(state, piece.kind) < 1) return fail('placed'); // this piece is the one a floor part of the home stands for: take that part away first
    const s = { ...state, pieces: { ...state.pieces, list: state.pieces.list.map((p) => (p.id === what ? { ...p, at: to.id } : p)) } };
    return { state: s, ok: true, moved: 1, reason: null, inverse: { from: to.id, to: from.id, what, n: 1 } };
  }
  if (!Number.isInteger(n) || n < 1) return fail('badCount');
  if (!STACK_IDS.includes(what)) return fail('unknownThing');
  const have = qtyIn(from, what);
  if (have === 0) return fail('notThere');
  if (!acceptsItem(to, what)) return fail('wrongKind');
  const room = roomFor(state, to, what);
  const k = Math.min(n, have, room);
  if (k === 0) return fail('destinationFull');
  const s = putQty(putQty(state, from, what, -k), containerById(state, to.id), what, k);
  return { state: s, ok: true, moved: k, reason: k === n ? null : have < n && have <= room ? 'notEnough' : 'partial', inverse: { from: to.id, to: from.id, what, n: k } };
}

function undoMove(state, result) {
  if (!result || !result.inverse) return state;
  const r = move(state, result.inverse.from, result.inverse.to, result.inverse.what, result.inverse.n);
  return r.ok && r.moved === result.moved ? r.state : state;
}

const moveAll = (state, fromId, toId, what) => move(state, fromId, toId, what, typeof what === 'number' ? 1 : Math.max(1, qtyIn(containerById(state, fromId) ?? { stacks: [] }, what)));

function collectDoorstep(state) {
  const d = doorstepOf(state);
  if (!d) return { state, moved: 0, left: 0 };
  let s = state;
  let moved = 0;
  for (const id of [...new Set(d.stacks.map((x) => x.item))]) { const r = moveAll(s, d.id, BAG_ID, id); s = r.state; moved += r.moved; }
  for (const p of state.pieces.list.filter((x) => x.at === d.id)) { const r = move(s, d.id, BAG_ID, p.id); s = r.state; moved += r.moved; }
  const dd = containerById(s, d.id);
  return { state: s, moved, left: dd.stacks.reduce((n, x) => n + x.qty, 0) + s.pieces.list.filter((x) => x.at === d.id).length };
}

function setBagTier(state, tier) {
  const bag = bagOf(state);
  if (!Number.isInteger(tier) || tier <= bag.tier || tier >= BAG_TIERS.length) return state;
  return withContainer(state, { ...bag, tier, slots: BAG_TIERS[tier].slots });
}

function slotsOf(state, id) {
  const c = containerById(state, id);
  if (!c) return [];
  const used = [...c.stacks.map((s) => ({ item: s.item, qty: s.qty })), ...state.pieces.list.filter((p) => p.at === id).map((p) => ({ piece: p.id, kind: p.kind, q: p.q }))];
  return c.slots === null ? used : [...used, ...Array(Math.max(0, c.slots - used.length)).fill(null)];
}

const craftCounts = (state) => Object.fromEntries(CRAFT_KINDS.map((k) => [k, piecesOfKind(state, k).length]));

// core/state.js
const SCHEMA = 13;
const SLICE_VERSIONS = Object.freeze({ world: 1, player: 1, regions: 1, land: 3, economy: 1, pieces: 3, containers: 3, home: 3, people: 2, progress: 1, traces: 1, fishing: 1, market: 1, folk: 3, gear: 1 });
const SLICE_NAMES = Object.keys(SLICE_VERSIONS);
const TICKS_PER_DAY = 600;

function createRegion(regionId) {
  const c = CONTENT[regionId];
  return {
    pressure: START_PRESSURE,
    features: Object.fromEntries(c.features.map((f) => [f, 0])),
    planted: [],
    species: Object.fromEntries(c.species.map((s) => [s.id, { streak: 0, returned: false }])),
    localDay: 0,
    lastDay: 0,
    act: { day: -1, n: 0, played: false },
    jobs: { day: -1, done: [0, 0, 0] },
  };
}

const FRESH_SLICES = {
  world: (seed) => ({ seed: seed | 0, tick: 0, speed: 1000 }),
  player: () => ({ region: 'mekong', belt: { tier: 0, tools: [] } }),
  regions: () => Object.fromEntries(REGION_LIST.map((r) => [r, createRegion(r)])),
  land: () => ({ tiles: [], plots: [], weeds: [], trees: [], branches: [], starters: [], common: [] }),
  economy: () => ({ coins: 0 }),
  pieces: () => ({ list: [], drawn: {} }), // `drawn` (FR-51): the day each view was last sketched, by village.view.season.time
  containers: () => ({ list: [newContainer(BAG_ID, 'bag', 'player'), ...REGION_LIST.flatMap((r, i) => [newContainer(CHEST_ID + 2 * i, 'chest', r), newContainer(DOORSTEP_ID + 2 * i, 'doorstep', r)])] }),
  home: () => ({ houses: Object.fromEntries(REGION_LIST.map((r) => [r, { items: [{ id: 0, type: 'part', kind: 'chest', gx: 0, gy: 0, rot: 0 }], wall: [] }])) }), // amendment 59
  people: () => ({ friends: Object.fromEntries(VILLAGER_IDS.map((id) => [id, { pts: 0, talked: -1, gifted: -1 }])), letters: [], gifts: [] }),
  progress: () => ({ tech: [], travel: { unlocked: false, trips: 0 }, festivals: [], stats: { made: Object.fromEntries(CRAFT_KINDS.map((k) => [k, 0])), hand: 0 } }),
  traces: () => ({ list: [], tv: 1 }),
  fishing: () => ({ day: -1, n: 0, net: 0 }),
  market: () => ({ day: -1, sold: CRAFT_KINDS.map(() => 0), open: [], next: 1, left: { sold: 0, given: 0, filled: 0 } }),
  folk: () => ({ list: [], offers: [], next: 1, modes: {}, ai: false }),
  gear: () => ({ can: { fill: 4, drop: null }, loans: [], next: 1 }),
};

function createState(seed, home = 'mekong') {
  const state = {
    schema: SCHEMA,
    sv: { ...SLICE_VERSIONS },
    ids: { next: FIRST_FREE_ID },
    ...Object.fromEntries(SLICE_NAMES.map((n) => [n, FRESH_SLICES[n](seed)])),
  };
  return home === 'mekong' || !REGION_LIST.includes(home) ? state : { ...state, player: { ...state.player, region: home, home } };
}

function advance(state, ticks) {
  return { ...state, world: { ...state.world, tick: state.world.tick + ticks } };
}

function dayOf(state) {
  return Math.floor(state.world.tick / TICKS_PER_DAY) + 1;
}

// core/clock.js
const SPEEDS = [500, 1000, 2000];
const BASE_TICK_MS = 1000; // one tick per second at 1x => 600 ticks = 10 real minutes
const MAX_CATCHUP_TICKS = 600; // one day; longer absences are dropped, never punished
const UNIT = BASE_TICK_MS * 1000;

function step(acc, dtMs, speedPermille) {
  if (!SPEEDS.includes(speedPermille)) throw new RangeError('invalid speed ' + speedPermille);
  const total = acc + Math.max(0, dtMs) * speedPermille;
  let ticks = Math.floor(total / UNIT);
  let rest = total - ticks * UNIT;
  if (ticks > MAX_CATCHUP_TICKS) { ticks = MAX_CATCHUP_TICKS; rest = 0; }
  return { ticks, acc: rest };
}

function createTicker(clock) {
  let last = clock.nowMs();
  let acc = 0;
  return {
    poll(speedPermille) {
      const now = clock.nowMs();
      const dt = Math.max(0, Math.round(now - last));
      last = dt > 0 ? last + dt : Math.min(last, now);
      const r = step(acc, dt, speedPermille);
      acc = r.acc;
      return r.ticks;
    },
  };
}

// core/calendar.js
const DAYS_PER_PHASE = 14;
const PHASES_PER_YEAR = 4;
const DAYS_PER_YEAR = DAYS_PER_PHASE * PHASES_PER_YEAR;
const REGION_IDS = ['mekong', 'halong', 'sapa', 'hue'];

const PHASE_NAMES = {
  mekong: ['Early dry', 'Late dry', 'Early flood', 'Peak flood'],
  halong: ['Clear', 'Warm haze', 'Mist', 'Cool mist'],
  sapa: ['Water-filling', 'Young rice', 'Golden harvest', 'Rest'],
  hue: ['Clear', 'Hot', 'Rain', 'Flood and recovery'],
};

function dateOfDay(dayIndex) {
  const dayOfYear0 = dayIndex % DAYS_PER_YEAR;
  return {
    year: Math.floor(dayIndex / DAYS_PER_YEAR) + 1,
    dayOfYear: dayOfYear0 + 1,
    phase: Math.floor(dayOfYear0 / DAYS_PER_PHASE),
    dayOfPhase: (dayOfYear0 % DAYS_PER_PHASE) + 1,
  };
}

function dayIndex(state) {
  return Math.floor(state.world.tick / TICKS_PER_DAY);
}

function dateOf(state) {
  return dateOfDay(dayIndex(state));
}

function phaseName(regionId, phase) {
  const names = PHASE_NAMES[regionId];
  if (!names) throw new RangeError('unknown region ' + regionId);
  if (!Number.isInteger(phase) || phase < 0 || phase >= PHASES_PER_YEAR) throw new RangeError('bad phase');
  return names[phase];
}

function festivalOnDay(dayIndexValue) {
  const doy = (dayIndexValue % DAYS_PER_YEAR) + 1;
  for (const [id, f] of Object.entries(FESTIVALS)) if (f.dayOfYear === doy) return id;
  return null;
}

const festivalOf = (state) => festivalOnDay(dayIndex(state));

// core/reduce.js
function reduce(state, action) {
  if (!action || typeof action !== 'object') return state;
  switch (action.type) {
    case 'setSpeed':
      return SPEEDS.includes(action.permille) && action.permille !== state.world.speed ? { ...state, world: { ...state.world, speed: action.permille } } : state;
    default:
      return state;
  }
}

// sim/restoration.js
const clampInt = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function nextPressure(p, tending, g = G, c = C) {
  return clampInt(p + g - c * clampInt(tending, 0, T_MAX), 0, 1000);
}

function calmPressure(p, tending, g = G, c = C) {
  return Math.min(p, nextPressure(p, tending, g, c));
}

const JOB_WEIGHT = 2;

function habitat(featureCount, need, pressure) {
  const ratio = Math.min(1000, Math.floor((featureCount * 1000) / need));
  return Math.floor((ratio * (1000 - pressure)) / 1000);
}

function featureCount(region, regionId, feature) {
  const tend = CONTENT[regionId].tend;
  let n = (region.features[feature] ?? 0) + (region.orchard?.[feature] ?? 0);
  for (const p of region.planted) if (tend[p.kind].feature === feature && region.localDay - p.day >= tend[p.kind].grow) n++;
  return n;
}

function updateSpecies(region, regionId, pressure, h = RETURN_H, days = RETURN_DAYS) {
  const out = {};
  for (const sp of CONTENT[regionId].species) {
    const cur = region.species[sp.id];
    if (cur.returned) { out[sp.id] = cur; continue; }
    const ready = sp.after.every((a) => region.species[a].returned);
    const ok = ready && habitat(featureCount(region, regionId, sp.feature), sp.need, pressure) >= h;
    const streak = ok ? cur.streak + 1 : 0;
    out[sp.id] = { streak, returned: streak >= days };
  }
  return out;
}

function careKind(region, regionId) {
  const c = CONTENT[regionId];
  for (const sp of c.species) {
    if (region.species[sp.id].returned || !sp.after.every((a) => region.species[a].returned)) continue;
    const have = featureCount(region, regionId, sp.feature) + region.planted.filter((p) => c.tend[p.kind].feature === sp.feature && region.localDay - p.day < c.tend[p.kind].grow).length;
    if (have >= sp.need) continue;
    const kinds = Object.entries(c.tend).filter(([, d]) => d.feature === sp.feature).sort((a, b) => a[1].grow - b[1].grow);
    return kinds[0][0];
  }
  return null;
}

// core/rng.js
function mulberry32(seed) {
  let a = seed | 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
}

function hashParts(...parts) {
  let h = 0x811c9dc5;
  const mix = (b) => { h ^= b & 0xff; h = Math.imul(h, 0x01000193); };
  for (const p of parts) {
    if (typeof p === 'string') {
      mix(0x73);
      for (let i = 0; i < p.length; i++) { const c = p.charCodeAt(i); mix(c); mix(c >>> 8); }
      mix(0);
    } else if (Number.isInteger(p)) {
      mix(0x69);
      for (let i = 0; i < 4; i++) mix(p >>> (i * 8));
    } else throw new TypeError('hashParts takes strings and integers');
  }
  return h >>> 0;
}

function stream(saveSeed, regionId, dayIndex, systemId) {
  return mulberry32(hashParts(saveSeed, regionId, dayIndex, systemId));
}

function intBelow(next, n) {
  if (!Number.isInteger(n) || n < 1 || n > 2097152) throw new RangeError('n must be an integer in [1, 2^21]');
  return Math.floor((next() * n) / 4294967296);
}

// sim/jobs.js
function jobsFor(seed, regionId, dayIndex) {
  const pool = [...CONTENT[regionId].jobs];
  const rng = stream(seed, regionId, dayIndex, 'jobs');
  const out = [];
  for (let i = 0; i < JOBS_PER_DAY; i++) out.push(pool.splice(intBelow(rng, pool.length), 1)[0]);
  return out.map((kind) => ({ kind, reward: JOB_REWARD[kind] }));
}

function doneFlags(region, dayIndex) {
  return region.jobs.day === dayIndex ? region.jobs.done : [0, 0, 0];
}

// sim/economy.js
const isMarketDay = (dayIndex) => dayIndex % 7 === 6;
const validQty = (q) => Number.isInteger(q) && q > 0 && q <= 9999;

function sell(state, item, qty, { stall = false } = {}) {
  const def = ITEMS[item];
  if (!def || def.sell < 1 || !validQty(qty) || countOf(state, item) < qty) return state; // seeds and saplings are kept, never sold
  const unit = stall ? Math.floor(def.sell / 2) : def.sell;
  const s = addItem(state, item, -qty);
  return { ...s, economy: { ...s.economy, coins: s.economy.coins + unit * qty } };
}

const dishUnit = (dish, { stall = false } = {}) => (Object.hasOwn(DISH_PRICE, dish) ? (stall ? Math.floor(DISH_PRICE[dish] / 2) : DISH_PRICE[dish]) : 0);

function sellDish(state, dish, qty, { stall = false } = {}) {
  if (!Object.hasOwn(DISH_PRICE, dish) || !validQty(qty) || carriedOf(state, dish) < qty) return state;
  const s = addItem(state, dish, -qty);
  if (s === state) return state;
  return { ...s, economy: { ...s.economy, coins: s.economy.coins + dishUnit(dish, { stall }) * qty } };
}

function buyWithResult(state, item, qty) {
  const def = SHOP[item];
  if (!def || !validQty(qty) || state.economy.coins < def.buy * qty) return { state, result: null };
  if (!goodRegions(item).includes(state.player.region)) return { state, result: { ok: false, reason: 'region', placed: 0 } }; // FR-50: nothing is paid for a thing this village does not sell
  const r = addWithOverflow(state, item, qty * (def.per ?? 1)); // a seed packet holds several seeds (D11)
  if (!r.ok) return { state, result: { ok: false, reason: r.reason, placed: r.placed } };
  return { state: { ...r.state, economy: { ...r.state.economy, coins: r.state.economy.coins - def.buy * qty } }, result: { ok: true, reason: r.reason, placed: r.placed } };
}

const buy = (state, item, qty) => buyWithResult(state, item, qty).state;

// sim/letters.js
function letterDaysInWeek(seed, regionId, week) {
  const rng = stream(seed, regionId, week, 'letters');
  const count = 1 + intBelow(rng, 3);
  const days = [0, 1, 2, 3, 4, 5, 6];
  const out = [];
  for (let i = 0; i < count; i++) out.push(days.splice(intBelow(rng, days.length), 1)[0]);
  return out.sort((a, b) => a - b);
}

function letterArrivesOn(seed, regionId, dayIndex) {
  return letterDaysInWeek(seed, regionId, Math.floor(dayIndex / 7)).includes(dayIndex % 7);
}

function letterVariant(seed, regionId, dayIndex) {
  let ordinal = 0;
  const week = Math.floor(dayIndex / 7);
  for (let w = 0; w < week; w++) ordinal += letterDaysInWeek(seed, regionId, w).length;
  ordinal += letterDaysInWeek(seed, regionId, week).filter((d) => d < dayIndex % 7).length;
  const start = intBelow(stream(seed, regionId, 0, 'letterText'), LETTER_VARIANTS);
  return (start + ordinal) % LETTER_VARIANTS;
}

// sim/travel.js
function milestoneReached(state) {
  return REGION_LIST.some((r) => CONTENT[r].species.some((s) => state.regions[r].species[s.id].returned));
}

const hasMilestoneLetter = (state) => state.people.letters.some((l) => l.id === TRAVEL_MILESTONE_LETTER);

const homeOf = (state) => state.player.home ?? HOME_REGION;

const ticketCost = (regionId, home = HOME_REGION) => (regionId === home ? 0 : 1);

function travelCheck(state, regionId) {
  if (!REGION_LIST.includes(regionId)) return { ok: false, reason: 'unknown' };
  if (regionId === state.player.region) return { ok: false, reason: 'here' };
  if (!state.progress.travel.unlocked) return { ok: false, reason: 'locked' };
  if (countOf(state, 'ticket') < ticketCost(regionId, homeOf(state))) return { ok: false, reason: 'tickets' };
  return { ok: true, reason: null };
}

// sim/villagers.js
const villagersOf = (regionId) => VILLAGERS[regionId];
const villagerIn = (state, id) => VILLAGERS[state.player.region].find((v) => v.id === id) ?? null;

function arcStage(pts) {
  let stage = 0;
  for (let i = 0; i < ARC_POINTS.length; i++) if (pts >= ARC_POINTS[i]) stage = i;
  return stage;
}

function arcResolved(state, regionId, id) {
  return arcStage(state.people.friends[id].pts) === ARC_POINTS.length - 1 && CONTENT[regionId].species.every((s) => state.regions[regionId].species[s.id].returned);
}

function talk(state, id) {
  const v = villagerIn(state, id);
  const day = dayIndex(state);
  if (!v || state.people.friends[id].talked === day) return state;
  const f = state.people.friends[id];
  return { ...state, people: { ...state.people, friends: { ...state.people.friends, [id]: { ...f, pts: f.pts + TALK_POINTS, talked: day } } } };
}

function giftPoints(state, id, dish) {
  const v = villagerIn(state, id);
  if (!v || !Object.hasOwn(DISHES, dish)) return 0;
  const base = v.fav === dish ? GIFT_FAV : GIFT_OTHER;
  return festivalOnDay(dayIndex(state)) ? base * 2 : base;
}

function gift(state, id, dish) {
  const v = villagerIn(state, id);
  const day = dayIndex(state);
  if (!v || !Object.hasOwn(DISHES, dish) || countOf(state, dish) < 1 || state.people.friends[id].gifted === day) return state;
  const f = state.people.friends[id];
  const s = addItem(state, dish, -1);
  return { ...s, people: { ...s.people, friends: { ...s.people.friends, [id]: { ...f, pts: f.pts + giftPoints(state, id, dish), gifted: day } } } };
}

function dishOffer(state, id, dish) {
  const v = villagerIn(state, id);
  if (!v || !Object.hasOwn(DISH_PRICE, dish)) return 0;
  const base = DISH_PRICE[dish];
  return v.fav === dish ? base + Math.floor((base * DISH_FAV_PERCENT) / 100) : base;
}

const boughtToday = (state, id) => (state.people.friends[id]?.sold ?? -1) === dayIndex(state);

function sellDishToVillager(state, id, dish) {
  const v = villagerIn(state, id);
  if (!v || !Object.hasOwn(DISH_PRICE, dish)) return { state, result: null };
  const price = dishOffer(state, id, dish);
  const fav = v.fav === dish;
  if (carriedOf(state, dish) < 1) return { state, result: { ok: false, reason: 'none', price, fav } };
  if (boughtToday(state, id)) return { state, result: { ok: false, reason: 'full', price, fav } };
  const f = state.people.friends[id];
  const s = addItem(state, dish, -1);
  if (s === state) return { state, result: { ok: false, reason: 'none', price, fav } };
  return {
    state: { ...s, economy: { ...s.economy, coins: s.economy.coins + price }, people: { ...s.people, friends: { ...s.people.friends, [id]: { ...f, pts: f.pts + DISH_SALE_FRIEND, sold: dayIndex(state) } } } },
    result: { ok: true, reason: null, price, fav },
  };
}

// sim/tree.js
const counterOf = (state, key) => state.progress.counters?.[key] ?? 0;

function bumpCounter(state, key, n = 1) {
  if (!COUNTER_KEYS.includes(key) || !Number.isInteger(n) || n < 1) return state;
  return { ...state, progress: { ...state.progress, counters: { ...state.progress.counters, [key]: Math.min(999999, counterOf(state, key) + n) } } };
}

function spendCounter(state, key, n) {
  if (!COUNTER_KEYS.includes(key) || !Number.isInteger(n) || n < 1 || counterOf(state, key) < n) return state;
  return { ...state, progress: { ...state.progress, counters: { ...state.progress.counters, [key]: counterOf(state, key) - n } } };
}

const ownedIds = (state) => new Set([...FREE_NODE_IDS, ...state.progress.tech.filter((id) => Object.hasOwn(NODE_BY_ID, id))]);
const isOwned = (state, id) => ownedIds(state).has(id);

const visited = (state, region) => REGION_LIST.includes(region) && (region === homeOf(state) || region === state.player.region || state.regions[region].lastDay > 0);
const bestFriend = (state) => Math.max(0, ...Object.values(state.people.friends).map((f) => arcStage(f.pts)));

function milestoneStatus(state, m) {
  if (!m) return { met: true, have: 1, need: 1 };
  switch (m.kind) {
    case 'counter': { const have = counterOf(state, m.key); return { met: have >= m.min, have: Math.min(have, m.min), need: m.min }; }
    case 'friend': { const have = bestFriend(state); return { met: have >= m.min, have: Math.min(have, m.min), need: m.min }; }
    case 'crafted': { const made = Object.values(state.progress.stats.made).reduce((a, b) => a + b, 0); return { met: made >= m.min, have: Math.min(made, m.min), need: m.min }; }
    case 'visited': { const ok = visited(state, m.region); return { met: ok, have: ok ? 1 : 0, need: 1 }; }
    case 'species': { const ok = !!state.regions[m.region]?.species[m.id]?.returned; return { met: ok, have: ok ? 1 : 0, need: 1 }; }
    case 'festival': { const f = state.progress.festivals; const ok = m.id ? f.includes(m.id) : f.length > 0; return { met: ok, have: ok ? 1 : 0, need: 1 }; }
    default: return { met: false, have: 0, need: 1 };
  }
}

function nodeCheck(state, id) {
  const node = typeof id === 'string' && Object.hasOwn(NODE_BY_ID, id) ? NODE_BY_ID[id] : null;
  if (!node) return null;
  const owned = ownedIds(state);
  const missingNeeds = node.needs.filter((n) => !owned.has(n));
  const missingAny = node.any.length && !node.any.some((n) => owned.has(n)) ? [...node.any] : [];
  const ms = node.milestone ? { ...milestoneStatus(state, node.milestone), def: node.milestone } : null;
  const pending = Object.keys(node.materials).filter((m) => PENDING_MATERIALS.includes(m));
  const coinsShort = Math.max(0, node.coins - state.economy.coins);
  const materialsShort = {};
  for (const [item, n] of Object.entries(node.materials)) { const short = PENDING_MATERIALS.includes(item) ? n : Math.max(0, n - dishCount(state, item)); if (short > 0) materialsShort[item] = short; }
  const here = availableIn(node, state.player.region);
  const reason = owned.has(id) ? 'owned' : node.buy === 'soon' ? 'soon' : !here ? 'region'
    : missingNeeds.length || missingAny.length ? 'prereq' : ms && !ms.met ? 'milestone' : pending.length ? 'pending' : coinsShort > 0 ? 'coins' : Object.keys(materialsShort).length ? 'materials' : null;
  const materialsAway = Object.fromEntries(Object.keys(materialsShort).map((item) => [item, storedElsewhere(state, item)]).filter(([, l]) => l.length)); // short here but kept in another village
  return { id, owned: owned.has(id), buy: node.buy, here, where: [...node.regions], missingNeeds, missingAny, milestone: ms, pending, coinsShort, materialsShort, materialsAway, canUnlock: reason === null, reason };
}

function ownedTools(state) {
  const best = new Map();
  for (const id of ownedIds(state)) { const t = NODE_BY_ID[id].tool; if (t && t.tier > (best.get(t.id) ?? 0)) best.set(t.id, t.tier); }
  return TOOL_FAMILIES.filter((f) => best.has(f)).map((f) => ({ id: f, tier: best.get(f) }));
}
const sameTools = (a, b) => a.length === b.length && a.every((t, i) => t.id === b[i].id && t.tier === b[i].tier);
function syncBelt(state) {
  const tools = ownedTools(state);
  return sameTools(tools, state.player.belt.tools) ? state : { ...state, player: { ...state.player, belt: { ...state.player.belt, tools } } };
}
const hasTool = (state, family, tier = 1) => heldTier(state, family) >= tier;
function heldTier(state, family) {
  const loans = state.gear?.loans ?? [];
  const away = loans.some((l) => l.kind === 'tool' && l.thing === family && l.owner === 'player') || (family === 'can' && !!state.gear?.can.drop);
  const own = away ? 0 : ownedTools(state).find((t) => t.id === family)?.tier ?? 0;
  return Math.max(own, loans.some((l) => l.kind === 'tool' && l.thing === family && l.holder === 'player') ? 1 : 0);
}

function unlockNode(state, id) {
  const c = nodeCheck(state, id);
  if (!c) return { state, ok: false, reason: 'unknown', id: typeof id === 'string' ? id : '' };
  if (!c.canUnlock) return { state, ok: false, reason: c.reason, id };
  const node = NODE_BY_ID[id];
  const paid = node.coins > 0 ? { ...state, economy: { ...state.economy, coins: state.economy.coins - node.coins } } : state;
  const spent = addItems(paid, dishDeltas(paid, node.materials) ?? {}); // a material 'fish' is any fish, paid like a dish does (generic first, then species by id)
  if (spent === paid && Object.keys(node.materials).length) return { state, ok: false, reason: 'materials', id }; // cannot happen after the check; refuse rather than half-apply
  let s = { ...spent, progress: { ...spent.progress, tech: [...spent.progress.tech, id] } };
  if (node.bagTier !== null) s = setBagTier(s, node.bagTier);
  return { state: syncBelt(s), ok: true, reason: null, id };
}

// sim/home.js
const isInteger = (v) => Number.isInteger(v);

function footprint(item) {
  const p = HOME_PARTS[item.kind];
  return item.rot % 2 ? { w: p.h, h: p.w } : { w: p.w, h: p.h };
}

function cellsFree(home, gx, gy, w, h, ignoreId = -1) {
  if (gx < 0 || gy < 0 || gx + w > HOME_GRID || gy + h > HOME_GRID) return false;
  for (const it of home.items) {
    if (it.id === ignoreId) continue;
    const f = footprint(it);
    if (gx < it.gx + f.w && it.gx < gx + w && gy < it.gy + f.h && it.gy < gy + h) return false;
  }
  return true;
}

const partOpen = (state, kind) => { const n = HOME_PARTS[kind]?.node; return !n || isOwned(state, n); };
const BOX_KINDS = Object.freeze(Object.keys(HOME_PARTS).filter((k) => HOME_PARTS[k].box));
const isBoxKind = (kind) => Object.hasOwn(HOME_PARTS, kind) && !!HOME_PARTS[kind].box;
const placedCount = (home, kind) => home.items.filter((i) => i.kind === kind).length;
const craftStock = (state, kind) => craftCounts(state)[kind] - placedCount(houseOf(state), kind);

const insertSorted = (items, item) => [...items.filter((i) => i.id < item.id), item, ...items.filter((i) => i.id > item.id)];
const find = (home, id) => home.items.find((i) => i.id === id);
const replace = (home, item) => ({ ...home, items: home.items.map((i) => (i.id === item.id ? item : i)) });

function homeApply(home, action, crafts, nodeOpen) {
  if (!action || typeof action !== 'object') return home;
  switch (action.type) {
    case 'homePlace': {
      const p = typeof action.kind === 'string' && Object.hasOwn(HOME_PARTS, action.kind) ? HOME_PARTS[action.kind] : null;
      if (p && p.box) return home; // a container is put on the floor by the game (ensureHomeBoxes), never by the player: there is one of each
      if (!p || !isInteger(action.gx) || !isInteger(action.gy) || !isInteger(action.rot) || action.rot < 0 || action.rot > 3) return home;
      if (p.craft && crafts && (crafts[p.craft] ?? 0) - placedCount(home, action.kind) < 1) return home;
      if (p.node && nodeOpen && !nodeOpen(p.node)) return home;
      const id = home.items.length ? home.items[home.items.length - 1].id + 1 : 0;
      const item = { id, type: 'part', kind: action.kind, gx: action.gx, gy: action.gy, rot: action.rot };
      const f = footprint(item);
      return cellsFree(home, item.gx, item.gy, f.w, f.h) ? { ...home, items: [...home.items, item] } : home;
    }
    case 'homeMove': {
      const it = find(home, action.id);
      if (!it || !isInteger(action.gx) || !isInteger(action.gy) || (action.gx === it.gx && action.gy === it.gy)) return home;
      const f = footprint(it);
      return cellsFree(home, action.gx, action.gy, f.w, f.h, it.id) ? replace(home, { ...it, gx: action.gx, gy: action.gy }) : home;
    }
    case 'homeRotate': {
      const it = find(home, action.id);
      if (!it) return home;
      const rot = action.rot === undefined ? (it.rot + 1) % 4 : action.rot;
      if (!isInteger(rot) || rot < 0 || rot > 3 || rot === it.rot) return home;
      const next = { ...it, rot };
      const f = footprint(next);
      return cellsFree(home, it.gx, it.gy, f.w, f.h, it.id) ? replace(home, next) : home;
    }
    case 'homeRemove': {
      const it = find(home, action.id);
      return it && !isBoxKind(it.kind) ? { ...home, items: home.items.filter((i) => i.id !== it.id) } : home; // a container is never removed (the things in it would have nowhere to be)
    }
    case 'homeRestore': { // inverse of remove: put the exact item back
      const it = action.item;
      if (!it || find(home, it.id) || !Object.hasOwn(HOME_PARTS, it.kind) || isBoxKind(it.kind)) return home;
      const f = footprint(it);
      return cellsFree(home, it.gx, it.gy, f.w, f.h) ? { ...home, items: insertSorted(home.items, { ...it, type: 'part' }) } : home;
    }
    default: return home;
  }
}

function invertHome(home, action) {
  switch (action?.type) {
    case 'homePlace': return { type: 'homeRemove', id: home.items.length ? home.items[home.items.length - 1].id + 1 : 0 };
    case 'homeMove': { const it = find(home, action.id); return it ? { type: 'homeMove', id: it.id, gx: it.gx, gy: it.gy } : null; }
    case 'homeRotate': { const it = find(home, action.id); return it ? { type: 'homeRotate', id: it.id, rot: it.rot } : null; }
    case 'homeRemove': { const it = find(home, action.id); return it ? { type: 'homeRestore', item: { ...it } } : null; }
    default: return null;
  }
}

function firstFreeSpot(home, w, h) {
  for (let gy = 0; gy + h <= HOME_GRID; gy++) for (let gx = 0; gx + w <= HOME_GRID; gx++) if (cellsFree(home, gx, gy, w, h)) return { gx, gy };
  return null;
}
const ownedBoxKinds = (state, region) => BOX_KINDS.filter((k) => !!containerOfKind(state, HOME_PARTS[k].box, region));
function houseWithBoxes(house, kinds) {
  const missing = kinds.filter((k) => !house.items.some((i) => i.kind === k));
  if (!missing.length) return house;
  let home = house;
  for (const kind of missing) {
    const p = HOME_PARTS[kind];
    for (;;) {
      const flat = firstFreeSpot(home, p.w, p.h), turned = flat ? null : firstFreeSpot(home, p.h, p.w), at = flat ?? turned;
      if (at) {
        const id = home.items.length ? home.items[home.items.length - 1].id + 1 : 0;
        home = { ...home, items: [...home.items, { id, type: 'part', kind, gx: at.gx, gy: at.gy, rot: flat ? 0 : 1 }] };
        break;
      }
      const spare = [...home.items].reverse().find((i) => !isBoxKind(i.kind));
      if (!spare) return house; // cannot happen on an 8 by 8 floor (three containers take at most 5 squares)
      home = { ...home, items: home.items.filter((i) => i.id !== spare.id) };
    }
  }
  return home;
}
function ensureHomeBoxes(state) {
  let s = state;
  for (const region of REGION_LIST) {
    const house = houseOf(s, region), next = houseWithBoxes(house, ownedBoxKinds(s, region));
    if (next !== house) s = withHouse(s, next, region);
  }
  return s;
}

const boxItemAt = (home, gx, gy) => home.items.find((it) => isBoxKind(it.kind) && gx >= it.gx && gx < it.gx + footprint(it).w && gy >= it.gy && gy < it.gy + footprint(it).h) ?? null;
const boxItemOf = (home, kind) => home.items.find((i) => i.kind === kind) ?? null;
function boxVerb(state, item) {
  const p = item && HOME_PARTS[item.kind];
  if (!p || !p.box) return null;
  const c = containerOfKind(state, p.box);
  if (!c) return null;
  return { id: 'open', kind: item.kind, tab: p.box, used: slotsOf(state, c.id).filter(Boolean).length, total: c.slots };
}

// sim/places.js
const craftOf = (regionId) => CRAFT_OF_REGION[regionId] ?? null;

const VILLAGE_LAYOUT = {
  mekong: { // 18x18 redesign (amendment 60): the plaza is the 6x6 in the middle, the print workshop on its west lane, the kitchen on its north row, the stilt house east of it
    stations: [[5, 8], [6, 6], [12, 9]],
    a: [[5, 10], [6, 10], [7, 15], [5, 4]], b: [[6, 11], [7, 11], [9, 14], [12, 11]],
  },
  halong: { // 18x18 (amendment 62): the central island with its 6x6 plaza, plank walkways over the bay
    stations: [[5, 8], [6, 6], [12, 9]],
    a: [[5, 10], [11, 11], [7, 11], [9, 11]], b: [[12, 11], [6, 12], [6, 8], [9, 8]],
  },
  sapa: { // 18x18 (amendment 62): the valley floor under the terraces
    stations: [[13, 6], [6, 6], [12, 9]],
    a: [[5, 10], [11, 10], [8, 15], [13, 11]], b: [[7, 11], [12, 12], [10, 14], [8, 7]],
  },
  hue: { // 18x18 (amendment 62): the courtyard between the walls, the lotus pond and the river
    stations: [[11, 11], [6, 6], [12, 9]],
    a: [[8, 12], [11, 12], [11, 14], [13, 5]], b: [[8, 11], [8, 13], [9, 10], [12, 11]],
  },
};

const TASK_SPOTS = {
  mekong: { // 18x18: the well on the south lane, the field on the lane between the gardens and the home patch, the poles along the south-east edge, the boat dock and the landing on two river piers, the reeds on the south bank
    well: [6, 12], field: [9, 2],
    pole1: [17, 7], pole2: [17, 9], pole3: [17, 11],
    boat: [1, 12], landing: [4, 17],
    reed1: [4, 14], reed2: [4, 16], reed3: [5, 17],
  },
  halong: { // on the plank walkways: the jetty south, the drying walk east, the silk walk north and the net walk west
    skiff: [8, 13], buoy1: [10, 14], buoy2: [8, 15], buoy3: [8, 16],
    basket: [12, 8], rack1: [14, 5], rack2: [14, 6], rack3: [14, 7],
    bolts: [7, 3], frame1: [5, 2], frame2: [8, 2], frame3: [10, 2],
    net1: [3, 9], net2: [2, 9], net3: [4, 11],
  },
  sapa: { // amendment 38: the well on the valley floor, the field on the terrace beside the stream, hemp and thread by the stream, herbs on the upper slope, the fence on the east terrace
    well: [5, 11], field: [8, 3],
    hemp: [4, 10], wheel: [4, 7], line: [5, 7],
    herb1: [5, 3], herb2: [6, 2], herb3: [4, 2],
    bamboo: [12, 4], fence1: [13, 4], fence2: [14, 4], fence3: [15, 4],
  },
  hue: { // amendment 39: the courtyard (sweeping), the pond banks (lotus), the east shelves (trays) and the lamp path
    broom: [5, 3], sweep1: [8, 5], sweep2: [11, 5], sweep3: [13, 8],
    shears: [5, 6], lotus1: [5, 7], lotus2: [5, 10], lotus3: [3, 14],
    cloth: [12, 10], tray1: [13, 3], tray2: [14, 3], tray3: [15, 3],
    taper: [13, 10], lamp1: [15, 11], lamp2: [15, 9], lamp3: [15, 7],
  },
};
const PROP_WATER = {
  mekong: { boat: [1, 13] },
  halong: { skiff: [9, 13], buoy1: [10, 15], buoy2: [9, 15], buoy3: [9, 16] },
};
const BOAT_RUNS = {
  mekong: { kind: 'moveBoat', at: 'landing', path: [[1, 13], [1, 14], [1, 15], [1, 16], [1, 17]] },
  halong: { kind: 'rowBoat', at: 'buoy3', path: [[9, 13], [10, 13], [11, 13], [11, 14], [11, 15], [10, 15], [9, 15], [9, 16]] },
};
const spotNameAt = (regionId, gx, gy) => Object.entries(TASK_SPOTS[regionId] ?? {}).find(([, [x, y]]) => x === gx && y === gy)?.[0] ?? null;
function stopOnWater(regionId, gx, gy) {
  const name = spotNameAt(regionId, gx, gy), run = BOAT_RUNS[regionId];
  return { water: PROP_WATER[regionId]?.[name ?? ''] ?? null, moored: run && run.at === name ? run.path[run.path.length - 1] : null };
}
const TASK_CLEAR = {
  mekong: [[5, 9], [5, 11], [5, 12], [16, 8], [16, 10]], // the lane along the river bank (west of the plaza and the south road) and the ground between the poles
  sapa: [[3, 6], [3, 9], [2, 6], [2, 9], [8, 6], [8, 2]], // the two plank bridges over the stream and their ends
  hue: [[5, 5], [6, 5], [13, 6], [13, 7], [13, 9], [14, 10], [14, 8], [5, 14], [4, 14]], // the ways round the courtyard to the pond bank and the lamp path
};
const TRACE_SPOTS = {
  mekong: { hangPrints: [[16, 7], [16, 9], [16, 11]], gatherReeds: [[5, 14], [5, 16], [6, 17]] },
  halong: { dryFish: [[14, 4], [15, 6], [13, 8]], hangSilk: [[4, 2], [6, 2], [9, 2]], mendNet: [[4, 9], [4, 10], [4, 12]] }, // all on the plank walkways
  sapa: { spinThread: [[4, 8], [4, 6], [4, 11]], gatherHerbs: [[13, 5], [14, 5], [15, 6]], mendFence: [[15, 5], [16, 5], [16, 4]] },
  hue: { sweepCourtyard: [[7, 5], [9, 5], [10, 5]], trimLotus: [[5, 12], [5, 13], [6, 12]], polishTray: [[16, 3], [12, 3], [11, 3]], lightLamp: [[15, 13], [15, 15], [16, 11]] },
};
const SITES = {
  mekong: { stall: [8, 8], bench: [9, 9], lanternA: [7, 7], lanternB: [10, 7], compost: [7, 10], shed: [10, 10], pond: [6, 9], rack: [8, 10] },
  halong: { stall: [8, 8], bench: [9, 9], lanternA: [7, 7], lanternB: [10, 7], compost: [7, 10], shed: [10, 10], rack: [8, 10] },
  sapa: { stall: [8, 8], bench: [9, 9], lanternA: [7, 7], lanternB: [10, 7], compost: [7, 10], shed: [10, 10], pond: [6, 9] },
  hue: { stall: [8, 8], bench: [9, 9], lanternA: [7, 7], lanternB: [10, 7], compost: [7, 10], shed: [10, 10], pond: [6, 9] },
};
const SHOP_KINDS = Object.freeze(['farm', 'water', 'home']);
const DOOR_MODES = Object.freeze({ market: 'market', travel: 'travel', post: 'letters', board: 'board' });
const BOOTH_KINDS = Object.freeze([...SHOP_KINDS, ...Object.keys(DOOR_MODES)]);
const TRAVEL_STYLE = Object.freeze({ mekong: 'ferry', halong: 'ferry', sapa: 'rail', hue: 'rail' });
const boothNameKey = (regionId, kind) => (kind === 'travel' ? 'place.booth.travel.' + regionId : 'place.booth.' + kind);
const BOOTHS = {
  mekong: { farm: [8, 6], water: [10, 11], home: [14, 9], travel: [2, 8], post: [12, 6], board: [11, 15] },
  halong: { farm: [13, 11], water: [7, 12], home: [10, 11], travel: [2, 7], post: [13, 4], board: [7, 15] },
  sapa: { farm: [11, 7], water: [7, 5], home: [9, 11], travel: [15, 9], post: [6, 7], board: [6, 13] },
  hue: { farm: [14, 5], water: [6, 10], home: [9, 11], travel: [8, 14], post: [4, 5], board: [17, 11] },
};
const boothsOf = (regionId) => BOOTH_KINDS.map((id) => {
  const onSite = id === 'market', t = onSite ? SITES[regionId]?.stall : BOOTHS[regionId]?.[id];
  return t ? { id, gx: t[0], gy: t[1], front: onSite ? t : [t[0], t[1] + 1], onSite } : null;
}).filter((b) => b !== null);
const boothFrontAt = (regionId, gx, gy) => boothsOf(regionId).find((b) => b.front[0] === gx && b.front[1] === gy) ?? null;
const LANDMARKS = {
  mekong: { tiles: [[13, 0], [14, 0], [13, 1], [14, 1], [12, 0]], anchor: [14, 1], at: [14, 1], stand: [14, 2], box: { dx: 60, up: 130, down: 14 } },
  halong: { tiles: [[7, 0], [8, 0], [7, 1], [8, 1]], anchor: [8, 1], at: [8, 1], stand: [8, 2], box: { dx: 66, up: 110, down: 14 } },
  sapa: { tiles: [[15, 0], [16, 0], [15, 1], [16, 1]], anchor: [16, 1], at: [16, 1], stand: [16, 2], box: { dx: 60, up: 130, down: 14 } },
  hue: { tiles: [[13, 0], [14, 0], [15, 0], [16, 0], [13, 1], [14, 1], [15, 1], [16, 1]], anchor: [16, 1], at: [15, 1], stand: [15, 2], box: { dx: 80, up: 110, down: 14 } },
};
const BOOTH_PIERS = { halong: true };
const landmarkTiles = (regionId) => LANDMARKS[regionId]?.tiles ?? [];
const WELLS = Object.freeze({ mekong: [6, 12], halong: [11, 6], sapa: [5, 11], hue: [7, 13] });
const wellAt = (regionId, gx, gy) => { const w = WELLS[regionId]; return !!w && w[0] === gx && w[1] === gy; };
const siteAt = (regionId, gx, gy) => { const e = Object.entries(SITES[regionId] ?? {}).find(([, t]) => t[0] === gx && t[1] === gy); return e ? { id: e[0], tile: e[1] } : null; };
const traceSpotName = (group, i) => `${group}.${i + 1}`;
const traceSpotsOf = (regionId) => Object.entries(TRACE_SPOTS[regionId] ?? {}).flatMap(([group, tiles]) => tiles.map((tile, i) => ({ group, name: traceSpotName(group, i), tile })));
const TRACE_PIERS = { halong: traceSpotsOf('halong').map((c) => c.tile) };
const FISH_SPOTS = {
  mekong: [ // 18x18: river banks that move with the flood (x 3 in the dry months, x 4 when the river is up), two plank piers, two canal banks
    { at: [3, 11], water: [2, 11], where: 'bank', phases: [0, 1], net: true },
    { at: [3, 15], water: [2, 15], where: 'bank', phases: [0, 1], boat: true },
    { at: [4, 11], water: [3, 11], where: 'bank', phases: [2, 3], net: true },
    { at: [4, 15], water: [3, 15], where: 'bank', phases: [2, 3], boat: true },
    { at: [1, 3], water: [0, 3], where: 'pier' },
    { at: [2, 12], water: [2, 13], where: 'pier' },
    { at: [7, 6], water: [7, 5], where: 'bank' },
    { at: [11, 6], water: [11, 5], where: 'bank' },
  ],
  halong: [ // the bay: boat spots in the west and the north, net posts, and the ends of the walkways
    { at: [1, 9], water: [0, 9], where: 'pier', boat: true },
    { at: [2, 11], water: [2, 12], where: 'pier', net: true },
    { at: [11, 2], water: [11, 1], where: 'pier', boat: true },
    { at: [16, 6], water: [17, 6], where: 'pier', net: true },
    { at: [16, 12], water: [17, 12], where: 'pier' },
    { at: [11, 16], water: [11, 17], where: 'pier' },
    { at: [4, 17], water: [3, 17], where: 'pier' },
  ],
  sapa: [ // the stream and the pool below it
    { at: [2, 7], water: [3, 7], where: 'bank' },
    { at: [2, 11], water: [2, 12], where: 'bank', net: true },
    { at: [4, 12], water: [3, 12], where: 'bank', net: true },
    { at: [4, 14], water: [3, 14], where: 'bank' },
    { at: [2, 16], water: [2, 15], where: 'bank' },
    { at: [8, 1], water: [7, 1], where: 'bank' },
  ],
  hue: [ // the lotus pond and two landings on the river
    { at: [2, 6], water: [2, 7], where: 'pond' },
    { at: [5, 8], water: [4, 8], where: 'pond', net: true },
    { at: [5, 11], water: [4, 11], where: 'pond' },
    { at: [2, 14], water: [2, 13], where: 'pond' },
    { at: [5, 16], water: [5, 17], where: 'pier', net: true },
    { at: [12, 16], water: [12, 17], where: 'pier' },
  ],
};
const FISH_PIERS = { halong: FISH_SPOTS.halong.map((f) => f.at) };
const fishTiles = (regionId) => (FISH_SPOTS[regionId] ?? []).map((f) => f.at);
const fishWaterTiles = (regionId) => (FISH_SPOTS[regionId] ?? []).map((f) => f.water);
const fishSpotAt = (regionId, phase, gx, gy) => (FISH_SPOTS[regionId] ?? []).find((f) => f.at[0] === gx && f.at[1] === gy && (!f.phases || f.phases.includes(phase))) ?? null;
const fishSpotsIn = (regionId, phase) => (FISH_SPOTS[regionId] ?? []).filter((f) => !f.phases || f.phases.includes(phase));
const fishSpotOfWater = (regionId, phase, gx, gy) => fishSpotsIn(regionId, phase).find((f) => f.water[0] === gx && f.water[1] === gy) ?? null;

const MEKONG_MAP = [
  '~~~fgggggggggggggg', // 0  garden rows
  '~~~fgggggggggggggg', // 1
  '~~~fgggggggggggggg', // 2  the lane between the gardens and the home patch
  '~====ggggggggggggg', // 3  the north fishing pier
  '~~~fgggggggggggggg', // 4
  '~~~f=ccc=ccc=cgggg', // 5  canal 1 (bridges at x 4, 8, 12)
  '~~~fggPPPPPPgggggg', // 6  plaza north row
  '~~~fggPPPPPPgggggg', // 7
  '~~~fggPPPPPPgggggg', // 8
  '~====gPPPPPPgggggg', // 9  the landing jetty
  '~~~fggPPPPPPgggggg', // 10
  '~~~fggPPPPPPgggggg', // 11
  '~====ggggggggggggg', // 12 the boat dock
  '~~~f=ccc=cgggggggg', // 13 canal 2 (bridges at x 4, 8)
  '~~~fgggggggggggggg', // 14
  '~~~fgggggggggggggg', // 15
  '~~~fgggggggggggggg', // 16
  '~~~fgggggggggggggg', // 17
];
const MEKONG_SCENERY = {
  houses: [[14, 8], [10, 15]], // owner 2026-12-22: fewer stilt houses (were 5)
  trees: [[9, 17], [11, 17], [17, 15], [7, 17]],
  boats: [[1, 10], [0, 5], [0, 15]],
  reedBeds: [[3, 0], [3, 1], [3, 2], [3, 4], [3, 6], [3, 8], [3, 10], [3, 13], [3, 14], [3, 16], [3, 17]], // flood-fringe tiles where reeds may grow (clear of the fishing banks and the piers)
  bushArea: [[16, 0], [17, 0], [16, 1], [17, 1], [17, 2], [17, 4], [16, 5], [17, 5], [17, 13], [17, 14], [16, 16], [17, 16], [17, 17], [13, 17], [15, 17]], // scenic corners away from every lane
};

const HALONG_MAP = [
  'KKK~KK~~~~~~~KKKKK', // 0
  'KK~~~~~~~~~~~~~~KK', // 1
  'K~~~========~~~~~K', // 2  the silk walk
  'K~~~~~g=gg~~~~~~~~', // 3
  '~KK~~ggggggggg=~~~', // 4  the island; the drying walk at x 14
  '~KK~gggggggggg=~~~', // 5
  'K~~~ggPPPPPPg~===~', // 6
  'K~~~ggPPPPPPg~=~~~', // 7
  'K~~~ggPPPPPPg==~~~', // 8
  '~====gPPPPPPgggg~~', // 9  the net walk; the pocket islet at x 14 and 15
  '~~=~=gPPPPPPg~gg~~', // 10
  '~~=~=gPPPPPPg~~=~~', // 11
  '~~~~=gggggggg~~==~', // 12
  'k~~~=~~~=~~~ggg~~~', // 13 the raft walk (x 4), the boat jetty (x 8), the orchard islet
  '~~~~=~~~===~ggg~~~', // 14
  '~~~~=~~~=~~~ggg~~~', // 15
  '~~~~=~~~=~~==~~~~~', // 16
  'kk~~=~~~~~~~~~~~kk', // 17
];
const HALONG_SCENERY = {
  houses: [[2, 14], [12, 1]],
  boats: [[7, 14], [1, 7], [15, 3], [13, 10]],
  buoys: [[2, 13], [2, 16], [6, 13], [6, 16]],
  trees: [[13, 17], [16, 14]],
};
const PIERS = {
  halong: HALONG_MAP.flatMap((row, y) => [...row].map((ch, x) => (ch === '=' ? [x, y] : null)).filter((t) => t && ![...TRACE_PIERS.halong, ...FISH_PIERS.halong].some(([a, b]) => a === t[0] && b === t[1]))),
};
const SAPA_MAP = [
  'FFFFFFFFFFFFFFFFFF', // 0
  'FFF2222c22222FFFFF', // 1  the upper steps
  'FF22222H222222222F', // 2
  'F111111b111111111F', // 3
  'F1111bbb11111111gg', // 4
  'F111bb00000000gggg', // 5
  'F11=0gPPPPPPgggggg', // 6  the first bridge
  'F11~0gPPPPPPgg0000', // 7
  'F11~0gPPPPPPgg0000', // 8
  'F00=0gPPPPPPgg0000', // 9  the second bridge
  'F00~0gPPPPPPgggggg', // 10
  'F00~ggPPPPPPggg000', // 11
  '0~~~ggggggggggg000', // 12 the pool
  '0~~~gggggggggggggg', // 13
  '0~~~gggggggggggggg', // 14
  '0~~~g0000gg000gggg', // 15
  '000gg0000gg000gggg', // 16
  'ggggg0000gg000gggg', // 17
];
const SAPA_SCENERY = {
  houses: [[15, 8], [9, 17]],
  trees: [[17, 13], [17, 16], [5, 17], [16, 17], [1, 17]],
  boulders: [[16, 11], [17, 10], [5, 13], [6, 16], [15, 17]],
  channels: [[[13, 1], [13, 2]], [[14, 2], [15, 2]], [[1, 3], [1, 4]], [[1, 9], [1, 10]]],
  bushArea: [[17, 7], [17, 8], [16, 9], [5, 15], [6, 14], [10, 17], [11, 16], [17, 14], [17, 15], [3, 17], [16, 15], [15, 16]],
};
const HUE_MAP = [
  'WWWWWWWWWWWWWWWWWW', // 0
  'WLLLL.eeeeee..gggg', // 1
  'WLLLL.eeeeee..gggg', // 2
  'WLLLL.............', // 3
  'WLLLL.eeeeee..gggg', // 4
  'W.................', // 5
  'W.....PPPPPP....gg', // 6
  'W~~~~.PPPPPP....gg', // 7  the lotus pond
  'W~~~~.PPPPPP....gg', // 8
  'W~~~~.PPPPPP....gg', // 9
  'W~~~~.PPPPPP....gg', // 10
  'W~~~~.PPPPPP....gg', // 11
  'W~~~~.............', // 12
  'W~~~~.ggg...ggg.gg', // 13
  'W.....ggg...ggg.gg', // 14
  'W...........ggg.gg', // 15
  '~~~~~=~~~~~~=~~~~~', // 16 the river
  '~~~~~~~~~~~~~~~~~~', // 17
];
const HUE_SCENERY = {
  houses: [[2, 2], [17, 8]],
  lanterns: [[5, 4], [13, 12]],
  trees: [[17, 6], [17, 10], [14, 1], [17, 14], [8, 13], [16, 5]],
  boats: [[1, 17], [9, 17], [15, 16]],
  bushArea: [[15, 1], [15, 2], [17, 2], [14, 4], [16, 4], [14, 6], [16, 6], [14, 9], [16, 9], [17, 9], [7, 13], [6, 14], [8, 14], [17, 15], [16, 13], [16, 14], [14, 2]],
};

const planted = (list) => list.map((t) => ({ at: t, stand: t, spot: true }));
const grown = (list) => list.map(([x, y, sx, sy]) => ({ at: [x, y], stand: [sx, sy], spot: false }));
const COMMON_TREES = {
  mekong: [...grown([[9, 17, 10, 17], [11, 17, 12, 17], [17, 15, 16, 15], [7, 17, 8, 17]]), ...planted([[15, 12], [16, 12], [15, 16], [14, 16]])],
  halong: [...grown([[13, 17, 12, 16]]), ...planted([[4, 6], [4, 7], [5, 11], [13, 9]])],
  sapa: [...grown([[17, 13, 16, 13], [5, 17, 6, 17], [1, 17, 2, 17]]), ...planted([[9, 13], [11, 13], [15, 13], [15, 15]])],
  hue: [...grown([[17, 6, 17, 7], [17, 10, 16, 10], [17, 14, 17, 13], [16, 5, 17, 5]]), ...planted([[10, 14], [9, 14], [16, 8], [15, 4]])],
};

const COMMON_REEDS = { mekong: [0, 1, 2, 4, 6, 8, 10, 13, 14, 16, 17].map((y) => ({ at: [3, y], stand: [4, y] })) };

const WORK_SPOTS = {
  mekong: { repairBund: [9, 2, 'paddy'], plantReed: [5, 16, 'reeds'] },
  halong: { cleanShore: [8, 13, 'buoy'], plantTree: [12, 6, 'herbs'] },
  sapa: { repairChannel: [3, 6, 'fence'], plantTree: [13, 5, 'herbs'] },
  hue: { tendLotus: [5, 7, 'lotusplant'], mendGarden: [15, 8, 'leaves'] },
};

const taskSpotTile = (regionId, spot) => (Object.hasOwn(TASK_SPOTS, regionId) && Object.hasOwn(TASK_SPOTS[regionId], spot) ? TASK_SPOTS[regionId][spot] : Object.hasOwn(WORK_SPOTS, regionId) && Object.hasOwn(WORK_SPOTS[regionId], spot) ? WORK_SPOTS[regionId][spot].slice(0, 2) : null);

const STATION_KINDS = ['craft', 'kitchen', 'home'];
const DAY_PARTS = 3;
const dayPartOf = (tick) => Math.floor(((tick % TICKS_PER_DAY) * DAY_PARTS) / TICKS_PER_DAY);
const ROUTINE = [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]];

function stationsOf(regionId) {
  const L = VILLAGE_LAYOUT[regionId];
  return STATION_KINDS.map((kind, i) => ({ kind, gx: L.stations[i][0], gy: L.stations[i][1], ...(kind === 'craft' ? { craft: craftOf(regionId) } : {}) }))
    .filter((s) => s.kind !== 'craft' || s.craft);
}

const reservedTiles = (regionId) => [...Object.values(WORK_SPOTS[regionId] ?? {}).map(([x, y]) => [x, y]).filter(([x, y]) => !Object.values(TASK_SPOTS[regionId] ?? {}).some(([px, py]) => px === x && py === y) && !traceSpotsOf(regionId).map((c) => c.tile).some(([px, py]) => px === x && py === y) && !(TASK_CLEAR[regionId] ?? []).some(([px, py]) => px === x && py === y)), ...(COMMON_TREES[regionId] ?? []).map((t) => t.stand).filter(([x, y]) => !(PIERS[regionId] ?? []).some(([px, py]) => px === x && py === y)), ...stationsOf(regionId).map((s) => [s.gx, s.gy]), ...VILLAGE_LAYOUT[regionId].a, ...VILLAGE_LAYOUT[regionId].b, ...Object.values(TASK_SPOTS[regionId] ?? {}), ...(TASK_CLEAR[regionId] ?? []), ...traceSpotsOf(regionId).map((c) => c.tile), ...Object.values(SITES[regionId] ?? {}), ...boothsOf(regionId).filter((b) => !b.onSite).flatMap((b) => [[b.gx, b.gy], b.front]), ...(LANDMARKS[regionId] && !(PIERS[regionId] ?? []).some(([x, y]) => x === LANDMARKS[regionId].stand[0] && y === LANDMARKS[regionId].stand[1]) ? [LANDMARKS[regionId].stand] : []), ...(Object.values(TASK_SPOTS[regionId] ?? {}).some(([x, y]) => x === WELLS[regionId][0] && y === WELLS[regionId][1]) ? [] : [WELLS[regionId]]), ...(PIERS[regionId] ?? []).filter(([x, y]) => !Object.values(TASK_SPOTS[regionId] ?? {}).some(([sx, sy]) => sx === x && sy === y))];

const RESERVED_SETS = new Map();
function isReservedTile(regionId, gx, gy) {
  if (SPOT_TILES.some(([x, y]) => x === gx && y === gy)) return true;
  if (!Object.hasOwn(VILLAGE_LAYOUT, regionId)) return false;
  if (!RESERVED_SETS.has(regionId)) RESERVED_SETS.set(regionId, new Set([...reservedTiles(regionId), ...fishTiles(regionId), ...landmarkTiles(regionId)].map(([x, y]) => `${x},${y}`)));
  return RESERVED_SETS.get(regionId).has(`${gx},${gy}`);
}

const villagerTileAt = (regionId, index, part) => VILLAGE_LAYOUT[regionId][ROUTINE[index][part] ? 'b' : 'a'][index];

function villagersAt(regionId, tick, avoid = null) {
  const part = dayPartOf(tick);
  return VILLAGERS[regionId].map((v, index) => {
    let [gx, gy] = villagerTileAt(regionId, index, part);
    if (avoid && avoid.some((t) => t[0] === gx && t[1] === gy)) [gx, gy] = VILLAGE_LAYOUT[regionId][ROUTINE[index][part] ? 'a' : 'b'][index];
    return { kind: 'villager', id: v.id, index, gx, gy };
  });
}

function sightsOf(regionId) {
  const L = LANDMARKS[regionId];
  const booths = boothsOf(regionId).map((b) => ({ kind: 'booth', id: b.id, name: boothNameKey(regionId, b.id), gx: b.gx, gy: b.gy, stand: b.front }));
  return L ? [...booths, { kind: 'landmark', id: regionId, gx: L.at[0], gy: L.at[1], stand: L.stand, box: L.box, tiles: L.tiles }] : booths;
}

function placesAt(regionId, tick, avoid = null) {
  return [...stationsOf(regionId).map((s) => ({ ...s, id: s.kind })), ...villagersAt(regionId, tick, avoid), ...sightsOf(regionId)];
}

const placeKey = (p) => (p.kind === 'villager' ? 'villager:' + p.id : p.kind === 'booth' ? 'booth:' + p.id : p.kind === 'target' ? 'target:' + p.id : p.kind === 'candidate' ? 'candidate:' + p.id : p.kind);

function cycleFocus(places, from, dir, near = [0, 0]) {
  if (!places.length) return null;
  const dist = (p) => Math.abs(p.gx - near[0]) + Math.abs(p.gy - near[1]);
  const late = (p) => (p.kind === 'booth' || p.kind === 'landmark' ? 1 : 0); // neighbours, stations and job stops keep their old turns; booths, public places and the landmark follow
  const order = places.map((p, i) => [p, i]).sort((a, b) => late(a[0]) - late(b[0]) || dist(a[0]) - dist(b[0]) || a[1] - b[1]).map((e) => e[0]);
  const i = from === null ? -1 : order.findIndex((p) => placeKey(p) === from);
  if (i < 0) return placeKey(order[dir < 0 ? order.length - 1 : 0]);
  const n = i + dir;
  return n < 0 || n >= order.length ? null : placeKey(order[n]);
}

// sim/traces.js
function traceStops(region, kind) {
  const def = Object.hasOwn(TASKS, region) && Object.hasOwn(TASKS[region], kind) ? TASKS[region][kind] : null;
  const parts = Object.hasOwn(TRACE_STEPS, region) && Object.hasOwn(TRACE_STEPS[region], kind) ? TRACE_STEPS[region][kind] : [];
  return def ? parts.map((part) => ({ part, spot: def.steps[part].spot, prop: def.steps[part].prop })) : [];
}

const candidatesOf = (region, kind) => (TRACE_SPOTS[region]?.[kind] ?? []).map((tile, i) => ({ name: traceSpotName(kind, i), tile }));

function traceTile(region, kind, at) {
  if (typeof at !== 'string') return null;
  const stop = traceStops(region, kind).find((s) => s.spot === at);
  if (stop) return taskSpotTile(region, at);
  return candidatesOf(region, kind).find((c) => c.name === at)?.tile ?? null;
}

const placesFor = (region, kind) => [...traceStops(region, kind).map((s) => ({ at: s.spot, tile: taskSpotTile(region, s.spot) })), ...candidatesOf(region, kind).map((c) => ({ at: c.name, tile: c.tile }))];

const lifeOf = (kind) => (Object.hasOwn(TRACE_LIFE, kind) ? TRACE_LIFE[kind] : 1);

const traceLife = (state, kind) => Math.min(TRACE_LIFE_MAX, lifeOf(kind) + (isOwned(state, 'VI10') ? 1 : 0) + (isOwned(state, 'VI11') ? 1 : 0));
const traceCap = (state) => MAX_TRACES_PER_REGION + (isOwned(state, 'VI11') ? TRACE_CAP_BONUS : 0);

const tracesIn = (state, region = state.player.region) => state.traces.list.filter((t) => t.region === region);

function traceAt(state, region, gx, gy) {
  for (const t of state.traces.list) {
    if (t.region !== region) continue;
    const tile = traceTile(region, t.kind, t.at);
    if (tile && tile[0] === gx && tile[1] === gy) return t;
  }
  return null;
}

function freePlaces(state, trace) {
  const taken = new Set(tracesIn(state, trace.region).map((t) => t.at));
  return placesFor(trace.region, trace.kind).filter((p) => p.tile && p.at !== trace.at && !taken.has(p.at));
}

const daysLeft = (trace, day) => Math.max(0, Math.min(2, trace.expires - day));

function makeTraces(state, kind, day) {
  const region = state.player.region;
  const stops = traceStops(region, kind);
  if (!stops.length || !Number.isInteger(day) || day < 0) return { state, made: 0, refreshed: 0 };
  const life = traceLife(state, kind);
  let list = state.traces.list;
  let next = state.ids.next, made = 0, refreshed = 0;
  for (const stop of stops) {
    const have = list.find((t) => t.region === region && t.kind === kind && t.part === stop.part);
    if (have) { list = list.map((t) => (t === have ? { ...t, created: day, expires: day + life } : t)); refreshed++; continue; }
    const taken = new Set(list.filter((t) => t.region === region).map((t) => t.at));
    const at = [stop.spot, ...placesFor(region, kind).map((p) => p.at)].find((a) => !taken.has(a));
    if (!at) continue;
    list = capTraces([...list, { id: next++, type: 'trace', kind, region, part: stop.part, at, created: day, expires: day + life, source: `job:${kind}` }], region, traceCap(state));
    made++;
  }
  if (!made && !refreshed) return { state, made, refreshed };
  return { state: { ...state, ids: { ...state.ids, next }, traces: { ...state.traces, list } }, made, refreshed };
}

function capTraces(list, region, max = MAX_TRACES_PER_REGION) {
  const mine = list.filter((t) => t.region === region);
  if (mine.length <= max) return list;
  const drop = new Set([...mine].sort((a, b) => a.created - b.created || a.id - b.id).slice(0, mine.length - max).map((t) => t.id));
  return list.filter((t) => !drop.has(t.id));
}

function expireTraces(state, day) {
  const list = state.traces.list.filter((t) => t.expires > day);
  return list.length === state.traces.list.length ? state : { ...state, traces: { ...state.traces, list } };
}

function takeDownTrace(state, id) {
  const t = state.traces.list.find((x) => x.id === id && x.region === state.player.region);
  if (!t) return { state, ok: false, reason: 'gone' };
  return { state: { ...state, traces: { ...state.traces, list: state.traces.list.filter((x) => x !== t) } }, ok: true, reason: null };
}

function moveTrace(state, id, to, day) {
  const t = state.traces.list.find((x) => x.id === id && x.region === state.player.region);
  if (!t) return { state, ok: false, reason: 'gone' };
  if (!Number.isInteger(day) || day < 0 || !freePlaces(state, t).some((p) => p.at === to)) return { state, ok: false, reason: 'noPlace' };
  const moved = { ...t, at: to, created: day, expires: day + traceLife(state, t.kind) };
  return { state: { ...state, traces: { ...state.traces, list: state.traces.list.map((x) => (x === t ? moved : x)) } }, ok: true, reason: null };
}

function traceChanges(before, after) {
  const was = new Map(before.map((t) => [t.id, t]));
  const out = [];
  for (const t of after) {
    const b = was.get(t.id);
    if (!b) out.push({ op: 'made', kind: t.kind, region: t.region, id: t.id });
    else if (b.at !== t.at) out.push({ op: 'moved', kind: t.kind, region: t.region, id: t.id });
    else if (t.expires > b.expires || t.created > b.created) out.push({ op: 'refreshed', kind: t.kind, region: t.region, id: t.id });
  }
  const now = new Set(after.map((t) => t.id));
  for (const b of before) if (!now.has(b.id)) out.push({ op: 'gone', kind: b.kind, region: b.region, id: b.id });
  return out;
}

function traceSpots(state, region = state.player.region) {
  const out = [];
  for (const t of state.traces.list) {
    if (t.region !== region) continue;
    const tile = traceTile(region, t.kind, t.at), stop = traceStops(region, t.kind).find((s) => s.part === t.part);
    if (tile && stop) out.push({ id: t.id, gx: tile[0], gy: tile[1], prop: stop.prop, state: 'done' });
  }
  return out;
}

// sim/gear.js
const CAN_FILLS = 4;
const VILLAGER_TOOLS = Object.freeze(['hoe', 'can', 'line']);
const WATER_CHARS = '~cb';
const MAPS = { mekong: MEKONG_MAP, halong: HALONG_MAP, sapa: SAPA_MAP, hue: HUE_MAP };

const fills = new Map();
function fillPoints(region) {
  if (!Object.hasOwn(MAPS, region)) return new Set();
  if (!fills.has(region)) {
    const map = MAPS[region];
    const wet = (x, y) => x >= 0 && y >= 0 && x < GRID && y < GRID && WATER_CHARS.includes(map[y][x]);
    const out = new Set([WELLS[region].join(','), ...(FISH_SPOTS[region] ?? []).map((f) => f.at.join(','))]);
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (!wet(x, y) && (wet(x + 1, y) || wet(x - 1, y) || wet(x, y + 1) || wet(x, y - 1))) out.add(`${x},${y}`);
    fills.set(region, out);
  }
  return fills.get(region);
}
const isFillPoint = (region, gx, gy) => fillPoints(region).has(`${gx},${gy}`);

const gearNo = (state, reason) => ({ state, result: { ok: false, reason } });
const gearDone = (state, extra = {}) => ({ state, result: { ok: true, reason: null, ...extra } });
const putGear = (state, patch) => ({ ...state, gear: { ...state.gear, ...patch } });
const folkRecord = (state, id) => state.folk.list.find((v) => v.id === id) ?? null;
const putVillager = (state, v) => ({ ...state, folk: { ...state.folk, list: state.folk.list.map((x) => (x.id === v.id ? v : x)) } });
const bagChange = (bag, item, n) => { const out = { ...bag, [item]: (Object.hasOwn(bag, item) ? bag[item] : 0) + n }; if (out[item] <= 0) delete out[item]; return out; };

const thingKind = (thing) => (TOOL_FAMILIES.includes(thing) ? 'tool' : STACK_IDS.includes(thing) ? 'item' : /^piece:[1-9]\d*$/.test(String(thing)) ? 'piece' : null);
const loanById = (state, id) => state.gear.loans.find((l) => l.id === id) ?? null;
const loanOfTool = (state, owner, family) => state.gear.loans.find((l) => l.kind === 'tool' && l.thing === family && l.owner === owner) ?? null;

function canOwnerHeld(state, holder) {
  const own = holder === 'player' ? ownedTools(state).some((t) => t.id === 'can') && !state.gear.can.drop : !!folkRecord(state, holder);
  if (own && !loanOfTool(state, holder, 'can')) return holder;
  return state.gear.loans.find((l) => l.kind === 'tool' && l.thing === 'can' && l.holder === holder)?.owner ?? null;
}
function canFill(state, holder) {
  const owner = canOwnerHeld(state, holder);
  return owner === null ? 0 : owner === 'player' ? state.gear.can.fill : folkRecord(state, owner).can.fill;
}
function setFill(state, holder, fill) {
  const owner = canOwnerHeld(state, holder);
  if (owner === null) return state;
  return owner === 'player' ? putGear(state, { can: { ...state.gear.can, fill } }) : putVillager(state, { ...folkRecord(state, owner), can: { fill } });
}
const pourCan = (state, holder) => setFill(state, holder, Math.max(0, canFill(state, holder) - 1));
const filledCan = (state, holder) => setFill(state, holder, CAN_FILLS);

function fillCheck(state, region, gx, gy) {
  if (!isFillPoint(region, gx, gy)) return 'noWater';
  if (canOwnerHeld(state, 'player') === null) return 'noTool';
  return canFill(state, 'player') >= CAN_FILLS ? 'canFull' : null;
}
const canStandsAt = (state, region, gx, gy) => { const d = state.gear.can.drop; return !!d && d.region === region && d.x === gx && d.y === gy; };
function dropCheck(state, region, gx, gy) {
  if (!Object.hasOwn(MAPS, region) || !Number.isInteger(gx) || !Number.isInteger(gy) || gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) return 'notThere';
  return canOwnerHeld(state, 'player') === 'player' ? null : 'noTool';
}

function canLend(state, who, thing, qty = 1) {
  const kind = thingKind(thing);
  const v = who === 'player' ? null : folkRecord(state, who);
  if (!kind || (who !== 'player' && !v) || !Number.isInteger(qty) || qty < 1 || qty > 9999) return false;
  if (kind === 'tool') {
    if (qty !== 1 || loanOfTool(state, who, thing)) return false;
    if (who !== 'player') return VILLAGER_TOOLS.includes(thing);
    return ownedTools(state).some((t) => t.id === thing) && !(thing === 'can' && state.gear.can.drop);
  }
  if (kind === 'item') return who === 'player' ? countOf(state, thing) >= qty : (v.bag[thing] ?? 0) >= qty;
  if (who !== 'player' || qty !== 1) return false;
  const p = state.pieces.list.find((x) => `piece:${x.id}` === thing);
  return !!p && p.loc === 'container' && isHere(state, containerById(state, p.at)); // only a piece within reach
}

function lend(state, owner, holder, thing, qty = 1) {
  const known = (who) => who === 'player' || (VILLAGER_IDS.includes(who) && !!folkRecord(state, who));
  if (owner === holder || !known(owner) || !known(holder) || !canLend(state, owner, thing, qty)) return gearNo(state, 'cannotLend');
  const kind = thingKind(thing);
  if (kind === 'tool' && state.gear.loans.some((l) => l.kind === 'tool' && l.thing === thing && l.holder === holder)) return gearNo(state, 'hasOne');
  if (kind === 'piece' && holder === 'player') return gearNo(state, 'cannotLend');
  let s = state;
  const loan = { id: state.gear.next, kind, thing, qty, owner, holder };
  if (kind === 'item') {
    if (owner === 'player') { s = addItem(s, thing, -qty); if (s === state) return gearNo(state, 'cannotLend'); }
    else { const v = folkRecord(s, owner); s = putVillager(s, { ...v, bag: bagChange(v.bag, thing, -qty) }); }
  } else if (kind === 'piece') {
    const piece = s.pieces.list.find((x) => `piece:${x.id}` === thing);
    s = { ...s, pieces: { ...s.pieces, list: s.pieces.list.filter((x) => x !== piece) } };
    loan.piece = { ...piece, at: null, loc: 'lent', shown: 0 };
  }
  return gearDone(putGear(s, { loans: [...s.gear.loans, loan], next: s.gear.next + 1 }), { id: loan.id, loan });
}

function endLoan(state, id, by = 'player') {
  const l = loanById(state, id);
  if (!l || (by !== l.owner && by !== l.holder)) return gearNo(state, 'gone');
  let s = putGear(state, { loans: state.gear.loans.filter((x) => x.id !== id) });
  let placed = null;
  const region = villageOf(l.owner === 'player' ? l.holder : l.owner) ?? s.player.region;
  const away = l.owner === 'player' && l.kind !== 'tool' && region !== s.player.region;
  if (l.kind === 'item') {
    if (l.owner === 'player') { const r = addWithOverflow(s, l.thing, l.qty, region); if (!r.ok) return gearNo(state, 'gone'); s = r.state; placed = r.reason ?? null; }
    else { const v = folkRecord(s, l.owner); s = putVillager(s, { ...v, bag: bagChange(v.bag, l.thing, l.qty) }); }
  } else if (l.kind === 'piece') { // the bag, else the home chest, else the basket by the door (which always takes it)
    const room = [away ? null : containerById(s, BAG_ID), chestOf(s, region), doorstepOf(s, region)].find((c) => c && slotsFree(s, c) > 0) ?? doorstepOf(s, region);
    s = { ...s, pieces: { ...s.pieces, list: [...s.pieces.list, { ...l.piece, at: room.id, loc: 'container' }].sort((a, b) => a.id - b.id) } };
    placed = room.id === BAG_ID ? null : room.kind === 'doorstep' ? 'toDoorstep' : 'toChest';
  }
  return gearDone(s, { loan: l, placed, ...(away ? { region } : {}) });
}
function endAllLoans(state) {
  let s = state;
  for (const l of state.gear.loans) s = endLoan(s, l.id, l.owner).state;
  return s;
}

function hasInHand(state, holder, family) {
  if (holder === 'player') return family === 'can' ? canOwnerHeld(state, holder) !== null : heldTier(state, family) > 0;
  if (family === 'can') return canOwnerHeld(state, holder) !== null;
  return (VILLAGER_TOOLS.includes(family) && !loanOfTool(state, holder, family)) || state.gear.loans.some((l) => l.kind === 'tool' && l.thing === family && l.holder === holder);
}

function gearAction(state, a) {
  const region = state.player.region;
  switch (a.type) {
    case 'fill': { const why = fillCheck(state, region, a.gx, a.gy); return why ? gearNo(state, why) : gearDone(filledCan(state, 'player')); }
    case 'canDrop': { const why = dropCheck(state, region, a.gx, a.gy); return why ? gearNo(state, why) : gearDone(putGear(state, { can: { ...state.gear.can, drop: { region, x: a.gx, y: a.gy } } })); }
    case 'canPick': return canStandsAt(state, region, a.gx, a.gy) ? gearDone(putGear(state, { can: { ...state.gear.can, drop: null } })) : gearNo(state, 'notThere');
    case 'canRecall': return state.gear.can.drop ? gearDone(putGear(state, { can: { ...state.gear.can, drop: null } })) : gearNo(state, 'notThere'); // the owner can always have it back
    case 'lend': return lend(state, a.from ?? 'player', a.to, a.thing, a.qty ?? 1);
    case 'loanEnd': return endLoan(state, a.id, a.villager ?? 'player');
    default: return state.gear.loans.length ? gearDone(endAllLoans(state)) : gearNo(state, 'gone'); // 'loansReturn'
  }
}
const GEAR_ACTIONS = Object.freeze(['fill', 'canDrop', 'canPick', 'canRecall', 'lend', 'loanEnd', 'loansReturn']);
const villageOf = (id) => Object.keys(VILLAGERS).find((r) => VILLAGERS[r].some((v) => v.id === id)) ?? null;

// sim/land.js
const LAND_MAPS = Object.freeze({
  mekong: Object.freeze({ // 18x18 (amendment 60): the gardens, the home patch and the paddy fill the upper right of the map beside the canal; the orchard is a block in the south east
    patches: Object.freeze({
      home: Object.freeze({ node: 'LA1', tiles: Object.freeze([[9, 3], [9, 4], [8, 4], [8, 3], [7, 3], [7, 4], [6, 3], [6, 4]]) }),
      paddy: Object.freeze({ node: 'LA2', tiles: Object.freeze([[10, 3], [11, 3], [10, 4], [11, 4], [12, 3], [12, 4], [13, 3], [13, 4], [14, 3]]) }),
      garden: Object.freeze({ node: 'LA3', tiles: Object.freeze([[8, 0], [7, 0], [6, 0], [9, 0], [10, 0], [11, 0], [6, 1], [7, 1], [8, 1], [9, 1], [10, 1], [11, 1]]) }),
    }),
    speckle: Object.freeze([[6, 0], [11, 0], [11, 1]]),
    orchard: Object.freeze([[12, 13], [13, 13], [14, 13], [12, 14], [13, 14], [14, 14], [12, 15], [13, 15], [14, 15]]),
    weeds: Object.freeze([[5, 1], [16, 3], [16, 5], [13, 6], [13, 12], [11, 13], [10, 13], [9, 16]]),
    twigs: Object.freeze([[5, 2], [17, 3], [14, 6], [11, 14]]),
    shaded: Object.freeze([[13, 8], [15, 8], [13, 10], [15, 10]]),
    zones: Object.freeze([Object.freeze({ cls: 'waterlogged', x0: 0, y0: 0, x1: 4, y1: 17 }), Object.freeze({ cls: 'waterlogged', x0: 5, y0: 5, x1: 13, y1: 5 }), Object.freeze({ cls: 'waterlogged', x0: 5, y0: 13, x1: 9, y1: 13 })]),
    flood: null,
    base: 'barren',
  }),
  halong: Object.freeze({
    patches: Object.freeze({
      home: Object.freeze({ node: 'LA1', tiles: Object.freeze([[8, 4], [9, 4], [10, 4], [11, 4], [8, 5], [9, 5], [10, 5], [11, 5]]) }),
      pocket: Object.freeze({ node: 'LA2', tiles: Object.freeze([[14, 9], [15, 9], [14, 10], [15, 10]]) }),
      raft: Object.freeze({ node: 'WA6', ground: 'raft', tiles: Object.freeze([[3, 13], [5, 13], [3, 14], [5, 14], [3, 15], [5, 15], [3, 16], [5, 16]]) }),
    }),
    speckle: Object.freeze([]),
    orchard: Object.freeze([[12, 13], [13, 13], [14, 13], [12, 14], [13, 14], [14, 14], [12, 15], [13, 15], [14, 15]]),
    weeds: Object.freeze([[5, 4], [6, 4], [12, 4], [12, 5], [5, 12], [9, 12], [6, 5], [8, 12]]),
    twigs: Object.freeze([[11, 12], [7, 5], [5, 6], [12, 12]]),
    shaded: Object.freeze([]),
    zones: Object.freeze([Object.freeze({ cls: 'salty', x0: 5, y0: 4, x1: 12, y1: 12 })]),
    sand: Object.freeze([[5, 7], [5, 8]]),
    flood: null,
    base: 'barren',
  }),
  sapa: Object.freeze({
    patches: Object.freeze({
      home: Object.freeze({ node: 'LA1', tiles: Object.freeze([[8, 4], [9, 4], [10, 4], [11, 4], [8, 5], [9, 5], [10, 5]]) }),
      second: Object.freeze({ node: 'LA2', tiles: Object.freeze([[2, 3], [3, 3], [4, 3], [2, 4], [3, 4], [4, 4]]) }),
      raised: Object.freeze({ node: 'LA3', tiles: Object.freeze([[9, 3], [10, 3], [11, 3], [12, 3], [13, 3], [14, 3]]) }),
      upper: Object.freeze({ node: 'LA13', tiles: Object.freeze([[9, 1], [10, 1], [11, 1], [9, 2], [10, 2], [11, 2], [12, 2]]) }),
    }),
    speckle: Object.freeze([]),
    orchard: Object.freeze([[12, 13], [13, 13], [14, 13], [12, 14], [13, 14], [14, 14], [12, 15], [13, 15], [14, 15]]),
    weeds: Object.freeze([[15, 11], [14, 11], [13, 16], [11, 14], [8, 14], [7, 13], [10, 12], [15, 12]]),
    twigs: Object.freeze([[13, 8], [14, 9], [16, 6], [11, 17]]),
    shaded: Object.freeze([]),
    zones: Object.freeze([Object.freeze({ cls: 'shaded', s0: 0, s1: 5 })]),
    flood: null,
    base: 'barren',
  }),
  hue: Object.freeze({
    patches: Object.freeze({
      home: Object.freeze({ node: 'LA1', tiles: Object.freeze([[6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [11, 4]]) }),
      second: Object.freeze({ node: 'LA2', tiles: Object.freeze([[6, 2], [7, 2], [8, 2], [9, 2], [10, 2], [11, 2]]) }),
      third: Object.freeze({ node: 'LA3', tiles: Object.freeze([[6, 1], [7, 1], [8, 1], [9, 1], [10, 1], [11, 1]]) }),
      pots: Object.freeze({ node: 'LA1', ground: 'pot', tiles: Object.freeze([[4, 7], [1, 7], [4, 12], [1, 13], [3, 13]]) }),
    }),
    speckle: Object.freeze([]),
    orchard: Object.freeze([[12, 13], [13, 13], [14, 13], [12, 14], [13, 14], [14, 14], [12, 15], [13, 15], [14, 15]]),
    weeds: Object.freeze([[9, 15], [10, 15], [6, 15], [3, 15], [16, 12], [7, 15], [11, 15], [16, 15]]),
    twigs: Object.freeze([[12, 5], [15, 5], [2, 5], [1, 15]]),
    shaded: Object.freeze([[1, 1], [2, 1], [1, 2], [3, 2], [2, 3]]),
    zones: Object.freeze([]),
    flood: null,
    base: 'barren',
  }),
});

const tkey = (x, y) => `${x},${y}`;
const onGrid = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < GRID && y < GRID;
const SETS = new Map();
function setsOf(region) {
  if (!SETS.has(region)) {
    const m = LAND_MAPS[region];
    SETS.set(region, {
      patchOf: new Map(Object.entries(m.patches).flatMap(([id, p]) => p.tiles.map(([x, y]) => [tkey(x, y), id]))),
      groundOf: new Map(Object.values(m.patches).filter((p) => p.ground).flatMap((p) => p.tiles.map(([x, y]) => [tkey(x, y), p.ground]))),
      speckle: new Set(m.speckle.map(([x, y]) => tkey(x, y))),
      orchard: new Map(m.orchard.map(([x, y], i) => [tkey(x, y), i])),
      weeds: new Set(m.weeds.map(([x, y]) => tkey(x, y))),
      twigs: new Set(m.twigs.map(([x, y]) => tkey(x, y))),
      shaded: new Set(m.shaded.map(([x, y]) => tkey(x, y))),
    });
  }
  return SETS.get(region);
}
const inFlood = (m, x, y) => !!m.flood && (x - m.flood.cx) ** 2 * 100 * m.flood.ry10 ** 2 + (y - m.flood.cy) ** 2 * 100 * m.flood.rx10 ** 2 <= m.flood.rx10 ** 2 * m.flood.ry10 ** 2;

function landClass(seed, regionId, gx, gy) {
  if (!REGION_LIST.includes(regionId) || !onGrid(gx, gy)) return 'none';
  if (isReservedTile(regionId, gx, gy)) return 'reserved';
  const m = LAND_MAPS[regionId];
  const S = setsOf(regionId);
  const k = tkey(gx, gy);
  if (S.orchard.has(k)) return 'fertile';
  if (S.patchOf.has(k)) return S.speckle.has(k) && intBelow(stream(seed | 0, regionId, gy * 64 + gx, 'land'), 3) === 2 ? 'barren' : 'fertile';
  if (S.shaded.has(k)) return 'shaded';
  if (inFlood(m, gx, gy)) return 'waterlogged';
  for (const z of m.zones) if (z.s0 !== undefined ? gx + gy >= z.s0 && gx + gy <= z.s1 : gx >= z.x0 && gx <= z.x1 && gy >= z.y0 && gy <= z.y1) return z.cls;
  return m.base;
}

const GROUND_CLASSES = LAND_CLASSES;
const patchOf = (region, gx, gy) => (Object.hasOwn(LAND_MAPS, region) ? setsOf(region).patchOf.get(tkey(gx, gy)) ?? null : null);
const patchNode = (region, patch) => LAND_MAPS[region]?.patches[patch]?.node ?? null;
const orchardSlotOf = (region, gx, gy) => (Object.hasOwn(LAND_MAPS, region) ? setsOf(region).orchard.get(tkey(gx, gy)) ?? -1 : -1);
const groundOf = (region, gx, gy) => (Object.hasOwn(LAND_MAPS, region) ? setsOf(region).groundOf.get(tkey(gx, gy)) ?? 'soil' : 'soil');
const sandTiles = (regionId) => LAND_MAPS[regionId]?.sand ?? [];
const laidTiles = (regionId) => Object.values(LAND_MAPS[regionId]?.patches ?? {}).filter((p) => p.ground === 'raft' || p.ground === 'pot').flatMap((p) => p.tiles.map(([x, y]) => ({ x, y, ground: p.ground })));
const isWeedTile = (region, gx, gy) => Object.hasOwn(LAND_MAPS, region) && setsOf(region).weeds.has(tkey(gx, gy));
const isTwigTile = (region, gx, gy) => Object.hasOwn(LAND_MAPS, region) && setsOf(region).twigs.has(tkey(gx, gy));
const retiredSpots = (region) => (Object.hasOwn(LAND_MAPS, region) && LAND_MAPS[region].weeds.length ? [0, 1, 2] : []);
const landTiles = (regionId) => {
  const m = LAND_MAPS[regionId];
  return m ? [...Object.values(m.patches).flatMap((p) => p.tiles), ...m.orchard, ...m.weeds, ...m.twigs] : [];
};
const cropTiles = (regionId) => Object.entries(LAND_MAPS[regionId]?.patches ?? {}).flatMap(([patch, p]) => p.tiles.map(([x, y]) => ({ x, y, patch })));

const tileRec = (state, region, x, y) => state.land.tiles.find((t) => t.region === region && t.x === x && t.y === y) ?? null;
const plotAt = (state, region, x, y) => state.land.plots.find((p) => p.region === region && p.x === x && p.y === y) ?? null;
const startSoil = (region, x, y) => { const g = groundOf(region, x, y); return g === 'raft' ? 'worked' : g === 'pot' ? 'cleared' : 'wild'; };
const soilOf = (state, region, x, y) => tileRec(state, region, x, y)?.soil ?? startSoil(region, x, y);
function tileOrNew(state, region, x, y) {
  const have = tileRec(state, region, x, y);
  if (have) return { state, rec: have };
  const { state: a, id } = allocId(state);
  return { state: a, rec: { id, type: 'tile', region, x, y, soil: startSoil(region, x, y), h: 0 } };
}
const regionDay = (state, region) => state.regions[region].localDay;

const phaseNow = (state) => dateOf(state).phase;
const cropsInSeason = (state, region = state.player.region) => (REGION_CROPS[region] ?? []).filter((c) => CROPS[c].phases.includes(phaseNow(state)));
const DITCH_PLOTS = Object.freeze({ mekong: Object.freeze([[10, 3], [11, 3], [10, 4], [11, 4], [12, 3], [12, 4], [13, 3], [13, 4], [14, 3]]), sapa: Object.freeze([[2, 3], [3, 3], [4, 3], [2, 4], [3, 4], [4, 4]]) });
const ditchServes = (state, region, x, y) => isOwned(state, 'LA6') && !!DITCH_PLOTS[region] && DITCH_PLOTS[region].some(([dx, dy]) => dx === x && dy === y);
const COMPOST_FOR_RICH = 5;
function calendarGoal(def, planted) {
  const goal = Math.floor(planted / DAYS_PER_YEAR) * DAYS_PER_YEAR + def.calendar.ripePhase * DAYS_PER_PHASE;
  return goal > planted ? goal : goal + DAYS_PER_YEAR;
}
function calendarCropOutlook(state, x, y) {
  const region = state.player.region;
  const crop = (REGION_CROPS[region] ?? []).find((c) => CROPS[c].calendar);
  if (!crop) return null;
  const def = CROPS[crop], now = dayIndex(state), plot = plotAt(state, region, x, y);
  const at = (goal) => ({ day: dateOfDay(goal).dayOfYear, nextYear: dateOfDay(goal).year > dateOfDay(now).year });
  if (plot) {
    if (plot.crop !== crop) return null;
    return { kind: cropState(state, plot).ripe ? 'ripe' : 'growing', ...at(calendarGoal(def, plot.planted)) };
  }
  if (farmCheck(state, region, x, y)) return null;
  let from = now;
  while (!def.phases.includes(dateOfDay(from).phase)) from++;
  const then = from === now ? 'open' : 'later';
  const out = { ...at(calendarGoal(def, from)), from: dateOfDay(from).dayOfYear };
  return soilOf(state, region, x, y) === 'fallow' ? { kind: 'resting', then, ...out } : { kind: then, ...out };
}
function cropState(state, plot) {
  const def = CROPS[plot.crop];
  if (def.calendar) { // a calendar crop (Sa Pa terrace rice): `planted` is the global day; ripe from the first day of the ripe phase, and it stays ripe
    const now = dayIndex(state);
    const goal = calendarGoal(def, plot.planted);
    const age = Math.max(0, now - plot.planted);
    const ripe = now >= goal;
    return { age, stage: ripe ? 3 : Math.min(2, Math.floor((age * 3) / (goal - plot.planted))), ripe, daysLeft: Math.max(0, goal - now) };
  }
  const age = Math.max(0, regionDay(state, plot.region) - plot.planted) + (plot.wet || ditchServes(state, plot.region, plot.x, plot.y) ? Math.ceil(def.grow / 3) : 0);
  const ripe = age >= def.grow;
  return { age, stage: ripe ? 3 : Math.min(2, Math.floor((age * 3) / def.grow)), ripe, daysLeft: Math.max(0, def.grow - age) };
}

const refuse = (state, reason, extra = {}) => ({ state, ok: false, reason, ...extra });
const withTiles = (state, tiles) => ({ ...state, land: { ...state.land, tiles } });
const withPlots = (state, plots) => ({ ...state, land: { ...state.land, plots } });
const setTile = (state, rec) => withTiles(state, state.land.tiles.some((t) => t.id === rec.id) ? state.land.tiles.map((t) => (t.id === rec.id ? rec : t)) : [...state.land.tiles, rec]);

function farmCheck(state, region, x, y) {
  if (!onGrid(x, y) || !REGION_LIST.includes(region)) return 'notThere';
  const c = landClass(state.world.seed, region, x, y);
  if (c === 'reserved') return 'reserved';
  if (c !== 'fertile') return 'unworkable';
  if (orchardSlotOf(region, x, y) >= 0) return 'orchard';
  const patch = patchOf(region, x, y);
  return patch && isOwned(state, patchNode(region, patch)) ? null : 'patchLocked';
}

function lineTiles(state, x, y, { line = false, dir = 0 } = {}) {
  const out = [[x, y]];
  if (line && hasTool(state, 'hoe', 2) && Number.isInteger(dir) && dir >= 0 && dir < 4) {
    const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][dir];
    for (let k = 1; k <= 2; k++) out.push([x + dx * k, y + dy * k]);
  }
  return out;
}

function clearCheck(state, region, x, y) {
  const why = farmCheck(state, region, x, y);
  if (why && why !== 'orchard') return why;
  return soilOf(state, region, x, y) === 'wild' ? null : 'cleared';
}

function clearTiles(state, x, y, opts = {}) {
  const region = state.player.region;
  let s = state;
  let n = 0;
  let first = null;
  for (const [tx, ty] of lineTiles(state, x, y, opts)) {
    const why = clearCheck(s, region, tx, ty);
    if (why) { if (first === null) first = why; if (!n) return refuse(state, why); break; }
    const { state: a, id } = allocId(s);
    s = setTile(a, { id, type: 'tile', region, x: tx, y: ty, soil: 'cleared', h: 0 });
    n++;
  }
  return n ? { state: s, ok: true, reason: null, n } : refuse(state, first ?? 'generic');
}

function workCheck(state, region, x, y) {
  const why = farmCheck(state, region, x, y);
  if (why) return why;
  const soil = soilOf(state, region, x, y);
  if (soil === 'wild') return 'wild';
  if (soil === 'worked') return 'worked';
  if (soil === 'planted') return 'planted';
  return groundOf(region, x, y) === 'pot' || hasTool(state, 'hoe', 1) ? null : 'noTool'; // a lotus pot is filled by hand: the fill-the-pot step replaces the hoe
}

function workTiles(state, x, y, opts = {}) {
  const region = state.player.region;
  let s = state;
  let n = 0;
  let first = null;
  for (const [tx, ty] of lineTiles(state, x, y, opts)) {
    const why = workCheck(s, region, tx, ty);
    if (why) { if (first === null) first = why; if (!n) return refuse(state, why); break; }
    const t = tileOrNew(s, region, tx, ty);
    s = setTile(t.state, { ...t.rec, soil: 'worked', h: 0 });
    n++;
  }
  return n ? { state: s, ok: true, reason: null, n, pot: groundOf(region, x, y) === 'pot' } : refuse(state, first ?? 'generic');
}

const plantableSeeds = (state, region = state.player.region, ground = null) => cropsInSeason(state, region).filter((c) => ground === null || CROPS[c].ground === ground)
  .map((crop) => ({ crop, seed: CROPS[crop].seed, have: carriedOf(state, CROPS[crop].seed) })).filter((c) => c.have > 0);

function plantCheck(state, region, x, y, crop = null) {
  const why = farmCheck(state, region, x, y);
  if (why) return why;
  const soil = soilOf(state, region, x, y);
  if (soil !== 'worked') return soil;
  const ground = groundOf(region, x, y);
  if (crop !== null) {
    if (typeof crop !== 'string' || !Object.hasOwn(CROPS, crop) || !(REGION_CROPS[region] ?? []).includes(crop) || CROPS[crop].ground !== ground) return 'noSeed';
    if (!CROPS[crop].phases.includes(phaseNow(state))) return 'outOfSeason';
    return carriedOf(state, CROPS[crop].seed) > 0 ? null : 'noSeed';
  }
  if (plantableSeeds(state, region, ground).length) return null;
  return (REGION_CROPS[region] ?? []).some((c) => CROPS[c].ground === ground && carriedOf(state, CROPS[c].seed) > 0) ? 'outOfSeason' : 'noSeed';
}

function plantTile(state, x, y, crop = null) {
  const region = state.player.region;
  const pick = crop ?? plantableSeeds(state, region, groundOf(region, x, y))[0]?.crop ?? null;
  const why = plantCheck(state, region, x, y, pick);
  if (why || pick === null) return refuse(state, why ?? 'noSeed');
  const used = addItem(state, CROPS[pick].seed, -1);
  if (used === state) return refuse(state, 'noSeed');
  const a = allocId(used);
  const t = tileOrNew(a.state, region, x, y);
  const planted = CROPS[pick].calendar ? dayIndex(state) : regionDay(state, region); // a calendar crop is keyed by the global day (the calendar is global)
  const rich = isOwned(state, 'LA9') && counterOf(t.state, 'compost') >= COMPOST_FOR_RICH; // five heaps of compost make this plot rich: one more of its crop, once (the compost heap, LA9)
  const base = rich ? spendCounter(t.state, 'compost', COMPOST_FOR_RICH) : t.state;
  const extra = (rich ? 1 : 0) + (ricefishBonus(state, pick, region) ? 1 : 0); // the heap gives one more once, the rice-fish-duck plot (WA14) one more on every rice plot planted after it
  const s = setTile(withPlots(base, [...base.land.plots, { id: a.id, type: 'crop', region, x, y, crop: pick, planted, wet: 0, left: extra ? CROPS[pick].yield + extra : 0 }]), { ...t.rec, soil: 'planted' });
  return { state: s, ok: true, reason: null, crop: pick, rich };
}

const ricefishBonus = (state, crop, region) => crop === 'rice' && region === 'mekong' && isOwned(state, 'WA14');

function waterCheck(state, region, x, y) {
  const plot = plotAt(state, region, x, y);
  if (!plot) return 'noCrop';
  if (CROPS[plot.crop].rain) return 'rain'; // terrace rice drinks from the rain and the steps: water does nothing for it
  if (ditchServes(state, region, x, y)) return 'ditchWet'; // the irrigation ditch (LA6) waters this plot at dawn
  if (!hasTool(state, 'can', 1)) return 'noTool';
  if (plot.wet) return 'alreadyWet';
  if (cropState(state, plot).ripe) return 'ripe';
  return canFill(state, 'player') > 0 ? null : 'emptyCan';
}
const pourReach = (state) => (isOwned(state, 'LA5') ? 4 : 2);
function waterTile(state, x, y) {
  const region = state.player.region;
  const why = waterCheck(state, region, x, y);
  if (why) return refuse(state, why);
  const ids = new Set([plotAt(state, region, x, y).id]);
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    if (ids.size >= pourReach(state)) break;
    const q = plotAt(state, region, x + dx, y + dy);
    if (q && waterCheck(state, region, x + dx, y + dy) === null) ids.add(q.id);
  }
  return { state: pourCan(withPlots(state, state.land.plots.map((p) => (ids.has(p.id) ? { ...p, wet: 1 } : p))), 'player'), ok: true, reason: null, n: ids.size };
}

function ripeAt(state, region, x, y) {
  const p = plotAt(state, region, x, y);
  return !!p && cropState(state, p).ripe;
}
function harvestCheck(state, region, x, y) {
  const p = plotAt(state, region, x, y);
  if (!p) return 'noCrop';
  return cropState(state, p).ripe ? null : 'notRipe';
}

function harvestPlot(state, plot) {
  const def = CROPS[plot.crop];
  const want = plot.left > 0 ? plot.left : def.yield;
  const seed = pickUp(state, def.seed, 1);
  const both = seed.taken === 1 ? pickUp(seed.state, def.item, want) : null;
  let s;
  if (both && both.taken === want) s = both.state;
  else {
    const take = pickUp(state, def.item, want).taken;
    const got = take === want && want > 1 ? pickUp(state, def.item, want - 1) : take === want ? { state, taken: 0 } : pickUp(state, def.item, want); // the last one waits for its seed's room
    const taken = got.taken;
    if (taken === 0) return { state, taken: 0, done: false };
    return { state: withPlots(got.state, got.state.land.plots.map((p) => (p.id === plot.id ? { ...p, left: want - taken } : p))), taken, done: false };
  }
  const t = tileRec(s, plot.region, plot.x, plot.y);
  const h = (t.h ?? 0) + 1;
  const rest = def.rests || (h >= FALLOW_AFTER && groundOf(plot.region, plot.x, plot.y) !== 'raft'); // a raft bed never rests; a terrace that gave its rice does
  s = setTile(withPlots(s, s.land.plots.filter((p) => p.id !== plot.id)), { ...t, soil: rest ? 'fallow' : 'worked', h: rest || groundOf(plot.region, plot.x, plot.y) === 'raft' ? 0 : h }); // a raft bed never rests, so it never counts its harvests either (found by the phase 7 bots: the count passed the save's limit of 9 after ten harvests and the save failed its own check)
  return { state: s, taken: want, done: true };
}

function harvestTiles(state, x, y) {
  const region = state.player.region;
  const why = harvestCheck(state, region, x, y);
  if (why) return refuse(state, why);
  const targets = [plotAt(state, region, x, y)];
  if (hasTool(state, 'scythe', 1)) {
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const p = plotAt(state, region, x + dx, y + dy);
      if (p && cropState(state, p).ripe && targets.length < 3) targets.push(p);
    }
  }
  let s = state;
  const taken = {};
  let harvested = 0;
  let full = false;
  for (const p of targets) {
    const cur = s.land.plots.find((q) => q.id === p.id);
    const r = harvestPlot(s, cur);
    if (r.taken === 0) { full = true; break; }
    s = r.state;
    const item = CROPS[p.crop].item;
    taken[item] = (taken[item] ?? 0) + r.taken;
    if (r.done) harvested++; else { full = true; break; }
  }
  if (s === state) return refuse(state, 'bagFull');
  return { state: s, ok: true, reason: full ? 'bagFull' : null, harvested, taken, full };
}

function grantStarterSeeds(state) {
  const region = state.player.region;
  if (state.land.starters?.includes(region)) return state;
  let s = { ...state, land: { ...state.land, starters: [...(state.land.starters ?? []), region] } };
  const grounds = GROUND_KINDS.filter((g) => g === 'soil' || Object.values(LAND_MAPS[region].patches).some((p) => p.ground === g));
  for (const g of grounds) {
    const crop = cropsInSeason(state, region).find((c) => CROPS[c].ground === g);
    if (!crop) continue;
    const r = addWithOverflow(s, CROPS[crop].seed, STARTER_SEEDS);
    if (r.ok) s = r.state;
  }
  return s;
}

const FARM_OPS = Object.freeze(['clear', 'work', 'plant', 'water', 'harvest', 'pullWeed', 'plantSapling', 'waterTree', 'pickFruit', 'prune', 'coppice', 'gather', 'branch']);

// sim/commons.js
const COMMON_YIELD = 2;
const REED_YIELD = 2;

const seasonNo = (state) => Math.floor(dayIndex(state) / DAYS_PER_PHASE) + 1;
const commonSpots = (region) => COMMON_TREES[region] ?? [];
const commonAt = (region, sx, sy) => commonSpots(region).find((s) => s.stand[0] === sx && s.stand[1] === sy) ?? null;
const reedSpots = (region) => COMMON_REEDS[region] ?? [];
const commonByTree = (region, x, y) => [...commonSpots(region), ...reedSpots(region)].find((s) => s.at[0] === x && s.at[1] === y) ?? null;

function reedClumps(seed, phase, count) {
  const beds = COMMON_REEDS.mekong.map((s) => s.at), pool = [...beds, ...beds], rng = stream(seed, 'mekong', phase, 'world'), out = new Set();
  for (let i = 0, k = Math.min(count, pool.length); i < k; i++) out.add(pool.splice(intBelow(rng, pool.length), 1)[0].join());
  return out;
}
const reedsDrawn = (state, region) => (region === 'mekong' ? reedClumps(state.world.seed, Math.floor(dayIndex(state) / DAYS_PER_PHASE) % 4, featureCount(state.regions.mekong, 'mekong', 'reed')) : new Set());
const reedCutSpot = (state, region, spot) => { const rec = recOf(state, region, spot); return !!rec && rec.picked === seasonNo(state) && rec.left === 0; };
function reedsStanding(state, region = state.player.region) {
  const drawn = reedsDrawn(state, region);
  return reedSpots(region).filter((s) => drawn.has(s.at.join()) && !reedCutSpot(state, region, s));
}
const reedsCut = (state, region = state.player.region) => reedSpots(region).filter((s) => reedCutSpot(state, region, s)).map((s) => s.at.join());
const reedAt = (state, region, sx, sy) => reedsStanding(state, region).find((s) => s.stand[0] === sx && s.stand[1] === sy) ?? null;

const commonUseAt = (state, region, x, y) => commonSpots(region).find((s) => s.at[0] === x && s.at[1] === y) ?? reedsStanding(state, region).find((s) => s.at[0] === x && s.at[1] === y) ?? null;

function commonCutReeds(state, region, sx, sy) {
  const spot = reedAt(state, region, sx, sy);
  if (!spot) return { state, ok: false, reason: 'noTree', taken: 0 };
  const want = recOf(state, region, spot)?.left || REED_YIELD, got = pickUp(state, 'reed', want);
  if (got.taken === 0) return { state, ok: false, reason: 'bagFull', taken: 0 };
  return { state: commonPicked(got.state, region, spot, want - got.taken), ok: true, reason: got.taken === want ? null : 'bagFull', taken: got.taken };
}

const recOf = (state, region, spot) => state.land.common.find((r) => r.region === region && r.x === spot.at[0] && r.y === spot.at[1]) ?? null;
const putRec = (state, region, spot, patch) => {
  const was = recOf(state, region, spot) ?? { region, x: spot.at[0], y: spot.at[1], planted: -1, wet: 0, picked: 0, pruned: 0, left: 0 };
  return { ...state, land: { ...state.land, common: [...state.land.common.filter((r) => r.region !== region || r.x !== was.x || r.y !== was.y), { ...was, ...patch }] } };
};

function commonState(state, region, spot) {
  const rec = recOf(state, region, spot);
  if (spot.spot && !rec) return { exists: false, stage: null, fruit: 0, pruned: false };
  let stage = 'mature';
  if (spot.spot && rec) {
    const age = Math.max(0, state.regions[region].localDay - rec.planted) + (rec.wet ? ORCHARD.youngDays : 0);
    stage = age >= ORCHARD.matureDays ? 'mature' : age >= ORCHARD.youngDays ? 'young' : 'sapling';
  }
  const season = seasonNo(state);
  const fruit = stage !== 'mature' ? 0 : rec && rec.left > 0 ? rec.left : rec && rec.picked === season ? 0 : COMMON_YIELD;
  return { exists: true, stage, fruit, pruned: !!rec && rec.pruned === season };
}

function commonClass(state, region, sx, sy) {
  const spot = commonAt(region, sx, sy);
  if (!spot) return null;
  const st = commonState(state, region, spot);
  return !st.exists ? 'commonSpot' : st.fruit > 0 ? 'commonFruit' : st.stage === 'mature' ? 'commonGrown' : 'commonTree';
}

function commonPlantCheck(state, region, spot) {
  if (commonState(state, region, spot).exists) return 'taken';
  return carriedOf(state, 'sapling') < 1 ? 'noSapling' : null;
}
function commonWaterCheck(state, region, spot) {
  const st = commonState(state, region, spot);
  if (!st.exists) return 'noTree';
  if (!hasTool(state, 'can', 1)) return 'noTool';
  if (recOf(state, region, spot)?.wet) return 'alreadyWet';
  if (st.stage === 'mature') return 'grown';
  return canFill(state, 'player') > 0 ? null : 'emptyCan';
}
function commonPickCheck(state, region, spot) {
  const st = commonState(state, region, spot);
  return !st.exists ? 'noTree' : st.fruit > 0 ? null : 'notFruiting';
}
function commonPruneCheck(state, region, spot) {
  const st = commonState(state, region, spot);
  if (!st.exists) return 'noTree';
  if (!hasTool(state, 'pruner', 1)) return 'noTool';
  if (st.stage !== 'mature') return 'notMature';
  return st.pruned ? 'pruned' : null;
}

const commonPlanted = (state, region, spot) => putRec(state, region, spot, { planted: state.regions[region].localDay, wet: 0, picked: 0, pruned: 0, left: 0 });
const commonPicked = (state, region, spot, left = 0) => putRec(state, region, spot, left > 0 ? { left } : { picked: seasonNo(state), left: 0 });
const commonPruned = (state, region, spot) => putRec(state, region, spot, { pruned: seasonNo(state) });

function commonPlant(state, region, spot) {
  const why = commonPlantCheck(state, region, spot);
  return why ? { state, ok: false, reason: why } : { state: commonPlanted(addItem(state, 'sapling', -1), region, spot), ok: true, reason: null };
}
function commonWater(state, region, spot) {
  const why = commonWaterCheck(state, region, spot);
  return why ? { state, ok: false, reason: why } : { state: pourCan(putRec(state, region, spot, { wet: 1 }), 'player'), ok: true, reason: null };
}
function commonPick(state, region, spot) {
  const why = commonPickCheck(state, region, spot);
  if (why) return { state, ok: false, reason: why, taken: 0, first: false };
  const want = commonState(state, region, spot).fruit, got = pickUp(state, 'fruit', want);
  if (got.taken === 0) return { state, ok: false, reason: 'bagFull', taken: 0, first: false };
  return { state: commonPicked(got.state, region, spot, want - got.taken), ok: true, reason: got.taken === want ? null : 'bagFull', taken: got.taken, first: false };
}
function commonPrune(state, region, spot) {
  const why = commonPruneCheck(state, region, spot);
  if (why) return { state, ok: false, reason: why, wood: 0 };
  if (roomFor(state, bagOf(state), 'wood') < ORCHARD.pruneWood) return { state, ok: false, reason: 'bagFull', wood: 0 };
  const got = pickUp(state, 'wood', ORCHARD.pruneWood);
  return { state: commonPruned(got.state, region, spot), ok: true, reason: null, wood: got.taken };
}

function commonSound(list) {
  if (!Array.isArray(list) || list.length > 64) return false;
  const seen = new Set();
  return list.every((r) => {
    const spot = r && REGION_LIST.includes(r.region) ? commonByTree(r.region, r.x, r.y) : null;
    const key = spot ? `${r.region},${r.x},${r.y}` : '';
    if (!spot || seen.has(key)) return false;
    seen.add(key);
    return [r.planted, r.wet, r.picked, r.pruned, r.left].every(Number.isInteger) && (spot.spot ? r.planted >= 0 : r.planted === -1) && (r.wet === 0 || r.wet === 1) && r.picked >= 0 && r.pruned >= 0 && r.left >= 0 && r.left <= COMMON_YIELD;
  });
}

// sim/orchard.js
const treeAt = (state, region, x, y) => state.land.trees.find((t) => t.region === region && t.x === x && t.y === y) ?? null;
const treesIn = (state, region = state.player.region) => state.land.trees.filter((t) => t.region === region);
const treeCap = (state) => (isOwned(state, 'GR3') ? ORCHARD.groveTrees : isOwned(state, 'GR1') ? ORCHARD.baseTrees : 0);
const periodOf = (state) => Math.floor(dayIndex(state) / DAYS_PER_PHASE);

function treeState(state, tree) {
  const today = state.regions[tree.region].localDay;
  const age = Math.max(0, today - tree.planted) + (tree.wet ? ORCHARD.youngDays : 0);
  const stage = age >= ORCHARD.matureDays ? 'mature' : age >= ORCHARD.youngDays ? 'young' : 'sapling';
  const due = tree.picked < 0 ? ORCHARD.matureDays - age : ORCHARD.fruitEvery - (today - tree.picked);
  const fruiting = stage === 'mature' && (tree.left > 0 || due <= 0);
  return { age, stage, fruiting, daysLeft: stage !== 'mature' ? (stage === 'young' ? ORCHARD.matureDays : ORCHARD.youngDays) - age : Math.max(0, due) };
}
const fruitOn = (state, tree) => (treeState(state, tree).fruiting ? (tree.left > 0 ? tree.left : ORCHARD.fruitYield + (isOwned(state, 'GR4') ? 1 : 0)) : 0); // the grafting knife (GR4) gives one more fruit when a tree fruits

function saplingCheck(state, region, x, y) {
  const open = commonAt(region, x, y);
  if (open) return commonPlantCheck(state, region, open);
  if (orchardSlotOf(region, x, y) < 0) return 'notThere';
  if (treeAt(state, region, x, y)) return 'taken';
  if (!isOwned(state, 'GR1')) return 'noGrove';
  if (soilOf(state, region, x, y) === 'wild') return 'wild';
  if (carriedOf(state, 'sapling') < 1) return 'noSapling';
  return treesIn(state, region).length >= treeCap(state) ? 'orchardFull' : null;
}
function plantSapling(state, x, y) {
  const region = state.player.region;
  const open = commonAt(region, x, y);
  if (open) return commonPlant(state, region, open);
  const why = saplingCheck(state, region, x, y);
  if (why) return { state, ok: false, reason: why };
  const used = addItem(state, 'sapling', -1);
  const a = allocId(used);
  const t = tileRec(a.state, region, x, y);
  const rec = { id: a.id, type: 'tree', region, x, y, kind: ORCHARD.kind, planted: state.regions[region].localDay, wet: 0, pruned: 0, picked: -1, left: 0 };
  return { state: { ...a.state, land: { ...a.state.land, trees: [...a.state.land.trees, rec], tiles: a.state.land.tiles.map((q) => (q === t ? { ...t, soil: 'planted' } : q)) } }, ok: true, reason: null };
}

function waterTreeCheck(state, region, x, y) {
  const open = commonAt(region, x, y);
  if (open) return commonWaterCheck(state, region, open);
  const t = treeAt(state, region, x, y);
  if (!t) return 'noTree';
  if (!hasTool(state, 'can', 1)) return 'noTool';
  if (t.wet) return 'alreadyWet';
  if (treeState(state, t).stage === 'mature') return 'grown';
  return canFill(state, 'player') > 0 ? null : 'emptyCan';
}
function waterTree(state, x, y) {
  const region = state.player.region;
  const open = commonAt(region, x, y);
  if (open) return commonWater(state, region, open);
  const why = waterTreeCheck(state, region, x, y);
  if (why) return { state, ok: false, reason: why };
  const t = treeAt(state, region, x, y);
  return { state: pourCan({ ...state, land: { ...state.land, trees: state.land.trees.map((q) => (q === t ? { ...t, wet: 1 } : q)) } }, 'player'), ok: true, reason: null };
}

function pickCheck(state, region, x, y) {
  const open = commonAt(region, x, y);
  if (open) return commonPickCheck(state, region, open);
  const t = treeAt(state, region, x, y);
  if (!t) return 'noTree';
  return treeState(state, t).fruiting ? null : 'notFruiting';
}
function pickFruit(state, x, y) {
  const region = state.player.region;
  const open = commonAt(region, x, y);
  if (open) return commonPick(state, region, open);
  const why = pickCheck(state, region, x, y);
  if (why) return { state, ok: false, reason: why, taken: 0, first: false };
  const t = treeAt(state, region, x, y);
  const want = fruitOn(state, t);
  const got = pickUp(state, 'fruit', want);
  if (got.taken === 0) return { state, ok: false, reason: 'bagFull', taken: 0, first: false };
  const done = got.taken === want;
  const rec = done ? { ...t, picked: state.regions[region].localDay, left: 0 } : { ...t, left: want - got.taken };
  return { state: { ...got.state, land: { ...got.state.land, trees: got.state.land.trees.map((q) => (q === t ? rec : q)) } }, ok: true, reason: done ? null : 'bagFull', taken: got.taken, first: done && t.picked < 0 };
}

function pruneCheck(state, region, x, y) {
  const open = commonAt(region, x, y);
  if (open) return commonPruneCheck(state, region, open);
  const t = treeAt(state, region, x, y);
  if (!t) return 'noTree';
  if (!hasTool(state, 'pruner', 1)) return 'noTool';
  if (treeState(state, t).stage !== 'mature') return 'notMature';
  return t.pruned === periodOf(state) + 1 ? 'pruned' : null;
}
function pruneTree(state, x, y) {
  const region = state.player.region;
  const open = commonAt(region, x, y);
  if (open) return commonPrune(state, region, open);
  const why = pruneCheck(state, region, x, y);
  if (why) return { state, ok: false, reason: why, wood: 0 };
  if (roomFor(state, bagOf(state), 'wood') < ORCHARD.pruneWood) return { state, ok: false, reason: 'bagFull', wood: 0 };
  const t = treeAt(state, region, x, y);
  const got = pickUp(state, 'wood', ORCHARD.pruneWood);
  return { state: { ...got.state, land: { ...got.state.land, trees: got.state.land.trees.map((q) => (q === t ? { ...t, pruned: periodOf(state) + 1 } : q)) } }, ok: true, reason: null, wood: got.taken };
}

function coppiceCheck(state, region, x, y) {
  const t = treeAt(state, region, x, y);
  if (!t) return 'noTree';
  if (!hasTool(state, 'axe', 1)) return 'noTool';
  return treeState(state, t).stage === 'mature' ? null : 'notMature';
}
function coppiceTree(state, x, y) {
  const region = state.player.region;
  const why = coppiceCheck(state, region, x, y);
  if (why) return { state, ok: false, reason: why, wood: 0 };
  if (roomFor(state, bagOf(state), 'wood') < ORCHARD.coppiceWood) return { state, ok: false, reason: 'bagFull', wood: 0 };
  const t = treeAt(state, region, x, y);
  const got = pickUp(state, 'wood', ORCHARD.coppiceWood);
  const rec = { ...t, planted: state.regions[region].localDay, wet: 0, pruned: 0, picked: -1, left: 0 };
  return { state: { ...got.state, land: { ...got.state.land, trees: got.state.land.trees.map((q) => (q === t ? rec : q)) } }, ok: true, reason: null, wood: got.taken };
}

const branchesFallen = (state, region, period) => intBelow(stream(state.world.seed, region, period, 'branches'), ORCHARD.branchesMax + 1);
function branchesLeft(state, region = state.player.region, period = periodOf(state)) {
  if (!treesIn(state, region).length) return 0;
  const taken = state.land.branches.find((b) => b.region === region && b.period === period)?.n ?? 0;
  return Math.max(0, branchesFallen(state, region, period) - taken);
}
function gatherBranches(state) {
  const region = state.player.region;
  const period = periodOf(state);
  const left = branchesLeft(state, region, period);
  if (left < 1) return { state, ok: false, reason: 'noBranches', wood: 0 };
  const got = pickUp(state, 'wood', left);
  if (got.taken === 0) return { state, ok: false, reason: 'bagFull', wood: 0 };
  const have = state.land.branches.find((b) => b.region === region && b.period === period);
  const branches = [...state.land.branches.filter((b) => b.region !== region), { region, period, n: (have?.n ?? 0) + got.taken }]; // one record per region: the latest period
  return { state: { ...got.state, land: { ...got.state.land, branches } }, ok: true, reason: got.reason, wood: got.taken };
}

function orchardBonus(state, region) {
  const feature = REGION_LIST.includes(region) ? ORCHARD.feature[region] : null;
  if (!feature) return {};
  const mature = treesIn(state, region).filter((t) => treeState(state, t).stage === 'mature').length;
  return mature ? { [feature]: Math.min(ORCHARD.habitatCap, mature) } : {};
}

const orchardSlots = (state, region = state.player.region) => (LAND_MAPS[region]?.orchard ?? []).map(([x, y], slot) => ({ x, y, slot, tree: treeAt(state, region, x, y) }));

// sim/weeds.js
const weedsIn = (state, region = state.player.region) => state.land.weeds.filter((w) => w.region === region);
const weedAt = (state, region, x, y) => state.land.weeds.find((w) => w.region === region && w.x === x && w.y === y) ?? null;

function sproutWeeds(state, regionId, localDay) {
  if (!REGION_LIST.includes(regionId) || !Number.isInteger(localDay) || localDay < 0) return state;
  const tiles = LAND_MAPS[regionId].weeds;
  if (!tiles.length) return state;
  const rng = stream(state.world.seed, regionId, localDay, 'weeds');
  let s = state;
  for (let k = 0; k < WEED_TRIES; k++) {
    const [x, y] = tiles[intBelow(rng, tiles.length)]; // every try draws, whether or not it can sprout, so the day's stream is always the same
    if (weedsIn(s, regionId).length >= WEED_CAP || weedAt(s, regionId, x, y) || tileRec(s, regionId, x, y) || treeAt(s, regionId, x, y)) continue;
    const a = allocId(s);
    s = { ...a.state, land: { ...a.state.land, weeds: [...a.state.land.weeds, { id: a.id, type: 'weed', region: regionId, x, y, planted: localDay }] } };
  }
  return s;
}

function sproutDays(state, regionId, fromDay, toDay) {
  let s = state;
  for (let d = fromDay; d < toDay; d++) s = sproutWeeds(s, regionId, d);
  return s;
}

const pullCheck = (state, region, x, y) => (weedAt(state, region, x, y) ? null : 'noWeed');

function pullWeed(state, x, y) {
  const region = state.player.region;
  const w = weedAt(state, region, x, y);
  if (!w) return { state, ok: false, reason: 'noWeed' };
  return { state: { ...state, land: { ...state.land, weeds: state.land.weeds.filter((q) => q !== w) } }, ok: true, reason: null };
}

// sim/wild.js
const wildPool = (region) => (Object.hasOwn(LAND_MAPS, region) ? [...LAND_MAPS[region].twigs, ...LAND_MAPS[region].weeds] : []);
const wildCapOf = (region) => Math.min(WILD_BRANCHES.cap, wildPool(region).length);

const wildList = (state) => state.land.wild ?? [];
const wildSeeded = (state, region = state.player.region) => wildList(state).some((r) => r.region === region);
const wildIn = (state, region = state.player.region) => wildList(state).find((r) => r.region === region)?.tiles ?? [];
const wildAt = (state, region, x, y) => wildIn(state, region).some(([a, b]) => a === x && b === y);
const wildWeedOn = (state, region, x, y) => state.land.weeds.some((w) => w.region === region && w.x === x && w.y === y);

const wildWith = (state, region, tiles) => {
  const list = wildList(state);
  const wild = list.some((r) => r.region === region) ? list.map((r) => (r.region === region ? { region, tiles } : r)) : [...list, { region, tiles }];
  return { ...state, land: { ...state.land, wild } };
};

const wildFree = (state, region, x, y) => !wildAt(state, region, x, y) && !wildWeedOn(state, region, x, y);

function sproutWild(state, regionId, localDay, tries = WILD_BRANCHES.perDay) {
  if (!REGION_LIST.includes(regionId) || !Number.isInteger(localDay) || localDay < 0) return state;
  const pool = wildPool(regionId);
  if (!pool.length) return state;
  const rng = stream(state.world.seed, regionId, localDay, 'wild');
  const cap = wildCapOf(regionId);
  let tiles = wildIn(state, regionId);
  const start = tiles;
  for (let k = 0; k < tries; k++) {
    const [x, y] = pool[intBelow(rng, pool.length)]; // every try draws, whether or not it can fall, so the day's stream is always the same
    if (tiles.length >= cap || tiles.some(([a, b]) => a === x && b === y) || wildWeedOn(state, regionId, x, y)) continue; // a branch never falls on a weed (the weeds themselves ignore branches)
    tiles = [...tiles, [x, y]];
  }
  return tiles === start ? state : wildWith(state, regionId, tiles);
}

function sproutWildDays(state, regionId, fromDay, toDay) {
  let s = state;
  for (let d = fromDay; d < toDay; d++) s = sproutWild(s, regionId, d);
  return s;
}

function seedWild(state, regionId, localDay = state.regions[regionId]?.localDay ?? 0) {
  if (!REGION_LIST.includes(regionId) || wildSeeded(state, regionId)) return state;
  let s = wildWith(state, regionId, []);
  s = sproutWild(s, regionId, localDay, WILD_BRANCHES.first);
  if (!wildIn(s, regionId).length) {
    const pool = wildPool(regionId);
    const from = pool.length ? intBelow(stream(state.world.seed, regionId, localDay, 'wild.first'), pool.length) : 0;
    for (let i = 0; i < pool.length; i++) {
      const [x, y] = pool[(from + i) % pool.length];
      if (wildFree(s, regionId, x, y)) { s = wildWith(s, regionId, [[x, y]]); break; }
    }
  }
  return s;
}

const wildCheck = (state, region, x, y) => (wildAt(state, region, x, y) ? null : 'noBranch');

function gatherWild(state, x, y) {
  const region = state.player.region;
  if (!wildAt(state, region, x, y)) return { state, ok: false, reason: 'noBranch', wood: 0 };
  const got = pickUp(state, 'wood', 1);
  if (got.taken === 0) return { state, ok: false, reason: 'bagFull', wood: 0 };
  return { state: wildWith(got.state, region, wildIn(state, region).filter(([a, b]) => !(a === x && b === y))), ok: true, reason: null, wood: got.taken };
}

// sim/fishing.js
const FISH_OPS = Object.freeze(['cast', 'bite', 'catch', 'net']);

function habitatOf(state, regionId) {
  const specs = REGION_LIST.includes(regionId) ? Object.values(state.regions[regionId].species) : [];
  return specs.length ? Math.floor((specs.filter((s) => s.returned).length * 1000) / specs.length) : 0;
}

function finerShare(habitat, part) {
  const h = Math.max(0, Math.min(1000, Math.floor(habitat)));
  const full = FINER_SHARE.base + Math.floor((FINER_SHARE.span * h) / 1000);
  return part === 1 ? Math.floor(full / FINER_SHARE.middayDiv) : full;
}

const commonFishAt = (regionId, part, phase) => (REGION_FISH[regionId]?.common ?? []).filter((f) => f.parts.includes(part) && f.phases.includes(phase)).map((f) => f.id);

function baitRowAt(regionId, bait, part, phase, boat = false) {
  const id = bait && BAIT_KINDS.includes(bait) ? REGION_FISH[regionId]?.bait?.[bait] : null;
  return id && (boat ? boatFishAt(regionId, part) : commonFishAt(regionId, part, phase)).includes(id) ? id : null;
}

const boatFishAt = (regionId, part) => (REGION_FISH[regionId]?.common ?? []).filter((f) => part === 2 ? f.parts.includes(2) : true).map((f) => f.id);

function rollCatchDetail(seed, regionId, dayIdx, castNo, part, phase, habitat, gear = {}) {
  const table = REGION_FISH[regionId];
  if (!table) return { items: [], baited: false };
  const rng = stream(seed | 0, regionId, dayIdx, 'fish' + castNo);
  const commons = gear.boat ? boatFishAt(regionId, part) : commonFishAt(regionId, part, phase);
  const netTier = Math.max(0, Math.min(NET_FISH.length - 1, (gear.net ?? 0) | 0));
  if (netTier > 0) return { items: Array.from({ length: NET_FISH[netTier] }, () => commons[intBelow(rng, commons.length)]), baited: false };
  const finer = intBelow(rng, 1000) < finerShare(habitat, part);
  const common = commons[intBelow(rng, commons.length)]; // always drawn, so the stream does not depend on the branch
  const row = baitRowAt(regionId, gear.bait, part, phase, !!gear.boat);
  if (finer) return { items: [table.finer], baited: false };
  return { items: [row ?? common], baited: row !== null };
}

const rollCatch = (seed, regionId, dayIdx, castNo, part, phase, habitat, gear = {}) => rollCatchDetail(seed, regionId, dayIdx, castNo, part, phase, habitat, gear).items;

function biteWaitMs(seed, regionId, dayIdx, castNo, lineTier = 1) {
  const base = 4000 + intBelow(stream(seed | 0, regionId, dayIdx, 'bite' + castNo), 8001);
  const tier = lineTier >= 2 ? Math.floor((base * 4) / 5) : base;
  return castNo >= FISH_SHY.after ? tier * FISH_SHY.factor : tier;
}
const ASSIST_WAIT_MS = 1000;

const fishing = (state) => state.fishing ?? { day: -1, n: 0, net: 0 };
const castNoOf = (state, day = dayIndex(state)) => (fishing(state).day === day ? fishing(state).n : 0);
const netUsedIn = (state, part, day = dayIndex(state)) => fishing(state).day === day && (fishing(state).net & (1 << part)) !== 0;

const lineTierOf = (state) => heldTier(state, 'line');
const netTierOf = (state) => heldTier(state, 'net');
const nowOf = (state) => ({ day: dayIndex(state), part: dayPartOf(state.world.tick), phase: dateOf(state).phase });

const fishSpotOf = (state, region, gx, gy) => fishSpotAt(region, dateOf(state).phase, gx, gy);
const spotsIn = (state, region = state.player.region) => fishSpotsIn(region, dateOf(state).phase);

function nextCatchDetail(state, region, gear) {
  const { day, part, phase } = nowOf(state);
  return rollCatchDetail(state.world.seed, region, day, castNoOf(state, day), part, phase, habitatOf(state, region), gear);
}
const nextCatch = (state, region, gear) => nextCatchDetail(state, region, gear).items;
const baitUsable = (state, bait) => (typeof bait === 'string' && BAIT_KINDS.includes(bait) && isOwned(state, 'WA4') && countOf(state, BAIT_ITEM[bait]) >= 1 ? bait : null);
const deltas = (items) => items.reduce((o, i) => ({ ...o, [i]: (o[i] ?? 0) + 1 }), {});
const fits = (state, items) => addItems(state, deltas(items)) !== state;

function fishCheck(state, region, gx, gy, boat = false, bait = null) {
  const spot = fishSpotOf(state, region, gx, gy);
  if (!spot) return 'notThere';
  if (!hasTool(state, 'line', 1)) return 'noTool';
  if (boat) { // from the boat: the skiff (WA9) on a spot of calm water, and after dark only with the sampan's lantern (WA10)
    if (!spot.boat) return 'notThere';
    if (!isOwned(state, 'WA9')) return 'noBoat';
    if (nowOf(state).part === 2 && !isOwned(state, 'WA10')) return 'dark';
  }
  return fits(state, nextCatch(state, region, { line: lineTierOf(state), bait: baitUsable(state, bait), ...(boat ? { boat: true } : {}) })) ? null : 'bagFull';
}

function netCheck(state, region, gx, gy) {
  const spot = fishSpotOf(state, region, gx, gy);
  if (!spot || !spot.net) return 'notThere';
  if (!hasTool(state, 'net', 1)) return 'noTool';
  if (netUsedIn(state, nowOf(state).part)) return 'netUsed';
  return fits(state, nextCatch(state, region, { net: netTierOf(state) })) ? null : 'bagFull';
}

const withFishing = (state, patch) => ({ ...state, fishing: { ...fishing(state), ...patch } });
const todays = (state, day) => (fishing(state).day === day ? fishing(state) : { day, n: 0, net: 0 });
const fishRefuse = (state, reason) => ({ state, ok: false, reason });

function castLine(state, gx, gy, boat = false) {
  const region = state.player.region;
  const why = fishCheck(state, region, gx, gy, boat);
  if (why) return fishRefuse(state, why);
  const { day } = nowOf(state);
  const castNo = castNoOf(state, day);
  return { state, ok: true, reason: null, castNo, waitMs: biteWaitMs(state.world.seed, region, day, castNo, lineTierOf(state)), where: boat ? 'boat' : fishSpotOf(state, region, gx, gy).where };
}

function pullLine(state, gx, gy, bait = null, boat = false) {
  const region = state.player.region;
  const why = fishCheck(state, region, gx, gy, boat, bait); // with the bait: the catch it draws must fit the bag before any bait is used
  if (why) return fishRefuse(state, why);
  const { day } = nowOf(state);
  const kind = baitUsable(state, bait);
  const { items, baited } = nextCatchDetail(state, region, { line: lineTierOf(state), bait: kind, ...(boat ? { boat: true } : {}) });
  let put = addItems(state, deltas(items));
  if (baited && kind) { const eaten = addItems(put, { [BAIT_ITEM[kind]]: -1 }); if (eaten !== put) put = eaten; } // the bait is used only when it drew its row; one item, never more
  const t = todays(state, day);
  return { state: withFishing(put, { ...t, n: t.n + 1 }), ok: true, reason: null, taken: deltas(items), finer: items.some((i) => FISH[i].finer), where: boat ? 'boat' : fishSpotOf(state, region, gx, gy).where, bait: baited ? kind : null };
}

function castNet(state, gx, gy) {
  const region = state.player.region;
  const why = netCheck(state, region, gx, gy);
  if (why) return fishRefuse(state, why);
  const { day, part } = nowOf(state);
  const items = nextCatch(state, region, { net: netTierOf(state) });
  const put = addItems(state, deltas(items));
  const t = todays(state, day);
  return { state: withFishing(put, { ...t, n: t.n + 1, net: t.net | (1 << part) }), ok: true, reason: null, taken: deltas(items), finer: false, where: fishSpotOf(state, region, gx, gy).where };
}

// core/daylight.js
const DAY_PHASES = Object.freeze(['sunrise', 'day', 'sunset', 'night']);
const PHASE_START = Object.freeze({ sunrise: 0, day: 75, sunset: 400, night: 475 });

const tickOfDay = (tick) => ((tick % TICKS_PER_DAY) + TICKS_PER_DAY) % TICKS_PER_DAY;
function dayPhaseOf(tick) {
  const t = tickOfDay(tick);
  return t < PHASE_START.day ? 'sunrise' : t < PHASE_START.sunset ? 'day' : t < PHASE_START.night ? 'sunset' : 'night';
}
function timeWordOf(tick) {
  const phase = dayPhaseOf(tick);
  return phase !== 'day' ? phase : tickOfDay(tick) < TICKS_PER_DAY / 3 ? 'morning' : 'midday';
}

const KEYS = [
  [0, [256, 214, 190], 96, [146, 158, 214], [255, 176, 130], 190, 0],
  [40, [256, 232, 208], 32, [170, 198, 236], [255, 214, 172], 130, 0],
  [75, [256, 256, 256], 0, [190, 214, 240], [240, 236, 220], 0, 0],
  [385, [256, 256, 256], 0, [190, 214, 240], [240, 236, 220], 0, 0],
  [420, [256, 208, 172], 96, [158, 130, 188], [255, 150, 92], 190, 0],
  [450, [216, 164, 180], 176, [86, 68, 140], [236, 110, 104], 225, 40],
  [490, [124, 142, 214], 256, [10, 14, 40], [40, 52, 100], 235, 256],
  [570, [124, 142, 214], 256, [10, 14, 40], [40, 52, 100], 235, 256],
  [600, [256, 214, 190], 96, [146, 158, 214], [255, 176, 130], 190, 0],
];
const STILL = { sunrise: 0, day: 100, sunset: 440, night: 520 };
const LIGHT_STEP = 3;

const lerp = (a, b, n, d) => a + Math.round(((b - a) * n) / d);
const lerp3 = (a, b, n, d) => [lerp(a[0], b[0], n, d), lerp(a[1], b[1], n, d), lerp(a[2], b[2], n, d)];

function lightAt(tick, { stepped = false, soft = false } = {}) {
  const phase = dayPhaseOf(tick);
  const t = stepped ? STILL[phase] : tickOfDay(tick) - (tickOfDay(tick) % LIGHT_STEP);
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= t) i++;
  const a = KEYS[i], b = KEYS[i + 1], n = t - a[0], d = b[0] - a[0];
  let tint = lerp3(a[1], b[1], n, d);
  if (soft) tint = tint.map((v) => 256 - ((256 - v) >> 1));
  return { phase, tint, lamps: lerp(a[2], b[2], n, d), skyTop: lerp3(a[3], b[3], n, d), skyLow: lerp3(a[4], b[4], n, d), sky: lerp(a[5], b[5], n, d), stars: lerp(a[6], b[6], n, d) };
}

// sim/upgrades.js
const SITE_NODE = Object.freeze({ stall: 'VI2', bench: 'VI9', lanternA: 'VI6', lanternB: 'VI6', compost: 'LA9', shed: 'GR5', pond: 'WA13', rack: 'WA12' });
const siteBuilt = (state, region, id) => Object.hasOwn(SITE_NODE, id) && !!SITES[region]?.[id] && isOwned(state, SITE_NODE[id]);
const sitesOf = (state, region) => Object.entries(SITES[region] ?? {}).map(([id, tile]) => ({ id, tile, node: SITE_NODE[id], built: isOwned(state, SITE_NODE[id]) }));

const workshopTier = (state) => (isOwned(state, 'CR9') ? 3 : isOwned(state, 'CR8') ? 2 : isOwned(state, 'CR7') ? 1 : 0);
const fenceTier = (state) => (isOwned(state, 'LA12') ? 3 : isOwned(state, 'LA11') ? 2 : isOwned(state, 'LA10') ? 1 : 0);
const houseTier = (state) => (isOwned(state, 'HO10') ? 2 : isOwned(state, 'HO9') ? 1 : 0);
const furnitureTier = (state) => (isOwned(state, 'HO4') ? 2 : isOwned(state, 'HO3') ? 1 : 0);
const compostOf = (state) => state.progress.counters?.compost ?? 0;
const woodHeld = (state) => countOf(state, 'wood');

const POND_BIT = 8;
const pondStock = (state) => (isOwned(state, 'WA13') ? ((state.fishing?.day === dayIndex(state) && (state.fishing.net & POND_BIT) !== 0) ? 1 : 2) : 0);
function rackFish(state, region) {
  const c = state.containers.list.find((x) => x.kind === 'dryingRack' && x.at === region);
  if (!c || !REGION_LIST.includes(region)) return { fresh: 0, dried: 0 };
  return { fresh: [...FISH_IDS, 'fish'].reduce((n, i) => n + qtyIn(c, i), 0), dried: qtyIn(c, 'fish_dried') };
}

const RACK_FRESH = Object.freeze([...FISH_IDS, 'fish']);
const rackBox = (state, region) => state.containers.list.find((c) => c.kind === 'dryingRack' && c.at === region) ?? null;
function rackHangCheck(state, region) {
  const rack = rackBox(state, region);
  if (!rack || !siteBuilt(state, region, 'rack')) return 'notThere';
  const bag = bagOf(state);
  const held = RACK_FRESH.filter((i) => qtyIn(bag, i) > 0);
  if (!held.length) return 'noFish';
  return held.some((i) => moveAll(state, bag.id, rack.id, i).ok) ? null : 'rackFull';
}
function rackHang(state, region) {
  const why = rackHangCheck(state, region);
  if (why) return { state, ok: false, reason: why, n: 0 };
  const bag = bagOf(state), rack = rackBox(state, region);
  let s = state, n = 0, short = false;
  for (const i of RACK_FRESH) {
    const have = qtyIn(bagOf(s), i);
    if (!have) continue;
    const m = moveAll(s, bag.id, rack.id, i);
    if (m.ok) { s = m.state; n += m.moved; }
    if (m.moved < have) short = true;
  }
  return { state: s, ok: true, reason: short ? 'partial' : null, n };
}
function rackTakeCheck(state, region) {
  const rack = rackBox(state, region);
  if (!rack || !siteBuilt(state, region, 'rack')) return 'notThere';
  const have = [...RACK_FRESH, 'fish_dried'].filter((i) => qtyIn(rack, i) > 0);
  if (!have.length) return 'rackEmpty';
  const bag = bagOf(state);
  return have.some((i) => moveAll(state, rack.id, bag.id, i).ok) ? null : 'bagFull';
}
function rackTake(state, region) {
  const why = rackTakeCheck(state, region);
  if (why) return { state, ok: false, reason: why, n: 0, dried: 0 };
  const bag = bagOf(state), rack = rackBox(state, region);
  let s = state, n = 0, dried = 0, short = false;
  for (const i of [...RACK_FRESH, 'fish_dried']) {
    const have = qtyIn(rackBox(s, region), i);
    if (!have) continue;
    const m = moveAll(s, rack.id, bag.id, i);
    if (m.ok) { s = m.state; n += m.moved; if (i === 'fish_dried') dried += m.moved; }
    if (m.moved < have) short = true;
  }
  return { state: s, ok: true, reason: short ? 'partial' : null, n, dried };
}
function dryRacks(state) {
  let list = null;
  state.containers.list.forEach((c, k) => {
    if (c.kind !== 'dryingRack') return;
    const fresh = RACK_FRESH.reduce((n, i) => n + qtyIn(c, i), 0);
    if (!fresh) return;
    list ??= state.containers.list.slice();
    list[k] = { ...c, stacks: canonicalStacks([...c.stacks.filter((x) => !RACK_FRESH.includes(x.item) && x.item !== 'fish_dried'), { item: 'fish_dried', qty: qtyIn(c, 'fish_dried') + fresh }]) };
  });
  return list ? { ...state, containers: { ...state.containers, list } } : state;
}

function pondFish(seed, region, day) {
  const rows = REGION_FISH[region]?.common ?? [];
  return rows.length ? rows[intBelow(stream(seed | 0, region, day, 'pond'), rows.length)].id : null;
}
function pondCheck(state, region) {
  if (!siteBuilt(state, region, 'pond')) return 'notThere';
  if (pondStock(state) < 2) return 'pondDone';
  const fish = pondFish(state.world.seed, region, dayIndex(state));
  return fish && addItems(state, { [fish]: 1 }) !== state ? null : 'bagFull';
}
function pondHarvest(state, region) {
  const why = pondCheck(state, region);
  if (why) return { state, ok: false, reason: why, taken: null };
  const day = dayIndex(state), fish = pondFish(state.world.seed, region, day);
  const put = addItems(state, { [fish]: 1 });
  const f = state.fishing?.day === day ? state.fishing : { day, n: 0, net: 0 };
  return { state: { ...put, fishing: { ...f, net: f.net | POND_BIT } }, ok: true, reason: null, taken: { [fish]: 1 } };
}

const DUCK_SPOTS = Object.freeze([[[-9, -3], [7, 1]], [[1, -5], [-11, 0]], [[9, -2], [-4, 2]]].map((p) => Object.freeze(p.map((q) => Object.freeze(q)))));

// sim/pieces.js
const PIECE_REASONS = ['unknownThing', 'notInBag', 'closed', 'placed', 'wallFull', 'galleryFull', 'noGallery', 'alreadyHung', 'alreadyShown', 'notHung', 'notHere', 'alreadyToday', 'noBoard', 'noSuchCommission', 'wrongKind', 'tooPlain', 'wrongPalette', 'bagFull'];
const PIECE_OPS = ['sell', 'hang', 'takeDown', 'exhibit', 'give', 'commission'];

const kindIndex = (kind) => CRAFT_KINDS.indexOf(kind);
const piecePrice = (piece) => {
  if (piece.kind === 'sketch') return SKETCH_PRICE;
  const plain = Math.floor((PIECE_BASE_PRICE[piece.kind] * PIECE_PRICE_TENTHS[piece.q]) / 10);
  return piece.from ? Math.floor((plain * SKETCH_PAINTING_TENTHS[piece.from.region === piece.region ? 'home' : 'away']) / 10) : plain;
};
const pieceStallPrice = (piece) => Math.floor(piecePrice(piece) / 2);

const paletteLimit = (state) => (isOwned(state, 'CR7') ? 2 : 1);
const patternLimit = (state) => (isOwned(state, 'CR11') ? 6 : isOwned(state, 'CR10') ? 3 : 1);
const craftLimits = (state) => ({ pal: paletteLimit(state), pat: patternLimit(state), layer: isOwned(state, 'CR8'), seal: isOwned(state, 'CR9') });
function craftQuality(state, { misses = 0, layer = false, seal = false } = {}) {
  if (misses > 0) return 0;
  if (seal && isOwned(state, 'CR9')) return 3;
  if (layer && isOwned(state, 'CR8')) return 2;
  return 1;
}

const wallSlotsOf = (state) => (isOwned(state, 'HO13') ? 12 : isOwned(state, 'HO12') ? 8 : 4);
const gallerySlotsOf = (state) => (isOwned(state, 'VI4') ? 6 : isOwned(state, 'VI3') ? 3 : 0);
const pantrySlotsOf = (state) => (isOwned(state, 'HO19') ? CONTAINER_KINDS.cellar.slots : isOwned(state, 'HO18') ? CONTAINER_KINDS.pantry.slots : 0);
const FRESH_IDS = Object.freeze([...new Set([...FISH_IDS, 'fish', 'fruit', ...Object.values(CROPS).map((c) => c.item)])]);
const isFresh = (state, boxKind, item) => boxKind === 'pantry' && isOwned(state, 'HO19') && FRESH_IDS.includes(item);
function ensurePieceBoxes(state, { wall = false } = {}) {
  const wanted = [];
  for (const r of REGION_LIST) {
    if ((wall && r === state.player.region) || containerOfKind(state, 'wall', r)) wanted.push(['wall', r, wallSlotsOf(state)]);
    if (isOwned(state, 'HO17')) wanted.push(['cupboard', r, CONTAINER_KINDS.cupboard.slots]);
    if (isOwned(state, 'HO18')) wanted.push(['pantry', r, pantrySlotsOf(state)]);
    if (isOwned(state, 'CR13')) wanted.push(['rack', r, CONTAINER_KINDS.rack.slots]);
    if (isOwned(state, 'WA12') && SITES[r]?.rack) wanted.push(['dryingRack', r, CONTAINER_KINDS.dryingRack.slots]); // a drying rack where the village has a site for it (Mekong, Hạ Long)
    if (isOwned(state, 'VI3')) wanted.push(['gallery', r, gallerySlotsOf(state)]);
  }
  let s = state;
  for (const [kind, at, slots] of wanted) {
    const have = containerOfKind(s, kind, at);
    if (!have) {
      const a = allocId(s);
      s = { ...a.state, containers: { ...a.state.containers, list: [...a.state.containers.list, { ...newContainer(a.id, kind, at), slots }] } };
    } else if (have.slots < slots) s = { ...s, containers: { ...s.containers, list: s.containers.list.map((c) => (c.id === have.id ? { ...c, slots } : c)) } };
  }
  return ensureHomeBoxes(s); // the chest, the cupboard and the pantry also stand in the home as objects (amendment 59)
}

const fail = (state, reason, extra = {}) => ({ state, ok: false, reason, ...extra });
const withMarket = (state, patch) => ({ ...state, market: { ...state.market, ...patch } });
const heldPiece = (state, id) => { const p = pieceById(state, id); return p && p.at !== null && isHere(state, containerById(state, p.at)) ? p : null; };
const whereIs = (state, piece) => containerById(state, piece.at);
const spareOf = (state, piece) => piecesOfKind(state, piece.kind).length - houseOf(state).items.filter((i) => HOME_PARTS[i.kind]?.craft === piece.kind).length;
const leavesStock = (state, piece) => !isDisplay(whereIs(state, piece)) && spareOf(state, piece) < 1;

function hangPiece(state, id) {
  const s0 = ensurePieceBoxes(state, { wall: true });
  const piece = heldPiece(s0, id);
  if (!piece) return fail(state, 'unknownThing');
  const wall = containerOfKind(s0, 'wall');
  if (whereIs(s0, piece).id === wall.id) return fail(state, 'alreadyHung');
  const m = move(s0, piece.at, wall.id, piece.id);
  if (!m.ok) return fail(state, m.reason === 'destinationFull' ? 'wallFull' : m.reason === 'placed' ? 'placed' : 'unknownThing');
  return { state: m.state, ok: true, reason: null, op: 'hang', q: piece.q };
}

function takeDownPiece(state, id) {
  const piece = heldPiece(state, id);
  if (!piece) return fail(state, 'unknownThing');
  if (!isDisplay(whereIs(state, piece))) return fail(state, 'notHung');
  for (const [reason, c] of [[null, bagOf(state)], ['toChest', chestOf(state)], ['toDoorstep', doorstepOf(state)]]) {
    if (!c) continue;
    const m = move(state, piece.at, c.id, piece.id);
    if (m.ok) return { state: m.state, ok: true, reason, op: 'takeDown', q: piece.q };
  }
  return fail(state, 'bagFull');
}

const galleryComment = (state, pieceId, villagerId) => hashParts(state.world.seed, 'gallery', pieceId, villagerId) % GALLERY_COMMENTS;

function exhibitionOn(state, day = dayIndex(state)) {
  const fest = festivalOnDay(day);
  return (fest === 'tet' && isOwned(state, 'VI7')) || (fest === 'trung_thu' && isOwned(state, 'VI8')) ? fest : null;
}

function exhibitPiece(state, id) {
  const s0 = ensurePieceBoxes(state);
  const piece = heldPiece(s0, id);
  if (!piece) return fail(state, 'unknownThing');
  const region = s0.player.region;
  const gallery = containerOfKind(s0, 'gallery', region);
  if (!gallery) return fail(state, 'noGallery');
  if (piece.at === gallery.id) return fail(state, 'alreadyShown');
  const m = move(s0, piece.at, gallery.id, piece.id);
  if (!m.ok) return fail(state, m.reason === 'destinationFull' ? 'galleryFull' : m.reason === 'placed' ? 'placed' : 'unknownThing');
  let s = m.state;
  const comments = VILLAGERS[region].map((v) => ({ villager: v.id, n: galleryComment(s, piece.id, v.id) }));
  let points = 0;
  const festival = exhibitionOn(s);
  if (piece.shown === 0) {
    points = festival ? GALLERY_RULES.friend * 2 : GALLERY_RULES.friend;
    const friends = { ...s.people.friends };
    for (const v of VILLAGERS[region]) friends[v.id] = { ...friends[v.id], pts: friends[v.id].pts + points };
    s = { ...s, people: { ...s.people, friends }, pieces: { ...s.pieces, list: s.pieces.list.map((p) => (p.id === piece.id ? { ...p, shown: 1 } : p)) } };
  }
  return { state: s, ok: true, reason: null, op: 'exhibit', q: piece.q, points, comments, festival };
}

function sellPiece(state, id, { stall = false } = {}) {
  const piece = heldPiece(state, id);
  if (!piece) return fail(state, 'unknownThing');
  if (piece.at !== bagOf(state).id) return fail(state, 'notInBag');
  const day = dayIndex(state);
  if (!stall && !isMarketDay(day)) return fail(state, 'closed');
  if (leavesStock(state, piece)) return fail(state, 'placed');
  const k = kindIndex(piece.kind);
  const today = state.market.day === day ? state.market.sold : state.market.sold.map(() => 0);
  const capped = !stall && PIECE_MARKET_CAP !== null && today[k] >= PIECE_MARKET_CAP;
  const atStall = stall || capped;
  const coins = atStall ? pieceStallPrice(piece) : piecePrice(piece);
  const s = removePiece(state, id);
  const sold = today.map((n, i) => (i === k && !atStall ? n + 1 : n));
  return {
    state: { ...s, economy: { ...s.economy, coins: s.economy.coins + coins }, market: { ...s.market, day, sold, left: { ...s.market.left, sold: s.market.left.sold + 1 } } },
    ok: true, reason: null, op: 'sell', q: piece.q, coins, atStall,
  };
}

function pieceLiking(villagerId, kind) {
  const fav = PIECE_FAVOURITES[villagerId];
  return fav && fav[0] === kind ? 'exact' : fav && fav[1] === kind ? 'liked' : 'other';
}
const likingOf = (villagerId, piece, region) => (piece.kind === 'sketch' && piece.region !== region ? 'liked' : pieceLiking(villagerId, piece.kind));
const likingPoints = (state, liking) => PIECE_GIFT_POINTS[liking] * (festivalOnDay(dayIndex(state)) ? 2 : 1);
function piecePoints(state, villagerId, kind) {
  if (!Object.hasOwn(PIECE_FAVOURITES, villagerId) || !PIECE_KINDS.includes(kind)) return 0;
  return likingPoints(state, pieceLiking(villagerId, kind));
}
function giftReaction(state, villagerId, kind, day = dayIndex(state), liking = pieceLiking(villagerId, kind)) {
  const lines = GIFT_REACTIONS[liking];
  return lines[hashParts(state.world.seed, 'react', villagerId, day) % lines.length];
}

function givePiece(state, villagerId, id) {
  const day = dayIndex(state);
  const v = (VILLAGERS[state.player.region] ?? []).find((x) => x.id === villagerId);
  if (!v) return fail(state, 'notHere');
  const piece = heldPiece(state, id);
  if (!piece) return fail(state, 'unknownThing');
  if (piece.at !== bagOf(state).id) return fail(state, 'notInBag');
  const f = state.people.friends[villagerId];
  if (f.gifted === day) return fail(state, 'alreadyToday');
  if (leavesStock(state, piece)) return fail(state, 'placed');
  const liking = likingOf(villagerId, piece, state.player.region);
  const points = likingPoints(state, liking);
  const react = giftReaction(state, villagerId, piece.kind, day, liking);
  const s = removePiece(state, id);
  const entry = { villager: villagerId, kind: piece.kind, q: piece.q, day, react };
  return {
    state: {
      ...s,
      people: { ...s.people, friends: { ...s.people.friends, [villagerId]: { ...f, pts: f.pts + points, gifted: day } }, gifts: [entry, ...s.people.gifts].slice(0, GIFT_LOG_MAX) },
      market: { ...s.market, left: { ...s.market.left, given: s.market.left.given + 1 } },
    },
    ok: true, reason: null, op: 'give', q: piece.q, points, liking, react,
  };
}

const commissionsOf = (state, region) => state.market.open.filter((c) => c.region === region);
function commissionFits(c, piece) {
  if (piece.kind !== c.kind) return { ok: false, reason: 'wrongKind' };
  if (piece.q < c.minQ) return { ok: false, reason: 'tooPlain' };
  if (c.pal !== null && piece.pal !== c.pal) return { ok: false, reason: 'wrongPalette' };
  return { ok: true, reason: null };
}
function commissionReward(c, piece) {
  const seed = CROPS[REGION_CROPS[c.region][0]].seed;
  return { coins: COMMISSION_RULES.pay * piecePrice(piece), seed, seeds: SHOP[seed]?.per ?? 4, friend: COMMISSION_RULES.friend };
}

function newCommission(state, region, day) {
  const id = state.market.next;
  const rng = stream(state.world.seed, region, day, 'commission.' + id);
  const villager = VILLAGERS[region][intBelow(rng, VILLAGERS[region].length)].id;
  const kind = CRAFT_KINDS[intBelow(rng, CRAFT_KINDS.length)];
  const maxQ = isOwned(state, 'CR9') ? 3 : isOwned(state, 'CR8') ? 2 : 1;
  const minQ = intBelow(rng, maxQ + 1);
  const wantPal = intBelow(rng, 3) === 0;
  const pal = wantPal && paletteLimit(state) > 1 ? 1 : null;
  return { id, region, villager, kind, minQ, pal, day };
}
function addCommissions(state, region, day, n = 1) {
  if (!isOwned(state, 'VI5') || !REGION_LIST.includes(region)) return state;
  let s = state;
  for (let i = 0; i < n && commissionsOf(s, region).length < COMMISSION_RULES.openMax; i++) {
    const c = newCommission(s, region, day);
    s = withMarket(s, { open: [...s.market.open, c], next: s.market.next + 1 });
  }
  return s;
}
const refreshBoard = (state, region, day) => (day % COMMISSION_RULES.everyDays === 0 ? addCommissions(state, region, day, 1) : state);

function fillCommission(state, commissionId, pieceId) {
  if (!isOwned(state, 'VI5')) return fail(state, 'noBoard');
  const c = state.market.open.find((x) => x.id === commissionId);
  if (!c) return fail(state, 'noSuchCommission');
  if (c.region !== state.player.region) return fail(state, 'notHere');
  const piece = heldPiece(state, pieceId);
  if (!piece) return fail(state, 'unknownThing');
  if (piece.at !== bagOf(state).id) return fail(state, 'notInBag');
  const fit = commissionFits(c, piece);
  if (!fit.ok) return fail(state, fit.reason);
  if (leavesStock(state, piece)) return fail(state, 'placed');
  const r = commissionReward(c, piece);
  const gone = removePiece(state, pieceId); // its slot is free again, so the seed packet always has room (bag, else chest, else doorstep)
  const paid = addWithOverflow(gone, r.seed, r.seeds);
  if (!paid.ok) return fail(state, 'bagFull');
  const f = paid.state.people.friends[c.villager];
  const s = {
    ...paid.state,
    economy: { ...paid.state.economy, coins: paid.state.economy.coins + r.coins },
    people: { ...paid.state.people, friends: { ...paid.state.people.friends, [c.villager]: { ...f, pts: f.pts + r.friend } } },
    market: { ...paid.state.market, open: paid.state.market.open.filter((x) => x.id !== c.id), left: { ...paid.state.market.left, filled: paid.state.market.left.filled + 1 } },
  };
  return { state: s, ok: true, reason: paid.reason, op: 'commission', q: piece.q, coins: r.coins, seed: r.seed, seeds: r.seeds, friend: r.friend, placed: paid.placed };
}

const piecesLeft = (state) => state.market.left.sold + state.market.left.given + state.market.left.filled;

const STORE_TAB_IDS = ['bag', 'chest', 'doorstep', 'cupboard', 'pantry', 'wall', 'rack', 'gallery'];
const STORE_PLACE_TABS = { home: ['chest', 'doorstep', 'cupboard', 'pantry', 'wall'], rack: ['rack'], gallery: ['gallery'] };
const storeBoxOf = (state, name) => (name === 'bag' ? bagOf(state) : STORE_TAB_IDS.includes(name) ? containerOfKind(state, name) : null);
const storeTabsOf = (state, at) => ['bag', ...(STORE_PLACE_TABS[at] ?? []).filter((n) => n === 'wall' || n === 'chest' || n === 'doorstep' || !!storeBoxOf(state, n))];

// sim/sketch.js
const SKETCH_REASONS = ['noBench', 'sketched', 'sketchDay', 'piecesFull', 'bagFull', 'unknownThing'];

const sketchKey = (region, view, season, time) => `${region}.${view}.${season}.${time}`;

function sketchNow(state, view) {
  const region = state.player.region, species = Object.values(state.regions[region]?.species ?? {});
  const back = species.filter((s) => s.returned).length;
  return { region, view, season: dateOf(state).phase, time: dayPhaseOf(state.world.tick), r: species.length ? Math.floor((back * 8) / species.length) * 125 : 0 };
}

const sketchesToday = (state) => Object.values(state.pieces.drawn).filter((d) => d === dayIndex(state)).length;

function sketchCheck(state, view) {
  const no = (reason) => ({ ok: false, reason });
  if (!SKETCH_VIEWS.includes(view)) return no('unknownThing');
  if (view === 'bench' && !siteBuilt(state, state.player.region, 'bench')) return no('noBench');
  const now = sketchNow(state, view), last = state.pieces.drawn[sketchKey(now.region, view, now.season, now.time)];
  if (last !== undefined && dayIndex(state) - last < DAYS_PER_YEAR) return no('sketched');
  if (sketchesToday(state) >= SKETCHES_PER_DAY) return no('sketchDay');
  if (state.pieces.list.length >= MAX_PIECES) return no('piecesFull');
  return { ok: true, reason: null };
}

function makeSketch(state, view) {
  const can = sketchCheck(state, view);
  if (!can.ok) return { state, ok: false, reason: can.reason };
  const now = sketchNow(state, view), day = dayIndex(state);
  const made = addPieceWithOverflow(state, { kind: 'sketch', region: now.region, q: 0, pal: 0, pat: 0, day, view, season: now.season, time: now.time, r: now.r });
  if (!made.ok) return { state, ok: false, reason: made.reason };
  const drawn = Object.fromEntries(Object.entries(made.state.pieces.drawn).filter(([, d]) => day - d < DAYS_PER_YEAR)); // entries older than a year no longer matter
  drawn[sketchKey(now.region, view, now.season, now.time)] = day;
  return { state: { ...made.state, pieces: { ...made.state.pieces, drawn } }, ok: true, reason: made.reason, op: 'sketch', id: made.id, q: 0 };
}

const sketchesInBag = (state) => { const bag = bagOf(state); return state.pieces.list.filter((p) => p.kind === 'sketch' && p.at === bag.id); };

function paintSketch(state, { sketch, misses = 0, pal = 0, pat = 0, layer = false, seal = false }) {
  const p = pieceById(state, sketch), region = state.player.region, kind = CRAFT_OF_REGION[region];
  if (!p || p.kind !== 'sketch' || p.at !== bagOf(state).id || !CRAFT_KINDS.includes(kind)) return { state, ok: false };
  const { view, season, time, r, ...rest } = p;
  const painting = {
    ...rest, kind, region, q: craftQuality(state, { misses, layer, seal }),
    pal: Number.isInteger(pal) && pal >= 0 && pal < paletteLimit(state) ? pal : 0, pat: Number.isInteger(pat) && pat >= 0 && pat < patternLimit(state) ? pat : 0,
    day: dayIndex(state), from: { region: p.region, view, season, time, r },
  };
  return { state: { ...state, pieces: { ...state.pieces, list: state.pieces.list.map((x) => (x.id === p.id ? painting : x)) } }, ok: true, kind };
}

// sim/roles.js
const four = (a) => [a, a, a, a];
const halves = (dry, wet) => [dry, dry, wet, wet];
const ROLES = Object.freeze({
  ferry_woman: { role: 'ferry_hand', fish: true, make: halves(['rice', 1], ['veg', 1]), want: halves(['fish', 'thread'], ['rice', 'reed']), place: halves('landing', 'boat'), act: four('work') },
  print_maker: { role: 'printmaker', make: four(['thread', 1]), want: halves(['reed', 'rice'], ['reed', 'veg']), place: four('pole'), act: four('hang') },
  reed_boy: { role: 'reed_cutter', make: [['reed', 2], ['reed', 2], ['reed', 1], ['reed', 1]], want: halves(['rice', 'fish'], ['veg', 'thread']), place: four('reed'), act: four('gather') },
  old_fisher: { role: 'fisher', fish: true, make: [['ca_loc', 1], ['ca_ro', 1], ['ca_linh', 2], ['ca_linh', 2]], want: halves(['reed', 'rice'], ['reed', 'veg']), place: halves('water', 'boat'), act: halves('wait', 'net') },
  net_mender: { role: 'net_mender', make: four(['thread', 1]), want: halves(['fish_dried', 'veg'], ['fish_dried', 'seaweed']), place: four('net'), act: four('work') },
  silk_painter: { role: 'silk_painter', make: four(['thread', 1]), want: halves(['seaweed', 'rice'], ['oyster', 'rice']), place: four('frame'), act: four('hang') },
  boat_child: { role: 'raft_hand', fish: true, make: halves(['seaweed', 1], ['oyster', 1]), want: four(['rice', 'thread']), place: halves('buoy', 'skiff'), act: four('gather') },
  lamp_keeper: { role: 'fish_drier', make: four(['fish_dried', 1]), want: halves(['ca_nuc', 'seaweed'], ['ca_nuc', 'thread']), place: four('rack'), act: four('hangfish') },
  weaver: { role: 'weaver', make: four(['thread', 1]), want: four(['rice', 'herb']), place: ['wheel', 'wheel', 'line', 'wheel'], act: four('work') },
  terrace_farmer: { role: 'rice_grower', make: [['veg', 1], ['veg', 1], ['rice', 2], ['rice', 1]], want: [['thread', 'reed'], ['thread', 'herb'], ['reed', 'herb'], ['herb', 'thread']], place: four('paddy'), act: ['hoe', 'water', 'pick', 'sit'] },
  herb_girl: { role: 'herb_gatherer', make: [['herb', 2], ['herb', 2], ['herb', 1], ['herb', 1]], want: four(['rice', 'thread']), place: four('herb'), act: four('gather') },
  village_elder: { role: 'bamboo_mender', make: four(['reed', 1]), want: four(['rice', 'herb']), place: four('fence'), act: four('work') },
  lantern_maker: { role: 'lantern_maker', make: four(['reed', 1]), want: halves(['thread', 'tea'], ['thread', 'lotus_seed']), place: four('taper'), act: four('light') },
  lacquer_maker: { role: 'lacquer_maker', make: four(['thread', 1]), want: halves(['wood', 'veg'], ['wood', 'tea']), place: four('tray'), act: four('work') },
  garden_keeper: { role: 'lotus_gardener', make: [['lotus_seed', 1], ['lotus_seed', 1], ['fruit', 1], ['fruit', 1]], want: four(['reed', 'thread']), place: four('lotus'), act: ['water', 'water', 'prune', 'sweep'] },
  tea_seller: { role: 'tea_seller', make: halves(['herb', 1], ['tea', 1]), want: halves(['lotus_seed', 'wood'], ['lotus_seed', 'reed']), place: four('sweep'), act: four('sweep') },
});

const seasonOfDay = (day) => dateOfDay(day).phase;
const dayKindOf = (day) => (festivalOnDay(day) ? 'festival' : isMarketDay(day) ? 'market' : day % 7 === 3 ? 'rest' : 'work');
const roleMake = (id, season) => ({ item: ROLES[id].make[season][0], qty: ROLES[id].make[season][1] });
const roleWants = (id, season) => ROLES[id].want[season];

const indexIn = (id) => { for (const list of Object.values(VILLAGERS)) { const i = list.findIndex((v) => v.id === id); if (i >= 0) return i; } return 0; };

function routineAt(id, tick) {
  const day = dayIndex({ world: { tick } });
  const slot = dayPhaseOf(tick), kind = dayKindOf(day), season = seasonOfDay(day), r = ROLES[id];
  const at = (doing, place, act) => ({ slot, kind, doing, place, act });
  if (slot === 'night') return at('sleep', null, 'sit');
  if (slot === 'sunrise') return at('garden', null, null);
  if (slot === 'sunset') return at(kind === 'festival' ? 'festival' : 'evening', 'plaza', 'sit');
  if (kind === 'festival') return at('festival', 'plaza', 'sit');
  if (kind === 'market') return at('market', 'market', 'work');
  if (kind === 'rest') return at('rest', indexIn(id) % 2 ? 'water' : 'plaza', 'sit');
  return at('work', r.place[season], r.act[season]);
}

// sim/folk.js
const FOLK_TICKS = Object.freeze({ plant: 60, fill: 30, water: 30, harvest: 40, fish: 75, wood: 90, reeds: 90, sell: 45, buy: 45, work: 60, pick: 40, trim: 45, sow: 60 });
const FOLK_JOBS = Object.freeze(Object.keys(FOLK_TICKS));
const FOLK_PLOTS = 2;
const FOLK_SEEDS = 4;
const FOLK_REEDS_A_DAY = 3;
const WORK_A_DAY = 3;
const STOCK_MAX = 8;
const START_STOCK = 2;
const AMOUNT_MAX = 1e9; // only so that sums stay exact whole numbers; no real amount comes near it

const folkOf = (state, id) => state.folk.list.find((v) => v.id === id) ?? null;
const regionOfFolk = (id) => Object.keys(VILLAGERS).find((r) => VILLAGERS[r].some((v) => v.id === id)) ?? null;
const folkHere = (state, id) => VILLAGER_IDS.includes(id) && regionOfFolk(id) === state.player.region;
const putFolk = (state, v) => ({ ...state, folk: { ...state.folk, list: state.folk.list.map((x) => (x.id === v.id ? v : x)) } });
const bagHas = (bag, item, n) => Object.hasOwn(bag, item) && bag[item] >= n;
const bagPut = (bag, item, n) => { const out = { ...bag, [item]: (Object.hasOwn(bag, item) ? bag[item] : 0) + n }; if (out[item] <= 0) delete out[item]; return out; };

const folkCrops = (state) => (REGION_CROPS[state.player.region] ?? []).filter((c) => CROPS[c].ground === 'soil' && CROPS[c].phases.includes(phaseNow(state)));
function folkPrice(state, item) {
  const stall = !isMarketDay(dayIndex(state));
  if (Object.hasOwn(DISH_PRICE, item)) return dishUnit(item, { stall });
  const full = Object.hasOwn(ITEMS, item) ? ITEMS[item].sell : 0;
  return stall ? Math.floor(full / 2) : full;
}
const folkCrop = (state, plot) => cropState(state, { ...plot, region: state.player.region, x: -1, y: -1 });

const commonsFor = (state, job) => commonSpots(state.player.region).filter((spot) => {
  const c = commonState(state, state.player.region, spot);
  return job === 'pick' ? c.fruit > 0 : job === 'trim' ? c.stage === 'mature' && !c.pruned : !c.exists;
});

function folkEnsure(state) {
  const fresh = VILLAGERS[state.player.region].filter((v) => !folkOf(state, v.id));
  if (!fresh.length) return state;
  const crop = folkCrops(state)[0];
  const season = seasonOfDay(dayIndex(state));
  const list = fresh.map((v) => ({ id: v.id, coins: 0, bag: bagPut(crop ? { [CROPS[crop].seed]: FOLK_SEEDS } : {}, roleMake(v.id, season).item, START_STOCK), plots: Array(FOLK_PLOTS).fill(null), can: { fill: CAN_FILLS }, job: null, cut: { day: -1, n: 0 }, cast: { day: -1, n: 0 }, made: { day: -1, n: 0 } }));
  return { ...state, folk: { ...state.folk, list: [...state.folk.list, ...list] } };
}

const wetable = (state, p) => !!p && !p.wet && !CROPS[p.crop].rain && !folkCrop(state, p).ripe;
const soilSeed = (state, v, crop) => folkCrops(state).includes(crop) && bagHas(v.bag, CROPS[crop].seed, 1);
const wholeQty = (q) => Number.isInteger(q) && q > 0 && q <= 9999;
function folkCheck(state, v, job) {
  switch (job?.kind) {
    case 'plant':
      if (!hasInHand(state, v.id, 'hoe')) return 'your hoe is lent out';
      if (!v.plots.includes(null)) return 'no empty plot';
      if (job.crop) return soilSeed(state, v, job.crop) ? null : 'no seed of that in the bag, or it is out of season';
      return folkCrops(state).some((c) => soilSeed(state, v, c)) ? null : 'no seed of a crop in season';
    case 'fill':
      if (!hasInHand(state, v.id, 'can')) return 'you have no watering can in hand';
      return canFill(state, v.id) >= CAN_FILLS ? 'the can is already full' : null;
    case 'water':
      if (!v.plots.some((p) => wetable(state, p))) return 'nothing growing that needs water';
      if (!hasInHand(state, v.id, 'can')) return 'you have no watering can in hand';
      return canFill(state, v.id) > 0 ? null : 'the can is empty (fill it first)';
    case 'harvest': return v.plots.some((p) => p && folkCrop(state, p).ripe) ? null : 'nothing ripe';
    case 'fish': return hasInHand(state, v.id, 'line') ? null : 'your hand line is lent out';
    case 'wood': return wildIn(state).length ? null : 'no fallen branch lying';
    case 'reeds':
      if (!reedsStanding(state).length) return 'no reeds standing to cut';
      return v.cut.day === dayIndex(state) && v.cut.n >= FOLK_REEDS_A_DAY ? 'enough reeds cut today' : null;
    case 'sell':
      if (typeof job.item !== 'string' || !wholeQty(job.qty) || !bagHas(v.bag, job.item, job.qty)) return 'not that many in the bag';
      return folkPrice(state, job.item) > 0 ? null : 'the market does not buy that';
    case 'buy':
      if (!isMarketDay(dayIndex(state))) return 'the shop opens on market day only';
      if (typeof job.item !== 'string' || !Object.hasOwn(SHOP, job.item) || !wholeQty(job.qty)) return 'the shop does not sell that';
      if (!goodRegions(job.item).includes(state.player.region)) return 'the shop in this village does not sell that';
      return v.coins >= SHOP[job.item].buy * job.qty ? null : 'not enough coins';
    case 'pick': return commonsFor(state, 'pick').length ? null : 'no fruit on the common trees';
    case 'trim': return commonsFor(state, 'trim').length ? null : 'no common tree needs pruning';
    case 'sow':
      if (!bagHas(v.bag, 'sapling', 1)) return 'no sapling in the bag';
      return commonsFor(state, 'sow').length ? null : 'no free spot for a common tree';
    case 'work': {
      const day = dayIndex(state), kindOfDay = dayKindOf(day);
      if (kindOfDay === 'rest' || kindOfDay === 'festival') return 'today is a day of rest';
      if (v.made.day === day && v.made.n >= WORK_A_DAY) return 'enough work for today';
      return (v.bag[roleMake(v.id, seasonOfDay(day)).item] ?? 0) >= STOCK_MAX ? 'there is stock enough already' : null;
    }
    default: return 'no such work';
  }
}

const folkNo = (state, reason) => ({ state, result: { ok: false, reason } });
const folkYes = (state, extra = {}) => ({ state, result: { ok: true, reason: null, ...extra } });

function folkStart(state, id, job) {
  const v = folkHere(state, id) ? folkOf(state, id) : null;
  if (!v) return folkNo(state, 'no such villager here');
  const why = folkCheck(state, v, job);
  if (why) return folkNo(state, why);
  const kind = job.kind;
  const rec = { kind, ...(job.asked ? { asked: true } : {}), ...(kind === 'plant' && job.crop ? { crop: job.crop } : {}), ...(kind === 'sell' || kind === 'buy' ? { item: job.item, qty: job.qty } : {}), until: state.world.tick + FOLK_TICKS[kind] };
  return folkYes(putFolk(state, { ...v, job: rec }));
}
function folkStop(state, id) {
  const v = folkHere(state, id) ? folkOf(state, id) : null;
  return v && v.job ? folkYes(putFolk(state, { ...v, job: null })) : folkNo(state, 'nothing to stop');
}

function folkFinish(state, id) {
  const v = folkHere(state, id) ? folkOf(state, id) : null;
  if (!v || !v.job) return folkNo(state, 'nothing to finish');
  if (state.world.tick < v.job.until) return folkNo(state, 'not yet');
  const job = v.job;
  const why = folkCheck(state, v, job);
  const idle = { ...v, job: null };
  if (why) return { state: putFolk(state, idle), result: { ok: false, reason: why, kind: job.kind, delta: { coins: 0, items: {} } } };
  const day = dayIndex(state);
  const delta = { coins: 0, items: {} };
  const got = (bag, item, n) => { delta.items[item] = (delta.items[item] ?? 0) + n; return bagPut(bag, item, n); };
  let s = state;
  let next = idle;
  if (job.kind === 'plant') {
    const crop = job.crop ?? folkCrops(state).find((c) => soilSeed(state, v, c));
    const at = v.plots.indexOf(null);
    const planted = CROPS[crop].calendar ? day : state.regions[state.player.region].localDay;
    next = { ...idle, bag: got(idle.bag, CROPS[crop].seed, -1), plots: idle.plots.map((p, i) => (i === at ? { crop, planted, wet: 0 } : p)) };
  } else if (job.kind === 'water') {
    const at = v.plots.findIndex((p) => wetable(state, p));
    s = pourCan(s, id);
    next = { ...folkOf(s, id), job: null, plots: idle.plots.map((p, i) => (i === at ? { ...p, wet: 1 } : p)) };
  } else if (job.kind === 'fill') {
    s = filledCan(s, id);
    next = { ...folkOf(s, id), job: null };
  } else if (job.kind === 'harvest') {
    const at = v.plots.findIndex((p) => p && folkCrop(state, p).ripe);
    const def = CROPS[v.plots[at].crop];
    next = { ...idle, bag: got(got(idle.bag, def.item, def.yield), def.seed, 1), plots: idle.plots.map((p, i) => (i === at ? null : p)) };
  } else if (job.kind === 'fish') {
    const n = v.cast.day === day ? v.cast.n : 0;
    const castNo = 100000 + VILLAGER_IDS.indexOf(id) * 1000 + n; // its own numbers: the player's catches never move
    let bag = idle.bag;
    for (const i of rollCatch(state.world.seed, state.player.region, day, castNo, dayPartOf(state.world.tick), phaseNow(state), habitatOf(state, state.player.region), { line: 1 })) bag = got(bag, i, 1);
    next = { ...idle, bag, cast: { day, n: n + 1 } };
  } else if (job.kind === 'wood') {
    const region = state.player.region;
    const [x, y] = wildIn(state)[0];
    s = { ...s, land: { ...s.land, wild: s.land.wild.map((r) => (r.region === region ? { region, tiles: r.tiles.filter(([a, b]) => !(a === x && b === y)) } : r)) } };
    next = { ...idle, bag: got(idle.bag, 'wood', 1) };
  } else if (job.kind === 'reeds') {
    next = { ...idle, bag: got(idle.bag, 'reed', REED_YIELD), cut: { day, n: (v.cut.day === day ? v.cut.n : 0) + 1 } };
    s = commonPicked(s, state.player.region, reedsStanding(state)[0]);
  } else if (job.kind === 'pick' || job.kind === 'trim' || job.kind === 'sow') {
    const region = state.player.region, spot = commonsFor(state, job.kind)[0];
    if (job.kind === 'pick') {
      next = { ...idle, bag: got(idle.bag, 'fruit', commonState(state, region, spot).fruit) };
      s = commonPicked(s, region, spot);
    } else if (job.kind === 'trim') {
      next = { ...idle, bag: got(idle.bag, 'wood', 1) };
      s = commonPruned(s, region, spot);
    } else {
      next = { ...idle, bag: got(idle.bag, 'sapling', -1) };
      s = commonPlanted(s, region, spot);
    }
  } else if (job.kind === 'work') {
    const made = roleMake(id, seasonOfDay(day));
    next = { ...idle, bag: got(idle.bag, made.item, Math.min(made.qty, STOCK_MAX - (v.bag[made.item] ?? 0))), made: { day, n: (v.made.day === day ? v.made.n : 0) + 1 } };
  } else if (job.kind === 'sell') {
    delta.coins = folkPrice(state, job.item) * job.qty;
    next = { ...idle, coins: idle.coins + delta.coins, bag: got(idle.bag, job.item, -job.qty) };
  } else {
    const def = SHOP[job.item];
    delta.coins = -def.buy * job.qty;
    next = { ...idle, coins: idle.coins + delta.coins, bag: got(idle.bag, job.item, job.qty * (def.per ?? 1)) };
  }
  return folkYes(putFolk(s, next), { kind: job.kind, delta, ...(job.item ? { item: job.item, qty: job.qty } : {}) });
}

function dealSide(side) {
  const coins = side?.coins ?? 0;
  if (!Number.isInteger(coins) || coins < 0 || coins > AMOUNT_MAX) return null;
  const items = {};
  const raw = side?.items ?? {};
  if (typeof raw !== 'object' || Array.isArray(raw)) return null;
  for (const k of Object.keys(raw).sort()) {
    const n = raw[k];
    if (!STACK_IDS.includes(k) || !Number.isInteger(n) || n < 0 || n > AMOUNT_MAX) return null;
    if (n > 0) items[k] = n;
  }
  return { coins, items };
}
const emptySide = (d) => d.coins === 0 && Object.keys(d.items).length === 0;
function holds(state, who, side) {
  if (who === 'player') return state.economy.coins >= side.coins && Object.entries(side.items).every(([i, n]) => countOf(state, i) >= n);
  const v = folkOf(state, who);
  return !!v && v.coins >= side.coins && Object.entries(side.items).every(([i, n]) => bagHas(v.bag, i, n));
}
function moveSide(state, from, to, side) {
  if (!holds(state, from, side)) return null;
  let s = state;
  let placed = null;
  if (from === 'player') {
    s = { ...s, economy: { ...s.economy, coins: s.economy.coins - side.coins } };
    for (const [i, n] of Object.entries(side.items)) { const next = addItem(s, i, -n); if (next === s) return null; s = next; }
  } else {
    const v = folkOf(s, from);
    let bag = v.bag;
    for (const [i, n] of Object.entries(side.items)) bag = bagPut(bag, i, -n);
    s = putFolk(s, { ...v, coins: v.coins - side.coins, bag });
  }
  if (to === 'player') {
    s = { ...s, economy: { ...s.economy, coins: s.economy.coins + side.coins } };
    for (const [i, n] of Object.entries(side.items)) {
      const r = addWithOverflow(s, i, n);
      if (!r.ok) return null;
      s = r.state;
      if (r.reason) placed = r.reason === 'toDoorstep' || placed === 'toDoorstep' ? 'toDoorstep' : r.reason;
    }
  } else {
    const v = folkOf(s, to);
    if (!v) return null;
    let bag = v.bag;
    for (const [i, n] of Object.entries(side.items)) bag = bagPut(bag, i, n);
    s = putFolk(s, { ...v, coins: v.coins + side.coins, bag });
  }
  return { state: s, placed };
}
function swapDeal(state, villager, to, give, want) {
  const a = moveSide(state, villager, to, give);
  const b = a && moveSide(a.state, to, villager, want);
  return b ? { state: b.state, placed: a.placed } : null;
}

const folkSwap = (state, villager, give, want) => swapDeal(state, villager, 'player', give, want);

function folkGift(state, from, to, side) {
  const d = dealSide(side);
  if (!d || emptySide(d) || from === to || !folkHere(state, to) || !folkOf(state, to) || (from !== 'player' && (!folkHere(state, from) || !folkOf(state, from)))) return folkNo(state, 'not a gift that can be made');
  const r = moveSide(state, from, to, d);
  return r ? folkYes(r.state) : folkNo(state, 'not enough to give');
}

const dropOffer = (state, id) => ({ ...state, folk: { ...state.folk, offers: state.folk.offers.filter((o) => o.id !== id) } });
function loanTerms(state, villager, to, loan) {
  const { from, thing, qty = 1 } = loan ?? {};
  const other = from === villager ? to : from === to ? villager : null;
  return other !== null && canLend(state, from, thing, qty) ? { from, to: other, thing, qty } : null;
}
function folkLend(state, from, to, thing, qty = 1) {
  if (to === 'player' || !folkHere(state, to) || (from !== 'player' && !folkHere(state, from))) return folkNo(state, 'not a loan that can be made');
  const r = lend(state, from, to, thing, qty);
  return r.result.ok ? r : folkNo(state, 'that cannot be lent now');
}

function folkPropose(state, { villager, to = 'player', by = 'villager', give, want, loan }) {
  const g = dealSide(give);
  const w = dealSide(want);
  const l = loan ? loanTerms(state, villager, to, loan) : null;
  if ((loan && !l) || !g || !w || (emptySide(g) && emptySide(w) && !l) || (l && !(emptySide(g) && emptySide(w))) || !folkHere(state, villager) || !folkOf(state, villager) || villager === to) return folkNo(state, 'not a deal that can be offered');
  if (to !== 'player' && (by !== 'villager' || !folkHere(state, to) || !folkOf(state, to))) return folkNo(state, 'no such villager here');
  if (by !== 'player' && by !== 'villager') return folkNo(state, 'not a deal that can be offered');
  if (by === 'villager' ? !holds(state, villager, g) : !holds(state, 'player', w)) return folkNo(state, 'not enough to offer');
  const id = state.folk.next;
  const offers = state.folk.offers.filter((o) => !(o.villager === villager && o.to === to));
  const offer = { id, villager, to, by, give: g, want: w, ...(l ? { loan: l } : {}), state: by === 'villager' && to === 'player' ? 'open' : 'asked' };
  return folkYes({ ...state, folk: { ...state.folk, offers: [...offers, offer], next: id + 1 } }, { id });
}
const offerById = (state, id) => state.folk.offers.find((o) => o.id === id) ?? null;

function folkAnswer(state, villager, id, accept) {
  const o = offerById(state, id);
  if (!o || !folkHere(state, o.villager)) return folkNo(state, 'no such offer');
  const answers = o.state === 'asked' && (o.by === 'player' ? o.villager === villager : o.to === villager);
  if (!accept) return answers || o.villager === villager || o.to === villager ? folkYes(dropOffer(state, id), { offer: o, done: false }) : folkNo(state, 'no such offer');
  if (!answers) return folkNo(state, 'no such offer');
  if (!holds(state, o.villager, o.give) || (o.loan && !canLend(state, o.loan.from, o.loan.thing, o.loan.qty))) return { state: dropOffer(state, id), result: { ok: false, reason: 'the giver no longer has it', offer: o } };
  if (o.loan && o.to !== 'player') {
    const r = lend(state, o.loan.from, o.loan.to, o.loan.thing, o.loan.qty);
    return r.result.ok ? folkYes(dropOffer(r.state, id), { offer: o, done: true }) : folkNo(state, 'that cannot be lent now');
  }
  if (o.to === 'player') return folkYes({ ...state, folk: { ...state.folk, offers: state.folk.offers.map((x) => (x.id === id ? { ...x, state: 'open' } : x)) } }, { offer: o, done: false });
  const r = swapDeal(state, o.villager, o.to, o.give, o.want);
  return r ? folkYes(dropOffer(r.state, id), { offer: o, done: true }) : folkNo(state, 'not enough for that');
}

function offerAccept(state, id) {
  const o = offerById(state, id);
  if (!o || o.state !== 'open' || o.to !== 'player' || !folkHere(state, o.villager)) return folkNo(state, 'gone');
  if (!holds(state, o.villager, o.give)) return { state: dropOffer(state, id), result: { ok: false, reason: 'theyLack', offer: o } };
  if (!holds(state, 'player', o.want)) return { state, result: { ok: false, reason: 'youLack', offer: o } };
  if (o.loan) {
    if (!canLend(state, o.loan.from, o.loan.thing, o.loan.qty)) return o.loan.from === 'player' ? { state, result: { ok: false, reason: 'youLack', offer: o } } : { state: dropOffer(state, id), result: { ok: false, reason: 'theyLack', offer: o } };
    const l = lend(state, o.loan.from, o.loan.to, o.loan.thing, o.loan.qty);
    return l.result.ok ? folkYes(dropOffer(l.state, id), { offer: o, placed: null }) : { state, result: { ok: false, reason: 'youLack', offer: o } };
  }
  const r = swapDeal(state, o.villager, 'player', o.give, o.want);
  return r ? folkYes(dropOffer(r.state, id), { offer: o, placed: r.placed }) : folkNo(state, 'youLack');
}
function offerDecline(state, id) {
  const o = offerById(state, id);
  return o && o.to === 'player' ? folkYes(dropOffer(state, id), { offer: o }) : folkNo(state, 'gone');
}

function folkAction(state, a) {
  switch (a.type) {
    case 'folkEnsure': return { state: folkEnsure(state), result: null };
    case 'folkStart': return folkStart(state, a.villager, a.job);
    case 'folkStop': return folkStop(state, a.villager);
    case 'folkFinish': return folkFinish(state, a.villager);
    case 'folkGift': return folkGift(state, a.from, a.to, a.side);
    case 'folkLend': return folkLend(state, a.from, a.to, a.thing, a.qty);
    case 'folkPropose': return folkPropose(state, a);
    case 'folkAnswer': return folkAnswer(state, a.villager, a.id, a.accept === true);
    case 'offerAccept': return offerAccept(state, a.id);
    default: return offerDecline(state, a.id); // 'offerDecline'
  }
}

// sim/rolelife.js
const KEEP_STOCK = 3;
const WANT_MAX = 6;
const COIN_CAP = 150;

const worthOf = (item) => (Object.hasOwn(ITEMS, item) ? ITEMS[item].sell : 0);
const askPrice = (item) => Math.ceil((worthOf(item) * 3) / 2);
const bidPrice = (item) => worthOf(item);

const wantsOf = (state, id) => roleWants(id, seasonOfDay(dayIndex(state)));
function stockOf(state, id) {
  const v = folkOf(state, id);
  if (!v) return [];
  const wants = wantsOf(state, id);
  return Object.keys(v.bag).sort().filter((i) => worthOf(i) > 0 && !wants.includes(i)).map((item) => ({ item, qty: v.bag[item], price: askPrice(item) }));
}

const regionOfRole = (id) => Object.keys(VILLAGERS).find((r) => VILLAGERS[r].some((v) => v.id === id)) ?? null;
const lives = (state, id) => state.folk.modes[id] !== 'static';
const tradeNo = (state, reason) => ({ state, result: { ok: false, reason } });

function roleTrade(state, a) {
  const { villager: id, side, item, get } = a, qty = a.qty ?? 1;
  const v = VILLAGER_IDS.includes(id) && regionOfRole(id) === state.player.region && lives(state, id) ? folkOf(state, id) : null;
  if (!v || !Number.isInteger(qty) || qty < 1 || qty > 99) return tradeNo(state, 'gone');
  const wants = wantsOf(state, id), stock = stockOf(state, id);
  let give, want;
  if (side === 'buy') {
    const s = stock.find((x) => x.item === item);
    if (!s || s.qty < qty) return tradeNo(state, 'theyLack');
    give = { coins: 0, items: { [item]: qty } };
    want = { coins: s.price * qty, items: {} };
  } else if (side === 'sell' || side === 'swap') {
    if (!wants.includes(item)) return tradeNo(state, 'notWanted');
    const s = side === 'swap' ? stock.find((x) => x.item === get) : null;
    if (side === 'swap' && !s) return tradeNo(state, 'theyLack');
    const n = s ? Math.ceil(s.price / bidPrice(item)) : qty;
    if ((v.bag[item] ?? 0) + n > WANT_MAX) return tradeNo(state, 'full');
    give = s ? { coins: 0, items: { [get]: 1 } } : { coins: bidPrice(item) * n, items: {} };
    want = { coins: 0, items: { [item]: n } };
    if (v.coins < give.coins) return tradeNo(state, 'theyPoor');
  } else return tradeNo(state, 'gone');
  const r = folkSwap(state, id, give, want);
  return r ? { state: r.state, result: { ok: true, reason: null, placed: r.placed, give, want } } : tradeNo(state, 'youLack');
}

function neighbourDeals(state, auto) {
  if (dayPhaseOf(state.world.tick) !== 'sunset') return state;
  let s = state;
  const here = VILLAGERS[s.player.region].map((v) => v.id).filter(auto);
  for (const buyer of here) {
    for (const w of wantsOf(s, buyer)) {
      const b = folkOf(s, buyer);
      if (!b || (b.bag[w] ?? 0) > 0 || s.folk.offers.some((o) => o.to === buyer)) continue;
      const seller = here.find((id) => id !== buyer && (folkOf(s, id)?.bag[w] ?? 0) >= 2 && !wantsOf(s, id).includes(w));
      if (!seller) continue;
      const swap = Object.keys(b.bag).sort().find((i) => i !== w && b.bag[i] >= 2 && worthOf(i) > 0 && worthOf(i) <= worthOf(w) && !wantsOf(s, buyer).includes(i));
      const pay = b.coins >= bidPrice(w) ? { coins: bidPrice(w) } : swap ? { items: { [swap]: 1 } } : null;
      if (pay) s = folkPropose(s, { villager: seller, to: buyer, by: 'villager', give: { items: { [w]: 1 } }, want: pay, loan: undefined }).state;
    }
  }
  return s;
}

function roleDayEnd(state, day) {
  if (!state.folk.list.length) return state;
  const season = seasonOfDay(day), kind = dayKindOf(day);
  const list = state.folk.list.map((v) => {
    if (!lives(state, v.id) || !Object.hasOwn(ROLES, v.id)) return v;
    const bag = { ...v.bag };
    let coins = v.coins;
    const wants = roleWants(v.id, season);
    if (regionOfRole(v.id) !== state.player.region && (kind === 'work' || kind === 'market')) {
      const { item, qty } = roleMake(v.id, season);
      const made = Math.min(STOCK_MAX - (bag[item] ?? 0), qty * WORK_A_DAY);
      if (made > 0) bag[item] = (bag[item] ?? 0) + made;
      if (kind === 'market') for (const i of Object.keys(bag).sort()) {
        if (wants.includes(i) || worthOf(i) <= 0) continue;
        const n = Math.min(bag[i] - KEEP_STOCK, Math.floor((COIN_CAP - coins) / worthOf(i)));
        if (n > 0) { bag[i] -= n; coins += n * worthOf(i); }
      }
    }
    const used = wants.find((i) => bag[i] > 0);
    if (used) { bag[used] -= 1; if (!bag[used]) delete bag[used]; }
    return { ...v, coins, bag };
  });
  return { ...state, folk: { ...state.folk, list } };
}

// sim/routine.js
const FOLK_MODES = Object.freeze(['static', 'auto', 'request', 'free']);
const ROUTINE_EVERY = 30;
const AUTO_CASTS_A_DAY = 3;
const LEFT_FOR_OTHERS = 2;

const modeOf = (state, id) => state.folk.modes?.[id] ?? 'auto';
const effectiveMode = (state, id) => { const m = modeOf(state, id); return (m === 'request' || m === 'free') && !state.folk.ai ? 'auto' : m; };
const activeHere = (state) => VILLAGERS[state.player.region].map((v) => v.id).filter((id) => modeOf(state, id) !== 'static');
const routineNeeded = (state) => activeHere(state).length > 0;

function setFolkMode(state, villager, mode) {
  const ids = villager === '*' ? VILLAGER_IDS : VILLAGER_IDS.includes(villager) ? [villager] : [];
  if (!ids.length || !FOLK_MODES.includes(mode)) return { state, result: { ok: false, reason: 'no such mode' } };
  const modes = { ...state.folk.modes };
  for (const id of ids) modes[id] = mode;
  let s = { ...state, folk: { ...state.folk, modes } };
  if (routineNeeded(s)) s = folkEnsure(s);
  return { state: s, result: { ok: true, reason: null } };
}

function routineJob(state, v) {
  const can = (job) => !folkCheck(state, v, job);
  const slot = dayPhaseOf(state.world.tick), day = dayIndex(state), kind = dayKindOf(day);
  if (slot === 'sunset' || slot === 'night' || (kind === 'festival' && slot !== 'sunrise')) return null; // the garden is still watered on a festival morning
  if (can({ kind: 'harvest' })) return { kind: 'harvest' };
  if (can({ kind: 'water' })) return { kind: 'water' };
  if (v.plots.some((p) => p && !p.wet && !CROPS[p.crop].rain) && can({ kind: 'fill' }) && v.can.fill === 0) return { kind: 'fill' };
  const spare = folkCrops(state).find((c) => !((v.bag[CROPS[c].item] ?? 0) >= STOCK_MAX) && can({ kind: 'plant', crop: c })); // no more of a crop they already hold plenty of
  if (spare) return { kind: 'plant', crop: spare };
  if (slot !== 'day') return null;
  const open = (job) => commonsFor(state, job).length - state.folk.list.filter((o) => o.job?.kind === job && Object.hasOwn(ROLES, o.id)).length;
  const free = open('sow');
  if (kind === 'market') {
    if (free > LEFT_FOR_OTHERS && !(v.bag.sapling > 0) && v.coins >= SHOP.sapling.buy) return { kind: 'buy', item: 'sapling', qty: 1 };
    const wants = wantsOf(state, v.id);
    for (const item of Object.keys(v.bag).sort()) {
      const price = folkPrice(state, item);
      const qty = price > 0 && !wants.includes(item) ? Math.min(9999, v.bag[item] - KEEP_STOCK, Math.floor((COIN_CAP - v.coins) / price)) : 0;
      if (qty > 0) return { kind: 'sell', item, qty };
    }
    const seeds = folkCrops(state).map((c) => CROPS[c].seed);
    const seed = seeds.find((i) => Object.hasOwn(SHOP, i) && v.coins >= SHOP[i].buy);
    if (seed && !seeds.some((i) => v.bag[i] > 0)) return { kind: 'buy', item: seed, qty: 1 };
  }
  if (!(v.bag.fruit >= 2) && open('pick') > LEFT_FOR_OTHERS && can({ kind: 'pick' })) return { kind: 'pick' };
  if (!(v.bag.wood >= 1) && open('trim') > LEFT_FOR_OTHERS && can({ kind: 'trim' })) return { kind: 'trim' };
  if (free > LEFT_FOR_OTHERS && can({ kind: 'sow' })) return { kind: 'sow' };
  if (!(v.bag.reed >= 2) && reedsStanding(state).length - state.folk.list.filter((o) => o.job?.kind === 'reeds').length > LEFT_FOR_OTHERS && can({ kind: 'reeds' })) return { kind: 'reeds' };
  if (kind === 'rest') return null;
  const fishStock = FISH_IDS.reduce((n, i) => n + (v.bag[i] ?? 0), 0);
  if (ROLES[v.id].fish && fishStock < STOCK_MAX && (v.cast.day !== day || v.cast.n < AUTO_CASTS_A_DAY) && can({ kind: 'fish' })) return { kind: 'fish' };
  return can({ kind: 'work' }) ? { kind: 'work' } : null;
}

function routineStep(state) {
  let s = folkEnsure(state);
  for (const o of s.folk.offers) { // a neighbour asks an automatic villager: the same fixed rules
    if (o.state !== 'asked' || o.by !== 'villager' || o.to === 'player' || effectiveMode(s, o.to) !== 'auto') continue;
    const yes = routineAnswer(s, o.to, { give: o.want, want: o.give, loan: o.loan });
    const r = folkAnswer(s, o.to, o.id, yes);
    s = r.state;
  }
  s = neighbourDeals(s, (id) => effectiveMode(s, id) === 'auto');
  for (const id of activeHere(s)) {
    const mode = effectiveMode(s, id);
    if (mode === 'free') continue;
    let v = folkOf(s, id);
    if (v.job && s.world.tick >= v.job.until && (!v.job.asked || !s.folk.ai)) { s = folkFinish(s, id).state; v = folkOf(s, id); }
    if (!v.job) { const job = routineJob(s, v); if (job) s = folkStart(s, id, job).state; }
  }
  return s;
}

const fullWorth = (item) => (Object.hasOwn(DISH_PRICE, item) ? DISH_PRICE[item] : Object.hasOwn(ITEMS, item) && ITEMS[item].sell ? ITEMS[item].sell : Object.hasOwn(SHOP, item) ? Math.ceil(SHOP[item].buy / (SHOP[item].per ?? 1)) : 0);
function routineAnswer(state, id, offer, forPlayer = false) {
  const v = folkOf(state, id);
  if (offer.loan) {
    if (offer.loan.from !== id) return true;
    if (thingKind(offer.loan.thing) !== 'tool' || v.job || !canLend(state, id, offer.loan.thing, 1)) return false;
    return !(offer.loan.thing === 'can' && v.plots.some((p) => p && !p.wet && !CROPS[p.crop].rain));
  }
  const wants = wantsOf(state, id);
  const given = offer.give.coins + Object.entries(offer.give.items).reduce((n, [i, q]) => n + (forPlayer && Object.hasOwn(ITEMS, i) && ITEMS[i].sell ? askPrice(i) : fullWorth(i)) * q, 0);
  const got = offer.want.coins + Object.entries(offer.want.items).reduce((n, [i, q]) => n + (wants.includes(i) ? fullWorth(i) : folkPrice(state, i)) * q, 0);
  return got >= given;
}

// sim/world.js
const withRegion = (state, id, patch) => ({ ...state, regions: { ...state.regions, [id]: { ...state.regions[id], ...patch } } });
const todaysAct = (region, day) => (region.act.day === day ? region.act : { day, n: 0, played: false });

const addLetter = (s, letter) => ({ ...s, people: { ...s.people, letters: [...s.people.letters, letter] } });

function notePlayed(state, day = dayIndex(state)) {
  const r = state.regions[state.player.region];
  const a = todaysAct(r, day);
  return a.played && r.act.day === day ? state : withRegion(state, state.player.region, { act: { ...a, day, played: true } });
}

function noteAction(state, day) {
  const r = state.regions[state.player.region];
  const a = todaysAct(r, day);
  return withRegion(state, state.player.region, { act: { ...a, day, n: a.n + 1, played: true } });
}

function noteActions(state, day, n) {
  const r = state.regions[state.player.region];
  const a = todaysAct(r, day);
  return withRegion(state, state.player.region, { act: { ...a, day, n: a.n + n, played: true } });
}

function applyTend(state, kind) {
  const r = state.regions[state.player.region];
  const def = CONTENT[state.player.region].tend[kind];
  if (def.grow === 0 && def.feature) return withRegion(state, state.player.region, { features: { ...r.features, [def.feature]: r.features[def.feature] + 1 } });
  if (def.feature) return withRegion(state, state.player.region, { planted: [...r.planted, { kind, day: r.localDay }] });
  return state;
}

function creditDay(state, id, day) {
  const r0 = state.regions[id];
  const a = r0.act;
  if (a.day !== day || !a.played) return state;
  const base = a.base ?? { pressure: r0.pressure, species: r0.species };
  let s = state;
  let dawn = a.dawn === true;
  const jobs = doneFlags(r0, day).slice(0, JOBS_PER_DAY).filter(Boolean).length;
  const tends = Math.max(0, a.n - jobs);
  if (tends === 0 && !dawn) {
    const prev = s.player.region;
    s = { ...s, player: { ...s.player, region: id } }; // applyTend works on the active region
    const kind = careKind({ ...r0, species: base.species, orchard: orchardBonus(s, id) }, id);
    if (kind) { s = applyTend(s, kind); dawn = true; }
    s = { ...s, player: { ...s.player, region: prev } };
  }
  const r = s.regions[id];
  const pressure = calmPressure(base.pressure, Math.min(tends + JOB_WEIGHT * jobs, T_MAX));
  return withRegion(s, id, { pressure, species: updateSpecies({ ...r, species: base.species, orchard: orchardBonus(s, id) }, id, pressure), act: { ...r.act, base, dawn } });
}

function enterRegion(state, regionId, day) {
  if (!REGION_LIST.includes(regionId) || regionId === state.player.region) return state;
  const left = leaveFloorPieces(state, state.player.region); // what is set out on the floor here stays here; only the bag travels
  let s = withRegion(creditDay(left, left.player.region, day), left.player.region, { lastDay: day });
  const r = s.regions[regionId];
  const gap = Math.max(0, day - r.lastDay);
  const adv = Math.min(gap, CATCHUP_MAX_DAYS);
  s = sproutDays(s, regionId, r.localDay, r.localDay + adv); // the days away let weeds sprout, at most the cap (design 7)
  s = wildSeeded(s, regionId) ? sproutWildDays(s, regionId, r.localDay, r.localDay + adv) : seedWild(s, regionId, r.localDay + adv); // and branches fall; the first visit lays the first ones (sim/wild.js)
  s = withRegion(s, regionId, { localDay: r.localDay + adv, lastDay: day });
  return { ...s, player: { ...s.player, region: regionId } };
}

function act(state, action) {
  return actWithResult(state, action).state;
}

const noResult = (state) => ({ state, result: null });
const overflowResult = (r) => ({ ok: r.ok, reason: r.reason, placed: r.placed ?? null });

function actWithResult(state, action) {
  if (!action || typeof action !== 'object') return noResult(state);
  const day = dayIndex(state);
  const r = state.regions[state.player.region];
  switch (action.type) {
    case 'tend': {
      const tend = CONTENT[state.player.region].tend;
      if (typeof action.kind !== 'string' || !Object.hasOwn(tend, action.kind)) return noResult(state);
      return noResult(noteAction(applyTend(state, action.kind), day));
    }
    case 'completeJob': {
      const i = action.index;
      if (!Number.isInteger(i) || i < 0 || i >= JOBS_PER_DAY) return noResult(state);
      const flags = doneFlags(r, day);
      if (flags[i]) return noResult(state);
      const job = jobsFor(state.world.seed, state.player.region, day)[i];
      const done = flags.map((f, k) => (k === i ? 1 : f));
      const paid = addWithOverflow(state, job.reward, 1); // a reward that does not fit goes to the home chest, then the doorstep basket (C3): a job is never blocked
      if (!paid.ok) return { state, result: overflowResult(paid) };
      const credited = noteAction(withRegion(paid.state, state.player.region, { jobs: { day, done } }), day);
      const counted = job.kind === COUNTER_JOBS.netsMended ? bumpCounter(credited, 'netsMended') : credited; // the tree's milestone "a net mended once" (WA7)
      return { state: makeTraces(counted, job.kind, day).state, result: overflowResult(paid) }; // the world stays changed for a day or two (design 9B); cosmetic: the reward and the counting above are the same with or without it
    }
    case 'sell': return noResult(isMarketDay(day) ? sell(state, action.item, action.qty) : state);
    case 'stallSell': return noResult(sell(state, action.item, action.qty, { stall: true }));
    case 'sellDish': return noResult(isMarketDay(day) ? sellDish(state, action.dish, action.qty) : state); // D12b: dishes sell like items, from the bag only
    case 'stallSellDish': return noResult(sellDish(state, action.dish, action.qty, { stall: true }));
    case 'sellDishToVillager': return sellDishToVillager(state, action.villager, action.dish);
    case 'buy': { if (!isMarketDay(day)) return noResult(state); const b = buyWithResult(state, action.item, action.qty); return { state: b.state, result: b.result }; }
    case 'enterRegion': return noResult(enterRegion(state, action.regionId, day));
    case 'readLetter': {
      const i = state.people.letters.findIndex((l) => l.id === action.id);
      if (i < 0 || state.people.letters[i].read) return noResult(state);
      const s = { ...state, people: { ...state.people, letters: state.people.letters.map((l, k) => (k === i ? { ...l, read: true } : l)) } };
      return noResult(action.id === TRAVEL_MILESTONE_LETTER ? { ...s, progress: { ...s.progress, travel: { ...s.progress.travel, unlocked: true } } } : s);
    }
    case 'travel': { // by ticket, after the milestone letter; the way home is free (FR-14)
      if (!travelCheck(state, action.regionId).ok) return noResult(state);
      const cost = ticketCost(action.regionId, homeOf(state));
      const spent = cost > 0 ? addItem(state, 'ticket', -cost) : state;
      const paid = { ...spent, progress: { ...spent.progress, travel: { ...spent.progress.travel, trips: spent.progress.travel.trips + 1 } } };
      return noResult(enterRegion(paid, action.regionId, day));
    }
    case 'talk': return noResult(talk(state, action.id));
    case 'gift': { // a cooked dish for a neighbour; the spice shelf (CR6) garnishes it with one more friendship point
      const g = gift(state, action.id, action.dish);
      if (g === state || !isOwned(state, 'CR6')) return noResult(g);
      const f = g.people.friends[action.id];
      return noResult({ ...g, people: { ...g.people, friends: { ...g.people.friends, [action.id]: { ...f, pts: f.pts + 1 } } } });
    }
    case 'cook': { // the finished dish; ingredients are used up only now, so leaving a recipe half-done costs nothing
      const d = typeof action.dish === 'string' && Object.hasOwn(DISHES, action.dish) ? DISHES[action.dish] : null;
      const pay = d ? dishDeltas(state, d.needs) : null; // a dish that asks for fish takes any fish (phase 3)
      if (!d || !pay) return noResult(state);
      const used = addItems(state, pay);
      if (used === state) return noResult(state);
      const made = addWithOverflow(used, action.dish, 1); // the dish goes to the bag, else the chest, else the doorstep (the ingredients freed their slots first)
      return made.ok ? { state: made.state, result: overflowResult(made) } : { state, result: overflowResult(made) };
    }
    case 'craftDone': { // a finished craft piece; misses never cost anything, they only make it hand-made (FR-09)
      if (!CRAFT_KINDS.includes(action.kind) || !Number.isInteger(action.misses) || action.misses < 0) return noResult(state);
      const q = craftQuality(state, { misses: action.misses, layer: action.layer === true, seal: action.seal === true });
      const pal = Number.isInteger(action.pal) && action.pal >= 0 && action.pal < paletteLimit(state) ? action.pal : 0; // only looks the owned nodes allow; anything else is the plain one, a finished craft is never lost
      const pat = Number.isInteger(action.pat) && action.pat >= 0 && action.pat < patternLimit(state) ? action.pat : 0;
      const painted = Number.isInteger(action.sketch) && CRAFT_OF_REGION[state.player.region] === action.kind ? paintSketch(state, action) : null;
      const made = painted?.ok ? { state: painted.state, ok: true, reason: null } : addPieceWithOverflow(state, { kind: action.kind, region: state.player.region, q, pal, pat, day: dayIndex(state) });
      if (!made.ok) return { state, result: { ok: false, reason: made.reason, placed: null } }; // the piece limit: nothing is lost, nothing is made
      const s = made.state;
      const st = s.progress.stats;
      return { state: { ...s, progress: { ...s.progress, stats: { made: { ...st.made, [action.kind]: st.made[action.kind] + 1 }, hand: st.hand + (action.misses > 0 ? 1 : 0) } } }, result: { ok: true, reason: made.reason, placed: null } };
    }
    case 'sketch': { // draw the view from a seat (FR-51): no time passes and no day is marked played, like the crafts
      const r = makeSketch(state, action.view);
      return { state: r.state, result: { ok: r.ok, reason: r.reason, placed: null, pieceOp: 'sketch', ...(r.ok ? { id: r.id } : {}) } };
    }
    case 'homePlace': case 'homeMove': case 'homeRotate': case 'homeRemove': case 'homeRestore': {
      const house = houseOf(state), home = homeApply(house, action, craftCounts(state), (id) => isOwned(state, id)); // the house of the village the player is in
      return noResult(home === house ? state : withHouse(state, home));
    }
    case 'notePlayed': return noResult(notePlayed(state, day));
    case 'wildEnsure': return noResult(seedWild(state, state.player.region));
    case 'clear': case 'work': case 'plant': case 'water': case 'harvest': case 'pullWeed': case 'plantSapling': case 'waterTree': case 'pickFruit': case 'cutReeds': case 'prune': case 'coppice': case 'gatherBranches': case 'gatherBranch':
      return farmAction(state, action, day);
    case 'cast': case 'pull': case 'castNet': return fishAction(state, action, day);
    case 'rackHang': case 'rackTake': case 'pondHarvest': return waterAction(state, action, day);
    case 'traceTakeDown': { const d = takeDownTrace(state, action.id); return { state: d.state, result: { ok: d.ok, reason: d.reason } }; }
    case 'traceMove': { const m = moveTrace(state, action.id, action.to, day); return { state: m.state, result: { ok: m.ok, reason: m.reason } }; }
    case 'storeMove': case 'storeMoveAll': {
      const m = action.type === 'storeMoveAll' ? moveAll(state, action.from, action.to, action.what) : move(state, action.from, action.to, action.what, action.n ?? 1);
      return { state: m.state, result: { ok: m.ok, reason: m.reason, moved: m.moved } };
    }
    case 'storeUndo': { // the exact inverse of a move the UI remembers: { from, to, what, n } as `inverse` of the move result
      const inv = action.inverse;
      if (!inv || typeof inv !== 'object') return noResult(state);
      const m = move(state, inv.from, inv.to, inv.what, inv.n);
      return { state: m.state, result: { ok: m.ok, reason: m.reason, moved: m.moved } };
    }
    case 'collectDoorstep': { const c = collectDoorstep(state); return { state: c.state, result: { ok: c.moved > 0, reason: c.moved > 0 ? (c.left > 0 ? 'partial' : null) : 'notThere', moved: c.moved } }; }
    case 'unlockNode': {
      const u = unlockNode(state, action.id);
      if (!u.ok) return { state: u.state, result: { ok: u.ok, reason: u.reason, id: u.id } };
      let s = ensurePieceBoxes(u.state); // the containers the node gives (cupboard, racks, galleries, a bigger wall) exist at once
      if (u.id === 'VI5') s = addCommissions(s, s.player.region, day, COMMISSION_RULES.firstOnBuy); // the board starts with a couple of requests
      return { state: s, result: { ok: true, reason: null, id: u.id } };
    }
    case 'sellPiece': case 'hangPiece': case 'takeDownPiece': case 'exhibitPiece': case 'givePiece': case 'commissionFill': return pieceAction(state, action);
    case 'upgradeBag': { const s = setBagTier(state, action.tier); return { state: s, result: { ok: s !== state, reason: s !== state ? null : 'invalid' } }; }
    case 'fill': case 'canDrop': case 'canPick': case 'canRecall': case 'lend': case 'loanEnd': case 'loansReturn':
      return gearAction(state, action);
    case 'folkPropose': return proposeAnswered(state, action);
    case 'folkMode': return setFolkMode(state, action.villager, action.mode);
    case 'roleTrade': return roleTrade(state, action);
    case 'folkAi': { const on = action.on === true; return { state: on === state.folk.ai ? state : { ...state, folk: { ...state.folk, ai: on } }, result: null }; }
    case 'folkEnsure': case 'folkStart': case 'folkStop': case 'folkFinish': case 'folkGift': case 'folkLend': case 'folkAnswer': case 'offerAccept': case 'offerDecline': return folkAction(state, action);
    default: return noResult(reduce(state, action));
  }
}

function pieceAction(state, a) {
  const r = a.type === 'sellPiece' ? sellPiece(state, a.piece, { stall: a.stall === true })
    : a.type === 'hangPiece' ? hangPiece(state, a.piece)
      : a.type === 'takeDownPiece' ? takeDownPiece(state, a.piece)
        : a.type === 'exhibitPiece' ? exhibitPiece(state, a.piece)
          : a.type === 'givePiece' ? givePiece(state, a.villager, a.piece)
            : fillCommission(state, a.id, a.piece);
  const { state: s, op, ...rest } = r;
  return { state: s, result: { ...rest, pieceOp: r.ok ? op : null } };
}

function fishAction(state, a, day) {
  const fail = (reason) => ({ state, result: { ok: false, reason, op: null, n: 0 } });
  if (!Number.isInteger(a.gx) || !Number.isInteger(a.gy)) return fail('notThere');
  if (a.type === 'cast') {
    const c = castLine(state, a.gx, a.gy, a.boat === true);
    return c.ok ? { state: notePlayed(c.state, day), result: { ok: true, reason: null, op: 'cast', n: 0, castNo: c.castNo, waitMs: c.waitMs, where: c.where } } : fail(c.reason);
  }
  const c = a.type === 'pull' ? pullLine(state, a.gx, a.gy, typeof a.bait === 'string' ? a.bait : null, a.boat === true) : castNet(state, a.gx, a.gy);
  if (!c.ok) return fail(c.reason);
  const n = Object.values(c.taken).reduce((x, y) => x + y, 0);
  return { state: notePlayed(c.state, day), result: { ok: true, reason: null, op: a.type === 'pull' ? 'catch' : 'net', n, taken: c.taken, finer: c.finer, where: c.where, ...(c.bait ? { bait: c.bait } : {}) } };
}

function waterAction(state, a, day) {
  const region = state.player.region;
  if (a.type === 'pondHarvest') {
    const r = pondHarvest(state, region);
    return r.ok ? { state: notePlayed(r.state, day), result: { ok: true, reason: null, op: 'catch', n: 1, taken: r.taken, where: 'pond', finer: false } } : { state, result: { ok: false, reason: r.reason, op: null, n: 0 } };
  }
  const r = a.type === 'rackHang' ? rackHang(state, region) : rackTake(state, region);
  return r.ok ? { state: notePlayed(r.state, day), result: { ok: true, reason: r.reason, op: a.type === 'rackHang' ? 'hang' : 'takeDown', n: r.n, dried: r.dried ?? 0 } } : { state, result: { ok: false, reason: r.reason, op: null, n: 0 } };
}

function farmAction(state, a, day) {
  const fail = (r) => ({ state, result: { ok: false, reason: r, op: null, n: 0 } });
  const needsTile = a.type !== 'gatherBranches';
  if (needsTile && (!Number.isInteger(a.gx) || !Number.isInteger(a.gy))) return fail('notThere');
  const opts = { line: a.line === true, dir: a.dir };
  let r;
  let op;
  let n = 1;
  switch (a.type) {
    case 'clear': {
      const c = clearTiles(state, a.gx, a.gy, opts);
      if (!c.ok) return fail(c.reason);
      let s = grantStarterSeeds(noteActions(c.state, day, c.n));
      for (let i = 0; i < c.n; i++) s = bumpCounter(s, 'weeds'); // the weed tend counts toward the tree's milestones (LA9) like pulling one
      return { state: s, result: { ok: true, reason: null, op: 'clear', n: c.n } };
    }
    case 'work': { r = workTiles(state, a.gx, a.gy, opts); op = 'work'; n = r.n; if (r.ok) r = { ...r, state: grantStarterSeeds(r.state) }; break; } // filling a lotus pot is the first touch of a region that has pots (the seeds come once)
    case 'plant': { r = plantTile(state, a.gx, a.gy, typeof a.crop === 'string' ? a.crop : null); op = 'plant'; break; }
    case 'water': { r = waterTile(state, a.gx, a.gy); op = 'water'; if (r.ok) n = r.n; break; }
    case 'harvest': {
      r = harvestTiles(state, a.gx, a.gy);
      if (!r.ok) return fail(r.reason);
      let s = notePlayed(r.state, day);
      s = bumpCounter(s, 'harvests', r.harvested || 0);
      return { state: s, result: { ok: true, reason: r.reason, op: 'harvest', n: r.harvested, taken: r.taken, full: r.full } };
    }
    case 'pullWeed': {
      r = pullWeed(state, a.gx, a.gy);
      if (!r.ok) return fail(r.reason);
      const pulled = bumpCounter(noteAction(r.state, day), 'weeds');
      return { state: isOwned(pulled, 'LA9') ? bumpCounter(pulled, 'compost') : pulled, result: { ok: true, reason: null, op: 'pullWeed', n: 1 } }; // a pulled weed goes on the compost heap (LA9)
    }
    case 'gatherBranch': { // a wild fallen branch, by hand: 1 wood, the day is played, NOT a tend (no restoration, species or letter changes)
      r = gatherWild(state, a.gx, a.gy);
      if (!r.ok) return fail(r.reason);
      return { state: notePlayed(r.state, day), result: { ok: true, reason: null, op: 'branch', n: 1, taken: { wood: r.wood } } };
    }
    case 'plantSapling': { r = plantSapling(state, a.gx, a.gy); op = 'plantSapling'; break; }
    case 'waterTree': { r = waterTree(state, a.gx, a.gy); op = 'waterTree'; break; }
    case 'pickFruit': {
      r = pickFruit(state, a.gx, a.gy);
      if (!r.ok) return fail(r.reason);
      const s = notePlayed(r.first ? bumpCounter(r.state, 'treesFruiting') : r.state, day);
      return { state: s, result: { ok: true, reason: r.reason, op: 'pickFruit', n: 1, taken: { fruit: r.taken } } };
    }
    case 'cutReeds': {
      r = commonCutReeds(state, state.player.region, a.gx, a.gy);
      if (!r.ok) return fail(r.reason);
      return { state: notePlayed(r.state, day), result: { ok: true, reason: r.reason, op: 'cutReeds', n: 1, taken: { reed: r.taken } } };
    }
    case 'prune': { r = pruneTree(state, a.gx, a.gy); op = 'prune'; break; }
    case 'coppice': { r = coppiceTree(state, a.gx, a.gy); op = 'coppice'; break; }
    default: { r = gatherBranches(state); op = 'gather'; } // 'gatherBranches'
  }
  if (!r.ok) return fail(r.reason);
  return { state: notePlayed(r.state, day), result: { ok: true, reason: r.reason ?? null, op, n, ...(r.crop ? { crop: r.crop } : {}), ...(r.rich ? { rich: true } : {}), ...(r.pot ? { pot: true } : {}), ...(Number.isInteger(r.wood) ? { taken: { wood: r.wood } } : {}) } };
}

function endOfDay(state, day) {
  const id = state.player.region;
  const fest = festivalOnDay(day);
  const a = state.regions[id].act;
  let s = creditDay(state, id, day);
  if (fest && a.day === day && a.played && !s.progress.festivals.includes(fest)) s = { ...s, progress: { ...s.progress, festivals: [...s.progress.festivals, fest] } }; // a festival day you played counts as attended (the tree's milestones CR9 and HO6)
  if (a.day === day && a.played) s = sproutWeeds(s, id, s.regions[id].localDay); // a played day lets up to two weeds sprout (design 7); an idle day changes nothing
  s = wildSeeded(s, id) ? sproutWild(s, id, s.regions[id].localDay) : seedWild(s, id, s.regions[id].localDay); // branches fall every game day, played or not, and never expire (sim/wild.js)
  s = withRegion(s, id, { localDay: s.regions[id].localDay + 1, lastDay: day + 1 });
  if (a.day === day && a.played) s = refreshBoard(s, id, day); // a commission board (VI5) gets a new request every other day that was played in the village; an idle day changes nothing; none without the node
  s = expireTraces(s, day); // job traces older than their life fade (every region, the global day clock); crafted pieces never do (T1)
  if (letterArrivesOn(s.world.seed, id, day)) s = addLetter(s, { id: `${id}:${day}`, region: id, day, read: false });
  if (!hasMilestoneLetter(s) && milestoneReached(s)) s = addLetter(s, { id: TRAVEL_MILESTONE_LETTER, region: id, day, read: false });
  return s;
}

const PART_TICKS = TICKS_PER_DAY / 3;

function proposeAnswered(state, action) {
  const r = folkAction(state, action);
  if (!r.result?.ok || action.by !== 'player' || effectiveMode(r.state, action.villager) !== 'auto') return r;
  const offer = r.state.folk.offers.find((o) => o.id === r.result?.id);
  const yes = routineAnswer(r.state, action.villager, offer, true);
  const a = folkAction(r.state, { type: 'folkAnswer', villager: action.villager, id: offer.id, accept: yes });
  return { state: a.state, result: { ok: true, reason: null, id: offer.id, answer: yes && a.result?.ok ? 'yes' : 'no' } };
}
function advanceWorld(state, ticks) {
  let s = state;
  let left = ticks;
  while (left > 0) {
    const toDay = TICKS_PER_DAY - (s.world.tick % TICKS_PER_DAY);
    const toPart = PART_TICKS - (s.world.tick % PART_TICKS);
    const scripted = routineNeeded(s); // amendment 66: with every villager static nothing here changes
    const toLook = scripted ? ROUTINE_EVERY - (s.world.tick % ROUTINE_EVERY) : left;
    const n = Math.min(left, toDay, toPart, toLook);
    const day = Math.floor(s.world.tick / TICKS_PER_DAY);
    s = advance(s, n);
    left -= n;
    if (n === toPart) s = dryRacks(s); // fish that hung on a rack through this part of the day are dried now
    if (n === toDay) s = roleDayEnd(endOfDay(s, day), day);
    if (scripted && s.world.tick % ROUTINE_EVERY === 0) s = routineStep(s);
  }
  return s;
}

// save/cloud.js
const CLOUD_META_KEY = 'langque.cloud';
const CLOUD_BACKUP_KEY = 'langque.save.backup';
const CLOUD_READ_MS = 10000;
const CLOUD_EVERY_MS = 30000; // writes are at least this far apart (a hidden page flushes at once)
const CLOUD_RECHECK_MS = 45000; // a flush trusts a read this recent
const CLOUD_FRESH_TICKS = 60; // a game begun on this visit and no older than this holds nothing to lose (one tick a second)
const CLOUD_MAX = 200000; // a document holds 256 KiB
const CLOUD_LATE = Symbol('late');

const cloudHash = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; return `${h}:${s.length}`; };

const cloudStill = (a, b) => { try { const x = JSON.parse(a), y = JSON.parse(b); delete x.world.tick; delete y.world.tick; return JSON.stringify(x) === JSON.stringify(y); } catch { return false; } };

function createCloudSave(ports) {
  const { db, storage, now, delay } = ports;
  const writer = now().toString(36);
  let on = ports.on, phase = 'new', chain = Promise.resolve(), busy = 0;
  let sent = /** @type {string | null} */ (null), checkedAt = -CLOUD_EVERY_MS * 2, wroteAt = -CLOUD_EVERY_MS * 2, triedAt = -CLOUD_EVERY_MS * 2;
  let asking = /** @type {any} */ (null), writes = 0, sidesRead = false, backupDue = false;
  const sideSent = new Map();
  const pending = new Set(); // writes the database has not answered yet: they may still land
  const era = () => ports.era?.() ?? 0;
  const stamp = () => (era() ? { era: era() } : {});

  const get = (key) => { try { return storage.getItem(key); } catch { return null; } };
  const put = (key, v) => { try { storage.setItem(key, v); } catch { /* the online copy is still there */ } };
  const meta = () => { try { return JSON.parse(get(CLOUD_META_KEY) ?? 'null'); } catch { return null; } };
  const remove = (key) => { try { storage.removeItem(key); } catch { /* it cannot be read either */ } };
  const say = (s) => ports.status(on ? s : 'off');

  async function fetchDoc(name) {
    try {
      const snap = await Promise.race([db.doc('saves/' + name).get(), delay(CLOUD_READ_MS).then(() => CLOUD_LATE)]);
      if (snap === CLOUD_LATE || snap?.metadata?.fromCache) return CLOUD_LATE; // a cached answer may be older than another device's
      return snap.exists ? snap.data() : null;
    } catch { return CLOUD_LATE; }
  }
  async function setDoc(name, data) {
    try {
      const write = db.doc('saves/' + name).set(data);
      const landed = () => { pending.delete(write); };
      pending.add(write);
      write.then(landed, landed);
      const done = await Promise.race([write.then(() => true), delay(CLOUD_READ_MS).then(() => CLOUD_LATE)]);
      return done === true;
    } catch { return false; }
  }
  async function deleteDoc(name) {
    try { return await Promise.race([db.doc('saves/' + name).delete().then(() => true), delay(CLOUD_READ_MS).then(() => CLOUD_LATE)]) === true; } catch { return false; }
  }
  const parsed = (raw) => (typeof raw === 'string' ? ports.read(raw) : null);
  const tickOf = (raw) => parsed(raw)?.world.tick ?? 0;
  const trivial = () => ports.boot.fresh && ports.current().tick <= CLOUD_FRESH_TICKS;

  async function keepBackup(raw) {
    put(CLOUD_BACKUP_KEY, raw);
    ports.backup(true);
    return setDoc('backup', { v: 1, save: raw, at: now(), ...stamp() });
  }
  function take(raw, rev) {
    sent = raw;
    put(CLOUD_META_KEY, JSON.stringify({ rev, hash: cloudHash(raw), tick: tickOf(raw) }));
    ports.adopt(raw);
  }

  async function restoreSides() {
    if (sidesRead) return true;
    const game = await fetchDoc('game');
    if (game === CLOUD_LATE) return false;
    const since = game?.era && !(game.erased && game.era === ports.voided?.()) ? game.era : 0;
    const old = (doc) => (doc?.era ?? 0) < since;
    const found = [];
    for (const side of ports.sides) {
      const doc = await fetchDoc(side.name);
      if (doc === CLOUD_LATE) return false;
      if (doc && typeof doc.text === 'string' && !(side.name === 'villagers' && old(doc))) found.push([side, doc.text]);
    }
    let back = await fetchDoc('backup');
    if (back === CLOUD_LATE) return false;
    if (old(back)) back = null;
    sidesRead = true;
    for (const [side, text] of found) {
      sideSent.set(side.name, text);
      if (get(side.key) == null) { put(side.key, text); ports.restored(side.name); }
    }
    if (back && parsed(back.save) && get(CLOUD_BACKUP_KEY) == null) put(CLOUD_BACKUP_KEY, back.save);
    ports.backup(get(CLOUD_BACKUP_KEY) != null);
    return true;
  }

  async function writeSides() {
    const kept = backupDue ? get(CLOUD_BACKUP_KEY) : null; // taken away by a restart that could not be finished
    if (kept != null && await setDoc('backup', { v: 1, save: kept, at: now(), ...stamp() })) backupDue = false;
    for (const side of ports.sides) {
      const text = side.allowed() ? get(side.key) : null;
      if (text != null && text !== sideSent.get(side.name) && text.length <= side.max && await setDoc(side.name, { v: 1, text, at: now(), ...stamp() })) sideSent.set(side.name, text);
    }
  }

  function changedHere() {
    const here = ports.current(), m = meta(), base = phase === 'new' ? ports.boot.raw : sent;
    return !trivial() && !(!!m && base != null && cloudHash(base) === m.hash && cloudStill(here.raw, base));
  }
  function dropHere(next, why) {
    ports.setEra?.(next);
    remove(CLOUD_META_KEY);
    remove(CLOUD_BACKUP_KEY);
    sent = null;
    sideSent.clear();
    ports.backup(false);
    ports.dropped?.(why);
  }

  async function settle(doc) {
    if (doc?.erased && doc.era === ports.voided?.()) doc = null; // a restart that was not finished, landing late
    if (doc && !doc.erased && !parsed(doc.save)) { phase = 'blocked'; say('unsaved'); return false; } // damaged or from a newer build: never written over
    const mine = era(), theirs = doc?.era ?? 0;
    if (doc && theirs < mine) { phase = 'live'; sent = null; return true; } // left over from before the last restart: written over
    if (doc && theirs > mine) { // a new game was started elsewhere
      if (!meta() || ports.held?.()) ports.setEra?.(theirs); // this game never was the online one, or there is none yet
      else if (changedHere()) {
        phase = 'asking';
        asking = doc;
        say('unsaved');
        ports.ask(ports.current().raw, doc.erased ? null : doc.save, true);
        return false;
      } else {
        dropHere(theirs, 'elsewhere');
        phase = 'live';
        if (!doc.erased) take(doc.save, doc.rev);
        return true;
      }
    }
    if (doc === null || doc.erased) { phase = 'live'; sent = null; return true; }
    const here = ports.current(), m = meta(), there = tickOf(doc.save);
    if (doc.save === here.raw) { phase = 'live'; take(here.raw, doc.rev); return true; }
    if (m && doc.rev === m.rev && here.tick >= (m.tick ?? 0)) { phase = 'live'; sent = cloudHash(here.raw) === m.hash ? here.raw : null; return true; }
    const base = phase === 'new' ? ports.boot.raw : sent;
    const unchanged = !!m && base != null && cloudHash(base) === m.hash && cloudStill(here.raw, base) && there >= tickOf(base);
    if (trivial() || unchanged) {
      if (!trivial() && !await keepBackup(here.raw)) return false;
      phase = 'live'; take(doc.save, doc.rev); return true;
    }
    phase = 'asking';
    asking = doc;
    say('unsaved');
    ports.ask(here.raw, doc.save);
    return false;
  }

  async function sync(flush) {
    if (!on || phase === 'asking' || phase === 'blocked') return;
    triedAt = now();
    if (!await restoreSides()) return say('unsaved');
    if (!on) return;
    if (!flush || phase !== 'live' || now() - checkedAt > CLOUD_RECHECK_MS) {
      const doc = await fetchDoc('game');
      if (doc === CLOUD_LATE) return say('unsaved');
      if (!on || !await settle(doc)) return;
      checkedAt = now();
    }
    if (ports.held?.()) return; // a new game whose village is not chosen yet is not a game: nothing is written
    const { raw } = ports.current();
    if (raw !== sent) {
      if (raw.length > CLOUD_MAX) return say('unsaved');
      const rev = `${now().toString(36)}.${writer}.${++writes}`;
      if (!await setDoc('game', { v: 1, save: raw, rev, at: now(), ...stamp() })) return say('unsaved');
      sent = raw; wroteAt = now();
      put(CLOUD_META_KEY, JSON.stringify({ rev, hash: cloudHash(raw), tick: tickOf(raw) }));
    }
    say('saved');
    await writeSides();
  }
  const queue = (job) => { busy++; chain = chain.then(job).catch(() => say('unsaved')).then(() => { busy--; }); return chain; };

  return {
    start() { if (on) say('unsaved'); else say('off'); return queue(() => sync(false)); },
    settled: () => phase === 'live',
    step() { if (on && !busy && phase !== 'asking' && phase !== 'blocked' && now() - Math.max(wroteAt, triedAt) >= CLOUD_EVERY_MS) return queue(() => sync(false)); return chain; },
    flush: () => queue(() => sync(true)),
    resume() { checkedAt = -CLOUD_RECHECK_MS * 2; return queue(() => sync(false)); },
    setOn(value) {
      if (value === on) return chain;
      on = value;
      say('unsaved');
      if (on) return queue(() => sync(false));
      return queue(async () => {
        const side = ports.sides.find((s) => s.name === 'prefs'), text = side && get(side.key);
        if (side && text != null && sidesRead && await setDoc('prefs', { v: 1, text, at: now(), ...stamp() })) sideSent.set('prefs', text);
      });
    },
    choose(which) {
      return queue(async () => {
        const doc = asking;
        if (phase !== 'asking' || !doc) return;
        const here = ports.current().raw;
        if ((doc.era ?? 0) > era()) { // a new game was started elsewhere: keep this device's game after all, or erase it here too
          if (which === 'here') {
            const before = era();
            ports.setEra?.(doc.era);
            if (!doc.erased && !await keepBackup(doc.save)) { ports.setEra?.(before); ports.ask(here, doc.save, true); return say('unsaved'); }
            put(CLOUD_META_KEY, JSON.stringify({ rev: doc.rev, hash: '', tick: 0 }));
          } else {
            dropHere(doc.era, 'elsewhere');
            if (!doc.erased) take(doc.save, doc.rev);
          }
          asking = null; phase = 'live';
        } else {
          if (!await keepBackup(which === 'here' ? doc.save : here)) { ports.ask(here, doc.save); return say('unsaved'); }
          asking = null; phase = 'live';
          if (which === 'here') put(CLOUD_META_KEY, JSON.stringify({ rev: doc.rev, hash: '', tick: 0 }));
          else take(doc.save, doc.rev);
        }
        checkedAt = -CLOUD_RECHECK_MS * 2;
        await sync(false);
      });
    },
    swap() {
      return queue(async () => {
        const other = get(CLOUD_BACKUP_KEY);
        if (phase !== 'live' || other == null || !parsed(other) || !await keepBackup(ports.current().raw)) return;
        const m = meta();
        sent = null;
        ports.adopt(other);
        put(CLOUD_META_KEY, JSON.stringify({ rev: m?.rev, hash: '', tick: 0 })); // the older game is the one wanted now
        const rev = `${now().toString(36)}.${writer}.${++writes}`, raw = ports.current().raw;
        if (!await setDoc('game', { v: 1, save: raw, rev, at: now(), ...stamp() })) return say('unsaved');
        sent = raw; wroteAt = now();
        put(CLOUD_META_KEY, JSON.stringify({ rev, hash: cloudHash(raw), tick: tickOf(raw) }));
        say('saved');
      });
    },
    replace(raw) {
      let done = false;
      return queue(async () => {
        if (phase !== 'live' || !parsed(raw) || !await keepBackup(ports.current().raw)) return;
        const m = meta();
        sent = null;
        ports.adopt(raw);
        put(CLOUD_META_KEY, JSON.stringify({ rev: m?.rev, hash: '', tick: 0 })); // the brought game is the one wanted now
        done = true;
        checkedAt = -CLOUD_RECHECK_MS * 2;
        await sync(false);
      }).then(() => done);
    },
    erase() {
      let ok = false, reason = 'offline';
      return queue(async () => {
        if (phase === 'blocked') { reason = 'newer'; return; }
        if (pending.size) await Promise.race([Promise.allSettled([...pending]), delay(CLOUD_READ_MS)]);
        if (pending.size) return; // an earlier upload is still on its way and could land after
        const doc = await fetchDoc('game');
        if (doc === CLOUD_LATE) return;
        if (doc && !doc.erased && !parsed(doc.save)) { reason = 'newer'; return; }
        const next = Math.max(now(), era() + 1, (doc?.era ?? 0) + 1);
        const cleared = await deleteDoc('backup') && await deleteDoc('villagers');
        if (!cleared || !await setDoc('game', { v: 1, erased: true, era: next, rev: `${now().toString(36)}.${writer}.${++writes}`, at: now() })) {
          if (cleared) ports.setEra?.(era(), next); // the marker may still arrive: it is not to be believed
          sideSent.delete('villagers'); // written again with the next save, and the backup too
          backupDue = true;
          return;
        }
        ok = true; backupDue = false;
        asking = null; phase = 'live'; sidesRead = true; checkedAt = -CLOUD_RECHECK_MS * 2;
        dropHere(next, 'here');
      }).then(() => ({ ok, reason }));
    },
    savePrefs() {
      return queue(async () => {
        const side = ports.sides.find((s) => s.name === 'prefs'), text = side && get(side.key);
        if (on && side && text != null && sidesRead && await setDoc('prefs', { v: 1, text, at: now(), ...stamp() })) sideSent.set('prefs', text);
      });
    },
    drop(name) { return queue(async () => { try { await db.doc('saves/' + name).delete(); sideSent.delete(name); } catch { /* it stays until the next time */ } }); },
    report(text) { return queue(async () => { if (on && sidesRead && text.length <= CLOUD_MAX) await setDoc('report', { v: 1, text, at: now() }); }); },
    idle: () => chain,
  };
}

// save/schema.js
function migrateCarry(s) {
  const l = s?.containers?.list;
  if (!isRecord(s.containers) || !Array.isArray(l) || !l.every((c) => isRecord(c) && Array.isArray(c.stacks)) || !isRecord(s.ids) || !isWhole(s.ids.next)) return s;
  const pieces = (s.pieces?.list ?? []).map((p) => ({ ...p }));
  const slim = ({ stackMax, ...c }) => ({ ...c, stacks: c.stacks.every((x) => isRecord(x) && STACK_IDS.includes(x.item) && isCount(x.qty)) ? canonicalStacks(c.stacks) : c.stacks });
  let list = l.map(slim);
  let next = s.ids.next;
  const chest = { id: next++, type: 'container', kind: 'chest', at: 'home', tier: 0, slots: CONTAINER_KINDS.chest.slots, stacks: [] };
  const door = { id: next++, type: 'container', kind: 'doorstep', at: 'home', tier: 0, slots: null, stacks: [] };
  list = list.map((c) => {
    if (c.id !== BAG_ID || c.kind !== 'bag') return c;
    const mine = pieces.filter((p) => p.at === c.id);
    const cap = BAG_TIERS[0].slots;
    mine.slice(cap).forEach((p) => { p.at = chest.id; });
    const room = Math.max(0, cap - Math.min(cap, mine.length));
    chest.stacks = c.stacks.slice(room);
    return { ...c, tier: 0, slots: cap, stacks: c.stacks.slice(0, room) };
  });
  const inChest = () => chest.stacks.length + pieces.filter((p) => p.at === chest.id).length;
  const toDoor = [];
  while (inChest() > chest.slots && chest.stacks.length) toDoor.push(chest.stacks.pop());
  pieces.filter((p) => p.at === chest.id).slice(Math.max(0, chest.slots - chest.stacks.length)).forEach((p) => { p.at = door.id; });
  door.stacks = canonicalStacks(toDoor.reverse());
  return { ...s, ids: { ...s.ids, next }, sv: { ...(isRecord(s.sv) ? s.sv : {}), containers: 2 }, containers: { ...s.containers, list: [...list, chest, door] }, ...(s.pieces ? { pieces: { ...s.pieces, list: pieces } } : {}) };
}
function migrateLand(s) {
  return { ...s, sv: { ...(isRecord(s.sv) ? s.sv : {}), land: 2 }, land: FRESH_SLICES.land(isRecord(s.world) && isWhole(s.world.seed) ? s.world.seed : 0) };
}
function migrateFishing(s) {
  return { ...s, sv: { ...(isRecord(s.sv) ? s.sv : {}), fishing: 1 }, fishing: FRESH_SLICES.fishing(isRecord(s.world) && isWhole(s.world.seed) ? s.world.seed : 0) };
}
function migratePieces(s) {
  const seed = isRecord(s.world) && isWhole(s.world.seed) ? s.world.seed : 0;
  const list = Array.isArray(s.pieces?.list) ? s.pieces.list.map((p) => (isRecord(p) ? { ...p, pat: isCount(p.pat) ? p.pat : 0, shown: p.shown === 1 ? 1 : 0 } : p)) : s.pieces?.list;
  return {
    ...s,
    sv: { ...(isRecord(s.sv) ? s.sv : {}), pieces: 2, people: 2, market: 1 },
    pieces: isRecord(s.pieces) ? { ...s.pieces, list } : s.pieces,
    people: isRecord(s.people) ? { ...s.people, gifts: [] } : s.people,
    market: FRESH_SLICES.market(seed),
  };
}
function migrateHomeBoxes(s) {
  const sv = { ...(isRecord(s.sv) ? s.sv : {}), home: 2 };
  if (!isRecord(s.containers) || !Array.isArray(s.containers.list) || !s.containers.list.every(isRecord) || !houseSound(s.home)) return { ...s, sv };
  const home = houseWithBoxes(s.home, boxKindsAt(s.containers.list, 'home')); // at this schema every village shared one home
  return { ...s, ...(home === s.home ? {} : { home }), sv };
}
const boxKindsAt = (list, at) => BOX_KINDS.filter((k) => list.some((c) => c.kind === HOME_PARTS[k].box && c.at === at));
const MEKONG_OLD = [
  [[9, 2], [9, 3], [9, 4], [10, 4]], [[9, 1], [10, 2], [8, 1], [9, 0], [10, 0]], [[8, 0], [7, 0], [6, 0], [5, 0], [11, 0], [0, 7], [0, 8]],
  [[1, 8], [2, 8], [3, 8], [2, 9], [3, 9], [1, 9]], [[4, 9], [5, 10], [11, 8], [11, 9], [11, 10], [10, 11], [11, 11]],
];
const MEKONG_NEW = [
  [[9, 3], [9, 4], [8, 4], [8, 3], [7, 3], [7, 4], [6, 3], [6, 4]], [[10, 3], [11, 3], [10, 4], [11, 4], [12, 3], [12, 4], [13, 3], [13, 4], [14, 3]],
  [[8, 0], [7, 0], [6, 0], [9, 0], [10, 0], [11, 0], [6, 1], [7, 1], [8, 1], [9, 1], [10, 1], [11, 1]],
  [[12, 13], [13, 13], [14, 13], [12, 14], [13, 14], [14, 14], [12, 15], [13, 15], [14, 15]], [[5, 1], [16, 3], [16, 5], [13, 6], [13, 12], [11, 13], [10, 13], [9, 16]],
];
function migrateVillage18(s) {
  const sv = { ...(isRecord(s.sv) ? s.sv : {}) };
  const l = s.land;
  if (!isRecord(l) || !Array.isArray(l.tiles) || !Array.isArray(l.plots) || !Array.isArray(l.weeds) || !Array.isArray(l.trees)) return { ...s, sv };
  const to = new Map();
  MEKONG_OLD.forEach((list, k) => list.forEach(([x, y], i) => { if (MEKONG_NEW[k][i]) to.set(x + ',' + y, MEKONG_NEW[k][i]); }));
  const move = (r) => {
    if (!isRecord(r) || r.region !== 'mekong') return r;
    const n = to.get(r.x + ',' + r.y);
    return n ? { ...r, x: n[0], y: n[1] } : null;
  };
  const keep = (list) => list.map(move).filter((r) => r !== null);
  const tiles = keep(l.tiles), at = new Set(tiles.filter((t) => isRecord(t)).map((t) => t.region + ',' + t.x + ',' + t.y));
  const onTile = (r) => !isRecord(r) || r.region !== 'mekong' || at.has(r.region + ',' + r.x + ',' + r.y);
  const land = { ...l, tiles, plots: keep(l.plots).filter(onTile), trees: keep(l.trees).filter(onTile), weeds: keep(l.weeds).filter((w) => !isRecord(w) || w.region !== 'mekong' || !at.has('mekong,' + w.x + ',' + w.y)) };
  if (Array.isArray(l.wild)) land.wild = l.wild.filter((w) => !isRecord(w) || w.region !== 'mekong');
  return { ...s, sv, land };
}
const V19_OLD = {
  halong: [
    [[10, 7], [10, 8], [9, 10], [7, 10]], [[6, 7], [5, 7]], [[6, 4], [7, 3], [8, 3], [4, 6]], [[5, 6], [8, 6]], [[5, 10], [11, 11]],
  ],
  sapa: [
    [[3, 5], [3, 6], [2, 7], [5, 6]], [[8, 3], [8, 2], [9, 2]], [[8, 1], [9, 1], [8, 0]], [[5, 0], [6, 0], [5, 1], [6, 1]], [[3, 2], [2, 3], [3, 3], [3, 4]], [[11, 9], [11, 10], [10, 11], [11, 11], [8, 11]],
  ],
  hue: [
    [[1, 3], [1, 4], [2, 4], [3, 4]], [[4, 4], [4, 3], [3, 3]], [[3, 1], [4, 1], [4, 2]], [[3, 6], [5, 6], [2, 9]], [[9, 2], [8, 6]], [[6, 3], [9, 10]],
  ],
};
const V19_NEW = {
  halong: [
    [[8, 4], [9, 4], [10, 4], [11, 4], [8, 5], [9, 5], [10, 5], [11, 5]], [[14, 9], [15, 9], [14, 10], [15, 10]], [[3, 13], [5, 13], [3, 14], [5, 14], [3, 15], [5, 15], [3, 16], [5, 16]], [[12, 13], [13, 13], [14, 13], [12, 14], [13, 14], [14, 14], [12, 15], [13, 15], [14, 15]], [[5, 4], [6, 4], [12, 4], [12, 5], [5, 12], [9, 12], [6, 5], [8, 12]],
  ],
  sapa: [
    [[8, 4], [9, 4], [10, 4], [11, 4], [8, 5], [9, 5], [10, 5]], [[2, 3], [3, 3], [4, 3], [2, 4], [3, 4], [4, 4]], [[9, 3], [10, 3], [11, 3], [12, 3], [13, 3], [14, 3]], [[9, 1], [10, 1], [11, 1], [9, 2], [10, 2], [11, 2], [12, 2]], [[12, 13], [13, 13], [14, 13], [12, 14], [13, 14], [14, 14], [12, 15], [13, 15], [14, 15]], [[15, 11], [14, 11], [13, 16], [11, 14], [8, 14], [7, 13], [10, 12], [15, 12]],
  ],
  hue: [
    [[6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [11, 4]], [[6, 2], [7, 2], [8, 2], [9, 2], [10, 2], [11, 2]], [[6, 1], [7, 1], [8, 1], [9, 1], [10, 1], [11, 1]], [[4, 7], [1, 7], [4, 12], [1, 13], [3, 13]], [[12, 13], [13, 13], [14, 13], [12, 14], [13, 14], [14, 14], [12, 15], [13, 15], [14, 15]], [[9, 15], [10, 15], [6, 15], [3, 15], [16, 12], [7, 15], [11, 15], [16, 15]],
  ],
};
function migrateVillages18(s) {
  const sv = { ...(isRecord(s.sv) ? s.sv : {}) };
  const l = s.land;
  if (!isRecord(l) || !Array.isArray(l.tiles) || !Array.isArray(l.plots) || !Array.isArray(l.weeds) || !Array.isArray(l.trees)) return { ...s, sv };
  const to = new Map();
  for (const [r, lists] of Object.entries(V19_OLD)) lists.forEach((list, k) => list.forEach(([x, y], i) => to.set(r + ',' + x + ',' + y, V19_NEW[r][k][i])));
  const move = (rec) => {
    if (!isRecord(rec) || !Object.hasOwn(V19_OLD, rec.region)) return rec;
    const n = to.get(rec.region + ',' + rec.x + ',' + rec.y);
    return n ? { ...rec, x: n[0], y: n[1] } : null;
  };
  const keep = (list) => list.map(move).filter((rec) => rec !== null);
  const tiles = keep(l.tiles), at = new Set(tiles.filter((t) => isRecord(t)).map((t) => t.region + ',' + t.x + ',' + t.y));
  const onTile = (rec) => !isRecord(rec) || !Object.hasOwn(V19_OLD, rec.region) || at.has(rec.region + ',' + rec.x + ',' + rec.y);
  const land = { ...l, tiles, plots: keep(l.plots).filter(onTile), trees: keep(l.trees).filter(onTile), weeds: keep(l.weeds).filter((w) => !isRecord(w) || !Object.hasOwn(V19_OLD, w.region) || !at.has(w.region + ',' + w.x + ',' + w.y)) };
  if (Array.isArray(l.wild)) land.wild = l.wild.filter((w) => !isRecord(w) || !Object.hasOwn(V19_OLD, w.region));
  return { ...s, sv, land };
}
function migrateFolk(s) {
  return { ...s, sv: { ...(isRecord(s.sv) ? s.sv : {}), folk: 1 }, folk: FRESH_SLICES.folk(0) };
}
function migrateGear(s) {
  const folk = isRecord(s.folk) && Array.isArray(s.folk.list) ? { ...s.folk, list: s.folk.list.map((v) => (isRecord(v) ? { ...v, can: { fill: CAN_FILLS } } : v)), modes: {}, ai: false } : s.folk; // every villager starts static
  return { ...s, sv: { ...(isRecord(s.sv) ? s.sv : {}), folk: 2, gear: 1 }, folk, gear: FRESH_SLICES.gear(0) };
}
function migrateVillageHouses(s) {
  const sv = { ...(isRecord(s.sv) ? s.sv : {}), containers: 3, home: 3 };
  const list = s.containers?.list;
  if (!isRecord(s.containers) || !Array.isArray(list) || !list.every((c) => isRecord(c) && Array.isArray(c.stacks))) return { ...s, sv };
  const others = ['halong', 'sapa', 'hue'];
  const mine = list.map((c) => (c.at === 'home' ? { ...c, at: 'mekong' } : c));
  let next = Math.max(isRecord(s.ids) && isWhole(s.ids.next) ? s.ids.next : 1, 1 + Math.max(0, ...Object.values(entityIdsBySlice(s)).flat()));
  const made = [];
  for (const at of others) {
    for (const [kind, slots] of [['chest', 24], ['doorstep', null]]) made.push({ id: next++, type: 'container', kind, at, tier: 0, slots, stacks: [] });
    for (const kind of ['cupboard', 'pantry']) { const have = mine.find((c) => c.kind === kind && c.at === 'mekong'); if (have) made.push({ id: next++, type: 'container', kind, at, tier: 0, slots: have.slots, stacks: [] }); }
  }
  let out = { ...s, sv, ids: { ...(isRecord(s.ids) ? s.ids : {}), next }, containers: { ...s.containers, list: [...mine, ...made] } };
  if (houseSound(s.home)) {
    const houses = { mekong: { items: s.home.items, wall: s.home.wall } };
    for (const at of others) houses[at] = houseWithBoxes({ items: [], wall: [] }, boxKindsAt(out.containers.list, at));
    out = { ...out, home: { houses } };
    const away = isRecord(s.player) && s.player.region !== 'mekong';
    if (away && Array.isArray(s.pieces?.list) && s.pieces.list.every(isRecord)) out = leaveFloorPieces(out, 'mekong');
  }
  return out;
}
function migrateRoutines(s) {
  const sv = { ...(isRecord(s.sv) ? s.sv : {}), folk: 3, land: 3 };
  const land = isRecord(s.land) ? { ...s.land, common: [] } : s.land; // no common tree has been touched yet
  const f = s.folk;
  if (!isRecord(f) || !Array.isArray(f.list)) return { ...s, sv, land };
  const modes = { ...(isRecord(f.modes) ? f.modes : {}) };
  for (const v of f.list) if (isRecord(v) && !Object.hasOwn(modes, v.id)) modes[v.id] = 'static';
  return { ...s, sv, land, folk: { ...f, modes, list: f.list.map((v) => (isRecord(v) ? { ...v, made: { day: -1, n: 0 } } : v)) } };
}
function migrateSketching(s) {
  const sv = { ...(isRecord(s.sv) ? s.sv : {}), pieces: 3 };
  return { ...s, sv, pieces: isRecord(s.pieces) ? { ...s.pieces, drawn: isRecord(s.pieces.drawn) ? s.pieces.drawn : {} } : s.pieces };
}
const MIGRATIONS = [migrateCarry, migrateLand, migrateFishing, migratePieces, migrateHomeBoxes, migrateVillage18, migrateVillages18, migrateFolk, migrateGear, migrateVillageHouses, migrateRoutines, migrateSketching];

const isWhole = Number.isInteger;
const isCount = (v) => Number.isInteger(v) && v >= 0;
const isRecord = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const hasKeys = (o, keys) => isRecord(o) && keys.every((k) => Object.hasOwn(o, k));
const listWith = (l, max, rec) => Array.isArray(l) && l.length <= max && l.every(rec);
const isFlag = (v) => typeof v === 'boolean';
const speciesSound = (c, sp) => { const ids = c.species.map((x) => x.id); return hasKeys(sp, ids) && ids.every((i) => hasKeys(sp[i], ['streak', 'returned']) && isCount(sp[i].streak) && isFlag(sp[i].returned)); };

function runMigrations(raw, chain = MIGRATIONS, target = SCHEMA) {
  if (!isRecord(raw) || !isWhole(raw.schema) || raw.schema < 1 || raw.schema > target) return null;
  let s = { ...raw };
  while (s.schema < target) {
    const step = chain[s.schema - 1];
    if (typeof step !== 'function') return null;
    const next = step(s);
    if (!isRecord(next)) return null;
    s = { ...next, schema: s.schema + 1 };
  }
  return s;
}

function regionSound(id, r) {
  const c = CONTENT[id];
  const kinds = Object.keys(c.tend);
  if (!hasKeys(r, ['pressure', 'features', 'planted', 'species', 'localDay', 'lastDay', 'act', 'jobs'])) return false;
  if (!isWhole(r.pressure) || r.pressure < 0 || r.pressure > 1000) return false;
  if (!hasKeys(r.features, c.features) || !c.features.every((f) => isCount(r.features[f]))) return false;
  if (!listWith(r.planted, 5000, (p) => hasKeys(p, ['kind', 'day']) && kinds.includes(p.kind) && isCount(p.day))) return false;
  if (!speciesSound(c, r.species) || !isCount(r.localDay) || !isCount(r.lastDay)) return false;
  const a = r.act;
  if (!hasKeys(a, ['day', 'n', 'played']) || !isWhole(a.day) || a.day < -1 || !isCount(a.n) || !isFlag(a.played)) return false;
  if (Object.hasOwn(a, 'base') && !(hasKeys(a.base, ['pressure', 'species']) && isWhole(a.base.pressure) && a.base.pressure >= 0 && a.base.pressure <= 1000 && speciesSound(c, a.base.species) && isFlag(a.dawn))) return false;
  return hasKeys(r.jobs, ['day', 'done']) && isWhole(r.jobs.day) && r.jobs.day >= -1 && Array.isArray(r.jobs.done) && r.jobs.done.length === 3 && r.jobs.done.every((d) => d === 0 || d === 1);
}

function houseSound(h) {
  if (!hasKeys(h, ['items', 'wall']) || !Array.isArray(h.items) || h.items.length > 200) return false;
  if (!listWith(h.wall, 12, (w) => hasKeys(w, ['slot', 'piece']) && isCount(w.slot) && (w.piece === null || isCount(w.piece)))) return false;
  let last = -1;
  const taken = new Set();
  for (const it of h.items) {
    if (!hasKeys(it, ['id', 'type', 'kind', 'gx', 'gy', 'rot']) || it.type !== 'part' || !isCount(it.id) || it.id <= last || typeof it.kind !== 'string' || !Object.hasOwn(HOME_PARTS, it.kind)) return false;
    last = it.id;
    if (!isCount(it.gx) || !isCount(it.gy) || !isWhole(it.rot) || it.rot < 0 || it.rot > 3) return false;
    const p = HOME_PARTS[it.kind];
    const [w, hh] = it.rot % 2 ? [p.h, p.w] : [p.w, p.h];
    if (it.gx + w > HOME_GRID || it.gy + hh > HOME_GRID) return false;
    for (let x = it.gx; x < it.gx + w; x++) for (let y = it.gy; y < it.gy + hh; y++) { const k = y * HOME_GRID + x; if (taken.has(k)) return false; taken.add(k); }
  }
  return true;
}

const homeSound = (h) => hasKeys(h, ['houses']) && hasKeys(h.houses, REGION_LIST) && REGION_LIST.every((r) => houseSound(h.houses[r]));

const isEntity = (e, type) => hasKeys(e, ['id', 'type']) && e.type === type && isWhole(e.id) && e.id >= 1;
const onTheLand = (e) => REGION_LIST.includes(e.region) && isWhole(e.x) && isWhole(e.y) && e.x >= 0 && e.y >= 0 && e.x < GRID && e.y < GRID;
const idsUnique = (l) => new Set(l.map((e) => e.id)).size === l.length;
const stacksOk = (c) => Array.isArray(c.stacks) && c.stacks.every((s) => hasKeys(s, ['item', 'qty']) && STACK_IDS.includes(s.item) && acceptsItem(c, s.item) && isWhole(s.qty) && s.qty >= 1 && s.qty <= limitOf(s.item));
const slotsOk = (x) => (x.slots === null ? CONTAINER_KINDS[x.kind].slots === null : isWhole(x.slots) && x.slots >= 1 && x.slots <= 4096 && x.stacks.length <= x.slots);

const sketchSound = (x) => SKETCH_VIEWS.includes(x.view) && isWhole(x.season) && x.season >= 0 && x.season <= 3 && DAY_PHASES.includes(x.time) && isWhole(x.r) && x.r >= 0 && x.r <= 1000;
const traceSound = (x) => isEntity(x, 'trace') && typeof x.kind === 'string' && TRACE_KINDS.includes(x.kind) && REGION_LIST.includes(x.region) && isCount(x.part)
  && traceStops(x.region, x.kind).some((s) => s.part === x.part) && traceTile(x.region, x.kind, x.at) !== null && isCount(x.created) && isWhole(x.expires) && x.expires > x.created && x.expires - x.created <= 4 && x.source === `job:${x.kind}`;
const tracesPlaced = (list) => REGION_LIST.every((r) => {
  const mine = list.filter((x) => x.region === r);
  return mine.length <= MAX_TRACES_PER_REGION + TRACE_CAP_BONUS && new Set(mine.map((x) => `${x.kind}/${x.part}`)).size === mine.length && new Set(mine.map((x) => x.at)).size === mine.length;
});

const unique = (l, f) => new Set(l.map(f)).size === l.length;
const at3 = (e) => `${e.region}/${e.x}/${e.y}`;
const wildSound = (w) => listWith(w, REGION_LIST.length, (r) => hasKeys(r, ['region', 'tiles']) && REGION_LIST.includes(r.region)
  && listWith(r.tiles, 16, (t) => Array.isArray(t) && t.length === 2 && wildPool(r.region).some(([x, y]) => x === t[0] && y === t[1]))
  && unique(r.tiles, (t) => `${t[0]},${t[1]}`) && r.tiles.length <= wildCapOf(r.region)) && unique(w, (r) => r.region);
function landSound(l) {
  if (!hasKeys(l, ['tiles', 'plots', 'weeds', 'trees', 'branches', 'starters', 'common']) || !commonSound(l.common)) return false;
  const ok = listWith(l.tiles, 4 * GRID * GRID, (t) => isEntity(t, 'tile') && onTheLand(t) && SOIL_STATES.includes(t.soil) && t.soil !== 'wild' && isCount(t.h) && t.h <= 9)
    && listWith(l.plots, 64, (p) => isEntity(p, 'crop') && onTheLand(p) && CROP_IDS.includes(p.crop) && isCount(p.planted) && (p.wet === 0 || p.wet === 1) && isCount(p.left))
    && listWith(l.weeds, WEED_CAP * 4, (w) => isEntity(w, 'weed') && onTheLand(w) && isCount(w.planted))
    && listWith(l.trees, 24, (t) => isEntity(t, 'tree') && onTheLand(t) && TREE_KINDS.includes(t.kind) && isCount(t.planted) && (t.wet === 0 || t.wet === 1) && isCount(t.pruned) && isWhole(t.picked) && t.picked >= -1 && isCount(t.left))
    && listWith(l.branches, 4, (b) => hasKeys(b, ['region', 'period', 'n']) && REGION_LIST.includes(b.region) && isCount(b.period) && isCount(b.n))
    && listWith(l.starters, 4, (r) => REGION_LIST.includes(r));
  if (!ok || ![l.tiles, l.plots, l.weeds, l.trees].every(idsUnique) || !unique(l.tiles, at3) || !unique(l.plots, at3) || !unique(l.weeds, at3) || !unique(l.trees, at3) || !unique(l.branches, (b) => b.region) || !unique(l.starters, (r) => r)) return false;
  if (!REGION_LIST.every((r) => l.weeds.filter((w) => w.region === r).length <= WEED_CAP && l.trees.filter((t) => t.region === r).length <= ORCHARD.groveTrees)) return false;
  if (Object.hasOwn(l, 'wild') && !wildSound(l.wild)) return false;
  const tileAt = new Set(l.tiles.map(at3));
  return l.plots.every((p) => tileAt.has(at3(p))) && l.trees.every((t) => tileAt.has(at3(t))) && l.weeds.every((w) => !tileAt.has(at3(w)));
}

const commissionSound = (c) => hasKeys(c, ['id', 'region', 'villager', 'kind', 'minQ', 'pal', 'day']) && isCount(c.id) && c.id >= 1 && REGION_LIST.includes(c.region) && VILLAGER_IDS.includes(c.villager) && CRAFT_KINDS.includes(c.kind)
  && isWhole(c.minQ) && c.minQ >= 0 && c.minQ <= 3 && (c.pal === null || (isCount(c.pal) && c.pal < PIECE_PALETTES.workshop1)) && isCount(c.day);
const marketSound = (m) => hasKeys(m, ['day', 'sold', 'open', 'next', 'left']) && isWhole(m.day) && m.day >= -1 && Array.isArray(m.sold) && m.sold.length === CRAFT_KINDS.length && m.sold.every(isCount)
  && listWith(m.open, COMMISSION_RULES.openMax * REGION_LIST.length, commissionSound) && unique(m.open, (c) => c.id) && REGION_LIST.every((r) => m.open.filter((c) => c.region === r).length <= COMMISSION_RULES.openMax)
  && isCount(m.next) && m.next >= 1 && m.open.every((c) => c.id < m.next) && hasKeys(m.left, ['sold', 'given', 'filled']) && isCount(m.left.sold) && isCount(m.left.given) && isCount(m.left.filled);

const goodsSound = (bag) => isRecord(bag) && Object.keys(bag).every((k) => STACK_IDS.includes(k) && isWhole(bag[k]) && bag[k] >= 1);
const jobSound = (j) => j === null || (hasKeys(j, ['kind', 'until']) && FOLK_JOBS.includes(j.kind) && isCount(j.until) && (!Object.hasOwn(j, 'crop') || CROP_IDS.includes(j.crop)) && (!Object.hasOwn(j, 'item') || (STACK_IDS.includes(j.item) && isWhole(j.qty) && j.qty >= 1)));
const tallySound = (t) => hasKeys(t, ['day', 'n']) && isWhole(t.day) && t.day >= -1 && isCount(t.n);
const folkSound = (v) => hasKeys(v, ['id', 'coins', 'bag', 'plots', 'can', 'job', 'cut', 'cast', 'made']) && tallySound(v.made) && canSound(v.can) && VILLAGER_IDS.includes(v.id) && isCount(v.coins) && goodsSound(v.bag)
  && Array.isArray(v.plots) && v.plots.length === FOLK_PLOTS && v.plots.every((p) => p === null || (hasKeys(p, ['crop', 'planted', 'wet']) && CROP_IDS.includes(p.crop) && isCount(p.planted) && (p.wet === 0 || p.wet === 1)))
  && jobSound(v.job) && tallySound(v.cut) && tallySound(v.cast);
const holderSound = (w) => w === 'player' || VILLAGER_IDS.includes(w);
const canSound = (c) => hasKeys(c, ['fill']) && isCount(c.fill) && c.fill <= CAN_FILLS;
const dropSound = (d) => d === null || (hasKeys(d, ['region', 'x', 'y']) && REGION_LIST.includes(d.region) && isCount(d.x) && isCount(d.y));
const loanSound = (l) => hasKeys(l, ['id', 'kind', 'thing', 'qty', 'owner', 'holder']) && isWhole(l.id) && l.id >= 1 && thingKind(l.thing) === l.kind && isWhole(l.qty) && l.qty >= 1 && holderSound(l.owner) && holderSound(l.holder) && l.owner !== l.holder
  && (l.kind === 'piece' ? isRecord(l.piece) && isEntity(l.piece, 'piece') && `piece:${l.piece.id}` === l.thing : l.piece === undefined);
const gearSound = (g) => hasKeys(g, ['can', 'loans', 'next']) && canSound(g.can) && dropSound(g.can.drop) && listWith(g.loans, 256, loanSound) && unique(g.loans, (l) => l.id) && isWhole(g.next) && g.next >= 1 && g.loans.every((l) => l.id < g.next);
const sideSound = (d) => hasKeys(d, ['coins', 'items']) && isCount(d.coins) && goodsSound(d.items);
const offerSound = (o) => hasKeys(o, ['id', 'villager', 'to', 'by', 'give', 'want', 'state']) && isWhole(o.id) && o.id >= 1 && VILLAGER_IDS.includes(o.villager) && (o.to === 'player' || VILLAGER_IDS.includes(o.to))
  && (o.by === 'player' || o.by === 'villager') && (o.state === 'asked' || o.state === 'open') && sideSound(o.give) && sideSound(o.want)
  && (o.loan === undefined || (hasKeys(o.loan, ['from', 'to', 'thing', 'qty']) && holderSound(o.loan.from) && holderSound(o.loan.to) && thingKind(o.loan.thing) !== null && isWhole(o.loan.qty) && o.loan.qty >= 1));
const modesSound = (m) => isRecord(m) && Object.entries(m).every(([id, mode]) => VILLAGER_IDS.includes(id) && FOLK_MODES.includes(mode));
const folkSliceSound = (f) => hasKeys(f, ['list', 'offers', 'next', 'modes', 'ai']) && modesSound(f.modes) && isFlag(f.ai) && listWith(f.list, VILLAGER_IDS.length, folkSound) && unique(f.list, (v) => v.id)
  && listWith(f.offers, VILLAGER_IDS.length * VILLAGER_IDS.length, offerSound) && unique(f.offers, (o) => o.id) && isWhole(f.next) && f.next >= 1 && f.offers.every((o) => o.id < f.next);

const SLICE_CHECKS = {
  world: (w) => (hasKeys(w, ['seed', 'tick', 'speed']) && isWhole(w.seed) && isCount(w.tick) && SPEEDS.includes(w.speed) ? null : 'seed, tick or speed'),
  player: (p) => (hasKeys(p, ['region', 'belt']) && REGION_LIST.includes(p.region) && (!Object.hasOwn(p, 'home') || REGION_LIST.includes(p.home)) && hasKeys(p.belt, ['tier', 'tools']) && isCount(p.belt.tier) && listWith(p.belt.tools, 12, (t) => hasKeys(t, ['id', 'tier']) && TOOL_IDS.includes(t.id) && isCount(t.tier)) ? null : 'region or tool belt'),
  regions: (r) => (isRecord(r) && REGION_LIST.every((id) => regionSound(id, r[id])) ? null : 'a region record'),
  land: (l) => (landSound(l) ? null : 'land lists'),
  economy: (e) => (hasKeys(e, ['coins']) && isCount(e.coins) ? null : 'coins'),
  pieces: (p) => (hasKeys(p, ['list', 'drawn']) && isRecord(p.drawn) && Object.values(p.drawn).every(isCount) && listWith(p.list, MAX_PIECES, (x) => isEntity(x, 'piece') && PIECE_KINDS.includes(x.kind) && (x.kind !== 'sketch' || sketchSound(x)) && (x.from === undefined || (isRecord(x.from) && REGION_LIST.includes(x.from.region) && sketchSound(x.from))) && REGION_LIST.includes(x.region) && isWhole(x.q) && x.q >= 0 && x.q <= 3 && isCount(x.pal) && x.pal < PIECE_PALETTES.workshop1 && isCount(x.pat) && x.pat < PIECE_PATTERNS.book2 && (x.shown === 0 || x.shown === 1) && isCount(x.day)
    && (x.at === null || isWhole(x.at)) && PIECE_LOCATIONS.includes(x.loc) && (x.loc === 'container') === (x.at !== null) && (x.to === null || VILLAGER_IDS.includes(x.to)) && (x.loc === 'gifted') === (x.to !== null)) && idsUnique(p.list) ? null : 'a piece record'),
  containers: (c) => (hasKeys(c, ['list']) && listWith(c.list, 64, (x) => isEntity(x, 'container') && Object.hasOwn(CONTAINER_KINDS, x.kind) && typeof x.at === 'string' && isCount(x.tier) && Array.isArray(x.stacks)
    && slotsOk(x) && stacksOk(x)) && idsUnique(c.list)
    && c.list.some((x) => x.id === BAG_ID && x.kind === 'bag' && x.slots === BAG_TIERS[x.tier]?.slots) && REGION_LIST.every((r) => c.list.some((x) => x.kind === 'doorstep' && x.at === r)) ? null : 'a container record, the bag or the doorstep basket'),
  home: (h) => (homeSound(h) ? null : 'home parts or wall slots'),
  people: (p) => (hasKeys(p, ['friends', 'letters', 'gifts']) && hasKeys(p.friends, VILLAGER_IDS)
    && VILLAGER_IDS.every((i) => hasKeys(p.friends[i], ['pts', 'talked', 'gifted']) && isCount(p.friends[i].pts) && isWhole(p.friends[i].talked) && p.friends[i].talked >= -1 && isWhole(p.friends[i].gifted) && p.friends[i].gifted >= -1
      && (!Object.hasOwn(p.friends[i], 'sold') || (isWhole(p.friends[i].sold) && p.friends[i].sold >= -1))) // `sold` (D12b): the optional day of the last dish this neighbour bought, absent for never
    && listWith(p.letters, 5000, (l) => hasKeys(l, ['id', 'region', 'day', 'read']) && typeof l.id === 'string' && REGION_LIST.includes(l.region) && isCount(l.day) && isFlag(l.read)) && new Set(p.letters.map((l) => l.id)).size === p.letters.length
    && listWith(p.gifts, GIFT_LOG_MAX, (g) => hasKeys(g, ['villager', 'kind', 'q', 'day', 'react']) && VILLAGER_IDS.includes(g.villager) && PIECE_KINDS.includes(g.kind) && isWhole(g.q) && g.q >= 0 && g.q <= 3 && isCount(g.day) && isWhole(g.react) && g.react >= 0 && g.react < Object.values(GIFT_REACTIONS).flat().length)
    && p.gifts.every((g, i) => i === 0 || p.gifts[i - 1].day >= g.day) ? null : 'friends, letters or gifts'),
  progress: (p) => (hasKeys(p, ['tech', 'travel', 'festivals', 'stats']) && listWith(p.tech, 128, (t) => typeof t === 'string' && Object.hasOwn(NODE_BY_ID, t)) && new Set(p.tech).size === p.tech.length && listWith(p.festivals, 64, (f) => typeof f === 'string')
    && hasKeys(p.travel, ['unlocked', 'trips']) && isFlag(p.travel.unlocked) && isCount(p.travel.trips)
    && (!Object.hasOwn(p, 'counters') || (isRecord(p.counters) && Object.keys(p.counters).every((k) => COUNTER_KEYS.includes(k) && isCount(p.counters[k]))))
    && hasKeys(p.stats, ['made', 'hand']) && hasKeys(p.stats.made, CRAFT_KINDS) && CRAFT_KINDS.every((k) => isCount(p.stats.made[k])) && isCount(p.stats.hand) ? null : 'tech, travel, festivals or stats'),
  fishing: (f) => (hasKeys(f, ['day', 'n', 'net']) && isWhole(f.day) && f.day >= -1 && isCount(f.n) && f.n <= 999999 && isCount(f.net) && f.net <= 15 ? null : 'the fishing counter'),
  market: (m) => (marketSound(m) ? null : 'the market or the commission board'),
  folk: (f) => (folkSliceSound(f) ? null : 'a villager record or an offer'),
  gear: (g) => (gearSound(g) ? null : 'the watering can or a loan'),
  traces: (t) => (hasKeys(t, ['list', 'tv']) && isCount(t.tv) && listWith(t.list, (MAX_TRACES_PER_REGION + TRACE_CAP_BONUS) * REGION_LIST.length, traceSound) && idsUnique(t.list) && tracesPlaced(t.list) ? null : 'a trace record'),
};

function entityIdsBySlice(s) {
  const of = (l) => (Array.isArray(l) ? l.filter((e) => isRecord(e) && isWhole(e.id)).map((e) => e.id) : []);
  return {
    containers: of(s.containers?.list), pieces: [...of(s.pieces?.list), ...of((s.gear?.loans ?? []).map((l) => l?.piece))], traces: of(s.traces?.list),
    land: [...of(s.land?.tiles), ...of(s.land?.plots), ...of(s.land?.weeds), ...of(s.land?.trees)],
  };
}

function validate(s) {
  if (!isRecord(s)) return ['not an object'];
  const p = [];
  if (s.schema !== SCHEMA) p.push('schema');
  if (!hasKeys(s.sv, SLICE_NAMES) || !SLICE_NAMES.every((n) => s.sv[n] === SLICE_VERSIONS[n])) p.push('sv: slice versions');
  for (const n of SLICE_NAMES) { const r = SLICE_CHECKS[n](s[n]); if (r) p.push(`${n}: ${r}`); }
  const ids = entityIdsBySlice(s);
  const all = Object.values(ids).flat();
  if (!hasKeys(s.ids, ['next']) || !isWhole(s.ids.next) || s.ids.next < 2 || s.ids.next <= Math.max(0, ...all)) p.push('ids: counter');
  if (new Set(all).size !== all.length) p.push('ids: duplicate isEntity ids');
  if (!p.length) {
    const cs = new Map(s.containers.list.map((c) => [c.id, c]));
    const used = new Map();
    for (const x of s.pieces.list) if (x.at !== null) { if (!cs.has(x.at)) p.push('pieces: a piece is in a container that does not exist'); else if (!acceptsPiece(cs.get(x.at))) p.push('pieces: a piece is in a container that does not take pieces'); used.set(x.at, (used.get(x.at) ?? 0) + 1); }
    for (const c of s.containers.list) if (c.slots !== null && c.stacks.length + (used.get(c.id) ?? 0) > c.slots) p.push('containers: more stacks and pieces than slots');
    for (const c of s.containers.list) if ((used.get(c.id) ?? 0) > (CONTAINER_KINDS[c.kind].pieceCap ?? Infinity)) p.push('containers: more pieces than the container takes');
  }
  return p;
}

function load(raw, chain = MIGRATIONS) {
  const m = runMigrations(raw, chain);
  if (!m) return null;
  const resets = [];
  const seed = isRecord(m.world) && isWhole(m.world.seed) ? m.world.seed : 0;
  const s = { ...m };
  if (!hasKeys(s.sv, SLICE_NAMES)) { s.sv = { ...SLICE_VERSIONS }; resets.push('sv'); }
  for (const n of SLICE_NAMES) {
    const versionOk = s.sv[n] === SLICE_VERSIONS[n]; // no slice migrations exist yet: a slice of another version cannot be read
    let bad = !versionOk || SLICE_CHECKS[n](s[n]) !== null;
    if (bad && n === 'regions' && isRecord(s.regions)) { // reset one region, not all four
      const fresh = FRESH_SLICES.regions(0);
      const regions = { ...s.regions };
      for (const id of REGION_LIST) if (!regionSound(id, regions[id])) { regions[id] = fresh[id]; resets.push('regions.' + id); }
      s.regions = regions;
      bad = !versionOk;
      if (bad) resets.push('regions');
    } else if (bad) resets.push(n);
    if (bad) { s[n] = FRESH_SLICES[n](seed); s.sv = { ...s.sv, [n]: SLICE_VERSIONS[n] }; }
  }
  if (resets.includes('containers')) {
    const { containers: _own, ...others } = entityIdsBySlice(s);
    const taken = new Set(Object.values(others).flat());
    const stored = (s.pieces?.list ?? []).map((x) => x.at).filter(isWhole); // never give a lost container's id to another one
    let next = Math.max(0, ...taken, ...stored, ...s.containers.list.map((c) => c.id));
    s.containers = { ...s.containers, list: s.containers.list.map((c) => (taken.has(c.id) || (c.id > DOORSTEP_ID && stored.includes(c.id)) ? { ...c, id: ++next } : c)) };
  }
  const seen = new Set(entityIdsBySlice(s).containers);
  for (const n of ['pieces', 'land', 'traces']) {
    const mine = entityIdsBySlice(s)[n];
    if (mine.some((i) => seen.has(i))) { s[n] = FRESH_SLICES[n](seed); resets.push(n); } else mine.forEach((i) => seen.add(i));
  }
  const bagIds = new Set(s.containers.list.map((c) => c.id));
  const used = new Map();
  for (const x of s.pieces.list) if (x.at !== null) used.set(x.at, (used.get(x.at) ?? 0) + 1);
  const byId = new Map(s.containers.list.map((c) => [c.id, c]));
  if (s.pieces.list.some((x) => x.at !== null && (!bagIds.has(x.at) || !acceptsPiece(byId.get(x.at)))) || s.containers.list.some((c) => (c.slots !== null && c.stacks.length + (used.get(c.id) ?? 0) > c.slots) || (used.get(c.id) ?? 0) > (CONTAINER_KINDS[c.kind].pieceCap ?? Infinity))) { s.pieces = FRESH_SLICES.pieces(seed); resets.push('pieces'); }
  const max = Math.max(0, ...Object.values(entityIdsBySlice(s)).flat());
  if (!hasKeys(s.ids, ['next']) || !isWhole(s.ids.next) || s.ids.next <= max) { s.ids = { ...(isRecord(s.ids) ? s.ids : {}), next: max + 1 }; resets.push('ids'); }
  return { state: s, resets };
}

// save/codec.js
const PREFIX = 'LQ2.';
const OLD_PREFIX = 'LQ1.';
const FORMAT = 2;
const MAX_CODE_LENGTH = 65536;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

const CRC_TABLE = (() => {
  const t = [];
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t.push(c >>> 0); }
  return t;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function toBase64Url(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += ALPHABET[(n >>> 18) & 63] + ALPHABET[(n >>> 12) & 63];
    if (i + 1 < bytes.length) out += ALPHABET[(n >>> 6) & 63];
    if (i + 2 < bytes.length) out += ALPHABET[n & 63];
  }
  return out;
}

function fromBase64Url(text) {
  if (text.length % 4 === 1) return null;
  const bytes = [];
  let acc = 0; let bits = 0;
  for (const ch of text) {
    const v = ALPHABET.indexOf(ch);
    if (v < 0) return null;
    acc = (acc << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; bytes.push((acc >>> bits) & 0xff); acc &= (1 << bits) - 1; }
  }
  if (acc !== 0) return null; // non-canonical trailing bits
  return Uint8Array.from(bytes);
}

function encode(state) {
  const json = new TextEncoder().encode(JSON.stringify(state));
  const body = new Uint8Array(json.length + 1);
  body[0] = FORMAT;
  body.set(json, 1);
  const sum = crc32(body);
  const all = new Uint8Array(body.length + 4);
  all.set(body);
  all.set([(sum >>> 24) & 255, (sum >>> 16) & 255, (sum >>> 8) & 255, sum & 255], body.length);
  return PREFIX + toBase64Url(all);
}

function decode(code) {
  if (typeof code !== 'string') return { ok: false, reason: 'not-text' };
  const text = code.trim();
  if (text.length > MAX_CODE_LENGTH) return { ok: false, reason: 'too-long' };
  if (text.startsWith(OLD_PREFIX)) return { ok: false, reason: 'old-format' };
  if (!text.startsWith(PREFIX)) return { ok: false, reason: 'prefix' };
  const bytes = fromBase64Url(text.slice(PREFIX.length));
  if (!bytes || bytes.length < 6) return { ok: false, reason: 'encoding' };
  if (bytes[0] !== FORMAT) return { ok: false, reason: 'format' };
  const body = bytes.subarray(0, bytes.length - 4);
  const tail = bytes.subarray(bytes.length - 4);
  const sum = ((tail[0] << 24) | (tail[1] << 16) | (tail[2] << 8) | tail[3]) >>> 0;
  if (crc32(body) !== sum) return { ok: false, reason: 'checksum' };
  let raw;
  try { raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body.subarray(1))); } catch { return { ok: false, reason: 'invalid' }; }
  if (raw?.schema > SCHEMA || Object.entries(SLICE_VERSIONS).some(([n, v]) => raw?.sv?.[n] > v)) return { ok: false, reason: 'newer' };
  const loaded = load(raw);
  return loaded ? { ok: true, state: loaded.state, resets: loaded.resets } : { ok: false, reason: 'invalid' };
}

function importMessage(reason) {
  switch (reason) {
    case 'old-format': return 'This code comes from an older version of the game (it starts with LQ1). Saves were reset when the save format changed, so it cannot be opened. Your current game is untouched.';
    case 'prefix': return 'This does not look like a save code. A code starts with LQ2.';
    case 'newer': return 'This code comes from a newer version of the game. Your current game is untouched.';
    case 'checksum': return 'The code was damaged when it was copied. Please copy it again, all of it.';
    case 'too-long': return 'This code is too long to be a save code.';
    default: return 'This code could not be read. Your current game is untouched.';
  }
}

// save/save.js
const KEY = 'langque.save';
const SAVE_STORAGE_KEY = KEY;

const ERASED_KEY = 'langque.erased';
const readErased = (storage) => { try { const v = JSON.parse(storage.getItem(ERASED_KEY) ?? 'null'); return { era: Number(v?.era) || 0, voided: Number(v?.voided) || 0 }; } catch { return { era: 0, voided: 0 }; } };

const fromNewerBuild = (raw) => !!raw && !!raw.sv && Object.entries(SLICE_VERSIONS).some(([n, v]) => raw.sv[n] > v);

function readSaveText(raw) {
  try { const parsed = JSON.parse(raw); return fromNewerBuild(parsed) ? null : load(parsed)?.state ?? null; } catch { return null; }
}

function createSaveStore(storage) {
  let memory = null;
  let locked = false; // the slot may hold a save this build has not seen: never write to it
  let { era, voided } = readErased(storage);
  const store = {
    era: () => era,
    voided: () => voided,
    setEra(next, nextVoided = voided) {
      era = next; voided = nextVoided;
      try { storage.setItem(ERASED_KEY, JSON.stringify({ era, voided })); } catch { store.usingFallback = true; }
    },
    erase() {
      memory = null;
      try { storage.removeItem(KEY); } catch { store.usingFallback = true; }
    },
    usingFallback: false,
    resets: /** @type {string[]} */ ([]),
    unreadable: /** @type {string | null} */ (null),
    save(state) {
      const raw = JSON.stringify(state);
      if (readErased(storage).era > era) return; // another page of this browser started a new game since: this one is the old game
      memory = raw;
      if (locked) return;
      try { storage.setItem(KEY, raw); } catch { store.usingFallback = true; }
    },
    load() {
      let raw = null;
      if (!locked) try { raw = storage.getItem(KEY); } catch { store.usingFallback = true; locked = true; }
      const stored = raw != null;
      if (raw == null) raw = memory;
      if (!raw) return null;
      let r = null;
      try { const parsed = JSON.parse(raw); r = fromNewerBuild(parsed) ? null : load(parsed); } catch { r = null; }
      if (!r) {
        if (stored) { store.unreadable = raw; locked = true; }
        return null;
      }
      store.resets = r.resets;
      return r.state;
    },
    exportCode() {
      const s = store.load();
      return s ? encode(s) : null;
    },
    importCode(code) {
      if (store.unreadable !== null) return { ok: false, reason: 'save-unreadable' };
      const r = decode(code);
      if (r.ok) store.save(r.state);
      return r;
    },
  };
  return store;
}

// save/settings.js
const SETTINGS_KEY = 'langque.settings';
const BOOLS = ['reducedMotion', 'cbSafe', 'highContrast', 'muted', 'introSeen', 'tendHintSeen', 'telemetry', 'catchAssist', 'aiVillagers', 'dayLight', 'onlineSave', 'hideButtons'];
const DEFAULT_SETTINGS = Object.freeze({ lang: 'en', textSize: 'normal', reducedMotion: false, cbSafe: false, highContrast: false, muted: false, volume: 60, introSeen: false, tendHintSeen: false, hud: 'full', hudCompact: false, telemetry: false, catchAssist: false, aiVillagers: false, zoom: 100, dayLight: true, onlineSave: true, hideButtons: false });
const ENUMS = { lang: ['en', 'vi'], textSize: ['normal', 'large'], hud: ['full', 'compact', 'hidden'], zoom: [100, 150, 200, 300] };
const HUD_STATES = ENUMS.hud;

function normalizeSettings(raw) {
  const out = { ...DEFAULT_SETTINGS };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const k of Object.keys(ENUMS)) if (ENUMS[k].includes(raw[k])) out[k] = raw[k];
  if (!ENUMS.hud.includes(raw.hud)) out.hud = raw.hudCompact === true ? 'compact' : 'full';
  out.hudCompact = out.hud === 'compact';
  for (const k of BOOLS) if (typeof raw[k] === 'boolean') out[k] = raw[k];
  if (Number.isInteger(raw.volume)) out.volume = Math.max(0, Math.min(100, raw.volume));
  return out;
}

function setSetting(s, key, value) {
  if (!Object.hasOwn(DEFAULT_SETTINGS, key)) return s;
  if (key === 'hudCompact') return typeof value === 'boolean' ? setSetting(s, 'hud', value ? 'compact' : 'full') : s; // the old boolean setting is a view of `hud`
  const next = normalizeSettings({ ...s, [key]: value });
  return next[key] === value ? { ...s, [key]: value } : s;
}

const nextHud = (hud) => HUD_STATES[(HUD_STATES.indexOf(hud) + 1) % HUD_STATES.length];

const a11yOf = (s) => ({ reducedMotion: s.reducedMotion, highContrast: s.highContrast, cbSafe: s.cbSafe });

function createSettingsStore(storage) {
  let memory = null;
  return {
    load() {
      let raw = null;
      try { raw = storage.getItem(SETTINGS_KEY); } catch { raw = null; }
      if (raw == null) raw = memory;
      if (!raw) return { ...DEFAULT_SETTINGS };
      try { return normalizeSettings(JSON.parse(raw)); } catch { return { ...DEFAULT_SETTINGS }; }
    },
    save(s) {
      const raw = JSON.stringify(normalizeSettings(s));
      memory = raw;
      try { storage.setItem(SETTINGS_KEY, raw); } catch { /* memory fallback keeps the session working */ }
    },
  };
}

// core/camera.js
const VIEW_W = 960;
const VIEW_H = 540;
const CAMERA_TAU_MS = 220;

const ZOOM_LEVELS = Object.freeze([100, 150, 200]);
const camZoom = (cam) => cam.zoom ?? 100;
const PHONE_LONG = 1176;
const PHONE_ZOOM_LEVELS = Object.freeze([150, 200, 300]);
const PHONE_ZOOM_START = 200;
function phoneFrame(w, h) {
  const s = PHONE_LONG / Math.max(1, w, h);
  const even = (n, max) => Math.max(2, Math.min(max, Math.round((n * s) / 2) * 2));
  return { fw: even(w, WORLD_W * 2), fh: even(h, WORLD_H * 2) };
}
const zoomIn = (zoom, levels = ZOOM_LEVELS) => (levels.includes(zoom) ? zoom : zoom < levels[0] ? levels[0] : levels[levels.length - 1]);
const viewSizeOf = (zoom = 100, frame = {}) => ({ w: Math.round(((frame.fw ?? VIEW_W) * 100) / zoom), h: Math.round(((frame.fh ?? VIEW_H) * 100) / zoom) });
const stepZoom = (zoom, step, levels = ZOOM_LEVELS) => levels[Math.max(0, Math.min(levels.length - 1, Math.max(0, levels.indexOf(zoom)) + Math.sign(step)))];

const camClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const CAMERA_MAX = { x: WORLD_W - VIEW_W, y: WORLD_H - VIEW_H };

function clampCamera(x, y, zoom = 100, frame = {}) {
  const v = viewSizeOf(zoom, frame), c = { x: camClamp(Math.round(x), 0, Math.max(0, WORLD_W - v.w)), y: camClamp(Math.round(y), 0, Math.max(0, WORLD_H - v.h)) };
  const z = zoom === 100 ? c : { ...c, zoom };
  return frame.fw ? { ...z, fw: frame.fw, fh: frame.fh } : z;
}

function cameraCentredOn(wx, wy, zoom = 100, frame = {}) {
  const v = viewSizeOf(zoom, frame);
  return clampCamera(wx - v.w / 2, wy - v.h / 2, zoom, frame);
}

function cameraOnTile(gx, gy, gz = 0, zoom = 100) {
  const [wx, wy] = project(gx, gy, gz);
  return cameraCentredOn(wx, wy - 24, zoom); // a little above the feet, so the whole sprite and its name chip are in view
}

const toScreen = (cam, wx, wy) => [Math.ceil(((wx - cam.x) * camZoom(cam)) / 100), Math.ceil(((wy - cam.y) * camZoom(cam)) / 100)];
const toWorld = (cam, sx, sy) => [cam.x + Math.floor((sx * 100) / camZoom(cam)), cam.y + Math.floor((sy * 100) / camZoom(cam))];

function onScreen(cam, wx, wy, pad = 0) {
  const v = viewSizeOf(camZoom(cam), cam);
  return wx - cam.x >= pad && wy - cam.y >= pad && wx - cam.x < v.w - pad && wy - cam.y < v.h - pad;
}

function stepCamera(cam, target, dtMs, reducedMotion = false) {
  if (reducedMotion) return { ...target };
  const dt = Math.max(0, dtMs), k = dt / (dt + CAMERA_TAU_MS); // a rational ease (no Math.exp: the engine avoids libm functions that differ between engines)
  const move = (a, b) => { const d = b - a; if (Math.abs(d) <= 1) return b; const s = Math.round(d * k); return a + (s !== 0 ? s : d > 0 ? 1 : -1); };
  return { ...target, x: move(cam.x, target.x), y: move(cam.y, target.y) };
}

// core/layout.js
const PRINT = { cell: 8, x: 352, y: 96, w: 32, h: 24 };
const SWATCH = { x: 300, y: 330, w: 56, h: 56, step: 68 };
const STITCH = { cell: 32, x: 320, y: 96 };
const PREVIEW = { x: 40, y: 120, cell: 10 };
const PALETTE = { x: 12, y: 96, w: 210, h: 20, step: 22 };
const HOME_PANEL = { x: 12, y: 12, w: 330, h: 70 };

function swatchAt(px, py, count) {
  for (let i = 0; i < count; i++) {
    const x = SWATCH.x + i * SWATCH.step;
    if (px >= x && px < x + SWATCH.w && py >= SWATCH.y && py < SWATCH.y + SWATCH.h) return i;
  }
  return -1;
}

function stitchCellAt(px, py, w, h) {
  const x = Math.floor((px - STITCH.x) / STITCH.cell), y = Math.floor((py - STITCH.y) / STITCH.cell);
  return px >= STITCH.x && py >= STITCH.y && x < w && y < h ? { x, y } : null;
}

function paletteAt(px, py, count) {
  if (px < PALETTE.x || px >= PALETTE.x + PALETTE.w || py < PALETTE.y) return -1;
  const i = Math.floor((py - PALETTE.y) / PALETTE.step);
  return i >= 0 && i < count && (py - PALETTE.y) % PALETTE.step < PALETTE.h ? i : -1;
}

const partShortcut = (index) => (index >= 0 && index < 10 ? String((index + 1) % 10) : '');

// craft/woodblock.js
const W = 32, H = 24;
const inDisc = (x, y, cx, cy, r2) => (x - cx) ** 2 + (y - cy) ** 2 <= r2;
const SHAPES = {
  sun: (x, y) => inDisc(x, y, 24, 7, 36),
  reed: (x, y) => (x >= 5 && x <= 8 && y >= 4 && y <= 17) || (x >= 10 && x <= 13 && y >= 8 && y <= 17),
  bloom: (x, y) => (x >= 15 && x <= 19 && y >= 10 && y <= 14) || (x >= 21 && x <= 25 && y >= 13 && y <= 17),
  water: (x, y) => y >= 19 && y <= 22 && x >= 2 && x <= 29,
  mist: (x, y) => y >= 2 && y <= 7 && x >= 3 && x <= 28,
  karst: (x, y) => (x >= 6 && x <= 11 && y >= 9 && y <= 17 - (x - 6)) || (x >= 14 && x <= 21 && y >= 8 && y <= 17 - Math.abs(x - 17)),
  sea: (x, y) => y >= 18 && y <= 22 && x >= 2 && x <= 29,
  base: (x, y) => y >= 3 && y <= 21 && x >= 4 && x <= 27 && (x - 16) ** 2 + (y - 12) ** 2 > 49,
  red: (x, y) => (x - 16) ** 2 + (y - 12) ** 2 <= 49 && (x - 16) ** 2 + (y - 12) ** 2 > 16,
  lotus: (x, y) => (x - 16) ** 2 + (y - 12) ** 2 <= 16,
};
const ORDERS = {
  mekong: ['sun', 'reed', 'bloom', 'water'],
  halong: ['mist', 'sea', 'karst'],
  hue: ['base', 'red', 'lotus'],
};

function layerCells(design, layer) {
  const out = [];
  const order = design.order ?? ORDERS.mekong;
  const colour = (x, y) => order.find((l) => SHAPES[l](x, y)) ?? null;
  for (let y = 0; y < design.h; y++) for (let x = 0; x < design.w; x++) {
    const c = colour(x, y);
    if (layer === 'outline') {
      if (!c) continue;
      const rim = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => colour(x + dx, y + dy) !== c);
      if (rim) out.push([x, y]);
    } else if (c === layer) out.push([x, y]);
  }
  return out;
}

const design = (id) => Object.freeze({ id, w: W, h: H, order: Object.freeze(ORDERS[id]), layers: Object.freeze([...ORDERS[id], 'outline']) });
const PRINT_DESIGNS = Object.freeze({ mekong: design('mekong'), halong: design('halong'), hue: design('hue') });

function createWoodblock(design) {
  return { design, stage: 0, misses: 0, finished: false, note: null };
}

function woodblockHint(s) {
  return s.finished ? null : s.design.layers[s.stage];
}

function woodblockReduce(s, action) {
  if (!action || action.type !== 'press' || s.finished) return s;
  const layers = s.design.layers;
  const i = layers.indexOf(action.layer);
  if (i < 0) return s;
  const n = (s.note ? s.note.n : 0) + 1;
  if (i < s.stage) return { ...s, note: { kind: 'again', layer: action.layer, next: layers[s.stage], n } };
  if (i === s.stage) { const stage = s.stage + 1; return { ...s, stage, note: null, finished: stage >= layers.length }; }
  return { ...s, misses: s.misses + 1, note: { kind: 'early', layer: action.layer, next: layers[s.stage], n } };
}

const woodblockProgress = (s) => ({ step: s.finished ? s.design.layers.length : s.stage + 1, total: s.design.layers.length });

// craft/denylist.js
const MOTIF_DENYLIST = [];

// craft/stitch.js
const MIN_STITCHES = 12;

function patternHash(p) {
  return hashParts('pattern', p.w, p.h, p.colours, p.cells.join('')).toString(16).padStart(8, '0');
}

function generatePattern(seed, { w = 10, h = 6, colours = 2, denylist = MOTIF_DENYLIST } = {}) {
  const half = Math.ceil(w / 2);
  for (let attempt = 0; attempt < 64; attempt++) {
    const rnd = mulberry32(hashParts('stitch', seed | 0, attempt));
    const cells = new Array(w * h).fill(0);
    for (let y = 0; y < h; y++) for (let x = 0; x < half; x++) {
      let v;
      if (y === 0 || y === h - 1) v = 1 + (x % 2 === 0 ? 0 : (colours > 1 ? 1 : 0)); // woven border band
      else { const r = rnd() % (colours + 2); v = r > colours ? 0 : r; }
      cells[y * w + x] = v;
      cells[y * w + (w - 1 - x)] = v;
    }
    const p = { w, h, colours, cells };
    if (cells.filter(Boolean).length < MIN_STITCHES) continue;
    if (!denylist.includes(patternHash(p))) return p;
  }
  throw new Error('no allowed pattern found');
}

function createStitch(pattern) {
  const remaining = pattern.cells.filter(Boolean).length;
  return { pattern, stitched: new Array(pattern.cells.length).fill(0), remaining, misses: 0, finished: remaining === 0, note: null };
}

function nextTarget(s, from = -1) {
  if (s.finished) return null;
  const n = s.pattern.cells.length;
  for (let k = 1; k <= n; k++) {
    const i = (((from + k) % n) + n) % n;
    if (s.pattern.cells[i] !== 0 && !s.stitched[i]) return i;
  }
  return null;
}
const stitchHint = (s) => nextTarget(s, -1);

function stitchReduce(s, action) {
  if (!action || action.type !== 'stitch' || s.finished) return s;
  const { x, y } = action;
  const { w, h, cells } = s.pattern;
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= w || y >= h) return s;
  const i = y * w + x;
  if (s.stitched[i]) return s;
  if (cells[i] === 0) return { ...s, misses: s.misses + 1, note: { kind: 'empty', next: nextTarget(s, -1), n: (s.note ? s.note.n : 0) + 1 } };
  const stitched = s.stitched.slice();
  stitched[i] = 1;
  const remaining = s.remaining - 1;
  return { ...s, stitched, remaining, note: null, finished: remaining === 0 };
}

function stitchProgress(s) {
  const total = s.pattern.cells.filter(Boolean).length;
  return { step: s.finished ? total : total - s.remaining + 1, total };
}

// craft/index.js
const CRAFT_FOR_REGION = Object.freeze({ mekong: 'print', halong: 'silk', sapa: 'cloth', hue: 'lacquer' });

function createCraft(regionId, seed) {
  const kind = CRAFT_FOR_REGION[regionId];
  if (kind === 'cloth') return { kind, machine: createStitch(generatePattern(seed)) };
  if (kind) return { kind, machine: createWoodblock(PRINT_DESIGNS[regionId]) };
  return null;
}

const isLayered = (kind) => kind !== 'cloth';

function craftReduce(c, action) {
  if (!c || !action) return c;
  const machine = isLayered(c.kind) ? woodblockReduce(c.machine, action) : stitchReduce(c.machine, action);
  return machine === c.machine ? c : { ...c, machine };
}

const craftDone = (c) => c.machine.finished;
const craftMisses = (c) => c.machine.misses;

function craftHint(c) {
  if (isLayered(c.kind)) { const l = woodblockHint(c.machine); return l ? { type: 'press', layer: l } : null; }
  const i = stitchHint(c.machine);
  return i === null ? null : { type: 'stitch', x: i % c.machine.pattern.w, y: Math.floor(i / c.machine.pattern.w) };
}

function craftCue(c) {
  const done = c.machine.finished;
  if (isLayered(c.kind)) {
    const d = c.machine.design, { step, total } = woodblockProgress(c.machine);
    return { step, total, done, next: done ? null : { layer: d.layers[c.machine.stage], index: c.machine.stage }, note: c.machine.note ?? null };
  }
  const { step, total } = stitchProgress(c.machine);
  const i = done ? null : stitchHint(c.machine);
  const w = c.machine.pattern.w;
  return { step, total, done, next: i === null ? null : { x: i % w, y: Math.floor(i / w), index: i }, note: c.machine.note ?? null };
}

// craft/cooking.js
function createCook(dishId) {
  const d = Object.hasOwn(DISHES, dishId) ? DISHES[dishId] : null;
  if (!d) return null;
  return { dish: dishId, steps: d.steps, stage: 0, tries: 0, miss: false, finished: false };
}

const cookHint = (c) => (c.finished ? null : c.steps[c.stage]);
const cookDone = (c) => c.finished;

function cookReduce(c, action) {
  if (!c || !action || action.type !== 'do' || c.finished) return c;
  if (action.step === c.steps[c.stage]) { const stage = c.stage + 1; return { ...c, stage, miss: false, finished: stage >= c.steps.length }; }
  return { ...c, tries: c.tries + 1, miss: true };
}

// sim/tasks.js
const taskTable = (regionId) => (Object.hasOwn(TASKS, regionId) ? TASKS[regionId] : {});
const taskDefFor = (regionId, kind) => (Object.hasOwn(taskTable(regionId), kind) ? taskTable(regionId)[kind] : workDef(regionId, kind));
const workDef = (regionId, kind) => (Object.hasOwn(WORK_SPOTS, regionId) && Object.hasOwn(WORK_SPOTS[regionId], kind) ? { giver: null, steps: [{ spot: kind, prop: WORK_SPOTS[regionId][kind][2] }], carry: null } : null);
const createWorkTask = (regionId, day, kind) => (workDef(regionId, kind) ? { region: regionId, day, index: -1, kind, step: 0, work: true } : null);

function offersFor(seed, regionId, day, region) {
  const flags = doneFlags(region, day);
  return jobsFor(seed, regionId, day).slice(0, JOBS_PER_DAY).map((j, index) => {
    const def = taskDefFor(regionId, j.kind);
    return { index, kind: j.kind, reward: j.reward, done: !!flags[index], giver: def ? def.giver : null, task: !!def, where: def ? def.steps[0].spot : null };
  });
}

const openOfferOf = (offers, villagerId, task = null) => offers.find((o) => o.giver === villagerId && !o.done && !(task && task.index === o.index)) ?? null;

function createTask(regionId, day, offers, index) {
  const o = Number.isInteger(index) ? offers[index] : undefined;
  if (!o || o.done || !o.task) return null;
  return { region: regionId, day, index, kind: o.kind, step: 0 };
}

function taskValid(task, regionId, day, offers) {
  if (task?.work) return task.region === regionId && workDef(regionId, task.kind) ? task : null;
  if (!task || task.region !== regionId || task.day !== day) return null;
  const o = offers[task.index];
  return o && !o.done && o.kind === task.kind && o.task ? task : null;
}

function taskTarget(task) {
  const def = task ? taskDefFor(task.region, task.kind) : null;
  if (!def || task.step >= def.steps.length) return null;
  const s = def.steps[task.step];
  const tile = taskSpotTile(task.region, s.spot);
  return tile ? { spot: s.spot, prop: s.prop, gx: tile[0], gy: tile[1], step: task.step, of: def.steps.length } : null;
}

function taskArrive(task, x, y) {
  const tg = taskTarget(task);
  if (!tg || tg.gx !== x || tg.gy !== y) return { task, event: null };
  if (tg.step + 1 >= tg.of) return { task: null, event: 'done' };
  return { task: { ...task, step: task.step + 1 }, event: 'step' };
}

function taskCarry(task) {
  const def = task ? taskDefFor(task.region, task.kind) : null;
  if (!def || !def.carry || task.step < def.carry.from) return null;
  return { prop: def.carry.prop, n: task.step };
}

function taskPlaces(task) {
  const tg = taskTarget(task);
  if (!tg) return [];
  const { water } = stopOnWater(task.region, tg.gx, tg.gy);
  return [{ kind: 'target', id: tg.spot, gx: tg.gx, gy: tg.gy, prop: tg.prop, ...(water ? { water } : {}) }];
}

function towLeg(task) {
  const run = task ? BOAT_RUNS[task.region] : null;
  const def = run && task.kind === run.kind && task.step >= 1 ? taskDefFor(task.region, task.kind) : null;
  if (!def || task.step >= def.steps.length) return null;
  const stop = (i) => {
    const tile = taskSpotTile(task.region, def.steps[i].spot);
    const water = stopOnWater(task.region, tile[0], tile[1]).water ?? run.path[run.path.length - 1];
    return { tile, at: run.path.findIndex(([x, y]) => x === water[0] && y === water[1]) };
  };
  const a = stop(task.step - 1), b = stop(task.step);
  return { path: run.path, a: a.tile, b: b.tile, from: a.at, to: b.at };
}

function towTarget(leg, x, y) {
  const da = Math.hypot(x - leg.a[0], y - leg.a[1]), db = Math.hypot(x - leg.b[0], y - leg.b[1]);
  return leg.from + (leg.to - leg.from) * (da + db ? da / (da + db) : 1);
}

// core/tree-map.js
const TMAP_NODE_W = 10;
const TMAP_NODE_H = 5;
const TMAP_COL_PITCH = 12.5;
const TMAP_ROW_PITCH = 6;

const tmapFreeze = (o) => { Object.values(o).forEach((v) => { if (v && typeof v === 'object') tmapFreeze(v); }); return Object.freeze(o); };

const tmapPrereqs = (id) => [...NODE_BY_ID[id].needs, ...NODE_BY_ID[id].any];

function tmapBuild() {
  const pos = {};
  const branches = [];
  for (const b of TREE_BRANCHES) {
    const nodes = TREE_NODES.filter((n) => n.branch === b);
    const inBranch = (n) => tmapPrereqs(n.id).filter((p) => NODE_BY_ID[p].branch === b);
    const depth = {};
    const depthOf = (n) => {
      if (depth[n.id] === undefined) depth[n.id] = Math.max(-1, ...inBranch(n).map((p) => depthOf(NODE_BY_ID[p]))) + 1;
      return depth[n.id];
    };
    nodes.forEach(depthOf);
    const cols = Math.max(...nodes.map((n) => depth[n.id])) + 1;
    const rowOf = {};
    let rows = 0;
    for (let c = 0; c < cols; c++) {
      const inCol = nodes.map((n, i) => ({ n, i })).filter((x) => depth[x.n.id] === c);
      const key = (x) => { const r = inBranch(x.n).map((p) => rowOf[p]); return r.length ? r.reduce((a, v) => a + v, 0) / r.length : x.i; };
      inCol.sort((p, q) => (c === 0 ? p.i - q.i : key(p) - key(q) || p.i - q.i));
      inCol.forEach((x, r) => { rowOf[x.n.id] = r; });
      rows = Math.max(rows, inCol.length);
    }
    const placed = nodes.map((n) => ({ id: n.id, col: depth[n.id], row: rowOf[n.id], x: depth[n.id] * TMAP_COL_PITCH, y: rowOf[n.id] * TMAP_ROW_PITCH }));
    placed.sort((p, q) => p.col - q.col || p.row - q.row);
    for (const p of placed) pos[p.id] = { branch: b, col: p.col, row: p.row, x: p.x, y: p.y };
    branches.push({ id: b, cols, rows, w: (cols - 1) * TMAP_COL_PITCH + TMAP_NODE_W, h: (rows - 1) * TMAP_ROW_PITCH + TMAP_NODE_H, nodes: placed });
  }
  const order = branches.flatMap((br) => br.nodes.map((p) => p.id));
  const edges = [];
  for (const id of order) {
    for (const from of NODE_BY_ID[id].needs) edges.push({ from, to: id, kind: 'needs', cross: NODE_BY_ID[from].branch !== NODE_BY_ID[id].branch });
    for (const from of NODE_BY_ID[id].any) edges.push({ from, to: id, kind: 'any', cross: NODE_BY_ID[from].branch !== NODE_BY_ID[id].branch });
  }
  const next = {};
  for (const id of order) next[id] = [];
  for (const e of edges) next[e.from].push(e.to);
  for (const id of order) next[id].sort((p, q) => order.indexOf(p) - order.indexOf(q));
  return tmapFreeze({ branches, pos, order, edges, next });
}

const TMAP = tmapBuild();

const tmapDependents = (id) => (Object.hasOwn(TMAP.next, id) ? TMAP.next[id] : []);

function tmapColumnStep(id, by) {
  const p = TMAP.pos[id];
  const col = TMAP.branches.find((b) => b.id === p.branch).nodes.filter((n) => n.col === p.col);
  const i = col.findIndex((n) => n.id === id) + by;
  return i >= 0 && i < col.length ? col[i].id : null;
}

function tmapStep(id, dir, from = null) {
  if (!Object.hasOwn(TMAP.pos, id)) return null;
  const pick = (list) => (list.length ? (from && list.includes(from) ? from : list[0]) : null);
  const mine = TMAP.branches.find((b) => b.id === TMAP.pos[id].branch);
  switch (dir) {
    case 'prereq': return pick(tmapPrereqs(id));
    case 'next': return pick(tmapDependents(id));
    case 'up': return tmapColumnStep(id, -1);
    case 'down': return tmapColumnStep(id, 1);
    case 'first': return mine.nodes[0].id === id ? null : mine.nodes[0].id;
    case 'last': return mine.nodes[mine.nodes.length - 1].id === id ? null : mine.nodes[mine.nodes.length - 1].id;
    case 'branchPrev': case 'branchNext': {
      const i = TMAP.branches.indexOf(mine) + (dir === 'branchNext' ? 1 : -1);
      return i >= 0 && i < TMAP.branches.length ? TMAP.branches[i].nodes[0].id : null;
    }
    default: return null;
  }
}

// core/buffer.js
function createBuffer(width, height, rgb = [0, 0, 0]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) { data[i] = rgb[0]; data[i + 1] = rgb[1]; data[i + 2] = rgb[2]; data[i + 3] = 255; }
  return { width, height, data };
}

function cloneBuffer(b) {
  return { width: b.width, height: b.height, data: new Uint8ClampedArray(b.data) };
}

function cropBuffer(b, x, y, w, h) {
  const out = { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
  for (let r = 0; r < h; r++) out.data.set(b.data.subarray(((y + r) * b.width + x) * 4, ((y + r) * b.width + x + w) * 4), r * w * 4);
  return out;
}

function enlargeCrop(b, x, y, w, h, percent) {
  if (percent === 100) return cropBuffer(b, x, y, w, h);
  const out = { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
  const src = new Uint32Array(b.data.buffer, b.data.byteOffset, b.width * b.height), dst = new Uint32Array(out.data.buffer);
  const cols = new Int32Array(w);
  for (let i = 0; i < w; i++) cols[i] = x + Math.floor((i * 100) / percent);
  let last = -1;
  for (let j = 0; j < h; j++) {
    const sy = y + Math.floor((j * 100) / percent), o = j * w;
    if (sy === last) { dst.copyWithin(o, o - w, o); continue; }
    last = sy;
    for (let i = 0; i < w; i++) dst[o + i] = src[sy * b.width + cols[i]];
  }
  return out;
}

function setPx(b, x, y, c) {
  if (x < 0 || y < 0 || x >= b.width || y >= b.height) return;
  const i = (y * b.width + x) * 4;
  b.data[i] = c[0]; b.data[i + 1] = c[1]; b.data[i + 2] = c[2]; b.data[i + 3] = 255;
}

function getPx(b, x, y) {
  const i = (y * b.width + x) * 4;
  return [b.data[i], b.data[i + 1], b.data[i + 2]];
}

function fillRect(b, x, y, w, h, c) {
  const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(b.width, x + w), y1 = Math.min(b.height, y + h);
  for (let yy = y0; yy < y1; yy++) {
    let i = (yy * b.width + x0) * 4;
    for (let xx = x0; xx < x1; xx++, i += 4) { b.data[i] = c[0]; b.data[i + 1] = c[1]; b.data[i + 2] = c[2]; b.data[i + 3] = 255; }
  }
}

function hashBuffer(b) {
  let h = 0x811c9dc5;
  const d = b.data;
  for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 0x01000193); }
  if (b.texts) { const s = JSON.stringify(b.texts); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } } // what a frame says (render/text.js) is part of the picture
  return (h >>> 0).toString(16).padStart(8, '0');
}

// core/sources.js
function itemSources(item, first = null) {
  const out = [];
  for (const region of REGION_LIST) {
    const jobs = CONTENT[region].jobs.filter((j) => JOB_REWARD[j] === item);
    if (jobs.length) out.push({ region, jobs });
  }
  return out.sort((a, b) => Number(b.region === first) - Number(a.region === first));
}

const FOUND_ITEMS = Object.keys(ITEMS).filter((i) => Object.values(JOB_REWARD).includes(i));

function dishIngredients(dish, inv) {
  return Object.entries(DISHES[dish].needs).map(([item, need]) => {
    const have = inv[item] ?? 0;
    return { item, need, have, ok: have >= need };
  });
}

// sim/tile-actions.js
const TILE_CLASSES = ['none', 'reserved', 'trace', 'fishSpot', 'netPost', 'stallSite', 'benchSite', 'pondSite', 'rackSite', 'wellSite', 'boothFront', 'unworkable', 'wild', 'cleared', 'worked', 'planted', 'ripe', 'fallow', 'weed', 'branch', 'orchardSlot', 'tree', 'treeMature', 'treeFruiting', 'commonSpot', 'commonTree', 'commonGrown', 'commonFruit', 'wildReeds'];
const GROUND = ['fishSpot', 'netPost', 'stallSite', 'benchSite', 'pondSite', 'rackSite', 'wellSite', 'boothFront', 'unworkable', 'wild', 'cleared', 'worked', 'planted', 'ripe', 'fallow', 'weed', 'branch', 'orchardSlot', 'tree', 'treeMature', 'treeFruiting', 'commonSpot', 'commonTree', 'commonGrown', 'commonFruit', 'wildReeds'];
const TREES = ['tree', 'treeMature', 'treeFruiting'];
const SITE_CLASS = { stall: 'stallSite', bench: 'benchSite', pond: 'pondSite', rack: 'rackSite' };
const SITE_CLASS_LIST = ['stallSite', 'benchSite', 'pondSite', 'rackSite', 'wellSite'];
const reg = (state, tile) => tile.region ?? state.player.region;

const VERBS = [
  { id: 'clear', verb: 'clear', classes: ['wild'], tool: null, needs: null, cost: null, check: (s, t) => clearCheck(s, reg(s, t), t.gx, t.gy) },
  { id: 'work', verb: 'work', classes: ['cleared', 'fallow'], tool: 'hoe', needs: null, cost: null, check: (s, t) => workCheck(s, reg(s, t), t.gx, t.gy) },
  { id: 'plant', verb: 'plant', classes: ['worked'], tool: null, needs: { seed: 1 }, cost: null, check: (s, t) => plantCheck(s, reg(s, t), t.gx, t.gy) },
  { id: 'water', verb: 'water', classes: ['planted'], tool: 'can', needs: null, cost: null, check: (s, t) => waterCheck(s, reg(s, t), t.gx, t.gy) },
  { id: 'harvest', verb: 'harvest', classes: ['ripe'], tool: null, needs: null, cost: null, check: (s, t) => harvestCheck(s, reg(s, t), t.gx, t.gy) },
  { id: 'pullWeed', verb: 'pullWeed', classes: ['weed'], tool: null, needs: null, cost: null, check: (s, t) => pullCheck(s, reg(s, t), t.gx, t.gy) },
  { id: 'gatherBranch', verb: 'gatherBranch', classes: ['branch'], tool: null, needs: null, cost: null, check: (s, t) => wildCheck(s, reg(s, t), t.gx, t.gy) },
  { id: 'plantSapling', verb: 'plantSapling', classes: ['orchardSlot', 'commonSpot'], tool: null, needs: { sapling: 1 }, cost: null, check: (s, t) => saplingCheck(s, reg(s, t), t.gx, t.gy) },
  { id: 'waterTree', verb: 'waterTree', classes: ['tree', 'commonTree'], tool: 'can', needs: null, cost: null, check: (s, t) => waterTreeCheck(s, reg(s, t), t.gx, t.gy) },
  { id: 'cutReeds', verb: 'cutReeds', classes: ['wildReeds'], tool: null, needs: null, cost: null, check: () => null },
  { id: 'pickFruit', verb: 'pickFruit', classes: ['treeFruiting', 'commonFruit'], tool: null, needs: null, cost: null, check: (s, t) => pickCheck(s, reg(s, t), t.gx, t.gy) },
  { id: 'prune', verb: 'prune', classes: ['treeMature', 'treeFruiting', 'commonGrown', 'commonFruit'], tool: 'pruner', needs: null, cost: null, check: (s, t) => pruneCheck(s, reg(s, t), t.gx, t.gy) },
  { id: 'coppice', verb: 'coppice', classes: ['treeMature', 'treeFruiting'], tool: 'axe', needs: null, cost: null, check: (s, t) => coppiceCheck(s, reg(s, t), t.gx, t.gy) },
  { id: 'gatherBranches', verb: 'gatherBranches', classes: ['orchardSlot', ...TREES], tool: null, needs: null, cost: null, check: (s, t) => (branchesLeft(s, reg(s, t)) > 0 ? null : 'noBranches') },
  { id: 'fish', verb: 'fish', classes: ['fishSpot', 'netPost'], tool: 'line', needs: null, cost: null, check: (s, t) => fishCheck(s, reg(s, t), t.gx, t.gy) },
  { id: 'castNet', verb: 'castNet', classes: ['netPost'], tool: 'net', needs: null, cost: null, check: (s, t) => netCheck(s, reg(s, t), t.gx, t.gy) },
  { id: 'fishBoat', verb: 'fishBoat', classes: ['fishSpot', 'netPost'], tool: 'boat', needs: null, cost: null, when: (s, t) => !!fishSpotOf(s, reg(s, t), t.gx, t.gy)?.boat, check: (s, t) => { const r = fishCheck(s, reg(s, t), t.gx, t.gy, true); return r === 'noBoat' ? 'noTool' : r; } },
  { id: 'hangFish', verb: 'hangFish', classes: ['rackSite'], tool: null, needs: null, cost: null, check: (s, t) => rackHangCheck(s, reg(s, t)) },
  { id: 'takeFish', verb: 'takeFish', classes: ['rackSite'], tool: null, needs: null, cost: null, check: (s, t) => rackTakeCheck(s, reg(s, t)) },
  { id: 'pondFish', verb: 'pondFish', classes: ['pondSite'], tool: null, needs: null, cost: null, check: (s, t) => pondCheck(s, reg(s, t)) },
  { id: 'openMarket', verb: 'openMarket', classes: ['stallSite'], tool: null, needs: null, cost: null, check: () => null },
  { id: 'sit', verb: 'sit', classes: ['benchSite'], tool: null, needs: null, cost: null, check: () => null },
  { id: 'openBooth', verb: 'openBooth', classes: ['boothFront'], tool: null, needs: null, cost: null, check: () => null },
  { id: 'fill', verb: 'fill', classes: GROUND, tool: 'can', needs: null, cost: null, when: (s, t) => isFillPoint(reg(s, t), t.gx, t.gy) && (wellAt(reg(s, t), t.gx, t.gy) || canOwnerHeld(s, 'player') !== null), check: (s, t) => fillCheck(s, reg(s, t), t.gx, t.gy) },
  { id: 'pickCan', verb: 'pickCan', classes: GROUND, tool: null, needs: null, cost: null, when: (s, t) => canStandsAt(s, reg(s, t), t.gx, t.gy), check: () => null },
  { id: 'sketch', verb: 'sketch', classes: ['benchSite', 'wellSite'], tool: null, needs: null, cost: null, check: () => null },
  { id: 'look', verb: 'look', classes: ['trace', ...GROUND], tool: null, needs: null, cost: null, check: () => null },
  { id: 'takeDown', verb: 'takeDown', classes: ['trace'], tool: null, needs: null, cost: null, check: () => null },
  { id: 'move', verb: 'move', classes: ['trace'], tool: null, needs: null, cost: null, check: (state, tile) => { const t = traceAt(state, tile.region ?? state.player.region, tile.gx, tile.gy); return t && freePlaces(state, t).length ? null : 'noPlace'; } },
];
const FARM_VERB_IDS = Object.freeze(VERBS.map((v) => v.id).filter((id) => !['look', 'takeDown', 'move', 'fish', 'castNet', 'fishBoat', 'hangFish', 'takeFish', 'pondFish', 'openMarket', 'sit', 'openBooth', 'fill', 'pickCan', 'sketch'].includes(id)));
const FISH_VERB_IDS = Object.freeze(['fish', 'castNet', 'fishBoat']);
const SITE_VERB_IDS = Object.freeze(['hangFish', 'takeFish', 'pondFish', 'openMarket', 'sit', 'openBooth']);
const GEAR_VERB_IDS = Object.freeze(['fill', 'pickCan']);

const onMap = (t) => !!t && Number.isInteger(t.gx) && Number.isInteger(t.gy) && t.gx >= 0 && t.gy >= 0 && t.gx < GRID && t.gy < GRID;


function tileClassOf(state, tile) {
  const region = tile?.region ?? state.player.region;
  if (!onMap(tile) || !REGION_LIST.includes(region)) return 'none';
  if (traceAt(state, region, tile.gx, tile.gy)) return 'trace'; // a trace stands on a job stop or a candidate spot, which are reserved tiles
  const spot = fishSpotAt(region, dateOf(state).phase, tile.gx, tile.gy); // a fishing spot of this season (Mekong's banks move with the flood); a spot of another season is plain reserved ground
  if (spot) return spot.net ? 'netPost' : 'fishSpot';
  const site = siteAt(region, tile.gx, tile.gy);
  if (site && Object.hasOwn(SITE_CLASS, site.id) && siteBuilt(state, region, site.id)) return SITE_CLASS[site.id]; // a built stall, bench, pond or rack has verbs of its own
  if (reedAt(state, region, tile.gx, tile.gy)) return 'wildReeds';
  const open = commonClass(state, region, tile.gx, tile.gy); // a common tree is used from its stand tile (sim/commons.js)
  if (open) return open;
  if (boothFrontAt(region, tile.gx, tile.gy)) return 'boothFront'; // after the sites: a built market stall keeps its own verb
  if (wellAt(region, tile.gx, tile.gy)) return 'wellSite';
  if (isReservedTile(region, tile.gx, tile.gy)) return 'reserved';
  const tree = treeAt(state, region, tile.gx, tile.gy);
  if (tree) { const st = treeState(state, tree); return st.fruiting ? 'treeFruiting' : st.stage === 'mature' ? 'treeMature' : 'tree'; }
  if (weedAt(state, region, tile.gx, tile.gy)) return 'weed';
  if (wildAt(state, region, tile.gx, tile.gy)) return 'branch'; // a wild fallen branch lying on free ground (sim/wild.js); a weed sprouted over it comes first (above), so the branch waits under it
  if (landClass(state.world.seed, region, tile.gx, tile.gy) !== 'fertile') return 'unworkable';
  const plot = plotAt(state, region, tile.gx, tile.gy);
  if (plot) return cropState(state, plot).ripe ? 'ripe' : 'planted';
  const soil = soilOf(state, region, tile.gx, tile.gy);
  if (soil === 'cleared' && orchardSlotOf(region, tile.gx, tile.gy) >= 0) return 'orchardSlot';
  return soil === 'planted' ? 'planted' : soil;
}

function tileClasses(state, tile) {
  const primary = tileClassOf(state, tile);
  if (primary === 'none' || primary === 'reserved' || primary === 'trace' || primary === 'fishSpot' || primary === 'netPost' || SITE_CLASS_LIST.includes(primary)) return [primary];
  return [primary, landClass(state.world.seed, tile.region ?? state.player.region, tile.gx, tile.gy)];
}

function tileActions(state, tile, ctx = {}) {
  const cls = tileClassOf(state, tile);
  return VERBS.filter((v) => v.classes.includes(cls) && (!v.when || v.when(state, tile))).map((v) => {
    const reason = v.check(state, tile, ctx);
    const tool = v.id === 'work' && groundOf(reg(state, tile), tile.gx, tile.gy) === 'pot' ? null : v.tool; // a lotus pot is filled by hand
    const wants = reason === 'noSeed' ? (REGION_CROPS[reg(state, tile)] ?? []).map((c) => CROPS[c].seed) : reason === 'noSapling' ? ['sapling'] : [];
    const away = wants.flatMap((item) => storedElsewhere(state, item).map((x) => ({ item, ...x })));
    return { id: v.id, verb: v.verb, enabled: reason === null, reason, tool, needs: v.needs, cost: v.cost, ...(away.length ? { away } : {}) };
  });
}

// sim/booths.js
const BOOTH_BRANCHES = Object.freeze({ farm: Object.freeze(['land', 'grove']), water: Object.freeze(['water']), home: Object.freeze(['craft', 'home', 'village']) });

const boothListing = (kind) => (SHOP_KINDS.includes(kind) ? TREE_NODES.filter((n) => n.buy !== 'free' && BOOTH_BRANCHES[kind].includes(n.branch)).map((n) => n.id) : []);

const boothStock = (regionId, kind) => boothListing(kind).filter((id) => availableIn(NODE_BY_ID[id], regionId));

// sim/progress.js
const percent = (permille) => (Number.isInteger(permille) ? Math.max(0, Math.min(100, Math.floor(permille / 10))) : null);
const regionOf = (state, id) => state?.regions?.[id] ?? null;

const pressures = (state) => Object.fromEntries(REGION_LIST.map((id, i) => ['p' + i, percent(regionOf(state, id)?.pressure)]));

function progressFields(state, prevCoins) {
  const day = dayIndex(state) + 1;
  const r = regionOf(state, state.player?.region);
  const jobs = r ? doneFlags(r, day - 1).slice(0, JOBS_PER_DAY).filter(Boolean).length : null;
  const known = REGION_LIST.every((id) => regionOf(state, id));
  const species = known ? REGION_LIST.reduce((n, id) => n + CONTENT[id].species.filter((x) => state.regions[id].species[x.id].returned).length, 0) : null;
  const coins = Number.isInteger(state.economy?.coins) ? state.economy.coins : prevCoins;
  const dc = coins - prevCoins;
  const letters = state.people?.letters;
  return {
    coins,
    fields: {
      day: Math.min(99999, day), pressure: percent(r?.pressure), species: species === null ? null : Math.min(99, species), jobs,
      played: r ? (r.act.day === day - 1 && r.act.played ? 1 : 0) : null, travel: state.progress?.travel ? (state.progress.travel.unlocked ? 1 : 0) : null,
      unread: Array.isArray(letters) ? Math.min(999, letters.filter((l) => !l.read).length) : null, region: REGION_LIST.includes(state.player?.region) ? REGION_LIST.indexOf(state.player.region) : null, ...pressures(state),
      earned: Math.min(1000000, Math.max(0, dc)), spent: Math.min(1000000, Math.max(0, -dc)),
    },
  };
}

// sim/around.js
const AROUND_MAX = 4;
const AROUND_TRACE_REACH = 9; // x1.5 with the 18x18 villages (was 6)
const AROUND_TRACES = 3;
const AROUND_FARM_REACH = 12; // x1.5 with the 18x18 villages (was 8)
const AROUND_FARM = 3;
const AROUND_FISH = 2;

function besideStation(tile, places, kind) {
  const p = places.find((x) => x.kind === kind);
  return !!p && Math.abs(p.gx - tile[0]) + Math.abs(p.gy - tile[1]) === 1;
}
const besideHome = (tile, places) => besideStation(tile, places, 'home');
const AROUND_STATION_REACH = 15; // x1.5 with the 18x18 villages (was 10)
const AROUND_BOOTH_REACH = 5;
const AROUND_BOOTHS = 2;

function aroundVillager(state, tile, places) {
  const out = [];
  if (besideHome(tile, places)) {
    out.push({ id: 'chest', kind: 'storage', tab: 'chest' });
    const d = doorstepOf(state);
    if (d && (d.stacks.length > 0 || state.pieces.list.some((p) => p.at === d.id))) out.push({ id: 'doorstep', kind: 'storage', tab: 'doorstep' });
  }
  for (const [dx, dy] of [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0]]) {
    const gx = tile[0] + dx, gy = tile[1] + dy;
    if (gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) continue;
    for (const a of tileActions(state, { gx, gy })) if (a.enabled && a.verb !== 'look') out.push({ id: `${a.id}:${gx},${gy}`, kind: 'verb', verb: a.id, gx, gy });
  }
  const region0 = state.player.region;
  const dist = (kind) => { const p = places.find((x) => x.kind === kind); return p ? Math.abs(p.gx - tile[0]) + Math.abs(p.gy - tile[1]) : Infinity; };
  const pieceRows = [];
  if (containerOfKind(state, 'rack', region0)) pieceRows.push(dist('craft') === 1 ? { id: 'rack', kind: 'storage', tab: 'rack', at: 'rack' } : { id: 'rack', kind: 'station', station: 'craft', what: 'rack', d: dist('craft') });
  if (containerOfKind(state, 'gallery', region0)) pieceRows.push(dist('kitchen') === 1 ? { id: 'gallery', kind: 'storage', tab: 'gallery', at: 'gallery' } : { id: 'gallery', kind: 'station', station: 'kitchen', what: 'gallery', d: dist('kitchen') });
  if (isOwned(state, 'VI5')) pieceRows.push({ id: 'board', kind: 'board', n: commissionsOf(state, region0).length });
  const day = dayIndex(state);
  const near = tracesIn(state).map((t) => ({ t, tile: traceTile(t.region, t.kind, t.at) })).filter((x) => x.tile)
    .map((x) => ({ ...x, d: Math.abs(x.tile[0] - tile[0]) + Math.abs(x.tile[1] - tile[1]) })).filter((x) => x.d <= AROUND_TRACE_REACH).sort((a, b) => a.d - b.d || a.t.id - b.t.id).slice(0, AROUND_TRACES);
  const farm = [];
  const region = state.player.region;
  const map = LAND_MAPS[region];
  if (map) {
    const cand = [...Object.values(map.patches).flatMap((p) => p.tiles), ...map.orchard, ...map.weeds];
    for (const [gx, gy] of cand) {
      const d = Math.abs(gx - tile[0]) + Math.abs(gy - tile[1]);
      if (d <= 1 || d > AROUND_FARM_REACH) continue;
      const cls = tileClassOf(state, { gx, gy });
      const farmKind = cls === 'ripe' ? 'ripe' : cls === 'treeFruiting' ? 'fruit' : cls === 'weed' ? 'weed' : null;
      if (farmKind) farm.push({ id: `farm:${gx},${gy}`, kind: 'farm', farm: farmKind, gx, gy, d });
    }
    if (branchesLeft(state, region) > 0) { const [gx, gy] = map.orchard[0]; const d = Math.abs(gx - tile[0]) + Math.abs(gy - tile[1]); if (d > 1 && d <= AROUND_FARM_REACH) farm.push({ id: `farm:${gx},${gy}:branches`, kind: 'farm', farm: 'branches', gx, gy, d }); }
    for (const [gx, gy] of wildIn(state, region)) { // wild fallen branches lying on free ground (sim/wild.js)
      const d = Math.abs(gx - tile[0]) + Math.abs(gy - tile[1]);
      if (d > 1 && d <= AROUND_FARM_REACH && tileClassOf(state, { gx, gy }) === 'branch') farm.push({ id: `farm:${gx},${gy}`, kind: 'farm', farm: 'twig', gx, gy, d });
    }
    farm.sort((a, b) => a.d - b.d || a.gy - b.gy || a.gx - b.gx);
  }
  const fish = spotsIn(state, region).filter((f) => fishCheck(state, region, f.at[0], f.at[1]) === null)
    .map((f) => ({ id: `fish:${f.at[0]},${f.at[1]}`, kind: 'fish', gx: f.at[0], gy: f.at[1], d: Math.abs(f.at[0] - tile[0]) + Math.abs(f.at[1] - tile[1]) }))
    .filter((e) => e.d > 1 && e.d <= AROUND_FARM_REACH).sort((a, b) => a.d - b.d || a.gy - b.gy || a.gx - b.gx).slice(0, AROUND_FISH);
  const booths = places.filter((p) => p.kind === 'booth').map((p) => ({ id: 'booth:' + p.id, kind: 'station', station: 'booth:' + p.id, what: 'booth.' + p.id, d: Math.abs((p.stand ?? [p.gx, p.gy])[0] - tile[0]) + Math.abs((p.stand ?? [p.gx, p.gy])[1] - tile[1]) }))
    .filter((b) => b.d > 1 && b.d <= AROUND_BOOTH_REACH).sort((a, b) => a.d - b.d).slice(0, AROUND_BOOTHS);
  const listed = out.slice(0, AROUND_MAX);
  return [...listed, ...pieceRows.filter((r) => r.kind !== 'station' || (r.d ?? 0) <= AROUND_STATION_REACH), ...farm.slice(0, AROUND_FARM), ...fish, ...near.map((x) => ({ id: `trace:${x.t.id}`, kind: 'trace', traceKind: x.t.kind, left: daysLeft(x.t, day), gx: x.tile[0], gy: x.tile[1], near: x.d <= 1 })), ...booths.slice(0, AROUND_MAX - listed.length)]; // booths come last: farm things and job remains keep the first "Walk there"
}
Object.assign(__shared, { ARC_POINTS, ASSIST_WAIT_MS, BAG_TIERS, BAIT_ITEM, BAIT_KINDS, BOOTH_BRANCHES, BOOTH_KINDS, BOOTH_PIERS, CAN_FILLS, CLOUD_BACKUP_KEY, CLOUD_META_KEY, CONTAINER_KINDS, CONTENT, COOK_STEPS, COUNTER_JOBS, CRAFT_FOR_REGION, CRAFT_KINDS, CROPS, CROP_IDS, DAYS_PER_YEAR, DISHES, DISH_IDS, DISH_PRICE, DITCH_PLOTS, DOOR_MODES, DUCK_SPOTS, ERASED_KEY, FARM_VERB_IDS, FESTIVALS, FISH_IDS, FISH_SPOTS, FISH_VERB_IDS, FOLK_JOBS, FOLK_MODES, FOUND_ITEMS, GEAR_VERB_IDS, GIFT_FAV, GRID, HALONG_MAP, HALONG_SCENERY, HOME_GRID, HOME_ORIGIN_X, HOME_ORIGIN_Y, HOME_PARTS, HOME_PART_IDS, HUE_MAP, HUE_SCENERY, ITEMS, JOBS_PER_DAY, KEY_DIRS, LANDMARKS, LAND_MAPS, MEKONG_MAP, MEKONG_SCENERY, NODE_BY_ID, ORCHARD, ORIGIN_Y, PALETTE, PENDING_MATERIALS, PHASE_START, PHONE_ZOOM_LEVELS, PHONE_ZOOM_START, PREVIEW, PRINT, REGION_LIST, ROLES, ROUTINE_EVERY, SAPA_MAP, SAPA_SCENERY, SAVE_STORAGE_KEY, SELLABLE_IDS, SETTINGS_KEY, SHOP, SHOP_KINDS, SITES, SITE_VERB_IDS, SKETCHES_PER_DAY, SKETCH_VIEWS, SPEEDS, SPOT_TILES, STACK_IDS, STARTER_SEEDS, START_TILE, STEP_MS, STITCH, STORE_PLACE_TABS, STORE_TAB_IDS, SWATCH, TALK_POINTS, TASKS, TASK_SPOTS, TILE_H, TILE_W, TMAP, TMAP_NODE_H, TMAP_NODE_W, TOOL_FAMILIES, TRACE_SPOTS, TRAVEL_STYLE, TREE_BRANCHES, TREE_NODES, VIEW_H, VIEW_W, VILLAGERS, VILLAGER_IDS, WANT_MAX, WELLS, WORK_SPOTS, WORLD_H, WORLD_W, ZOOM_LEVELS, a11yOf, actWithResult, advanceWorld, arcResolved, arcStage, aroundVillager, askPrice, availableIn, bagLine, bagOf, baitUsable, besideHome, besideStation, bidPrice, boothFrontAt, boothListing, boothNameKey, boothsOf, boughtToday, boxItemOf, boxVerb, branchesLeft, calendarCropOutlook, cameraCentredOn, cameraOnTile, canFill, canLend, canOwnerHeld, carriedOf, clampCamera, cloneBuffer, collectDoorstep, commissionFits, commissionReward, commissionsOf, commonSpots, commonState, commonUseAt, compostOf, containerById, containerOfKind, cookDone, cookHint, cookReduce, countOf, craftCounts, craftCue, craftDone, craftLimits, craftMisses, craftQuality, craftReduce, craftStock, createBuffer, createCloudSave, createCook, createCraft, createSaveStore, createSettingsStore, createState, createTask, createTicker, createWalker, createWorkTask, cropState, cropTiles, cycleFocus, dateOf, dayIndex, dayPartOf, dayPhaseOf, daysLeft, dealSide, decode, dishCount, dishIngredients, dishOffer, dishUnit, ditchServes, doneFlags, doorstepOf, effectiveMode, emptySide, encode, enlargeCrop, exhibitionOn, familyOf, featureCount, fenceTier, festivalOf, festivalOnDay, fillPoints, fillRect, findBesidePath, findPath, fishSpotAt, fishSpotOfWater, fishSpotsIn, fishTiles, fishWaterTiles, folkCheck, folkCrop, folkCrops, folkOf, folkPrice, footprint, freePlaces, furnitureTier, getPx, giftPoints, goodRegions, groundOf, hasInHand, hasMilestoneLetter, hasTool, hashParts, homeApply, homeOf, homePickTile, homeProject, houseOf, houseTier, intBelow, invertHome, isBoxKind, isDisplay, isFresh, isLayered, isMarketDay, isOwned, isReservedTile, isWalking, itemCounts, itemSources, jobsFor, laidTiles, landClass, landTiles, layerCells, letterVariant, lightAt, likingOf, modeOf, move, moveAll, mulberry32, nextHud, nextTarget, nodeCheck, nodesOfBranch, offerById, offersFor, onScreen, openOfferOf, ownedIds, ownedTools, paletteAt, pantrySlotsOf, partOpen, partShortcut, patchNode, phoneFrame, pickTile, pieceById, piecePrice, pieceStallPrice, piecesElsewhere, placeKey, placesAt, plantableSeeds, plotAt, pondStock, progressFields, project, rackFish, readErased, readSaveText, reedsCut, reservedTiles, retiredSpots, routineAt, routineNeeded, sameDestination, sandTiles, setPx, setSetting, siteAt, siteBuilt, sketchCheck, sketchNow, sketchesInBag, sketchesToday, slotsOf, slotsUsed, soilOf, spotsIn, stationsOf, stepCamera, stepZoom, stitchCellAt, stockOf, stopOnWater, storeBoxOf, storeTabsOf, storedElsewhere, stream, swatchAt, taskArrive, taskCarry, taskDefFor, taskPlaces, taskTarget, taskValid, thingKind, ticketCost, tileActions, tileClassOf, tileClasses, tileOrder, tileRank, timeWordOf, tmapDependents, tmapPrereqs, tmapStep, toScreen, toWorld, toolNode, towLeg, towTarget, traceAt, traceChanges, traceSpots, travelCheck, treeAt, treeState, treesIn, villagerTileAt, villagersAt, walkable, walkerAdvance, walkerCommand, walkerHalt, walkerReplace, walkerTile, wallSlotsOf, wantsOf, weedAt, weedsIn, whyBlocked, whyStepBlocked, wildIn, woodHeld, workshopTier, zoomIn });
});
