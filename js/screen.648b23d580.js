/*! Làng Quê. Copyright (c) 2026 Ly Thanh Phan. All rights reserved. See index.html and LICENSE. */
LQ.chunk('screen', '0.0.0-bc7bf1687c', function (__shared) {
'use strict';
const { AP_FRAMES, AP_STILL, ARC_POINTS, BAG_TIERS, BK_ROD_TIP, BOOTH_BRANCHES, BOOTH_KINDS, CAN_FILLS, CONTAINER_KINDS, CONTENT, COOK_STEPS, COUNTER_JOBS, CRAFT_FOR_REGION, CREDITS, CROPS, DAYS_PER_YEAR, DISHES, DISH_IDS, DISH_PRICE, DITCH_PLOTS, DOOR_MODES, DUCK_SPOTS, FESTIVALS, FISH_IDS, FOUND_ITEMS, FRAME_H, FRAME_W, GIFT_FAV, GRID, HOME_GRID, HOME_ORIGIN_X, HOME_ORIGIN_Y, HOME_PARTS, HOME_PART_IDS, ITEMS, JOBS_PER_DAY, LANDMARKS, LAND_MAPS, NODE_BY_ID, ORCHARD, ORIGIN_Y, PALETTE, PENDING_MATERIALS, PHASE_START, PREVIEW, PRINT, REGION_LIST, ROLES, RaSurface, SELLABLE_IDS, SHOP, SHOP_KINDS, SITES, SKETCHES_PER_DAY, SKETCH_VIEWS, SPEEDS, SPOT_TILES, START_TILE, STEP_MS, STITCH, STORE_PLACE_TABS, STORE_TAB_IDS, STRINGS, SWATCH, TALK_POINTS, TASKS, TILE_H, TILE_W, TMAP, TMAP_NODE_H, TMAP_NODE_W, TREE_BRANCHES, TREE_NODES, VIEW_H, VIEW_W, VILLAGERS, WANT_MAX, WELLS, WORK_SPOTS, WORLD_H, WORLD_W, apTip, arcResolved, arcStage, askPrice, availableIn, backdropLandOf, bagLine, bagOf, bidPrice, bkFishing, bkRowing, boothListing, boothNameKey, boughtToday, boxItemOf, boxVerb, branchesLeft, calendarCropOutlook, cameraOnTile, canFill, canOwnerHeld, carriedOf, clampCamera, cloneBuffer, collectDoorstep, commissionFits, commissionReward, commissionsOf, commonSpots, commonState, compostOf, containerById, containerOfKind, cookDone, cookHint, cookReduce, countOf, craftCounts, craftCue, craftDone, craftLimits, craftMisses, craftQuality, craftReduce, craftStock, createBakeCache, createBuffer, createCook, createCraft, createTask, createWorkTask, cropState, cropTiles, dateOf, dayIndex, dayPartOf, depthMapOf, dishCount, dishIngredients, dishOffer, dishUnit, ditchServes, doneFlags, drawLine, enlargeCrop, exhibitionOn, fenceTier, festivalOnDay, fillEllipse, fillPolyShaded, fillRect, fillTriangle, findPath, fishSpotsIn, folkOf, footprint, furnitureTier, giftPoints, goodRegions, groundOf, halong, hasMilestoneLetter, hash3, hashParts, hlJobProp, hlRaftBed, hlRaftCrop, hlSkiff, homeApply, homeOf, homePickTile, homeProject, houseOf, huCrop, huJobProp, huPotBed, hue, invertHome, isBoxKind, isDisplay, isFresh, isLayered, isMarketDay, isOwned, itemCounts, itemSources, keysAreShown, landClass, layerCells, letterVariant, lightAt, likingOf, mekong, mkBranches, mkCorners, mkDitch, mkDrop, mkFloat, mkHook, mkLantern, mkMarker, mkNetPost, mkOffer, mkPond, mkPoor, mkPuff, mkRipple, mkSlot, mkSoil, mkSpark, mkSplash, mkTwig, mkWeed, modeOf, move, moveAll, mpAwning, mpBaitPot, mpBench, mpCanProp, mpCompost, mpCrate, mpCrop, mpFence, mpFishRack, mpFruitBunch, mpHedge, mpJobBoat, mpLamp, mpLanding, mpLanternNight, mpMarketSpot, mpMarketStall, mpOrchard, mpPaddy, mpPantry, mpPole, mpPulley, mpReedStand, mpShed, mpSkiff, mpSpice, mpTetMarket, mpWell, mulberry32, nextTarget, nodeCheck, nodesOfBranch, offersFor, openOfferOf, ownedIds, ownedTools, paFigure, paletteAt, pantrySlotsOf, partOpen, partShortcut, patchNode, phoneFrame, pickTile, pieceById, piecePrice, pieceStallPrice, piecesElsewhere, plotAt, pondStock, ppFacing, ppFigure, ppLook, project, putMark, raBlit, raFinish, raOver, raSprite, raTurn, rackFish, routineAt, sapa, setPx, siteBuilt, sketchCheck, sketchNow, sketchesInBag, sketchesToday, slotsOf, slotsUsed, soilOf, spJobProp, spotsIn, stationsOf, stitchCellAt, stockOf, stopOnWater, storeBoxOf, storeTabsOf, storedElsewhere, swatchAt, t, taskTarget, taskValid, thDuck, ticketCost, tileClassOf, tileOrder, tileRank, tmapDependents, tmapPrereqs, tmapStep, toScreen, toolNode, travelCheck, treeAt, treeState, treesIn, walkable, wallSlotsOf, wantsOf, weedAt, weedsIn, wildIn, woodHeld, workshopTier } = __shared;
// render/player.js
const heightAt = (world, x, y) => world.h[y * GRID + x];

function playerPose(w, world, reducedMotion = false) {
  if (!w.seg) {
    const [fx, fy] = project(w.x, w.y, heightAt(world, w.x, w.y));
    return { fx, fy, rank: tileRank(w.x, w.y), dir: w.dir, bob: 0, walking: false, gx: w.x, gy: w.y };
  }
  const { fx: ax, fy: ay, tx, ty, ms } = w.seg;
  const [x0, y0] = project(ax, ay, heightAt(world, ax, ay));
  const [x1, y1] = project(tx, ty, heightAt(world, tx, ty));
  const k = Math.min(1, ms / STEP_MS);
  const near = k < 0.5 ? [ax, ay] : [tx, ty]; // depth follows the tile it is nearer to
  const bob = reducedMotion ? 0 : -Math.round(4 * k * (1 - k) * 4); // a small hop per step, 0 to -4 px
  return { fx: Math.round(x0 + (x1 - x0) * k), fy: Math.round(y0 + (y1 - y0) * k), rank: tileRank(near[0], near[1]), dir: w.dir, bob, walking: true, gx: near[0], gy: near[1] };
}

function maskedDraw(frame, depth, rank, box, draw) {
  if (frame.capture) { frame.capture.push({ rank, box, draw }); return; } // the Mekong village draws each standing thing on its own and puts them in order itself (render/mekong.js)
  const x0 = Math.max(0, box.x), y0 = Math.max(0, box.y), x1 = Math.min(frame.width, box.x + box.w), y1 = Math.min(frame.height, box.y + box.h);
  if (x1 <= x0 || y1 <= y0) { draw(frame); return; }
  const rowBytes = (x1 - x0) * 4;
  const snap = new Uint8ClampedArray(rowBytes * (y1 - y0));
  if (depth) for (let y = y0; y < y1; y++) snap.set(frame.data.subarray((y * frame.width + x0) * 4, (y * frame.width + x1) * 4), (y - y0) * rowBytes);
  draw(frame);
  if (!depth) return;
  for (let y = y0; y < y1; y++) {
    let a = (y * frame.width + x0) * 4, o = (y - y0) * rowBytes, di = y * frame.width + x0;
    for (let x = x0; x < x1; x++, a += 4, o += 4, di++) {
      if (depth[di] > rank) { frame.data[a] = snap[o]; frame.data[a + 1] = snap[o + 1]; frame.data[a + 2] = snap[o + 2]; frame.data[a + 3] = snap[o + 3]; }
    }
  }
}

const MARKER_COLOURS = { go: [255, 252, 236], hover: [255, 236, 160], pick: [255, 206, 60], blocked: [214, 110, 90], focus: [120, 224, 255], task: [255, 206, 60], place: [170, 236, 150] };

function drawTileDiamond(frame, cx, cy, kind, inset = 0, depth = null, rank = 0, hc = false) {
  putMark(frame, depth, rank, `marker|${kind}|${inset}`, () => mkMarker(kind, inset, MARKER_COLOURS[kind] ?? MARKER_COLOURS.go, { hc }), cx, cy, { hc });
}

function drawMarker(frame, depth, world, gx, gy, kind, inset = 0, hc = false) {
  const [cx, cy] = project(gx, gy, heightAt(world, gx, gy));
  drawTileDiamond(frame, cx, cy, kind, inset, depth, tileRank(gx, gy), hc);
}

// render/text.js
const FONT_PX = 14;
const LARGE_SCALE = 1.5;
const LINE = 16;
const BASELINE = 12;
const FONT_STACK = 'system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Helvetica Neue",Arial,sans-serif';
const FONT_WEIGHT = 500;
const fontOf = (size) => `${FONT_WEIGHT} ${size}px ${FONT_STACK}`;

const EM = [[/[ .,:;'!|il\u00ed]/, 0.3], [/[fjrt()\[\]\/\\-]/, 0.4], [/[mwM]/, 0.86], [/[W@%]/, 0.95], [/[A-Z\u0110]/, 0.69], [/[0-9a-z\u0111]/, 0.57]];
const estimate = (/** @type {string} */ text) => {
  let em = 0;
  for (const ch of text) {
    const base = ch.normalize('NFD')[0];
    const hit = EM.find(([re]) => re.test(base));
    em += hit ? hit[1] : 0.8;
  }
  return em * FONT_PX;
};

const CACHE_MAX = 600;
let measurer = estimate;
const widths = new Map(), wraps = new Map();
const remember = (map, key, value) => { if (map.size >= CACHE_MAX) map.delete(map.keys().next().value); map.set(key, value); return value; };

function setTextMeasurer(fn) { measurer = fn ?? estimate; widths.clear(); wraps.clear(); }

function textWidth(text, scale = 1) {
  let w = widths.get(text);
  if (w === undefined) w = remember(widths, text, measurer(text.normalize('NFC')));
  return Math.ceil(w * scale);
}

function wrapText(text, widthPx, scale = 1) {
  const key = `${scale}|${widthPx}|${text}`;
  const seen = wraps.get(key);
  if (seen) return seen;
  const lines = [];
  let cur = '';
  for (const word of text.split(' ')) {
    const next = cur ? cur + ' ' + word : word;
    if (!cur || textWidth(next, scale) <= widthPx) cur = next;
    else { lines.push(cur); cur = word; }
  }
  if (cur) lines.push(cur);
  return remember(wraps, key, lines);
}

function drawText(frame, text, x, y, color, scale = 1, max = 0) {
  const s = text.normalize('NFC');
  let size = FONT_PX * scale, w = textWidth(s, scale);
  if (max > 0 && w > max) { size = (size * max) / w; w = max; }
  if (s.trim()) (frame.texts ??= []).push({ text: s, x, y: y + BASELINE * scale, size, w, color: `rgb(${color[0]},${color[1]},${color[2]})`, holes: null });
  return w;
}

function coverText(frame, x, y, w, h) {
  for (const t of frame.texts ?? []) {
    if (x < t.x + t.w && x + w > t.x && y < t.y + t.size * 0.4 && y + h > t.y - t.size * 1.1) (t.holes ??= []).push([x, y, w, h]);
  }
}

// render/tasks.js
const TASK_INK = [20, 18, 16];

const spotHeight = (world, x, y) => world.h[y * GRID + x];

function taskItems(frame, depth, world, spots, view) {
  const pulse = view.a11y.reducedMotion ? 0 : (view.tick % 4 < 2 ? 0 : 1);
  return spots.filter((s) => s.state === 'current').map((s) => ({ rank: tileRank(s.gx, s.gy) - 0.55, run: () => drawMarker(frame, depth, world, s.gx, s.gy, 'task', pulse, !!view.a11y.highContrast) }));
}

const TOW_SPEED = 6;

function towStep(from, to, start, dtMs, snap = false) {
  if (snap) return Math.round(to);
  if (from === null) return start;
  const max = (TOW_SPEED * Math.min(Math.max(dtMs, 0), 250)) / 1000;
  return from + Math.max(-max, Math.min(max, to - from));
}

function towAt(world, path, s) {
  const i = Math.max(0, Math.min(path.length - 1, Math.floor(s))), j = Math.min(path.length - 1, i + 1), u = Math.max(0, Math.min(1, s - i));
  const [ax, ay] = project(path[i][0], path[i][1], spotHeight(world, path[i][0], path[i][1])), [bx, by] = project(path[j][0], path[j][1], spotHeight(world, path[j][0], path[j][1]));
  const [gx, gy] = path[u > 0.5 ? j : i];
  return { x: Math.round(ax + (bx - ax) * u), y: Math.round(ay + (by - ay) * u), gx, gy };
}

function drawOfferMark(b, fx, fy, a11y, tick) {
  const hop = a11y.reducedMotion ? 0 : (tick % 4 < 2 ? 0 : -2);
  const x = fx - 9, y = fy - 78 + hop;
  coverText(b, x - 1, y - 1, 20, 18);
  const hc = !!a11y.highContrast;
  raBlit(b, raSprite('mk|offer', 1, { hc }, () => mkOffer({ hc })), fx, y + 8);
  drawText(b, '!', fx - textWidth('!', 1.2) / 2, y, TASK_INK, 1.2);
}

// render/boating.js
const BT_SEAT = 8;

const BOARD_MS = 350;

function crewStep(prev, want, dtMs, snap = false) {
  const step = snap ? 1 : Math.min(Math.max(dtMs, 0), 100) / BOARD_MS;
  const k = Math.max(0, Math.min(1, Math.round(((prev ? prev.k : 0) + (want ? step : -step)) * 1000) / 1000));
  const boat = want ?? prev;
  return boat && (want || k > 0) ? { ...boat, k } : null;
}

function crewPose(pose, crew) {
  if (!crew || crew.k <= 0) return pose;
  const k = crew.k, hop = Math.round(Math.sin(k * Math.PI) * 16);
  return { ...pose, fx: Math.round(pose.fx + (crew.x - pose.fx) * k), fy: Math.round(pose.fy + (crew.y + BT_SEAT - pose.fy) * k) - hop, rank: k > 0.5 ? crew.rank : pose.rank, bob: k >= 1 ? 0 : pose.bob, walking: pose.walking && k < 0.5 };
}

function onCrossing(world, leg, tile) {
  const len = (from, to) => (from[0] === to[0] && from[1] === to[1] ? 0 : findPath(world, from, to)?.length ?? Infinity);
  return len(leg.a, tile) + len(tile, leg.b) <= len(leg.a, leg.b) + 2;
}

// input/keyboard.js
const KEY_SPEEDS = { 1: 500, 2: 1000, 3: 2000 };
const KEY_REGIONS = { 4: 'mekong', 5: 'halong', 6: 'sapa', 7: 'hue' };
const KEY_A11Y = { c: 'highContrast', b: 'cbSafe', r: 'reducedMotion' };
const FORM_TAGS = ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'];
const BUTTON_OWN = ['Enter', ' ', 'Tab'];
const SCROLL_KEYS = [' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];

function createKeyboardInput(target, hook = null) {
  const queue = [];
  const onKey = (e) => {
    const tag = String(e.target?.tagName ?? '').toUpperCase();
    const raw = String(e.key);
    if (FORM_TAGS.includes(tag) && raw !== 'Escape' && !(tag === 'BUTTON' && !BUTTON_OWN.includes(raw))) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (hook && hook(e)) { if (typeof e.preventDefault === 'function') e.preventDefault(); return; }
    if (SCROLL_KEYS.includes(raw) && typeof e.preventDefault === 'function') e.preventDefault();
    const k = raw.toLowerCase();
    queue.push(e.shiftKey ? { type: 'key', key: raw, shift: true } : { type: 'key', key: raw }); // Shift is kept only when held (Shift and Enter moves all in the Storage screen)
    if (KEY_SPEEDS[k]) queue.push({ type: 'setSpeed', permille: KEY_SPEEDS[k] });
    else if (KEY_REGIONS[k]) queue.push({ type: 'enterRegion', regionId: KEY_REGIONS[k] });
    else if (KEY_A11Y[k]) queue.push({ type: 'toggleA11y', key: KEY_A11Y[k] });
    else if (k === 'x') queue.push({ type: 'cycleHud' });
    else if (k === 't') queue.push({ type: 'tendNext' });
    else if (k === 'j') queue.push({ type: 'jobNext' });
    else if (k === 'm') queue.push({ type: 'sellAll' });
    else if (k === '+' || k === '=') queue.push({ type: 'zoom', step: 1 }); // = is the unshifted + key
    else if (k === '-') queue.push({ type: 'zoom', step: -1 });
  };
  target.addEventListener('keydown', onKey);
  return {
    drain() { return queue.splice(0); },
    attach(other) { other.addEventListener('keydown', onKey); },
    detach(other) { if (typeof other.removeEventListener === 'function') other.removeEventListener('keydown', onKey); },
  };
}

// input/pointer.js
function toFrame(clientX, clientY, rect, w = VIEW_W, h = VIEW_H) {
  if (!rect || rect.width <= 0 || rect.height <= 0) return null;
  const x = Math.floor(((clientX - rect.left) * w) / rect.width);
  const y = Math.floor(((clientY - rect.top) * h) / rect.height);
  return x < 0 || y < 0 || x >= w || y >= h ? null : [x, y];
}

function spotAt(px, py, heights) {
  const t = pickTile(px, py, heights);
  if (!t) return -1;
  return SPOT_TILES.findIndex(([gx, gy]) => gx === t.gx && gy === t.gy);
}

const PLACE_BOX = { target: { dx: 24, up: 46, down: 14 }, candidate: { dx: 26, up: 30, down: 15 }, villager: { dx: 22, up: 56, down: 14 }, booth: { dx: 28, up: 50, down: 14 }, craft: { dx: 30, up: 66, down: 14 }, kitchen: { dx: 30, up: 68, down: 14 }, home: { dx: 28, up: 62, down: 14 } };

function targetAt(px, py, heights, places = [], retired = []) {
  let best = null;
  let bestRank = -1;
  for (const pl of places) {
    const [cx, cy] = project(pl.gx, pl.gy, heights[pl.gy * GRID + pl.gx]);
    const own = pl.box ?? PLACE_BOX[pl.kind]; // a landmark brings its own, far larger
    const b = pl.offer ? { ...own, up: 84 } : own; // a neighbour with a job to offer: the bubble over the head counts too
    const rank = tileRank(pl.gx, pl.gy) + (pl.kind === 'target' || pl.kind === 'candidate' ? GRID * GRID : 0); // the next stop of a job wins where a neighbour or station stands in front of it
    const spots = pl.water ? [[cx, cy], project(pl.water[0], pl.water[1], heights[pl.water[1] * GRID + pl.water[0]])] : [[cx, cy]]; // a boat or marker on the water answers for its stop
    if (spots.some(([x, y]) => Math.abs(px - x) <= b.dx && py >= y - b.up && py <= y + b.down) && rank > bestRank) { best = { type: 'place', kind: pl.kind, id: pl.id, gx: pl.gx, gy: pl.gy }; bestRank = rank; }
  }
  for (let i = 0; i < SPOT_TILES.length; i++) {
    if (retired.includes(i)) continue;
    const [cx, cy] = project(SPOT_TILES[i][0], SPOT_TILES[i][1], 0);
    const rank = tileRank(SPOT_TILES[i][0], SPOT_TILES[i][1]);
    if (Math.abs(px - cx) <= 14 && py >= cy - 20 && py <= cy + 8 && rank > bestRank) { best = { type: 'spot', index: i }; bestRank = rank; }
  }
  if (best) return best;
  const t = pickTile(px, py, heights);
  if (!t) return null;
  const pl = places.find((q) => (q.gx === t.gx && q.gy === t.gy) || (q.tiles && q.tiles.some(([x, y]) => x === t.gx && y === t.gy)));
  if (pl) return { type: 'place', kind: pl.kind, id: pl.id, gx: pl.gx, gy: pl.gy };
  const si = SPOT_TILES.findIndex(([gx, gy], i) => gx === t.gx && gy === t.gy && !retired.includes(i));
  return si >= 0 ? { type: 'spot', index: si } : { type: 'tile', gx: t.gx, gy: t.gy };
}

const PINCH_STEP = 1.3;
const WHEEL_NOTCH = 80, WHEEL_GAP_MS = 300;

function createPointerInput(target, canvas) {
  const queue = [];
  let hover = null; // frame point under a mouse or pen (never touch: there is no hover on a phone)
  const onMove = (e) => {
    if (e.pointerType === 'touch') { onDrag(e); return; }
    if (e.target && e.target !== canvas) { hover = null; return; }
    const p = toFrame(e.clientX, e.clientY, canvas.getBoundingClientRect(), canvas.width || VIEW_W, canvas.height || VIEW_H);
    hover = p ? { x: p[0], y: p[1] } : null;
  };
  const onLeave = () => { hover = null; };
  const fingers = new Map(); // pointerId -> { x, y } client points of the touches that began on the canvas
  let tap = null, spread = 0, pinched = false;
  const apart = () => { const [a, b] = [...fingers.values()]; return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)); };
  const onDown = (e) => {
    if (e.target && e.target !== canvas) return;
    const p = toFrame(e.clientX, e.clientY, canvas.getBoundingClientRect(), canvas.width || VIEW_W, canvas.height || VIEW_H);
    const click = p ? { type: 'click', x: p[0], y: p[1] } : null;
    if (e.pointerType !== 'touch') { if (click) queue.push(click); return; }
    if (e.isPrimary) { fingers.clear(); pinched = false; } // a first finger: nothing from an earlier gesture can still be down
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 1 && !pinched) tap = { id: e.pointerId, click };
    else { tap = null; pinched = true; if (fingers.size === 2) spread = apart(); }
  };
  const onDrag = (e) => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size !== 2) return;
    const d = apart(), step = d > spread * PINCH_STEP ? 1 : d * PINCH_STEP < spread ? -1 : 0;
    if (step) { queue.push({ type: 'zoom', step }); spread = d; }
  };
  const onLift = (e) => {
    if (!fingers.delete(e.pointerId)) return;
    if (tap && tap.id === e.pointerId) { if (e.type === 'pointerup' && tap.click) queue.push(tap.click); tap = null; }
  };
  let wheelSum = 0, wheelAt = -1e9;
  const onWheel = (e) => {
    if (e.ctrlKey || e.metaKey || !e.deltaY) return;
    if (typeof e.preventDefault === 'function') e.preventDefault();
    if (e.timeStamp - wheelAt > WHEEL_GAP_MS) wheelSum = 0;
    wheelAt = e.timeStamp;
    wheelSum += e.deltaY * (e.deltaMode === 1 ? 40 : 1);
    if (Math.abs(wheelSum) >= WHEEL_NOTCH) { queue.push({ type: 'zoom', step: wheelSum < 0 ? 1 : -1 }); wheelSum = 0; }
  };
  const listen = (on) => {
    on.addEventListener('pointerdown', onDown);
    on.addEventListener('pointermove', onMove);
    on.addEventListener('pointerup', onLift);
    on.addEventListener('pointercancel', onLift);
  };
  listen(target);
  if (typeof canvas.addEventListener === 'function') { canvas.addEventListener('pointerleave', onLeave); canvas.addEventListener('wheel', onWheel, { passive: false }); }
  return {
    drain() { return queue.splice(0); },
    hover() { return hover; },
    attach(other) { listen(other); },
    detach(other) {
      if (typeof other.removeEventListener !== 'function') return;
      for (const [type, fn] of [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onLift], ['pointercancel', onLift]]) other.removeEventListener(type, fn);
    },
  };
}

// input/store.js
const STORE_TABS = STORE_TAB_IDS;
const DISPLAY_TABS = ['wall', 'gallery'];
const MAX_UNDO = 50;

const newStore = (at = null, tab = 'bag') => {
  const first = at && STORE_PLACE_TABS[at] ? STORE_PLACE_TABS[at][0] : 'chest';
  const t0 = tab === 'bag' || (at && STORE_PLACE_TABS[at]?.includes(tab)) ? tab : 'bag';
  return { at, tab: t0, other: t0 === 'bag' ? first : t0, cur: 0, undo: [], msg: null };
};
const storeContainer = storeBoxOf;
const storeTabsHere = storeTabsOf;
const activeName = (st) => (st.tab === 'bag' ? 'bag' : st.other);
const targetName = (st) => (st.tab === 'bag' ? st.other : 'bag');
const usedSlots = (state, name) => { const c = storeContainer(state, name); return c ? slotsOf(state, c.id).filter(Boolean) : []; };
const slotThing = (s) => (s.item !== undefined ? s.item : s.piece);

const bound = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const keyName = (k) => (typeof k === 'string' && k.length === 1 ? k.toLowerCase() : k);
const leaveStore = (ui) => ({ ...ui, mode: ui.store?.back === 'home' ? 'home' : 'play', craft: null, cook: null, panel: { sel: null } });
const thingOf = (state, what) => (typeof what === 'number' ? { piece: state.pieces.list.find((p) => p.id === what)?.kind ?? 'print' } : { item: what });

const openStore = (ui, mode, tab = 'bag', at = 'home', back = null) => ({ ...ui, mode, craft: null, cook: null, panel: { sel: null }, store: { ...newStore(mode === 'storage' ? (at === 'rack' || at === 'gallery' ? at : 'home') : null, tab), ...(back === 'home' ? { back } : {}) } });

function patchStore(ui, patch, actions = [], effects = []) { return { ui: { ...ui, store: { ...ui.store, ...patch } }, actions, effects }; }
const sayStore = (ui, msg) => patchStore(ui, { msg }, [], [{ type: 'store', msg }]);

function doMove(ui, state, from, what, all) {
  const st = ui.store;
  if (!st.at) return sayStore(ui, { kind: 'notat' });
  if (!STORE_TABS.includes(from)) return { ui, actions: [], effects: [] };
  const to = from === 'bag' ? st.other : 'bag';
  if (typeof what === 'number' && (DISPLAY_TABS.includes(to) || DISPLAY_TABS.includes(from))) return pieceVerb(ui, state, DISPLAY_TABS.includes(from) ? 'takeDown' : to === 'wall' ? 'hang' : 'exhibit', what);
  const a = storeContainer(state, from), b = storeContainer(state, to);
  if (!a || !b) return sayStore(ui, { kind: 'gone' });
  const m = all ? moveAll(state, a.id, b.id, what) : move(state, a.id, b.id, what, 1);
  const thing = thingOf(state, what);
  const tab = from === 'bag' ? { tab: 'bag' } : { tab: from, other: from };
  if (!m.ok) return sayStore({ ...ui, store: { ...st, ...tab } }, { kind: m.reason === 'destinationFull' ? 'full' : m.reason === 'wrongKind' ? 'wrong' : 'gone', to, ...thing });
  const msg = { kind: m.reason === 'partial' || m.reason === 'notEnough' ? 'partial' : 'moved', n: m.moved, to, ...thing };
  const left = usedSlots(m.state, from).length;
  const next = { ...st, ...tab, cur: bound(st.cur, 0, Math.max(0, left - 1)), msg, undo: [...st.undo, { inv: m.inverse, n: m.moved, ...thing }].slice(-MAX_UNDO) };
  return { ui: { ...ui, store: next }, actions: [{ type: all ? 'storeMoveAll' : 'storeMove', from: a.id, to: b.id, what, n: 1 }], effects: [{ type: 'store', msg }] };
}

function pieceVerb(ui, state, verb, id) {
  const st = ui.store;
  if (!st.at || !Number.isInteger(id) || !pieceById(state, id)) return sayStore(ui, { kind: 'gone' });
  if ((verb === 'hang' && st.at !== 'home') || (verb === 'exhibit' && st.at !== 'gallery')) return sayStore(ui, { kind: 'notat' });
  const type = verb === 'hang' ? 'hangPiece' : verb === 'exhibit' ? 'exhibitPiece' : 'takeDownPiece';
  return { ui, actions: [{ type, piece: id }], effects: [] };
}

function doUndo(ui, state) {
  const st = ui.store;
  if (!st.at) return sayStore(ui, { kind: 'notat' });
  const last = st.undo[st.undo.length - 1];
  if (!last) return sayStore(ui, { kind: 'undoNone' });
  const rest = st.undo.slice(0, -1);
  const m = move(state, last.inv.from, last.inv.to, last.inv.what, last.inv.n);
  if (!m.ok || m.moved !== last.inv.n) return patchStore(ui, { undo: rest, msg: { kind: 'undoFailed' } }, [], [{ type: 'store', msg: { kind: 'undoFailed' } }]); // the exact inverse is no longer possible: nothing changes
  const msg = { kind: 'undone', n: last.n, ...(last.piece !== undefined ? { piece: last.piece } : { item: last.item }) };
  return patchStore(ui, { undo: rest, msg }, [{ type: 'storeUndo', inverse: last.inv }], [{ type: 'store', msg }]);
}

function doCollect(ui, state) {
  const st = ui.store;
  if (!st.at) return sayStore(ui, { kind: 'notat' });
  const c = collectDoorstep(state);
  if (c.moved < 1) return sayStore(ui, { kind: 'collectNone' });
  const msg = { kind: c.left > 0 ? 'collectedLeft' : 'collected', n: c.moved };
  return patchStore(ui, { msg, cur: 0 }, [{ type: 'collectDoorstep' }], [{ type: 'store', msg }]);
}

const chooseTab = (st, tab, state) => (storeTabsHere(state, st.at).includes(tab) && tab !== st.tab ? { ...st, tab, other: tab === 'bag' ? st.other : tab, cur: 0 } : st);

function reduceStore(ui0, ev, state) {
  if (!ui0.store) return { ui: leaveStore(ui0), actions: [], effects: [] };
  const n0 = usedSlots(state, activeName(ui0.store)).length;
  const ui = ui0.store.cur > Math.max(0, n0 - 1) ? { ...ui0, store: { ...ui0.store, cur: Math.max(0, n0 - 1) } } : ui0; // the cursor never points past the last slot (after a piece left)
  const st = ui.store;
  const name = activeName(st);
  const slots = usedSlots(state, name);
  if (ev.type === 'store') {
    const a = ev.action;
    if (!a || typeof a !== 'object') return { ui, actions: [], effects: [] };
    switch (a.type) {
      case 'move': return typeof a.what === 'string' || Number.isInteger(a.what) ? doMove(ui, state, a.from, a.what, a.all === true) : { ui, actions: [], effects: [] };
      case 'moveAll': { const s = slots[st.cur]; return s ? doMove(ui, state, name, slotThing(s), true) : { ui, actions: [], effects: [] }; }
      case 'undo': return doUndo(ui, state);
      case 'collect': return doCollect(ui, state);
      case 'pieceVerb': return pieceVerb(ui, state, a.verb, a.piece);
      case 'tab': { const n = chooseTab(st, a.tab, state); return n === st ? { ui, actions: [], effects: [] } : { ui: { ...ui, store: n }, actions: [], effects: [] }; }
      case 'select': {
        if (!storeTabsHere(state, st.at).includes(a.from) || !Number.isInteger(a.i) || a.i < 0) return { ui, actions: [], effects: [] };
        const n = a.from === st.tab || (a.from !== 'bag' && st.tab !== 'bag' && a.from === st.other) ? st : { ...st, tab: a.from, other: a.from === 'bag' ? st.other : a.from };
        const cur = bound(a.i, 0, Math.max(0, usedSlots(state, activeName(n)).length - 1));
        return n === st && cur === st.cur ? { ui, actions: [], effects: [] } : { ui: { ...ui, store: { ...n, cur } }, actions: [], effects: [] };
      }
      default: return { ui, actions: [], effects: [] };
    }
  }
  if (ev.type !== 'key') return { ui, actions: [], effects: [] };
  const k = keyName(ev.key);
  if (k === 'Escape' || k === 'u') return { ui: leaveStore(ui), actions: [], effects: [] };
  const last = Math.max(0, slots.length - 1);
  if (k === 'ArrowUp' || k === 'ArrowLeft') return patchStore(ui, { cur: bound(st.cur - 1, 0, last) });
  if (k === 'ArrowDown' || k === 'ArrowRight') return patchStore(ui, { cur: bound(st.cur + 1, 0, last) });
  if (k === 'Home') return patchStore(ui, { cur: 0 });
  if (k === 'End') return patchStore(ui, { cur: last });
  if (st.at && (k === '[' || k === ']')) {
    const tabs = storeTabsHere(state, st.at), i = tabs.indexOf(st.tab), n = tabs.length;
    return { ui: { ...ui, store: chooseTab(st, tabs[(i + (k === ']' ? 1 : n - 1)) % n], state) }, actions: [], effects: [] };
  }
  if (k === 'z') return doUndo(ui, state);
  if (k === 'Enter' || k === ' ') { const s = slots[st.cur]; return s ? doMove(ui, state, name, slotThing(s), ev.shift === true) : { ui, actions: [], effects: [] }; }
  return { ui, actions: [], effects: [] };
}

// input/ui.js
const PANEL_MODES = ['letters', 'notebook', 'market', 'cook', 'friends', 'travel', 'today', 'tree', 'board', 'overview', 'booth', 'sketch'];
const STORE_MODES = ['bag', 'storage'];
const MODES = ['intro', 'play', 'sit', 'craft', 'home', 'settings', 'credits', 'aitalk', ...PANEL_MODES, ...STORE_MODES];
const INTRO_STEPS = 2; // closed letter, open letter

const introClicksToPlay = () => INTRO_STEPS + 1; // the village, then the letter

function createUi({ introSeen, choose = false }) {
  return { mode: introSeen && !choose ? 'play' : 'intro', intro: { step: choose ? -1 : 0 }, craft: null, stitchCursor: { x: 0, y: 0 }, home: { part: null, sel: null, cursor: { gx: 3, gy: 3 }, undo: [] }, panel: { sel: null }, cook: null, task: null, store: null, tree: { view: 'list', node: null, from: null, peek: false, focus: '', fseq: 0 } };
}

function speedFor(ui, state) {
  if (ui.mode === 'play') return state.world.speed;
  return ui.mode === 'sit' ? 500 : 0;
}

const norm = (k) => (typeof k === 'string' && k.length === 1 ? k.toLowerCase() : k);
const none = (ui) => ({ ui, actions: [], effects: [] });
const UI_TREE0 = Object.freeze({ view: 'list', node: null, from: null, peek: false, focus: '', fseq: 0 });
const uiTreeOf = (ui) => ui.tree ?? UI_TREE0;
const toPlay = (ui) => ({ ...ui, mode: 'play', craft: null, cook: null, panel: { sel: null }, tree: { ...uiTreeOf(ui), peek: false, from: null, focus: '', fseq: 0 } });

function openMode(ui, mode, state) {
  switch (mode) {
    case 'play': return none(toPlay(ui));
    case 'sit': case 'settings': case 'credits': return none({ ...ui, mode, craft: null });
    case 'tree': { // opens in the view last used (the list the first time); the map counts one opening in the opt-in telemetry
      const tree = { ...uiTreeOf(ui), peek: false, from: null, focus: '', fseq: 0 };
      return { ui: { ...ui, mode, craft: null, cook: null, panel: { sel: null }, tree }, actions: [], effects: tree.view === 'map' ? [{ type: 'treeMap' }] : [] };
    }
    case 'sketch': case 'letters': case 'notebook': case 'market': case 'cook': case 'friends': case 'travel': case 'today': case 'board': case 'overview': return none({ ...ui, mode, craft: null, cook: null, panel: { sel: null } });
    case 'home': return none({ ...ui, mode, craft: null, home: { ...ui.home, sel: null, region: state.player.region, undo: ui.home.region === state.player.region ? ui.home.undo : [] } }); // each village has its own house: an undo never crosses into another
    case 'bag': return none(openStore(ui, 'bag'));
    case 'craft': {
      const craft0 = createCraft(state.player.region, state.world.seed + (state.progress.stats.made[CRAFT_FOR_REGION[state.player.region]] ?? 0));
      const craft = craft0 && { ...craft0, opts: { pal: 0, pat: 0, layer: false, seal: false } }; // the choices the owned workshops and pattern books allow (phase 6), made at the end of the craft
      if (!craft) return { ui: toPlay(ui), actions: [], effects: [{ type: 'say', key: 'craft.none' }] };
      return none({ ...ui, mode, craft, stitchCursor: { x: 0, y: 0 } });
    }
    default: return none(ui);
  }
}

const PLAY_KEYS = { u: 'bag', y: 'today', f: 'craft', h: 'home', z: 'sit', o: 'settings', k: 'credits', l: 'letters', n: 'notebook', p: 'market', e: 'cook', v: 'friends', g: 'travel', 8: 'tree', 9: 'board', 0: 'overview' };
const PANEL_KEY = { today: 'y', letters: 'l', notebook: 'n', market: 'p', cook: 'e', friends: 'v', travel: 'g', tree: '8', board: '9', overview: '0' };

function reduceIntro(ui, ev) {
  if (ui.intro.step < 0) return none(ui);
  if (ev.type !== 'click' && !(ev.type === 'key' && (ev.key === 'Enter' || ev.key === ' '))) return none(ui);
  if (ui.intro.step + 1 < INTRO_STEPS) return none({ ...ui, intro: { step: ui.intro.step + 1 } });
  return { ui: { ...ui, mode: 'play' }, actions: [], effects: [{ type: 'introSeen' }] };
}

const isWork = (ev, type) => ev.type === 'work' && !!ev.action && typeof ev.action === 'object' && ev.action.type === type;
const workCell = (a, w, h) => (Number.isInteger(a.x) && Number.isInteger(a.y) && a.x >= 0 && a.y >= 0 && a.x < w && a.y < h ? { x: a.x, y: a.y } : null);
const blockedFx = [{ type: 'say', key: 'work.blocked' }];
const keepBoxFx = [{ type: 'say', key: 'home.box.keep' }];

function finishCraft(ui) {
  const c = ui.craft;
  const o = c.opts ?? { pal: 0, pat: 0, layer: false, seal: false };
  return { ui: toPlay(ui), actions: [{ type: 'craftDone', kind: c.kind, misses: craftMisses(c), pal: o.pal, pat: o.pat, layer: o.layer, seal: o.seal, ...(c.sketch ? { sketch: c.sketch } : {}) }], effects: [] };
}

const CRAFT_OPT_KEYS = Object.freeze({ p: 'pal', t: 'pat', b: 'layer', m: 'seal' });
function cycleOpt(opts, opt, limits) {
  if (opt === 'pal') return limits.pal > 1 ? { ...opts, pal: (opts.pal + 1) % limits.pal } : opts;
  if (opt === 'pat') return limits.pat > 1 ? { ...opts, pat: (opts.pat + 1) % limits.pat } : opts;
  if (opt === 'layer') return limits.layer ? { ...opts, layer: !opts.layer } : opts;
  if (opt === 'seal') return limits.seal ? { ...opts, seal: !opts.seal } : opts;
  return opts;
}

function reduceCraft(ui, ev, state) {
  const c = ui.craft;
  const k = ev.type === 'key' ? norm(ev.key) : null;
  const opt = k && Object.hasOwn(CRAFT_OPT_KEYS, k)  ? CRAFT_OPT_KEYS[k] : isWork(ev, 'craftOpt') && typeof ev.action.opt === 'string' ? ev.action.opt : null;
  if (opt && ['pal', 'pat', 'layer', 'seal'].includes(opt) && c.opts) { // choose a palette, a pattern, the border layer or the seal (letters P, T, B and M; the stitching uses the arrows, Space, Enter and N)
    const o = cycleOpt(c.opts, opt, craftLimits(state));
    return o === c.opts ? none(ui) : { ui: { ...ui, craft: { ...c, opts: o } }, actions: [], effects: [{ type: 'craftOpt', opt, opts: o }] };
  }
  if (craftDone(c)) return ev.type === 'click' || k === 'Enter' || k === ' ' || k === 'Escape' ? finishCraft(ui) : none(ui);
  if (k === 'Escape') return none(toPlay(ui));
  let next = c;
  let cursor = ui.stitchCursor;
  if (isLayered(c.kind)) {
    const layers = c.machine.design.layers;
    let i = -1;
    if (ev.type === 'key' && /^[1-9]$/.test(k) && Number(k) <= layers.length) i = Number(k) - 1;
    if (ev.type === 'click') i = swatchAt(ev.x, ev.y, layers.length);
    if (isWork(ev, 'swatch') && Number.isInteger(ev.action.index) && ev.action.index >= 0 && ev.action.index < layers.length) i = ev.action.index; // touch: a DOM swatch button
    if (i >= 0) next = craftReduce(c, { type: 'press', layer: layers[i] });
  } else {
    const { w, h } = c.machine.pattern;
    if (ev.type === 'key') {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
      if (d) cursor = { x: Math.max(0, Math.min(w - 1, cursor.x + d[0])), y: Math.max(0, Math.min(h - 1, cursor.y + d[1])) };
      else if (k === ' ' || k === 'Enter') next = craftReduce(c, { type: 'stitch', x: cursor.x, y: cursor.y });
      else if (k === 'n') { const i = nextTarget(c.machine, cursor.y * w + cursor.x); if (i !== null) cursor = { x: i % w, y: Math.floor(i / w) }; }
    } else if (ev.type === 'click' || isWork(ev, 'stitch')) {
      const cell = ev.type === 'click' ? stitchCellAt(ev.x, ev.y, w, h) : workCell(ev.action, w, h); // touch: a DOM grid button
      if (cell) { cursor = cell; next = craftReduce(c, { type: 'stitch', x: cell.x, y: cell.y }); }
    }
  }
  if (next === c && cursor === ui.stitchCursor) return none(ui);
  return none({ ...ui, craft: next, stitchCursor: cursor });
}

const itemAt = (home, gx, gy) => home.items.find((it) => { const f = footprint(it); return gx >= it.gx && gx < it.gx + f.w && gy >= it.gy && gy < it.gy + f.h; });

function homeStep(ui, state, action) {
  const before = houseOf(state);
  if (homeApply(before, action, craftCounts(state), (id) => isOwned(state, id)) === before) return null;
  const inv = invertHome(before, action);
  const undo = inv ? [...ui.home.undo, inv].slice(-100) : ui.home.undo;
  return { ui: { ...ui, home: { ...ui.home, undo } }, actions: [action], effects: [] };
}

function homeAt(ui, state, gx, gy) {
  const hit = itemAt(houseOf(state), gx, gy);
  const cursor = { gx, gy };
  if (hit) return none({ ...ui, home: { ...ui.home, cursor, sel: hit.id, part: null } });
  const base = { ...ui, home: { ...ui.home, cursor, sel: null } };
  if (!ui.home.part) return none(base);
  const p = HOME_PARTS[ui.home.part];
  const place = { type: 'homePlace', kind: ui.home.part, gx: Math.min(gx, HOME_GRID - p.w), gy: Math.min(gy, HOME_GRID - p.h), rot: 0 };
  return homeStep(base, state, place) ?? none(base);
}

function homeTouch(ui, state, a) {
  const h = ui.home;
  if (!Number.isInteger(a.gx) || !Number.isInteger(a.gy) || a.gx < 0 || a.gy < 0 || a.gx >= HOME_GRID || a.gy >= HOME_GRID) return none(ui);
  const hit = itemAt(houseOf(state), a.gx, a.gy);
  if (hit) return none({ ...ui, home: { ...h, cursor: { gx: a.gx, gy: a.gy }, sel: hit.id, part: null } });
  const sel = h.sel === null ? null : houseOf(state).items.find((i) => i.id === h.sel) ?? null;
  if (!h.part && sel) {
    const f = footprint(sel);
    const gx = Math.min(a.gx, HOME_GRID - f.w), gy = Math.min(a.gy, HOME_GRID - f.h);
    const r = homeStep(ui, state, { type: 'homeMove', id: sel.id, gx, gy });
    if (r) return { ...r, ui: { ...r.ui, home: { ...r.ui.home, cursor: { gx, gy } } } };
    return gx === sel.gx && gy === sel.gy ? none(ui) : { ui, actions: [], effects: blockedFx };
  }
  const r = homeAt(ui, state, a.gx, a.gy);
  if (r.actions.length || !h.part) return r;
  const crafted = HOME_PARTS[h.part].craft;
  return { ...r, effects: [{ type: 'say', key: !partOpen(state, h.part) ? 'work.nonode' : crafted && craftStock(state, h.part) < 1 ? 'work.nostock' : 'work.blocked' }] };
}

function armPart(ui, state, part) {
  const pal = HOME_PART_IDS.indexOf(part); // where the palette stepping ([ and ]) is, also for a part that is not armed
  if (!isBoxKind(part)) return none({ ...ui, home: { ...ui.home, part, sel: null, pal } });
  const it = boxItemOf(houseOf(state), part);
  return none({ ...ui, home: { ...ui.home, part: null, pal, sel: it ? it.id : null, cursor: it ? { gx: it.gx, gy: it.gy } : ui.home.cursor } });
}

function homeOpen(ui, state, at = null) {
  const it = at ?? houseOf(state).items.find((i) => i.id === ui.home.sel) ?? null;
  if (!it || !isBoxKind(it.kind)) return none(ui);
  const tab = HOME_PARTS[it.kind].box;
  return none({ ...openStore(ui, 'storage', tab, 'home', 'home'), home: { ...ui.home, sel: it.id, part: null, cursor: { gx: it.gx, gy: it.gy } } });
}

function reduceHome(ui, ev, state) {
  const h = ui.home;
  if (ev.type === 'work' && ev.action && typeof ev.action === 'object') {
    const a = ev.action;
    if (a.type === 'homePart') return typeof a.part === 'string' && HOME_PART_IDS.includes(a.part) ? armPart(ui, state, a.part) : none(ui);
    if (a.type === 'homeOpen') return homeOpen(ui, state);
    if (a.type === 'homeCell') return homeTouch(ui, state, a);
    const keyOf = { homeRotate: 'r', homeRemove: 'x', homeUndo: 'z', homeDone: 'Escape' }[a.type];
    if (!keyOf) return none(ui);
    const r = reduceHome(ui, { type: 'key', key: keyOf }, state);
    return a.type === 'homeRotate' && r.ui === ui && !r.actions.length && h.sel !== null ? { ...r, effects: blockedFx } : r;
  }
  if (ev.type === 'click') {
    const row = paletteAt(ev.x, ev.y, HOME_PART_IDS.length);
    if (row >= 0) return armPart(ui, state, HOME_PART_IDS[row]);
    const t = homePickTile(ev.x, ev.y, HOME_GRID);
    return t && t.gx < HOME_GRID && t.gy < HOME_GRID ? homeAt(ui, state, t.gx, t.gy) : none(ui);
  }
  const k = norm(ev.key);
  if (k === 'Escape' || k === 'h') return none(toPlay(ui));
  if (/^[0-9]$/.test(k)) { const part = HOME_PART_IDS[(Number(k) + 9) % 10]; return part ? armPart(ui, state, part) : none(ui); }
  if (k === '[' || k === ']') { // step through all the parts: the digits only reach the first ten
    const n = HOME_PART_IDS.length, i = h.part ? HOME_PART_IDS.indexOf(h.part) : h.pal ?? -1;
    return armPart(ui, state, HOME_PART_IDS[i < 0 ? (k === ']' ? 0 : n - 1) : (i + (k === ']' ? 1 : n - 1)) % n]);
  }
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  const sel = h.sel === null ? null : houseOf(state).items.find((i) => i.id === h.sel) ?? null;
  if (d) {
    if (sel) {
      const r = homeStep(ui, state, { type: 'homeMove', id: sel.id, gx: sel.gx + d[0], gy: sel.gy + d[1] });
      if (r) return { ...r, ui: { ...r.ui, home: { ...r.ui.home, cursor: { gx: sel.gx + d[0], gy: sel.gy + d[1] } } } };
      return none(ui);
    }
    return none({ ...ui, home: { ...h, cursor: { gx: Math.max(0, Math.min(HOME_GRID - 1, h.cursor.gx + d[0])), gy: Math.max(0, Math.min(HOME_GRID - 1, h.cursor.gy + d[1])) } } });
  }
  if (k === ' ') return homeAt(ui, state, h.cursor.gx, h.cursor.gy);
  if (k === 'Enter') { // Enter on a container object (nothing armed) is its Open verb; elsewhere it is the same as Space
    const at = !h.part && itemAt(houseOf(state), h.cursor.gx, h.cursor.gy);
    return at && isBoxKind(at.kind) ? homeOpen(ui, state, at) : homeAt(ui, state, h.cursor.gx, h.cursor.gy);
  }
  if (k === 'r' && sel) return homeStep(ui, state, { type: 'homeRotate', id: sel.id }) ?? none(ui);
  if ((k === 'x' || k === 'Delete' || k === 'Backspace') && sel) {
    if (isBoxKind(sel.kind)) return { ui, actions: [], effects: keepBoxFx }; // a container is moved and turned, never removed (its things would have nowhere to be)
    const r = homeStep(ui, state, { type: 'homeRemove', id: sel.id });
    return r ? { ...r, ui: { ...r.ui, home: { ...r.ui.home, sel: null } } } : none(ui);
  }
  if (k === 'z' && h.undo.length) {
    const inv = h.undo[h.undo.length - 1];
    const ui2 = { ...ui, home: { ...h, undo: h.undo.slice(0, -1), sel: null } };
    return { ui: ui2, actions: [inv], effects: [] };
  }
  return none(ui);
}

function sellAllActions(state) {
  const type = isMarketDay(dayIndex(state)) ? 'sell' : 'stallSell';
  return SELLABLE_IDS.filter((item) => countOf(state, item) > 0).map((item) => ({ type, item, qty: countOf(state, item) }));
}

const uiTreeWith = (ui, patch) => { const t0 = uiTreeOf(ui); return { ...ui, tree: { ...t0, ...patch, fseq: 'focus' in patch ? t0.fseq + 1 : t0.fseq } }; };
const uiTreeCursor = (ui) => (uiTreeOf(ui).node && Object.hasOwn(TMAP.pos, uiTreeOf(ui).node) ? /** @type {string} */ (uiTreeOf(ui).node) : TMAP.order[0]);
const uiTreeSay = (key, id) => ({ type: 'treeSay', key, id });
function uiTreePeekClose(ui) {
  const tu = uiTreeOf(ui);
  return tu.peek ? { ui: uiTreeWith(ui, { peek: false, focus: 'n:' + uiTreeCursor(ui) }), actions: [], effects: [uiTreeSay('tree.peek.closed', uiTreeCursor(ui))] } : none(ui);
}
const UI_TREE_EDGE = { prereq: 'tree.map.edge.prereq', next: 'tree.map.edge.next', up: 'tree.map.edge.col', down: 'tree.map.edge.col', first: 'tree.map.edge.end', last: 'tree.map.edge.end', branchPrev: 'tree.map.edge.branch', branchNext: 'tree.map.edge.branch' };
function uiTreeAction(ui, a) {
  const tu = uiTreeOf(ui);
  switch (a.type) {
    case 'treeView': {
      if ((a.view !== 'list' && a.view !== 'map') || a.view === tu.view) return none(ui);
      return { ui: uiTreeWith(ui, { view: a.view, peek: false, from: null, focus: 'view:' + a.view }), actions: [], effects: [...(a.view === 'map' ? [{ type: 'treeMap' }] : []), { type: 'treeSay', key: 'tree.view.changed.' + a.view }] };
    }
    case 'treeNode': {
      if (typeof a.id !== 'string' || !Object.hasOwn(TMAP.pos, a.id)) return none(ui);
      return { ui: uiTreeWith(ui, { node: a.id, from: null, peek: true, focus: 'peek' }), actions: [], effects: [uiTreeSay('tree.peek.opened', a.id)] };
    }
    case 'treePeekClose': return uiTreePeekClose(ui);
    case 'treeMove': {
      if (tu.view !== 'map' || tu.peek || typeof a.dir !== 'string' || !Object.hasOwn(UI_TREE_EDGE, a.dir)) return none(ui);
      const here = uiTreeCursor(ui);
      const to = tmapStep(here, a.dir, tu.from);
      if (!to) return { ui, actions: [], effects: [uiTreeSay(UI_TREE_EDGE[a.dir])] };
      const follows = a.dir === 'prereq' || a.dir === 'next';
      return { ui: uiTreeWith(ui, { node: to, from: follows ? here : null, focus: 'n:' + to }), actions: [], effects: TMAP.pos[to].branch !== TMAP.pos[here].branch ? [uiTreeSay('tree.map.branch.said', to)] : [] };
    }
    default: return none(ui);
  }
}

function reducePanel(ui, ev, state) {
  if (ev.type === 'key') {
    const k = norm(ev.key);
    if (ui.mode === 'tree' && k === 'Escape' && uiTreeOf(ui).peek) return uiTreePeekClose(ui); // Esc closes the details first, and the tree on the next press
    return k === 'Escape' || k === PANEL_KEY[ui.mode] ? none(toPlay(ui)) : none(ui);
  }
  const a = ev.type === 'panel' ? ev.action : null;
  if (!a || typeof a !== 'object') return none(ui);
  switch (a.type) {
    case 'openSketch': return SKETCH_VIEWS.includes(a.view) ? none({ ...ui, mode: 'sketch', craft: null, cook: null, panel: { sel: null, view: a.view } }) : none(ui);
    case 'openPictures': return none({ ...ui, mode: 'sketch', craft: null, cook: null, panel: { sel: null, list: true, paint: a.paint === true } });
    case 'lookPicture': return ui.mode === 'sketch' && Number.isInteger(a.id) ? none({ ...ui, panel: { ...ui.panel, id: a.id } }) : none(ui);
    case 'picturesBack': return ui.mode === 'sketch' ? none({ ...ui, panel: { sel: null, list: true, paint: ui.panel.paint === true } }) : none(ui);
    case 'sketchMake': return ui.mode === 'sketch' && SKETCH_VIEWS.includes(a.view) ? { ui, actions: [{ type: 'sketch', view: a.view }], effects: [] } : none(ui);
    case 'paintSketch': { // a workshop paints from a sketch in the bag: the craft is played as ever, and the sketch becomes the picture
      if (ui.mode !== 'sketch' || !sketchesInBag(state).some((p) => p.id === a.id)) return none(ui);
      const r = openMode(ui, 'craft', state);
      return r.ui.craft ? { ...r, ui: { ...r.ui, craft: { ...r.ui.craft, sketch: a.id } } } : r;
    }
    case 'aiTalk': return typeof a.id === 'string' && VILLAGERS[state.player.region].some((v) => v.id === a.id) ? none({ ...ui, mode: 'aitalk', panel: { sel: null }, ai: a.id }) : none(ui); // write to a villager (amendment 63); main.js only lets it through while AI villagers are on
    case 'selectLetter': return { ui: { ...ui, panel: { sel: a.id } }, actions: [{ type: 'readLetter', id: a.id }], effects: [] };
    case 'cookStart': {
      const d = typeof a.dish === 'string' && Object.hasOwn(DISHES, a.dish) ? DISHES[a.dish] : null;
      if (!d || Object.entries(d.needs).some(([item, n]) => dishCount(state, item) < n)) return { ui, actions: [], effects: [{ type: 'say', key: 'cook.missing' }] };
      return none({ ...ui, cook: createCook(a.dish) });
    }
    case 'cookStep': {
      if (!ui.cook) return none(ui);
      const next = cookReduce(ui.cook, { type: 'do', step: a.step });
      if (next === ui.cook) return none(ui);
      if (cookDone(next)) return { ui: { ...ui, cook: next }, actions: [{ type: 'cook', dish: next.dish }], effects: [] };
      return { ui: { ...ui, cook: next }, actions: [], effects: next.tries > ui.cook.tries ? [{ type: 'say', key: 'cook.notyet' }] : [] };
    }
    case 'cookEnd': return none({ ...ui, cook: null });
    case 'treeView': case 'treeNode': case 'treeMove': case 'treePeekClose': return ui.mode === 'tree' ? uiTreeAction(ui, a) : none(ui);
    case 'unlockNode': return typeof a.id === 'string' ? { ui: ui.mode === 'tree' && uiTreeOf(ui).peek ? uiTreeWith(ui, { focus: 'peek' }) : ui, actions: [{ type: 'unlockNode', id: a.id }], effects: [] } : none(ui); // the Tree screen's Unlock button; the sim checks everything and says why when it refuses
    case 'tileVerb': return Number.isInteger(a.gx) && Number.isInteger(a.gy) && typeof a.id === 'string' ? { ui: toPlay(ui), actions: [], effects: [{ type: 'tileVerb', id: a.id, gx: a.gx, gy: a.gy }] } : none(ui); // the Today page's "Around the village" verb buttons: back to the village, then main.js runs the verb
    case 'goPerson': return typeof a.id === 'string' && VILLAGERS[state.player.region].some((v) => v.id === a.id) ? { ui: toPlay(ui), actions: [], effects: [{ type: 'goPerson', id: a.id }] } : none(ui); // the overview's walk to a neighbour
    case 'goPlace': return ['craft', 'kitchen', 'home', 'landmark', ...BOOTH_KINDS.map((k) => 'booth:' + k)].includes(a.station) ? { ui: toPlay(ui), actions: [], effects: [{ type: 'goPlace', station: a.station }] } : none(ui); // Today's walk to the rack or the gallery's station, or to a booth; the overview's to a booth or the landmark
    case 'goTile': return Number.isInteger(a.gx) && Number.isInteger(a.gy) ? { ui: toPlay(ui), actions: [], effects: [{ type: 'goTile', gx: a.gx, gy: a.gy }] } : none(ui); // the Today page's "Walk there" for a farm thing farther than a step away
    case 'openStorage': return none(openStore(ui, 'storage', a.tab, a.at)); // the Today page's "Around the village" button (main.js offers it only beside the home chest)
    case 'openPanel': return a.mode === 'market' || a.mode === 'letters' || a.mode === 'board' ? openMode(ui, a.mode, state) : none(ui); // Travel's shortcuts to the screens it points at
    case 'travel': {
      const c = travelCheck(state, a.regionId);
      if (!c.ok) return { ui, actions: [], effects: c.reason === 'locked' || c.reason === 'tickets' ? [{ type: 'say', key: 'ann.travel.' + (c.reason === 'locked' ? 'locked' : 'noticket') }] : [] };
      return { ui: toPlay(ui), actions: [{ type: 'travel', regionId: a.regionId }], effects: [] };
    }
    case 'roleTrade': return typeof a.villager === 'string' && typeof a.item === 'string' ? { ui, actions: [{ type: 'roleTrade', villager: a.villager, side: a.side, item: a.item, qty: a.qty, get: a.get }], effects: [] } : none(ui);
    case 'sell': case 'stallSell': case 'buy': case 'talk': case 'gift': return { ui, actions: [a], effects: [] };
    case 'sellDish': case 'stallSellDish': return typeof a.dish === 'string' && Number.isInteger(a.qty) ? { ui, actions: [{ type: a.type, dish: a.dish, qty: a.qty }], effects: [] } : none(ui);
    case 'pickSell': return typeof a.id === 'string' && VILLAGERS[state.player.region].some((v) => v.id === a.id) ? none({ ...ui, mode: 'friends', panel: { sel: a.id, sell: a.id } }) : none(ui);
    case 'sellCancel': return none({ ...ui, panel: { sel: ui.panel.sel } });
    case 'sellDishToVillager': return typeof a.villager === 'string' && typeof a.dish === 'string' ? { ui, actions: [{ type: 'sellDishToVillager', villager: a.villager, dish: a.dish }], effects: [] } : none(ui);
    case 'sellPiece': return Number.isInteger(a.piece) ? { ui, actions: [{ type: 'sellPiece', piece: a.piece, stall: a.stall === true }], effects: [] } : none(ui);
    case 'pickGift': return typeof a.id === 'string' && VILLAGERS[state.player.region].some((v) => v.id === a.id) ? none({ ...ui, mode: 'friends', panel: { sel: a.id, give: a.id } }) : none(ui);
    case 'giveCancel': return none({ ...ui, panel: { sel: ui.panel.sel } });
    case 'givePiece': return typeof a.villager === 'string' && Number.isInteger(a.piece) ? { ui: { ...ui, panel: { sel: a.villager } }, actions: [{ type: 'givePiece', villager: a.villager, piece: a.piece }], effects: [] } : none(ui);
    case 'pickFill': return Number.isInteger(a.id) ? none({ ...ui, panel: { sel: null, fill: a.id } }) : none(ui);
    case 'fillCancel': return none({ ...ui, panel: { sel: null } });
    case 'commissionFill': return Number.isInteger(a.id) && Number.isInteger(a.piece) ? { ui: { ...ui, panel: { sel: null } }, actions: [{ type: 'commissionFill', id: a.id, piece: a.piece }], effects: [] } : none(ui);
    case 'showGifts': return none({ ...ui, panel: { sel: 'gifts' } });
    case 'hideGifts': return none({ ...ui, panel: { sel: null } });
    case 'tend': return Object.hasOwn(CONTENT[state.player.region].tend, a.kind) ? { ui, actions: [{ type: 'tend', kind: a.kind }], effects: [] } : none(ui);
    case 'acceptJob': { // take a neighbour's offer: the task is view state (ui.task, never saved); taking another job simply swaps it, and nothing is lost
      const day = dayIndex(state), offers = offersFor(state.world.seed, state.player.region, day, state.regions[state.player.region]);
      const cur = taskValid(ui.task, state.player.region, day, offers);
      const task = cur && cur.index === a.index ? cur : createTask(state.player.region, day, offers, a.index);
      return task ? { ui: { ...toPlay(ui), task }, actions: [], effects: [{ type: 'taskAccepted' }] } : none(ui);
    }
    case 'acceptWork': { // village work from the notice board: a task like a job's, done at its own place (FR-48)
      const task = createWorkTask(state.player.region, dayIndex(state), a.kind);
      return task ? { ui: { ...toPlay(ui), task }, actions: [], effects: [{ type: 'taskAccepted' }] } : none(ui);
    }
    case 'dropJob': return ui.task ? { ui: { ...ui, task: null }, actions: [], effects: [] } : none(ui);
    case 'completeJob': return Number.isInteger(a.index) && a.index >= 0 && a.index < JOBS_PER_DAY ? { ui, actions: [{ type: 'completeJob', index: a.index }], effects: [] } : none(ui);
    case 'setSpeed': return SPEEDS.includes(a.permille) ? { ui, actions: [{ type: 'setSpeed', permille: a.permille }], effects: [] } : none(ui);
    case 'sellAll': return { ui, actions: sellAllActions(state), effects: [] };
    default: return none(ui);
  }
}

function interact(ui, ev, state) {
  if (ev.kind === 'booth') { // a shop booth or a public place (owner requests 2026-12-23): another door to the village tree, or to a screen that already has its key
    if (!BOOTH_KINDS.includes(ev.id)) return none(ui);
    return Object.hasOwn(DOOR_MODES, ev.id) ? openMode(ui, DOOR_MODES[ev.id], state) : none({ ...ui, mode: 'booth', craft: null, cook: null, panel: { sel: ev.id } });
  }
  if (ev.kind === 'villager') return VILLAGERS[state.player.region].some((v) => v.id === ev.id) ? none({ ...ui, mode: 'friends', craft: null, cook: null, panel: { sel: ev.id } }) : none(ui);
  const mode = { craft: 'craft', kitchen: 'cook', home: 'home' }[ev.kind];
  return mode ? openMode(ui, mode, state) : none(ui);
}

function uiReduce(ui, ev, state) {
  if (!ev || typeof ev !== 'object') return none(ui);
  if (ev.type === 'mode' && ev.mode === 'sit' && ui.mode === 'sit') return none(toPlay(ui)); // the menu button stands you up again
  if (ev.type === 'interact') return ui.mode === 'play' ? interact(ui, ev, state) : none(ui);
  if (ev.type === 'openStorage') return ui.mode === 'intro' ? none(ui) : none(openStore(ui, 'storage', ev.tab, ev.at));
  if (ev.type === 'mode') return MODES.includes(ev.mode) && ev.mode !== 'intro' && ev.mode !== 'storage' && ui.mode !== 'intro' ? openMode(ui, ev.mode, state) : none(ui);
  if (STORE_MODES.includes(ui.mode)) return reduceStore(ui, ev, state);
  if (PANEL_MODES.includes(ui.mode)) return reducePanel(ui, ev, state);
  switch (ui.mode) {
    case 'intro': return reduceIntro(ui, ev);
    case 'play': {
      if (ev.type === 'panel' && ev.action && (ev.action.type === 'acceptJob' || ev.action.type === 'pickGift' || ev.action.type === 'pickSell' || ev.action.type === 'aiTalk' || ev.action.type === 'openSketch' || ev.action.type === 'openPictures')) return reducePanel(ui, ev, state); // the arrival bubble's "Take the job" (one tap from the giver), "Give a piece" and "Sell a dish" (each opens its picker)
      const m = ev.type === 'key' ? PLAY_KEYS[norm(ev.key)] : null;
      return m ? openMode(ui, m, state) : none(ui);
    }
    case 'sit': return ev.type === 'click' || (ev.type === 'key' && (norm(ev.key) === 'z' || ev.key === 'Escape')) ? none(toPlay(ui)) : none(ui); // a tap stands up: there may be no button showing
    case 'craft': return reduceCraft(ui, ev, state);
    case 'home': return reduceHome(ui, ev, state);
    case 'settings': case 'credits': case 'aitalk': return ev.type === 'key' && ev.key === 'Escape' ? none(toPlay(ui)) : none(ui);
    default: return none(ui);
  }
}

// styles/index.js
const STYLES = { mekong, halong, sapa, hue };
const STYLE_IDS = Object.keys(STYLES);

function bakeStyle(styleId, params) {
  return STYLES[styleId].bake(params);
}

// render/blit.js
function fitSize(viewW, viewH, w = FRAME_W, h = FRAME_H) {
  let s = Math.min(viewW / w, viewH / h);
  if (s >= 2) s = Math.floor(s);
  s = Math.max(0.25, s);
  return { w: Math.max(1, Math.floor(w * s)), h: Math.max(1, Math.floor(h * s)) };
}

function blit(ctx, buf) {
  ctx.putImageData(new ImageData(buf.data, buf.width, buf.height), 0, 0);
}

// render/textlayer.js
function createTextLayer(doc, game) {
  const el = doc.createElement('canvas');
  el.id = 'textlayer';
  el.setAttribute('aria-hidden', 'true');
  game.parentNode.insertBefore(el, game.nextSibling);
  const ctx = el.getContext('2d');
  const measure = doc.createElement('canvas').getContext('2d');
  measure.font = fontOf(FONT_PX);
  setTextMeasurer((s) => measure.measureText(s).width);
  let drawn = '', placed = '';
  return {
    el,
    sync(frame) {
      const view = game.ownerDocument.defaultView ?? doc.defaultView;
      const box = game.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const dpr = view.devicePixelRatio || 1;
      const place = `${game.offsetLeft}|${game.offsetTop}|${box.width}|${box.height}`;
      if (place !== placed) {
        placed = place;
        Object.assign(el.style, { left: game.offsetLeft + 'px', top: game.offsetTop + 'px', width: box.width + 'px', height: box.height + 'px' });
      }
      const texts = frame.texts ?? [];
      const w = Math.max(1, Math.round(box.width * dpr)), h = Math.max(1, Math.round(box.height * dpr));
      let key = `${w}x${h}/${frame.width}x${frame.height}`;
      for (const t of texts) key += `\n${t.text}|${t.x}|${t.y}|${t.size}|${t.color}|${t.holes ? t.holes.join(';') : ''}`;
      if (key === drawn) return;
      drawn = key;
      if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.setTransform(w / frame.width, 0, 0, h / frame.height, 0, 0);
      ctx.textBaseline = 'alphabetic';
      for (const t of texts) {
        ctx.save();
        for (const [x, y, hw, hh] of t.holes ?? []) { // one clip for each: two holes may lie over each other
          ctx.beginPath();
          ctx.rect(0, 0, frame.width, frame.height);
          ctx.rect(x, y, hw, hh);
          ctx.clip('evenodd');
        }
        ctx.font = fontOf(t.size);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y, t.w);
        ctx.restore();
      }
      el.dataset.texts = texts.map((t) => t.text).join('\n'); // for the tests
    },
  };
}

// render/viewport.js
const COMPACT_MAX_W = 700;
const COMPACT_MAX_H = 500;
const SIDE_MIN_W = 168;
const SIDE_PIP_W = 200;
const MENU_SHARE = 0.15;

function layoutKind(viewW, viewH, floating = false) {
  if (!floating && viewW >= COMPACT_MAX_W && viewH >= COMPACT_MAX_H) return 'desktop';
  return viewW <= viewH ? 'portrait' : 'landscape';
}

function layoutFor(viewW, viewH, floating = false) {
  const kind = layoutKind(viewW, viewH, floating);
  if (kind === 'desktop') {
    const reserve = Math.round(viewH * MENU_SHARE);
    const { w, h } = fitSize(viewW, Math.max(120, viewH - reserve - 8));
    return { kind, compact: false, w, h, menuMax: reserve };
  }
  if (!floating) return { kind, compact: true, phone: true, w: Math.max(1, Math.floor(viewW)), h: Math.max(1, Math.floor(viewH)), menuMax: 0, ...phoneFrame(viewW, viewH) }; // phones: the village fills the screen; the caller passes the room left above the bottom bar
  if (kind === 'portrait') {
    const s = viewW / FRAME_W;
    return { kind, compact: true, w: Math.max(1, Math.floor(viewW)), h: Math.max(1, Math.floor(FRAME_H * s)), menuMax: 0 };
  }
  const s = Math.max(0.25, Math.min((viewW - (floating ? SIDE_PIP_W : SIDE_MIN_W)) / FRAME_W, viewH / FRAME_H));
  const w = Math.floor(FRAME_W * s);
  return { kind, compact: true, w, h: Math.floor(FRAME_H * s), menuMax: 0 };
}

// render/contrast.js
const HC_INK = [255, 255, 255];
const HC_PANEL = [0, 0, 0];
const HC_BORDER = 3;

const inkFor = (a11y, colour) => (a11y && a11y.highContrast ? HC_INK : colour);

function panelFor(frame, regionId, x, y, w, h, a11y) {
  coverText(frame, x, y, w, h);
  if (!(a11y && a11y.highContrast)) return STYLES[regionId].drawPanel(frame, x, y, w, h, a11y);
  fillRect(frame, x, y, w, h, HC_INK);
  fillRect(frame, x + HC_BORDER, y + HC_BORDER, w - 2 * HC_BORDER, h - 2 * HC_BORDER, HC_PANEL);
  return undefined;
}

// render/places.js
const LABEL_EDGE = [34, 30, 26], LABEL_FACE = [58, 52, 44], LABEL_INK = [252, 244, 214];
const LABEL_UP = { villager: 52, craft: 64, kitchen: 66, home: 58, target: 40, booth: 50, landmark: 100 };

const placeFoot = (world, p) => project(p.gx, p.gy, world.h[p.gy * GRID + p.gx]);

function drawPlaceLabel(frame, a11y, world, p, text, strong = false, cam = { x: 0, y: 0 }, sc = 1) {
  const [wx, wy] = placeFoot(world, p), [fx, fy] = toScreen(cam, wx, wy); // the chip is drawn in frame pixels (the camera's window of the map)
  const fw = cam.fw ?? FRAME_W, fh = cam.fh ?? FRAME_H;
  const w = Math.min(fw - 12, textWidth(text, sc) + 14), h = Math.round(LINE * sc) + 4;
  const x = Math.max(6, Math.min(fw - w - 6, fx - (w >> 1))), y = Math.max(4, Math.min(fh - h - 4, fy - Math.round((LABEL_UP[p.kind] * (cam.zoom ?? 100)) / 100) - h - 4));
  const hc = !!(a11y && a11y.highContrast);
  fillRect(frame, x, y, w, h, hc ? HC_INK : strong ? [255, 236, 160] : LABEL_EDGE);
  fillRect(frame, x + (hc ? 2 : 1), y + (hc ? 2 : 1), w - (hc ? 4 : 2), h - (hc ? 4 : 2), hc ? HC_PANEL : LABEL_FACE);
  coverText(frame, x, y, w, h);
  drawText(frame, text, x + 7, y + 3, hc ? HC_INK : LABEL_INK, sc, w - 14);
  return { x, y, w, h };
}

// render/land.js
const LAND_MARKS = new WeakMap();
function landMarkTiles(state, world, region) {
  const key = `${region}|${state.world.seed}`;
  let m = LAND_MARKS.get(world);
  if (m && m.key === key) return m.tiles;
  const map = LAND_MAPS[region];
  const land = [...cropTiles(region).map((c) => [c.x, c.y]), ...map.orchard];
  const tiles = [];
  for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) {
    const cls = landClass(state.world.seed, region, gx, gy);
    if (cls === 'fertile' || cls === 'reserved' || cls === 'none') continue;
    const kind = world.kind[gy * GRID + gx];
    if (kind === 'water' || kind === 'wall' || world.decor.some((d) => d.gx === gx && d.gy === gy)) continue;
    const near = land.some(([x, y]) => Math.max(Math.abs(x - gx), Math.abs(y - gy)) <= 2);
    if (near || cls === 'shaded') tiles.push({ t: 'mark', gx, gy, cls });
  }
  LAND_MARKS.set(world, { key, tiles });
  return tiles;
}

function landItems(state, world, region = state.player.region) {
  const map = LAND_MAPS[region];
  if (!map || !Object.keys(map.patches).length) return [];
  const out = [];
  const trees = treesIn(state, region);
  for (const c of cropTiles(region)) {
    if (landClass(state.world.seed, region, c.x, c.y) !== 'fertile') continue; // a speckle tile the seed made barren is drawn as a marker below
    const plot = plotAt(state, region, c.x, c.y);
    const cs = plot ? cropState(state, plot) : null;
    out.push({ t: 'ground', gx: c.x, gy: c.y, soil: soilOf(state, region, c.x, c.y), ground: groundOf(region, c.x, c.y), locked: !isOwned(state, patchNode(region, c.patch)), slot: false, crop: plot && cs ? { crop: plot.crop, stage: cs.stage, ripe: cs.ripe, ...(!cs.ripe && (plot.wet || ditchServes(state, region, c.x, c.y)) ? { wet: true } : {}) } : null });
  }
  for (const [x, y] of map.orchard) {
    const tree = trees.find((q) => q.x === x && q.y === y);
    out.push({ t: 'ground', gx: x, gy: y, soil: soilOf(state, region, x, y), locked: false, slot: !tree, crop: null });
    if (tree) { const st = treeState(state, tree); out.push({ t: 'tree', gx: x, gy: y, stage: st.stage, fruiting: st.fruiting, wet: !!tree.wet, blossom: isOwned(state, 'GR4') }); }
  }
  for (const s of commonSpots(region)) { // the common trees (FR-46): fruit on a scenery tree, a planted tree, or a free spot
    const c = commonState(state, region, s), [gx, gy] = s.at;
    if (!s.spot) { if (c.fruit > 0) out.push({ t: 'fruit', gx, gy }); } else if (c.exists) out.push({ t: 'tree', gx, gy, stage: c.stage ?? 'sapling', fruiting: c.fruit > 0, wet: false }); else out.push({ t: 'spot', gx, gy });
  }
  if (branchesLeft(state, region) > 0) { const [bx, by] = map.orchard[0]; out.push({ t: 'branches', gx: bx, gy: by }); }
  for (const w of weedsIn(state, region)) out.push({ t: 'weed', gx: w.x, gy: w.y });
  for (const [x, y] of wildIn(state, region)) if (!weedAt(state, region, x, y)) out.push({ t: 'twig', gx: x, gy: y }); // a wild fallen branch lying on free ground (sim/wild.js); under a weed it waits
  out.push(...landMarkTiles(state, world, region));
  return out;
}

const CROP_LOOK = { rice: 'rice', terrace_rice: 'rice', herbs: 'herbs', water_spinach: 'leaf', vegetables: 'leaf', terrace_veg: 'leaf', seaweed: 'seaweed', oysters: 'oyster', lotus: 'lotus', tea: 'tea' };
function landLive(frame, depth, world, items, a11y) {
  const o = { hc: !!(a11y && a11y.highContrast), cb: !!(a11y && a11y.cbSafe) };
  return items.filter((it) => it.t !== 'tree' && it.t !== 'fruit').map((it) => {
    const rank = tileRank(it.gx, it.gy);
    const [cx, cy] = project(it.gx, it.gy, world.h[it.gy * GRID + it.gx]);
    const v = hash3(it.gx, it.gy, 77) % 4;
    const put = (key, make) => putMark(frame, depth, rank, key, make, cx, cy, o);
    const corners = () => put('corners', () => mkCorners(o)), slot = () => put('slot', mkSlot);
    return { rank, flat: true, run: () => {
      if (it.t === 'ground') {
        if (it.locked) { corners(); return; }
        if (it.ground !== 'raft' && it.ground !== 'pot') { // the raft frame or the pot itself stands on it (render/mekong.js)
          const wet = !!it.crop?.wet;
          put(`soil|${it.soil}|${v}|${wet}`, () => mkSoil(it.soil, v, wet, o));
        }
        corners();
        if (it.slot && it.soil !== 'wild') slot();
      } else if (it.t === 'mark') put(`poor|${it.cls}|${v}`, () => mkPoor(it.cls, v, o));
      else if (it.t === 'weed') put('weed', () => mkWeed(o));
      else if (it.t === 'twig') put('twig', () => mkTwig(o));
      else if (it.t === 'spot') slot();
      else put('branches', mkBranches);
    } };
  });
}

function landFx(frame, depth, world, fx, a11y) {
  const [cx, cy] = project(fx.gx, fx.gy, world.h[fx.gy * GRID + fx.gx]);
  const k = a11y && a11y.reducedMotion ? 0.5 : Math.max(0, Math.min(1, fx.age / 700));
  const rank = tileRank(fx.gx, fx.gy), put = (key, make, x, y) => putMark(frame, depth, rank, key, make, x, y);
  if (fx.kind === 'water') {
    if (k > 0.5) put('splash', mkSplash, cx, cy);
    for (const [dx, o] of [[-14, 0], [-5, 5], [4, 2], [13, 7], [-9, 9], [8, 11]]) put('drop', mkDrop, cx + dx, Math.round(cy - 40 + k * 38 + o));
  } else if (fx.kind === 'harvest') {
    for (const [dx, o] of [[-16, 0], [-8, 8], [0, 3], [9, 10], [16, 2], [3, 14]]) put('spark', mkSpark, cx + dx, Math.round(cy - 14 - k * 30 - o));
  } else {
    const r = 6 + Math.round(k * 10);
    for (const [dx, dy] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) put('puff', mkPuff, cx + dx * r, cy - 4 + dy * Math.round(r / 2) - Math.round(k * 6));
  }
}

// render/gearwords.js
function thingWords(lang, l) {
  if (l.kind === 'tool') return t(lang, 'gear.thing.' + l.thing);
  if (l.kind === 'piece') return t(lang, 'gear.thing.piece', { part: t(lang, 'part.' + (l.piece?.kind ?? '')) });
  return `${l.qty} ${t(lang, (Object.hasOwn(DISH_PRICE, l.thing) ? 'dish.' : 'item.') + l.thing)}`;
}
const holderName = (lang, who) => t(lang, 'villager.' + who).split(',')[0];

const thingName = (lang, id) => (Object.hasOwn(DISHES, id) ? t(lang, 'dish.' + id).split('(')[0].trim() : t(lang, 'item.' + id));

// render/farm.js
const cropName = (lang, crop) => t(lang, 'crop.' + crop);

function ripeDayText(state, tile, cls, lang) {
  if (!['wild', 'cleared', 'worked', 'fallow', 'planted', 'ripe'].includes(cls) || (tile.region ?? state.player.region) !== state.player.region) return '';
  const o = calendarCropOutlook(state, tile.gx, tile.gy);
  if (!o) return '';
  const plant = (kind) => t(lang, `farm.rice.${kind}`, { day: o.day, from: o.from });
  return o.kind === 'resting' ? `${t(lang, 'farm.rice.resting')} ${plant(o.then)}` : plant(o.kind);
}

function tileNameOf(state, tile, cls, lang) {
  const region = tile.region ?? state.player.region;
  if (cls === 'planted' || cls === 'ripe') {
    const plot = plotAt(state, region, tile.gx, tile.gy);
    if (plot) return t(lang, 'tile.name.crop', { crop: cropName(lang, plot.crop), stage: t(lang, 'crop.stage.' + cropState(state, plot).stage) });
  }
  if (cls === 'tree') {
    const tree = treeAt(state, region, tile.gx, tile.gy);
    if (tree && treeState(state, tree).stage === 'sapling') return t(lang, 'tile.name.sapling');
  }
  const ground = cls === 'cleared' || cls === 'worked' || cls === 'fallow' ? groundOf(region, tile.gx, tile.gy) : 'soil'; // a raft bed and a lotus pot have their own names
  if (ground === 'raft') return t(lang, 'tile.name.raft');
  if (ground === 'pot') return t(lang, cls === 'cleared' ? 'tile.name.potEmpty' : 'tile.name.pot');
  if (cls === 'unworkable') {
    const ground = landClass(state.world.seed, region, tile.gx, tile.gy);
    if (t(lang, 'tile.name.' + ground) !== 'tile.name.' + ground) return t(lang, 'tile.name.' + ground);
  }
  return t(lang, 'tile.name.' + cls);
}

function farmLookText(state, tile, cls, lang) {
  const region = tile.region ?? state.player.region;
  if (cls === 'planted' || cls === 'ripe') {
    const plot = plotAt(state, region, tile.gx, tile.gy);
    if (!plot) return null;
    const cs = cropState(state, plot);
    const base = cs.ripe ? t(lang, 'farm.look.ripe', { crop: cropName(lang, plot.crop) }) : t(lang, 'farm.look.growing', { crop: cropName(lang, plot.crop), stage: t(lang, 'crop.stage.' + cs.stage), n: Math.max(1, cs.daysLeft) });
    const tidy = fenceTier(state); // the fences (LA10 to LA12): neighbours notice a tidy plot, and at the carved gate one stops by (cosmetic, nothing changes)
    return tidy ? `${base} ${t(lang, tidy >= 3 ? 'farm.look.tidy.gate' : 'farm.look.tidy')}` : base;
  }
  if (cls === 'cleared' || cls === 'worked') {
    const ground = groundOf(region, tile.gx, tile.gy);
    if (ground === 'raft' || ground === 'pot') return t(lang, 'tile.see.' + ground);
  }
  if (cls === 'tree') {
    const tree = treeAt(state, region, tile.gx, tile.gy);
    if (!tree) return null;
    return t(lang, 'farm.look.tree', { name: tileNameOf(state, tile, cls, lang), n: Math.max(1, treeState(state, tree).daysLeft) });
  }
  return null;
}

const takenText = (lang, taken) => Object.entries(taken ?? {}).filter(([, n]) => n > 0).map(([item, n]) => `${n} ${thingName(lang, item)}`).join(', ');

function farmFeedback(lang, id, res) {
  if (!res || !res.ok) { const k = `tile.why.${res ? res.reason : 'generic'}`; return t(lang, t(lang, k) === k ? 'tile.why.generic' : k); }
  const many = Number.isInteger(res.n) && res.n > 1;
  const what = takenText(lang, res.taken);
  let line;
  if (id === 'plant') line = t(lang, 'farm.did.plant', { crop: res.crop ? cropName(lang, res.crop) : t(lang, 'item.rice_seed') }) + (res.rich ? ' ' + t(lang, 'farm.did.rich') : '');
  else if (id === 'water' && many) line = t(lang, 'farm.did.water.n', { n: res.n });
  else if (id === 'harvest') line = t(lang, many ? 'farm.did.harvest.n' : 'farm.did.harvest', { what, n: res.n });
  else if (id === 'work' && res.pot) line = t(lang, 'farm.did.work.pot');
  else if ((id === 'clear' || id === 'work') && many) line = t(lang, `farm.did.${id}.n`, { n: res.n });
  else if (id === 'pickFruit' || id === 'prune' || id === 'coppice' || id === 'gatherBranches' || id === 'gatherBranch') line = t(lang, 'farm.did.' + (id === 'gatherBranches' ? 'gather' : id), { what: what || t(lang, 'item.wood') });
  else line = t(lang, 'farm.did.' + id);
  return res.full || res.reason === 'bagFull' ? `${line} ${t(lang, id === 'pickFruit' ? 'farm.leftFruit' : 'farm.leftRipe')}` : line;
}

// render/fish.js
function fishDrawFloat(put, cx, cy, bitten, age, a11y, o) {
  const still = !!(a11y && a11y.reducedMotion);
  const k = still ? 0.5 : (age % 1800) / 1800;
  const ripple = (r) => put(`ripple|${r}`, () => mkRipple(r, o), cx, cy);
  ripple(bitten ? 11 : 5 + Math.round(k * 9));
  if (bitten) ripple(17); else if (!still) ripple(3 + Math.round(((k + 0.5) % 1) * 9));
  put('float', () => mkFloat(o), cx, cy - 6 + (bitten ? 3 : 0) + (bitten || still ? 0 : Math.floor(age / 500) % 2));
}

function fishLive(frame, depth, world, fish, a11y) {
  const o = { hc: !!(a11y && a11y.highContrast), cb: !!(a11y && a11y.cbSafe) };
  const out = [];
  const putAt = (rank) => (key, make, x, y) => putMark(frame, depth, rank, key, make, x, y, o);
  const at = (gx, gy) => project(gx, gy, world.h[gy * GRID + gx]);
  for (const s of fish.spots) {
    const [cx, cy] = at(s.gx, s.gy);
    const rank = tileRank(s.gx, s.gy);
    out.push({ rank: rank + 0.25, flat: true, run: () => putAt(rank)('hook', () => mkHook(o), cx, cy) });
    if (s.net) {
      const [wx, wy] = at(s.water[0], s.water[1]);
      const wr = tileRank(s.water[0], s.water[1]);
      out.push({ rank: wr + 0.25, run: () => putAt(wr)('net', () => mkNetPost(o), wx - 14, wy + 3) });
    }
  }
  const fl = fish.float;
  if (fl) {
    const [wx, wy] = at(fl.wx, fl.wy);
    const wr = tileRank(fl.wx, fl.wy);
    out.push({ rank: wr + 0.5, run: () => fishDrawFloat(putAt(wr), wx, wy, fl.bitten, fl.age, a11y, o) });
  }
  return out;
}

function fishFeedback(lang, id, res) {
  if (!res || !res.ok) { const k = `tile.why.${res ? res.reason : 'generic'}`; return t(lang, t(lang, k) === k ? 'tile.why.generic' : k); }
  if (id === 'cast') return t(lang, 'fish.did.cast');
  const what = takenText(lang, res.taken);
  if (id === 'castNet') return t(lang, 'fish.did.net', { what });
  const line = t(lang, res.finer ? 'fish.did.catchFine' : 'fish.did.catch', { what });
  return res.bait ? `${line} ${t(lang, 'bait.used.' + res.bait)}` : line;
}

function waterFeedback(lang, id, res) {
  if (!res || !res.ok) { const k = `tile.why.${res ? res.reason : 'generic'}`; return t(lang, t(lang, k) === k ? 'tile.why.generic' : k); }
  if (id === 'pondFish') return t(lang, 'water.did.pond', { what: takenText(lang, res.taken) });
  if (id === 'hangFish') return t(lang, res.reason === 'partial' ? 'water.did.hang.some' : 'water.did.hang', { n: res.n });
  return t(lang, res.reason === 'partial' ? 'water.did.take.some' : 'water.did.take', { n: res.n, dried: res.dried });
}

// render/sketch-pencil.js
const pnNoise = (x, y) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) % 256; };

const PN_TABLE = (() => { const t = new Float32Array(65536); for (let i = 0; i < 65536; i++) t[i] = pnNoise(i & 255, i >> 8) / 255; return t; })(); // the lattice, hashed once

function pnSoft(x, y, cell, seed = 0) {
  const fx = x / cell, fy = y / cell, gx = Math.floor(fx), gy = Math.floor(fy), u = fx - gx, v = fy - gy, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  const x0 = (gx + seed * 101) & 255, x1 = (x0 + 1) & 255, y0 = (gy & 255) << 8, y1 = ((gy + 1) & 255) << 8;
  const a = PN_TABLE[y0 | x0] * (1 - s) + PN_TABLE[y0 | x1] * s, b = PN_TABLE[y1 | x0] * (1 - s) + PN_TABLE[y1 | x1] * s;
  return a * (1 - t) + b * t;
}

function pnBlur(src, w, h, r) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    let sum = 0, n = 0;
    for (let x = 0; x < r && x < w; x++) { sum += src[y * w + x]; n++; }
    for (let x = 0; x < w; x++) {
      if (x + r < w) { sum += src[y * w + x + r]; n++; }
      if (x - r - 1 >= 0) { sum -= src[y * w + x - r - 1]; n--; }
      tmp[y * w + x] = sum / n;
    }
  }
  const sum = new Float64Array(w); // down the columns, a whole row at a time
  let n = 0;
  for (let y = 0; y < r && y < h; y++, n++) for (let x = 0; x < w; x++) sum[x] += tmp[y * w + x];
  for (let y = 0; y < h; y++) {
    if (y + r < h) { n++; for (let x = 0, i = (y + r) * w; x < w; x++, i++) sum[x] += tmp[i]; }
    if (y - r - 1 >= 0) { n--; for (let x = 0, i = (y - r - 1) * w; x < w; x++, i++) sum[x] -= tmp[i]; }
    for (let x = 0, i = y * w; x < w; x++, i++) out[i] = sum[x] / n;
  }
  return out;
}

function pnSegment(g, w, h, x0, y0, x1, y1, r0, r1, a, hidden) {
  const pad = Math.max(r0, r1) + 1, dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1;
  for (let y = Math.max(0, Math.floor(Math.min(y0, y1) - pad)), ey = Math.min(h - 1, Math.ceil(Math.max(y0, y1) + pad)); y <= ey; y++) {
    for (let x = Math.max(0, Math.floor(Math.min(x0, x1) - pad)), ex = Math.min(w - 1, Math.ceil(Math.max(x0, x1) + pad)); x <= ex; x++) {
      const t = Math.max(0, Math.min(1, ((x + 0.5 - x0) * dx + (y + 0.5 - y0) * dy) / len2));
      const ux = x + 0.5 - x0 - t * dx, uy = y + 0.5 - y0 - t * dy, r = r0 + (r1 - r0) * t;
      const cov = Math.min(1, r + 0.5 - Math.sqrt(ux * ux + uy * uy)) * a, i = y * w + x;
      if (cov > g[i] && !(hidden && hidden(i))) g[i] = cov;
    }
  }
}

function pnStroke({ g, w, h }, pts, { width = 1.4, a = 0.8, wobble = 1.1, seed = 0, hidden = null, taper = true } = {}) {
  const path = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], len = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)), n = Math.max(1, Math.ceil(len / 7));
    for (let k = i ? 1 : 0; k <= n; k++) path.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
  }
  const at = path.map(([x, y], i) => {
    const edge = taper ? Math.min(1, (Math.min(i, path.length - 1 - i) + 0.6) / 2.2) : 1;
    const press = 0.6 + 0.8 * pnSoft(x + seed * 7, y, 19, 3);
    return [x + (pnSoft(x, y, 13, seed + 5) - 0.5) * 2 * wobble, y + (pnSoft(x, y, 13, seed + 9) - 0.5) * 2 * wobble, (width / 2) * press * (0.45 + 0.55 * edge)];
  });
  for (let i = 0; i + 1 < at.length; i++) pnSegment(g, w, h, at[i][0], at[i][1], at[i + 1][0], at[i + 1][1], at[i][2], at[i + 1][2], a, hidden);
}

function pnHatch({ g, w, h }, tone, { gap = 6, slope = 1, width = 1, seed = 0, across = false } = {}) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, k = tone(i);
    if (k <= 0) continue;
    const u = (across ? y + slope * x : x + slope * y) + (pnSoft(x, y, 17, seed + 11) - 0.5) * 3.4 + 4096, n = Math.floor(u / gap);
    const d = Math.abs(u - n * gap - gap / 2), broken = across ? pnSoft(x, y + n * 37, 11, seed + 13) : pnSoft(x + n * 37, y, 11, seed + 13);
    const cov = Math.min(1, width / 2 + 0.5 - d) * k * (broken < 0.22 ? broken * 2 : 0.55 + 0.45 * broken);
    if (cov > g[i]) g[i] = cov;
  }
}

function pnPaper(x, y) {
  return (pnNoise(x, y) - 128) / 40 + (pnSoft(x, y, 3, 21) - 0.5) * 6 + (pnSoft(x, y, 90, 23) - 0.5) * 8;
}

// render/sketch-lead.js
const LD_MARGIN = 14;
const LD_PAPER = [243, 241, 235], LD_GRAPHITE = [52, 52, 55];
const LD_HC_PAPER = [250, 250, 248], LD_HC_GRAPHITE = [14, 14, 16];

const LD_SKY = {
  mekong: ['clear', 'heat', 'heaps', 'heavy'],
  halong: ['streaks', 'haze', 'mist', 'mist'],
  sapa: ['heaps', 'clear', 'streaks', 'mist'],
  hue: ['clear', 'heat', 'rain', 'heaps'],
};

const ldStep = (v, lo, hi) => Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
const ldLuma = (d, i) => (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;

const ldAt = (f, w, h, x, y) => f[(y < 0 ? 0 : y >= h ? h - 1 : y) * w + (x < 0 ? 0 : x >= w ? w - 1 : x)];
const ldShaft = (x, y) => {
  const m = (((y - x * 0.32 + (pnSoft(x, y, 37, 57) - 0.5) * 16 + 960) % 104) + 104) % 104;
  return ldStep(m, 0, 12) * (1 - ldStep(m, 34, 46));
};

function ldFar(shapes, w, h) {
  const surf = new RaSurface(w, h, 1, 0, 0);
  for (const s of shapes) if (s.fill) {
    const l = (s.fill[0] * 77 + s.fill[1] * 150 + s.fill[2] * 29) >> 8;
    surf.poly(s.pts, [l, l, l], s.alpha);
  }
  const cover = new Float32Array(w * h), light = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { const a = surf.px[i * 4 + 3]; cover[i] = Math.min(1, a); light[i] = a > 0 ? surf.px[i * 4] / a : 0; }
  return { cover, light };
}

function ldOpenColumn(scene, far, want, y, r) {
  const { things, land, width: w, height: h } = scene;
  const blocked = (x, from) => {
    let n = 0;
    for (let dy = -r; dy <= r; dy += 4) for (let dx = -r - 6; dx <= r + 6; dx += 4) {
      const px = Math.round(x + dx), py = Math.round(y + dy);
      if (px < 0 || py < 0 || px >= w || py >= h) continue;
      const i = py * w + px;
      if (things[i] > 0.3 || land[i] > 0.3) n += 3;
      else if (from && far.cover[i] > 0.3) n++;
    }
    return n;
  };
  let best = want, score = Infinity;
  for (let k = 0; k <= 30; k++) {
    const x = w * 0.08 + (w * 0.84 * k) / 30, s = blocked(x, true) * 1000 + Math.abs(x - want);
    if (s < score) { score = s; best = x; }
  }
  return best;
}

const ldTurn = (deg) => raTurn(Math.round((deg * 64) / 360) % 64);
const ldRing = (cx, cy, r, from = 0, to = 360) => { const pts = []; for (let a = from; a <= to; a += 10) { const [c, s] = ldTurn(a); pts.push([cx + c * r, cy + s * r]); } return pts; };

function ldCloud(sky, x, y, s, heavy) {
  const bumps = [[-30, 0, 11], [-13, -7, 15], [9, -9, 17], [29, -1, 12]].map(([dx, dy, r]) => [x + dx * s, y + dy * s, r * s]), base = y + 5 * s;
  for (const [cx, cy, r] of bumps) for (let py = Math.max(0, Math.floor(cy - r)); py < Math.min(sky.h, base); py++) for (let px = Math.max(0, Math.floor(cx - r)); px < Math.min(sky.w, cx + r); px++) {
    if ((px - cx) * (px - cx) + (py - cy) * (py - cy) < r * r) sky.bare[py * sky.w + px] = heavy && py > y - 3 * s ? 0.3 : 1;
  }
  for (let b = 0; b < bumps.length; b++) {
    let run = [];
    const flush = () => { if (run.length > 1) pnStroke(sky, run, { width: 1.3, a: 0.7, wobble: 0.6, seed: 61 + b, taper: false }); run = []; };
    for (const q of ldRing(bumps[b][0], bumps[b][1], bumps[b][2], 140, 400)) {
      if (q[1] < base && !bumps.some(([cx, cy, r], o) => o !== b && (q[0] - cx) ** 2 + (q[1] - cy) ** 2 < r * r)) run.push(q); else flush();
    }
    flush();
  }
  pnStroke(sky, [[x - 40 * s, y + 5 * s], [x + 40 * s, y + 5 * s]], { width: 1, a: heavy ? 0.6 : 0.35, seed: 63 });
  if (heavy) for (let k = -30; k <= 30; k += 6) pnStroke(sky, [[x + k * s, y - 2 * s], [x + (k - 5) * s, y + 4 * s]], { width: 1, a: 0.45, seed: 65 + k });
}

function ldSky(scene, far, desc) {
  const { width: w, height: h, win } = scene, { time, region, season } = desc, hc = desc.highContrast;
  const hy = win.horizon, sky = { g: new Float32Array(w * h), bare: new Float32Array(w * h), w, h, tone: (/** @type {number} */ _y) => 0 };
  const kind = LD_SKY[region][season], night = time === 'night';
  const want = w * (time === 'sunrise' ? 0.2 : time === 'sunset' ? 0.8 : 0.68);
  const r = night ? 18 : time === 'day' ? 14 : 24;
  const sy = night ? Math.max(r + 14, hy - 76) : time === 'day' ? Math.max(r + 22, hy - 86) : hy - 30;
  const sx = ldOpenColumn(scene, far, want, sy, r);
  const line = (pts, width, a, seed = 1) => pnStroke(sky, pts, { width, a, seed });

  if (night) {
    sky.tone = (y) => (hc ? 0.56 : 1 - 0.14 * ldStep(y, 0, hy));
    const [mc, ms] = ldTurn(30);
    for (let y = Math.floor(sy - r - 7); y <= sy + r + 7; y++) for (let x = Math.floor(sx - r - 7); x <= sx + r + 7; x++) {
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const a = Math.sqrt((x - sx) * (x - sx) + (y - sy) * (y - sy)), ox = x - (sx - r * 0.55 * mc), oy = y - (sy - r * 0.55 * ms);
      if (a < r && Math.sqrt(ox * ox + oy * oy) > r * 0.86) sky.bare[y * w + x] = 1;
      else if (a < r + 7) sky.bare[y * w + x] = 0.45 * (1 - ldStep(a, r, r + 7)); // the soft light about it
    }
    const dx = sx - r * 0.55 * mc, dy = sy - r * 0.55 * ms; // the middle of the shadow that leaves the crescent
    line(ldRing(sx, sy, r, -100, 160).filter(([x, y]) => (x - dx) ** 2 + (y - dy) ** 2 >= (r * 0.86) ** 2), 1.6, 0.9, 7);
    line(ldRing(dx, dy, r * 0.86, -100, 160).filter(([x, y]) => (x - sx) ** 2 + (y - sy) ** 2 <= r * r), 1.2, 0.8, 9);
    for (let i = 0; i < 26; i++) {
      const x = (pnNoise(i, 71) * w) >> 8, y = 8 + ((pnNoise(i, 73) * Math.max(20, hy - 30)) >> 8), size = i % 5 === 0 ? 2.4 : 1.5;
      for (let py = y - 3; py <= y + 3; py++) for (let px = x - 3; px <= x + 3; px++) if (px >= 0 && py >= 0 && px < w && py < h && (Math.abs(px - x) + Math.abs(py - y) <= size || (size > 2 && (px === x || py === y)))) sky.bare[py * w + px] = 1;
    }
  } else if (time === 'day') {
    sky.tone = () => 0;
    line(ldRing(sx, sy, r), 1.6, 0.85, 3);
    for (let a = 0; a < 360; a += 30) { const [c, s] = ldTurn(a + 15); line([[sx + c * (r + 5), sy + s * (r + 5)], [sx + c * (r + (kind === 'heat' ? 22 : 11)), sy + s * (r + (kind === 'heat' ? 22 : 11))]], 1.1, 0.65, a); }
  } else {
    const dusk = time === 'sunset';
    sky.tone = (y) => (hc ? 0 : dusk ? 0.66 - 0.5 * ldStep(y, 0, hy) : 0.04 + 0.2 * ldStep(y, hy - 90, hy));
    for (let y = Math.floor(sy - r - 2); y <= sy + r + 2; y++) for (let x = Math.floor(sx - r - 2); x <= sx + r + 2; x++) if (x >= 0 && y >= 0 && x < w && y < h && (x - sx) ** 2 + (y - sy) ** 2 < (r + 1) ** 2) sky.bare[y * w + x] = 1;
    line(ldRing(sx, sy, r), 1.9, 0.9, 3);
    if (dusk) {
      for (let k = 1; k <= 3; k++) line(ldRing(sx, sy, r * (1 - k * 0.22), 30, 150), 0.9, 0.35, 8 + k);
      for (const [dy, a, b, strength] of [[-4, -74, 30, 0.75], [9, -20, 82, 0.7], [-34, 18, 108, 0.45], [-52, -130, -52, 0.4]]) {
        for (let x = Math.max(0, Math.floor(sx + a)); x < Math.min(w, sx + b); x++) for (let y = Math.floor(sy + dy - 3); y <= sy + dy + 2; y++) if (y >= 0 && y < h) sky.bare[y * w + x] = 0.9;
        line([[sx + a, sy + dy + 3], [sx + b, sy + dy + 3]], 1.6, strength, dy + 70);
        line([[sx + a + 14, sy + dy - 3], [sx + b - 20, sy + dy - 3]], 0.9, strength * 0.6, dy + 71);
      }
    } else for (let a = 180; a <= 360; a += 15) { const [c, s] = ldTurn(a), long = a % 30 === 0 ? 78 : 46; line([[sx + c * (r + 6), sy + s * (r + 6)], [sx + c * (r + long), sy + s * (r + long)]], 1.3, 0.6, a); }
  }

  const clouds = (heavy, s) => { for (const [u, up, k] of [[0.3, 66, 1], [0.86, 88, 0.75], [0.56, 100, 0.6]]) ldCloud(sky, w * u, Math.max(26, hy - up), s * k, heavy); };
  const moonlit = night ? sky.bare.slice() : null;
  if (kind === 'heaps') clouds(false, 1.15);
  else if (kind === 'heavy') clouds(true, 1.45);
  else if (kind === 'rain') clouds(true, 1.6);
  else if (kind === 'streaks') for (const [u, up, len] of [[0.12, 92, 90], [0.5, 74, 120], [0.72, 104, 70], [0.34, 58, 60]]) { const y = Math.max(10, hy - up); line([[w * u, y + 4], [w * u + len * 0.5, y], [w * u + len, y - 2]], 1.2, 0.5, up); line([[w * u + 16, y + 9], [w * u + len - 6, y + 5]], 0.9, 0.35, up + 1); }
  else if (kind === 'haze') for (let k = 0; k < 7; k++) { const y = hy - 8 - k * 7; for (let i = 0; i < 4; i++) { const x = (pnNoise(k, i + 90) * w) >> 8; line([[x, y], [x + 60 + (pnNoise(k, i + 95) >> 2), y]], 2.4, 0.3 - k * 0.028, k * 5 + i); } }
  else if (kind === 'heat' && !night) for (let i = 0; i < 9; i++) { const x = (pnNoise(i, 101) * w) >> 8, y = hy - 6 - (pnNoise(i, 103) >> 4); line([0, 1, 2, 3, 4].map((k) => [x + k * 7, y + (k % 2 ? -3 : 0)]), 0.9, 0.45, i); }
  if (kind === 'haze' && !hc) { const clear = sky.tone; sky.tone = (y) => Math.min(1, clear(y) + 0.3 * ldStep(y, hy - 100, hy - 30)); }
  if (moonlit) for (let i = 0; i < w * h; i++) sky.bare[i] = moonlit[i] + (sky.bare[i] - moonlit[i]) * 0.4;
  return sky;
}

function ldKinds(world) {
  const kinds = [''];
  for (const [gx, gy] of tileOrder(GRID)) kinds.push(world.kind[gy * GRID + gx]);
  return kinds;
}

const ldAdd = (g, i, v) => { if (v > 0) g[i] = 1 - (1 - g[i]) * (1 - Math.min(1, v)); };

function toSketch(scene, lines, desc) {
  const { width: w, height: h, things, land, flat, data: lit } = scene, n = w * h, hc = !!desc.highContrast;
  const { time, region, season } = desc, night = time === 'night', kind = LD_SKY[region][season];
  const far = ldFar(scene.far, w, h), sky = ldSky(scene, far, desc), kinds = ldKinds(scene.world);
  const lum = new Float32Array(n);
  for (let i = 0; i < n; i++) lum[i] = ldLuma(flat, i * 4);

  const seen = [];
  for (let i = 0; i < n; i += 5) if (things[i] > 0.9) seen.push(lum[i]);
  seen.sort((a, b) => a - b);
  const lo = seen[(seen.length * 0.05) | 0] ?? 60, hi = Math.max(lo + 60, seen[(seen.length * 0.92) | 0] ?? 200);
  const wide = pnBlur(lum, w, h, 7), soft = pnBlur(lum, w, h, 1);

  const glowAt = new Float32Array(n);
  if (night) for (let i = 0; i < n; i++) if (things[i] > 0.3 || land[i] > 0.5) glowAt[i] = ldStep(ldLuma(lit, i * 4) / (lum[i] + 12), 0.86, 1.02);
  const glow = night ? pnBlur(pnBlur(glowAt, w, h, 3), w, h, 2) : glowAt;

  const dawn = time === 'sunrise';
  const [fx, fy, reach] = dawn ? [96, 31, 44] : time === 'sunset' ? [-34, 11, 16] : [2, 7, 8];
  const shadow = new Float32Array(n);
  if (!night) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (land[i] < 0.5 || things[i] > 0.5) continue;
    for (let k = 1; k <= reach; k++) {
      const px = x - Math.round((fx * k) / reach), py = y - Math.round((fy * k) / reach);
      if (px >= 0 && py >= 0 && px < w && things[py * w + px] > 0.6) { shadow[i] = 1; break; }
    }
  }
  const shade = pnBlur(shadow, w, h, 3), halo = pnBlur(things, w, h, 5);

  const tone = new Float32Array(n), mine = new Float32Array(n), water = new Float32Array(n), grass = new Float32Array(n), dark = new Float32Array(n);
  const dim = hc ? 0.5 : 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, t = things[i], g = land[i] * (1 - t), back = (1 - land[i]) * (1 - t);
    if (t > 0) {
      const d = ldStep(hi - (soft[i] + (soft[i] - wide[i]) * 0.55), 0, hi - lo);
      let v = d * 0.58 + d * d * 0.42;
      if (night) v = (v * 0.8 + 0.4) * (1 - 0.22 * glow[i]);
      else if (time === 'sunset') v = v * 0.95 + 0.07;
      if (dawn) { // side light from the low sun: the near side of a thing is left light, the far side goes into shade
        const lee = 1 - ldAt(things, w, h, x + 17, y + 4), lit = 1 - ldAt(things, w, h, x - 13, y - 3);
        v = v * (1 - 0.6 * lit) + (hc ? 0.14 : 0.3) * lee;
      }
      mine[i] = t * v;
    }
    if (g > 0) {
      const tile = kinds[scene.rankAt(i)] ?? '';
      let v = ldStep(178 - wide[i], 0, 130) * 0.14;
      if (tile === 'water') water[i] = g * (night ? 0.55 : 0.34) * (1 - glow[i]);
      else if (tile === 'grass') { grass[i] = g * (night ? 0.2 : 0.3); v += 0.06; }
      else if (tile === 'pier') v += 0.05;
      if (night) v = (v + (hc ? 0.14 : 0.56)) * (1 - 0.72 * glow[i]);
      else if (time === 'sunset') v += 0.1;
      else if (dawn) { const open = 1 - ldShaft(x, y); v = (v + (hc ? 0.16 : 0.3)) * (0.08 + 0.92 * open); water[i] *= open; grass[i] *= 0.3 + 0.7 * open; } // dim ground, cut by shafts of low light
      else v *= 0.5; // high sun: the ground is nearly bare paper
      tone[i] += g * v * dim * (1 - 0.45 * halo[i]);
      dark[i] = g * shade[i] * (time === 'day' ? 0.6 : dawn ? 0.95 : 0.82);
    }
    if (back > 0) {
      const a = far.cover[i];
      if (a > 0) tone[i] += back * a * (ldStep(232 - far.light[i], 0, 150) * 0.3 + (night ? 0.3 : time === 'sunset' ? 0.1 : 0.02)) * dim;
      if (y >= scene.win.horizon && night) water[i] += back * (1 - a) * 0.5 * dim;
      if (y < scene.win.horizon) tone[i] += back * (1 - a) * sky.tone(y) * (1 - sky.bare[i]) * (1 - 0.7 * ldStep(halo[i], 0.02, 0.3));
    }
  }

  const g = new Float32Array(n), pad = { g, w, h };
  const all = new Float32Array(n);
  for (let i = 0; i < n; i++) all[i] = tone[i] + mine[i];
  if (!hc) for (let i = 0; i < n; i++) g[i] = Math.min(0.72, all[i] * (0.36 + 0.34 * ldStep(all[i], 0.5, 0.95)) + dark[i] * 0.1);
  const k = hc ? 0.8 : 1;
  pnHatch(pad, (i) => ldStep(all[i], hc ? 0.24 : 0.09, 0.42) * 0.62 * k, { gap: hc ? 6 : 4, slope: 1, width: 1.15, seed: 4 });
  pnHatch(pad, (i) => ldStep(all[i], 0.4, 0.66) * 0.58 * k, { gap: 5, slope: -0.85, width: 1.1, seed: 5 });
  pnHatch(pad, (i) => ldStep(all[i], 0.62, 0.86) * 0.55 * k, { gap: 4, slope: 0.12, width: 1.1, seed: 6, across: true });
  pnHatch(pad, (i) => water[i] * 1.25 * dim, { gap: 6, slope: 0, width: 1.1, seed: 7, across: true });
  pnHatch(pad, (i) => grass[i] * dim, { gap: 7, slope: 0.25, width: 0.9, seed: 8 });
  pnHatch(pad, (i) => dark[i] * dim, dawn ? { gap: 4, slope: -0.32, width: 1.5, seed: 10, across: true } : { gap: 4, slope: 1.5, width: 1.2, seed: 10 });

  const edge = new Float32Array(n);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    edge[i] = ldStep(Math.max(Math.abs(things[i + 1] - things[i - 1]), Math.abs(things[i + w] - things[i - w])), 0.25, 0.8);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, back = (1 - land[i]) * (1 - things[i]);
    if (back > 0 && y < scene.win.horizon) ldAdd(g, i, sky.g[i] * back * (1 - far.cover[i]));
    ldAdd(g, i, lines[i] * (back > 0.5 ? (night ? 0.95 : 0.6) : hc ? 1.5 : 1.08));
    if (edge[i] > 0) ldAdd(g, i, edge[i] * (0.5 + 0.45 * pnSoft(x, y, 23, 45)) * (hc ? 1.3 : 0.85));
    if (glow[i] > 0.45 && things[i] < 0.5) g[i] *= 1 - 0.3 * ldStep(glow[i], 0.45, 0.95) * (1 - ldStep(lines[i], 0.3, 0.8));
  }

  if (kind === 'mist') ldMist(pad, things, hc);
  if (kind === 'rain') for (let y = -20; y < h; y += 17) for (let x = 0; x < w + 30; x += 15) {
    const px = x + (pnNoise(x, y) >> 4), py = y + (pnNoise(y + 64, x) >> 3), len = 13 + (pnNoise(x + 7, y + 40) >> 5);
    if (pnNoise(px, py) < 180) pnStroke(pad, [[px, py], [px - len * 0.42, py + len]], { width: 1, a: night ? 0.95 : hc ? 0.5 : 0.56, wobble: 0.3, seed: x });
  }
  return ldSheet(g, w, h, hc);
}

function ldMist(pad, things, hc) {
  const { g, w, h } = pad;
  for (const [cy, half, lift] of [[h * 0.34, h * 0.13, 0.9], [h * 0.66, h * 0.1, 0.72]]) {
    for (let y = Math.max(0, Math.floor(cy - half - 14)); y < Math.min(h, cy + half + 14); y++) for (let x = 0; x < w; x++) {
      const at = cy + (pnSoft(x, 0, 90, 47) - 0.5) * 28, fade = 1 - ldStep(Math.abs(y - at), half * 0.35, half);
      const i = y * w + x;
      g[i] *= 1 - fade * lift * (1 - 0.68 * things[i]) * (hc ? 0.6 : 1);
    }
    for (let i = 0; i < 5; i++) {
      const x = ((pnNoise(i, cy | 0) * (w + 60)) >> 8) - 40, y = cy + ((pnNoise(i + 20, cy | 0) * half) >> 8) - half / 2;
      pnStroke(pad, [[x, y], [x + 45, y - 2], [x + 80 + (pnNoise(i, 111) >> 2), y]], { width: 1, a: 0.32, seed: i });
    }
  }
}

function ldSheet(g, w, h, hc) {
  const paper = hc ? LD_HC_PAPER : LD_PAPER, lead = hc ? LD_HC_GRAPHITE : LD_GRAPHITE;
  const out = { width: w + 2 * LD_MARGIN, height: h + 2 * LD_MARGIN, data: new Uint8ClampedArray((w + 2 * LD_MARGIN) * (h + 2 * LD_MARGIN) * 4) };
  for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) {
    const o = (y * out.width + x) * 4, tooth = pnPaper(x, y) * (hc ? 0.3 : 1);
    const sx = x - LD_MARGIN, sy = y - LD_MARGIN;
    let a = 0;
    if (sx >= 0 && sy >= 0 && sx < w && sy < h && g[sy * w + sx] > 0) {
      const edge = Math.min(sx, sy, w - 1 - sx, h - 1 - sy) - (pnSoft(x + y, 0, 4, 51) * 11 + pnSoft(x, y, 29, 53) * 7 - 5);
      const fade = ldStep(edge, -5, 9), grain = 0.9 + (pnSoft(x, y, 2, 63) - 0.5) * 0.7;
      a = Math.min(0.94, g[sy * w + sx] * fade * grain * (hc ? 1.15 : 1));
    }
    for (let k = 0; k < 3; k++) out.data[o + k] = Math.max(0, Math.min(255, Math.round(paper[k] + tooth + (lead[k] - paper[k]) * a)));
    out.data[o + 3] = 255;
  }
  return out;
}

// render/sketch-distance.js
const dsShape = (pts, fill, line = 1.3, shade = 0, closed = true) => ({ pts, fill, line, closed, shade });
const dsStroke = (pts, line = 1) => dsShape(pts, null, line, 0, false);
const dsOval = (cx, cy, rx, ry, step = 4) => Array.from({ length: 64 / step }, (_, i) => { const [c, s] = raTurn(i * step); return [cx + c * rx, cy + s * ry]; });

function dsCrest(w, base, amp, cell, seed, floor, peaks = []) {
  const pts = [];
  for (let x = -12; x <= w + 12; x += 6) {
    let y = base - (pnSoft(x, 0, cell, seed) - 0.5) * 2 * amp;
    for (const [at, high, half] of peaks) { const d = (x - at) / half; y -= high / ((1 + d * d) * (1 + d * d)); }
    pts.push([x, y]);
  }
  return [...pts, [w + 12, floor], [-12, floor]];
}

function dsPalm(x, base, high, lean, trunk, leaf) {
  const tx = x + lean, ty = base - high, w = Math.max(2, high / 30);
  const out = [dsShape([[x - w * 1.5, base], [x + lean * 0.3 - w, base - high * 0.55], [tx - w * 0.7, ty], [tx + w * 0.7, ty], [x + lean * 0.3 + w, base - high * 0.55], [x + w * 1.5, base]], trunk, 1.2, 0.3)];
  for (const [dx, dy] of [[-0.95, 0.2], [-0.75, -0.35], [-0.15, -0.55], [0.5, -0.45], [0.95, -0.02], [0.7, 0.42]]) {
    const L = high * 0.46, ex = tx + dx * L, ey = ty + dy * L + L * 0.2, mx = tx + dx * L * 0.55, my = ty + dy * L * 0.75 - L * 0.08, t = L * 0.1;
    const under = [];
    for (let k = 4; k >= 1; k--) { const u = k / 5, px = tx + (ex - tx) * u, py = (1 - u) * (1 - u) * ty + 2 * u * (1 - u) * (my + t * 1.6) + u * u * ey; under.push([px, py + t * 0.7], [px - dx * 3, py - t * 0.15]); }
    out.push(dsShape([[tx, ty], [mx, my - t * 0.4], [ex, ey], ...under], leaf, 1, 0));
  }
  return out;
}

function dsBoat(x, y, s, hull, roof) {
  return [
    dsShape([[x - 9 * s, y - 2 * s], [x - 6 * s, y], [x + 6 * s, y], [x + 10 * s, y - 3 * s], [x + 5 * s, y + 3 * s], [x - 5 * s, y + 3 * s]], hull, 1.2, 0.4),
    dsShape([[x - 5 * s, y], [x - 4 * s, y - 3 * s], [x - 1.5 * s, y - 4.5 * s], [x + 1.5 * s, y - 3 * s], [x + 2 * s, y]], roof, 1.1, 0.2),
    dsStroke([[x - 8 * s, y + 5.5 * s], [x + 7 * s, y + 5.5 * s]], 0.9),
  ];
}

function dsSail(x, y, s, hull, sail) {
  const out = [dsShape([[x - 9 * s, y - 2 * s], [x + 10 * s, y - 3 * s], [x + 6 * s, y + 2 * s], [x - 6 * s, y + 2 * s]], hull, 1.2, 0.5)];
  for (const [dx, h] of [[-3, 17], [4, 12]]) {
    const bx = x + dx * s;
    out.push(dsShape([[bx, y - h * s], [bx + 4 * s, y - h * 0.72 * s], [bx + 5 * s, y - 4 * s], [bx - 2 * s, y - 3.5 * s], [bx - 1.5 * s, y - h * 0.6 * s]], sail, 1.1, 0.15));
    for (const k of [0.35, 0.6]) out.push(dsStroke([[bx - 1.6 * s, y - h * k * s], [bx + 4.6 * s, y - (h * k + 1) * s]], 0.8));
  }
  return [...out, dsStroke([[x - 11 * s, y + 4.5 * s], [x + 9 * s, y + 4.5 * s]], 0.9)];
}

function dsKarst(x, base, high, half, seed, fill, crease, line) {
  const j = (k) => (pnNoise(seed, k) - 128) / 128;
  const side = (dir) => [0, 0.28, 0.55, 0.8].map((u, k) => [x + dir * half * (1 - u * u * 0.45) + j(k + (dir > 0 ? 9 : 0)) * half * 0.16, base - high * u]);
  const head = [[x - half * 0.45, base - high * 0.94], [x - half * 0.12 + j(20) * 3, base - high], [x + half * 0.2, base - high * 0.9 + j(21) * 4], [x + half * 0.45, base - high * 0.93]];
  const out = [dsShape([...side(-1), ...head, ...side(1).reverse()], fill, line, 0)];
  out.push(dsShape([[x + half * 0.2, base - high * 0.9], [x + half * 0.45, base - high * 0.93], ...side(1).reverse(), [x + half * 0.3, base], [x + half * 0.12 + j(30) * 4, base - high * 0.45]], crease, 0, 0.55));
  for (const [dx, u0, u1] of [[-0.45, 0.8, 0.35], [-0.1, 0.55, 0.12], [0.55, 0.62, 0.2]]) out.push(dsStroke([[x + dx * half, base - high * u0], [x + dx * half + j(dx * 10 + 50) * 4, base - high * (u0 + u1) * 0.5], [x + dx * half - 1, base - high * u1]], line * 0.6));
  return out;
}

function dsRipples(w, from, seed, line = 0.8) {
  const out = [];
  for (let k = 0, y = from + 9; k < 8; k++, y += 13 + k * 5) for (let i = 0; i < 3; i++) {
    const x = (pnNoise(seed + k, i) * (w + 40)) / 255 - 20 + i * 11, len = 12 + (pnNoise(seed + 40 + k, i) >> 3) + k * 2;
    out.push(dsStroke([[x, y + i * 3], [x + len, y + i * 3]], line));
  }
  return out;
}

const DS_REGION = {
  mekong(w, hy) {
    const bank = dsCrest(w, hy - 10, 5, 23, 61, hy, [[w * 0.1, 7, 34], [w * 0.62, 5, 50], [w * 0.95, 9, 30]]);
    const palms = [[0.05, 62, 9, 1], [0.13, 84, -12, 0], [0.245, 50, 8, 1], [0.79, 52, -9, 1], [0.875, 90, 13, 0], [0.965, 66, -7, 1]];
    const out = [dsShape(bank, [176, 194, 156], 1.2, 0.2)];
    for (const [u, high, lean, far] of palms) out.push(...dsPalm(w * u, hy + (far ? 0 : 6), high, lean, far ? [156, 166, 134] : [146, 138, 108], far ? [146, 170, 126] : [116, 150, 100]));
    for (let i = 0; i < 14; i++) { const x = w * [0.01, 0.17, 0.2, 0.3, 0.71, 0.75, 0.9][i % 7] + (i >> 2) * 5, y = hy + 3; out.push(dsStroke([[x, y], [x + ((i % 5) - 2) * 4, y - 9 - (i % 3) * 3]], 1)); }
    out.push(dsStroke([[-8, hy + 2], [w + 8, hy + 2]], 1.1));
    return { sky: [[244, 238, 218], [236, 228, 204]], below: [206, 218, 210], sun: [w * 0.69, hy - 66, 19], shapes: [...out, ...dsBoat(w * 0.2, hy + 34, 2.4, [150, 110, 80], [200, 172, 120]), ...dsBoat(w * 0.84, hy + 54, 2.2, [150, 110, 80], [200, 172, 120]), ...dsRipples(w, hy, 7)] };
  },
  halong(w, hy) {
    const far = [176, 194, 190], farShade = [156, 176, 176], mid = [136, 158, 152], midShade = [100, 124, 124];
    const out = [];
    for (const [u, high, half, seed] of [[0.04, 70, 24, 3], [0.14, 46, 20, 4], [0.5, 40, 26, 5], [0.62, 62, 18, 6], [0.93, 54, 26, 7]]) out.push(...dsKarst(w * u, hy, high, half, seed, far, farShade, 1));
    out.push(dsStroke([[-8, hy + 1], [w + 8, hy + 1]], 0.9));
    out.push(...dsKarst(w * 0.77, hy + 26, 110, 27, 11, mid, midShade, 1.5), ...dsKarst(w * 0.86, hy + 28, 70, 24, 12, mid, midShade, 1.5), ...dsKarst(w * 0.02, hy + 20, 88, 26, 13, mid, midShade, 1.5));
    for (const u of [0.02, 0.77, 0.86]) out.push(dsStroke([[w * u - 34, hy + 31], [w * u + 30, hy + 31]], 1), dsStroke([[w * u - 22, hy + 37], [w * u + 12, hy + 37]], 0.8));
    return { sky: [[220, 230, 226], [236, 240, 234]], below: [190, 208, 196], sun: [w * 0.33, hy - 70, 15], shapes: [...out, ...dsSail(w * 0.64, hy + 34, 2.1, [126, 96, 74], [190, 116, 84]), ...dsRipples(w, hy + 30, 17)] };
  },
  sapa(w, hy) {
    const out = [dsShape(dsCrest(w, hy - 34, 8, 44, 31, hy + 8, [[w * 0.2, 46, 46], [w * 0.36, 24, 34], [w * 0.82, 52, 50]]), [178, 192, 214], 1, 0.1)];
    const mid = dsCrest(w, hy - 6, 9, 52, 37, hy + 26, [[w * 0.04, 34, 50], [w * 0.55, 18, 44], [w * 0.97, 30, 56]]);
    out.push(dsShape(mid, [146, 176, 170], 1.3, 0));
    for (let k = 1; k <= 3; k++) for (const [a, b] of [[0.0, 0.3], [0.44, 0.68], [0.76, 1.0]]) {
      const pts = [];
      for (let x = w * a; x <= w * b; x += 9) pts.push([x, mid[Math.floor((x + 12) / 6)][1] * (1 - k * 0.2) + (hy + 6) * k * 0.2 + k * 4]);
      out.push(dsStroke(pts, 0.7));
    }
    const near = dsCrest(w, hy + 20, 7, 60, 41, hy + 60, [[0, 30, 70], [w, 34, 70]]);
    out.push(dsShape(near, [122, 154, 140], 1.3, 0.3));
    for (const [u, s] of [[0.03, 26], [0.075, 18], [0.12, 22], [0.9, 20], [0.95, 28]]) {
      const x = w * u, y = near[Math.floor((x + 12) / 6)][1] + 3;
      out.push(dsShape([[x, y - s], [x + s * 0.14, y - s * 0.68], [x + s * 0.08, y - s * 0.66], [x + s * 0.25, y - s * 0.34], [x + s * 0.13, y - s * 0.34], [x + s * 0.34, y], [x - s * 0.34, y], [x - s * 0.13, y - s * 0.34], [x - s * 0.25, y - s * 0.34], [x - s * 0.08, y - s * 0.66], [x - s * 0.14, y - s * 0.68]], [78, 120, 104], 1.1, 0.5));
    }
    for (const [u, y, half] of [[0.28, hy + 4, 62], [0.72, hy + 16, 54], [0.5, hy + 58, 90]]) for (const k of [1, 0.75, 0.5]) out.push({ ...dsShape(dsOval(w * u + (1 - k) * 20, y, half * (0.4 + k * 0.6), 9 * k), [240, 244, 242], 0), alpha: 0.3 });
    return { sky: [[186, 210, 230], [234, 238, 234]], below: [222, 232, 232], sun: [w * 0.64, hy - 80, 14], shapes: out };
  },
  hue(w, hy) {
    const out = [dsShape(dsCrest(w, hy - 16, 5, 60, 51, hy, [[w * 0.55, 8, 60]]), [218, 192, 166], 0.9, 0)];
    out.push(dsShape([[w * -0.02, hy], [w * 0.05, hy - 20], [w * 0.11, hy - 44], [w * 0.15, hy - 53], [w * 0.27, hy - 53], [w * 0.31, hy - 45], [w * 0.37, hy - 20], [w * 0.43, hy]], [176, 148, 130], 1.4, 0.15));
    for (let k = 0; k < 9; k++) out.push(dsShape(dsOval(w * (0.145 + k * 0.0155), hy - 55 - (k % 3), 6 + (k % 2), 5, 8), [150, 140, 114], 0.9, 0.5));
    const x0 = w * 0.62, top = hy - 17, wall = [[x0, hy], [x0, top]];
    for (let x = x0 + 4; x + 9 < w + 8; x += 16) wall.push([x, top], [x, top - 5], [x + 2, top - 7], [x + 7, top - 7], [x + 9, top - 5], [x + 9, top]);
    out.push(dsShape([...wall, [w + 12, top], [w + 12, hy]], [178, 128, 108], 1.2, 0.2));
    const fx = w * 0.82;
    for (const [half, lo, up] of [[38, 12, 30], [27, 30, 42], [17, 42, 52]]) out.push(dsShape([[fx - half, hy - lo], [fx - half + 4, hy - up], [fx + half - 4, hy - up], [fx + half, hy - lo]], [176, 122, 104], 1.3, 0.3), dsStroke([[fx - half + 2, hy - up - 2.5], [fx + half - 2, hy - up - 2.5]], 0.9));
    out.push(dsShape([[fx - 1.8, hy - 52], [fx - 0.8, hy - 104], [fx + 0.8, hy - 104], [fx + 1.8, hy - 52]], [150, 106, 94], 1, 0));
    out.push(dsShape([[fx + 1, hy - 103], [fx + 10, hy - 105], [fx + 20, hy - 100], [fx + 32, hy - 98], [fx + 22, hy - 92], [fx + 12, hy - 91], [fx + 1, hy - 86]], [192, 84, 66], 1.2, 0));
    for (let i = 0; i < 9; i++) out.push(dsShape(dsOval(x0 + 8 + i * ((w - x0) / 9) + (i % 3) * 4, hy - 2, 9, 6, 8), [158, 140, 108], 0.9, 0.4));
    out.push(dsStroke([[-8, hy + 2], [w + 8, hy + 2]], 1.1));
    return { sky: [[232, 200, 138], [246, 232, 200]], below: [210, 184, 168], sun: [w * 0.55, hy - 74, 16], shapes: [...out, ...dsRipples(w, hy, 27)] };
  },
};

function distanceOf(region, w, hy) { return DS_REGION[region](w, hy); }

// render/sketch-ground.js
const gnPoint = (view, x, y) => [(x - view.x0) * view.scale, (y - view.y0) * view.scale];

function drawGroundLines(pad, { world, peak, view, blocked, rankAt, marks = true }) {
  const at = (x, y) => (x < 0 || y < 0 || x >= GRID || y >= GRID ? { h: -3, kind: 'none' } : peak(y * GRID + x) ? { h: -1, kind: 'water' } : { h: world.h[y * GRID + x], kind: world.kind[y * GRID + x] });
  const faces = new Uint8Array(pad.w * pad.h);
  for (const [gx, gy] of tileOrder(GRID)) {
    const t = at(gx, gy), [cx, cy] = project(gx, gy, t.h);
    if ((cx + 40 - view.x0) * view.scale < 0 || (cx - 40 - view.x0) * view.scale > pad.w || (cy + 80 - view.y0) * view.scale < 0 || (cy - 40 - view.y0) * view.scale > pad.h) continue;
    const rank = tileRank(gx, gy), seed = gy * GRID + gx;
    const own = (i) => blocked(i) || rankAt(i) > rank;
    const p = (x, y) => gnPoint(view, x, y);
    const line = (a, b, width, alpha, hidden = own) => pnStroke(pad, [p(a[0], a[1]), p(b[0], b[1])], { width, a: alpha, wobble: 1.2, seed, hidden });
    const N = [cx, cy - 16], E = [cx + 32, cy], S = [cx, cy + 16], W = [cx - 32, cy];
    const edges = [[W, N, -1, 0], [N, E, 0, -1], [E, S, 1, 0], [S, W, 0, 1]], faced = /** @type {[number[], number[], number, number][]} */ ([[W, S, 0, 1], [S, E, 1, 0]]);
    for (const [a, b, dx, dy] of edges) {
      const n = at(gx + dx, gy + dy);
      if (n.h > t.h) continue; // the higher tile draws it
      if (n.h < t.h) line(a, b, 1.7, 0.85);
      else if ((n.kind === 'water') !== (t.kind === 'water') && t.kind !== 'water') line(a, b, 1.4, 0.7);
      else if (n.kind !== t.kind && t.kind !== 'water' && n.kind !== 'water' && pnNoise(seed, dx * 3 + dy) < 120) line([a[0] + (b[0] - a[0]) * 0.15, a[1] + (b[1] - a[1]) * 0.15], [a[0] + (b[0] - a[0]) * 0.8, a[1] + (b[1] - a[1]) * 0.8], 1, 0.4);
    }
    for (const [a, b, dx, dy] of faced) {
      const n = at(gx + dx, gy + dy), drop = (t.h - n.h) * 16;
      if (drop <= 0) continue;
      const down = (/** @type {number[]} */ q) => [q[0], q[1] + drop];
      line(down(a), down(b), 1.5, 0.75);
      const before = at(gx - dy, gy - dx), after = at(gx + dy, gy + dx);
      if (before.h - at(gx - dy + dx, gy - dx + dy).h <= 0) line(a, down(a), 1.3, 0.7);
      if (after.h - at(gx + dy + dx, gy + dx + dy).h <= 0) line(b, down(b), 1.3, 0.7);
      const quad = [a, b, down(b), down(a)].map((q) => p(q[0], q[1]));
      gnFill(faces, pad, quad, dy ? 1 : 2, own);
    }
    if (!marks) continue;
    const r = pnNoise(seed, 5), u = (pnNoise(seed, 7) / 255 - 0.5) * 0.6, v = (pnNoise(seed, 9) / 255 - 0.5) * 0.6, mx = cx + (u - v) * 32, my = cy + (u + v) * 16;
    const mark = (pts, width, alpha) => pnStroke(pad, pts.map((q) => p(q[0], q[1])), { width, a: alpha, wobble: 0.6, seed, hidden: (i) => blocked(i) || rankAt(i) !== rank });
    if (t.kind === 'grass' && r < 70) for (const d of [-1, 0, 1]) mark([[mx + d * 2.2, my], [mx + d * 3.8, my - 4.5 + Math.abs(d)]], 1, 0.55);
    else if (t.kind === 'water' && r < 100) { mark([[mx - 9, my], [mx + 7, my]], 1, 0.45); if (r < 45) mark([[mx - 3, my + 4], [mx + 10, my + 4]], 0.9, 0.3); }
    else if (t.kind === 'pier') for (const k of [-0.25, 0.25]) mark([[cx - 16 + k * 32 + 2, cy - 8 - k * 16 + 1], [cx + 16 + k * 32 - 2, cy + 8 - k * 16 - 1]], 0.9, 0.4);
    else if ((t.kind === 'ground' || t.kind === 'mud' || t.kind === 'sand') && r < 80) { mark([[mx - 6, my - 1], [mx, my + 2]], 0.9, 0.35); mark([[mx + 3, my + 3], [mx + 8, my + 0.5]], 0.9, 0.3); }
  }
  pnHatch(pad, (i) => (faces[i] === 1 ? 0.4 : 0), { gap: 7, slope: 0.2, seed: 1 });
  pnHatch(pad, (i) => (faces[i] === 2 ? 0.65 : 0), { gap: 5, slope: 0.2, seed: 2 });
}

function gnFill(mask, { w, h }, quad, code, hidden) {
  const ys = quad.map((q) => q[1]);
  for (let y = Math.max(0, Math.floor(Math.min(...ys))), end = Math.min(h - 1, Math.ceil(Math.max(...ys))); y <= end; y++) {
    const xs = [];
    for (let i = 0; i < 4; i++) { const [ax, ay] = quad[i], [bx, by] = quad[(i + 1) % 4]; if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay)); }
    if (xs.length < 2) continue;
    for (let x = Math.max(0, Math.ceil(Math.min(...xs))), ex = Math.min(w - 1, Math.floor(Math.max(...xs))); x <= ex; x++) if (!hidden(y * w + x)) mask[y * w + x] = code;
  }
}

// render/lighting.js
const LEVELS = 16; // mask codes: 0 none, 1..16 warm lamp light of that strength, 17..32 the plain daytime colour of that strength
const WARM = 0, PLAIN = LEVELS;
const GLOW_PANE = [255, 208, 110], GLOW_HOT = [255, 240, 180], GLOW_PAPER = [255, 124, 72], GLOW_FIRE = [255, 150, 60], WATER_WARM = [255, 190, 100], WATER_MOON = [196, 214, 255];
const LAND_SKY = 0.6;
const SKY_ROWS = ORIGIN_Y + 300; // the sky fades from its top colour to its low colour over this many village pixels


const lampsSeen = new WeakMap();
const pool = (x, y, rx, ry, lv = 13) => ({ x, y, rx, ry, lv, kind: WARM });
const bulb = (x, y, rx, ry, rank, c = GLOW_PAPER, own = false) => ({ x, y, rx, ry, rank, c, own, pane: false });
const pane = (x, y, w, h, slant, rank) => ({ x, y, w, h, slant, rank, c: GLOW_PANE, own: true, pane: true });
const markAt = (cx, cy, u, v, z) => [Math.round(cx + (u - v) * 32), Math.round(cy + (u + v) * 16 - z)];

function landmarkLamps(out, variant, cx, cy, rank) {
  const at = (u, v, z) => markAt(cx, cy, u, v, z);
  const light = (u, v, z, w, h, slant) => { const [x, y] = at(u, v, z); out.bulbs.push(pane(x - (w >> 1), y - h, w, h, slant, rank)); };
  const spill = (u, v, rx, ry, lv) => { const [x, y] = at(u, v, 0); out.pools.push(pool(x, y, rx, ry, lv)); out.glints.push([x, y + 10]); };
  if (variant === 'mekong') {
    light(-0.5, 0, 14, 8, 18, 0.5); light(0, -0.73, 22, 5, 12, -0.5); light(0, -0.29, 22, 5, 12, -0.5);
    spill(-0.5, 0.5, 120, 64, 12); out.pools.push(pool(cx - 0, cy - 70, 70, 60, 7));
  } else if (variant === 'sapa') {
    light(0.36, -0.55, 4, 9, 18, -0.5); light(0.1, -0.24, 72, 6, 11, 0.5); light(0.36, -0.55, 72, 6, 11, -0.5);
    const [rx, ry] = at(0.36, -0.55, 43); out.bulbs.push(bulb(rx, ry, 4, 5, rank, GLOW_PANE, true));
    for (const u of [-1.07, -0.75, -0.43]) light(u, -0.15, 14, 5, 14, 0.5);
    spill(0.4, -0.2, 110, 60, 12); out.pools.push(pool(cx, cy - 60, 56, 64, 7));
  } else if (variant === 'hue') {
    light(-1.5, 0.2, 1, 12, 20, 0.5); for (const u of [-2.22, -0.78]) light(u, 0.2, 1, 9, 14, 0.5);
    for (const u of [-1.84, -1.54, -1.24]) light(u, -0.15, 68, 5, 9, 0.5);
    spill(-1.5, 0.6, 150, 64, 12); out.pools.push(pool(at(-1.5, -0.4, 60)[0], at(-1.5, -0.4, 60)[1], 90, 40, 8));
  } else { // Hạ Long's two islets have no lamps: moonlight lifts them a little
    for (const [u, v] of [[-1, 0], [0, -1]]) { const [x, y] = at(u, v, 36); out.pools.push({ x, y, rx: 40, ry: 50, lv: 7, kind: PLAIN }); }
  }
}

function decorLamps(world) {
  let out = lampsSeen.get(world);
  if (out) return out;
  out = /** @type {Lamps} */ ({ pools: [], bulbs: [], glints: [] });
  for (const d of world.decor) {
    const [cx, cy] = project(d.gx, d.gy, world.h[d.gy * GRID + d.gx]);
    const rank = d.depthRank ?? tileRank(d.gx, d.gy);
    if (d.kind === 'house') {
      const float = d.variant === 'float';
      const low = float ? cy - 5 : cy - 16, h = float ? 7 : 8, off = float ? 9 : 11;
      out.bulbs.push(pane(cx - off - 3, low - 1, 6, h, 0.5, rank), pane(cx + off - 3, low + 1, 6, h, -0.5, rank));
      out.pools.push(pool(cx, cy + 4, 50, 28, 11), pool(cx, cy - (float ? 8 : 18), 26, 18, 9));
      out.glints.push([cx - 9, cy + 10], [cx + 11, cy + 10]);
    } else if (d.kind === 'lantern') {
      out.bulbs.push(bulb(cx, cy - 18, 5, 7, rank), bulb(cx, cy - 17, 2, 2, rank, GLOW_HOT));
      out.pools.push(pool(cx, cy, 62, 34, 15), pool(cx, cy - 18, 20, 20, 14));
      out.glints.push([cx, cy + 8]);
    } else if (d.kind === 'station') {
      if (d.station === 'home') { out.bulbs.push(bulb(cx + 10, cy - 6, 3, 4, rank), bulb(cx + 10, cy - 6, 1, 1, rank, GLOW_PANE)); out.pools.push(pool(cx + 6, cy + 2, 58, 32, 14)); } else if (d.station === 'kitchen') { out.bulbs.push(bulb(cx - 7, cy - 7, 3, 3, rank, GLOW_FIRE)); out.pools.push(pool(cx - 4, cy, 50, 28, 14)); } else out.pools.push(pool(cx, cy - 6, 40, 26, 10));
      out.glints.push([cx, cy + 12]);
    } else if (d.kind === 'booth') { // every stall hangs a small paper lantern at its front left corner
      out.bulbs.push(bulb(cx - 14, cy - 20, 4, 5, rank), bulb(cx - 14, cy - 19, 2, 2, rank, GLOW_PANE));
      out.pools.push(pool(cx - 6, cy - 6, 52, 34, 14));
      out.glints.push([cx - 14, cy + 10]);
    } else if (d.kind === 'boat') {
      out.bulbs.push(bulb(cx, cy - 27, 3, 4, rank), bulb(cx, cy - 27, 1, 1, rank, GLOW_PANE));
      out.pools.push(pool(cx, cy - 8, 36, 24, 11));
      out.glints.push([cx, cy + 6]);
    } else if (d.kind === 'landmark') landmarkLamps(out, d.variant, cx, cy, rank);
  }
  lampsSeen.set(world, out);
  return out;
}


function liveLamps(view) {
  const world = view.world, out = /** @type {Lamps} */ ({ pools: [], bulbs: [], glints: [] });
  const at = (gx, gy) => project(gx, gy, world.h[gy * GRID + gx]);
  const plain = (x, y, rx, ry, lv) => out.pools.push({ x, y, rx, ry, lv, kind: PLAIN });
  const tile = (gx, gy, lv, rx = 33, ry = 17) => { const [x, y] = at(gx, gy); out.pools.push({ x, y, rx, ry, lv, kind: PLAIN, flat: true }); };
  for (const u of view.upgrades ?? []) {
    const [cx, cy] = at(u.gx, u.gy), rank = tileRank(u.gx, u.gy) + 1;
    if (u.kind === 'lantern') {
      out.bulbs.push(bulb(cx + 10, cy - 34, 6, 8, rank), bulb(cx + 10, cy - 33, 3, 3, rank, GLOW_PANE));
      out.pools.push(pool(cx + 8, cy, 70, 38, 15), pool(cx + 10, cy - 34, 22, 22, 14));
      out.glints.push([cx + 10, cy + 8]);
    } else if (u.kind === 'boat' && u.roof) {
      out.bulbs.push(bulb(cx + 14, cy - 10, 3, 4, rank));
      out.pools.push(pool(cx + 10, cy - 6, 40, 24, 13));
      out.glints.push([cx + 14, cy + 4]);
    } else if (u.kind === 'lanternnight') {
      const n = u.shapes.length;
      u.shapes.forEach((shape, i) => { const x = Math.round(cx - 40 + ((i + 0.5) * 80) / n), y = cy - 30 + Math.round(4 * Math.sin(((i + 0.5) / n) * Math.PI)); out.bulbs.push(bulb(x, y, 4, 5, rank, shape === 'star' ? GLOW_PANE : GLOW_PAPER)); out.pools.push(pool(x, y, 18, 18, 12)); });
      out.pools.push(pool(cx, cy, 80, 40, 12));
    } else if (u.kind === 'stall') out.pools.push(pool(cx, cy - 12, 44, 30, 11));
  }
  for (const s of view.taskSpots ?? []) {
    if (s.prop === 'lantern' && s.state === 'done') { const [cx, cy] = at(s.gx, s.gy); out.pools.push(pool(cx, cy, 56, 32, 14), pool(cx, cy - 30, 20, 22, 14)); }
    tile(s.gx, s.gy, 11);
  }
  for (const it of view.land ?? []) {
    if (it.t === 'ground') { if (!it.locked) tile(it.gx, it.gy, it.crop ? (it.crop.ripe ? 11 : 9) : 6); } else if (it.t === 'tree') { const [x, y] = at(it.gx, it.gy); plain(x, y - 20, 30, 34, 9); } else if (it.t !== 'mark') tile(it.gx, it.gy, 9);
  }
  STYLES[view.regionId].interactiveSpots.forEach(([x, y], i) => { if (!(view.retiredSpots ?? []).includes(i)) plain(x, y - 6, 30, 22, 10); });
  if (view.fish) { for (const s of view.fish.spots) if (Number.isInteger(s.gx)) tile(s.gx, s.gy, 10); if (view.fish.float && Number.isInteger(view.fish.float.wx)) tile(view.fish.float.wx, view.fish.float.wy, 14); }
  const person = (x, y) => { plain(x, y - 16, 20, 32, 9); };
  const p = view.player;
  if (p) { out.pools.push(pool(p.fx, p.fy, 52, 28, 9)); person(p.fx, p.fy); }
  for (const v of view.villagers ?? []) {
    const [x, y] = v.errand ? [v.fx, v.fy] : placeFoot(world, v);
    person(x, y);
  }
  for (const m of [view.hover, view.marker, view.cue, view.ring, ...(view.moveSpots ?? [])]) if (m) tile(m.gx, m.gy, LEVELS, 36, 19);
  return out;
}


const stamps = new Map();
function stampOf(rx, ry, lv, kind, flat) {
  const key = `${rx},${ry},${lv},${kind},${flat ? 1 : 0}`;
  let s = stamps.get(key);
  if (s) return s;
  const w = 2 * rx + 1, h = 2 * ry + 1, data = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = Math.abs(x - rx) / rx, dy = Math.abs(y - ry) / ry;
    let k;
    if (flat) k = dx + dy <= 1 ? lv : 0;
    else { const d = dx * dx + dy * dy; k = d >= 1 ? 0 : Math.ceil(lv * Math.min(1, (1 - d) * 1.6)); }
    if (k > 0) data[y * w + x] = kind + k;
  }
  s = { w, h, data };
  if (stamps.size > 200) stamps.clear();
  stamps.set(key, s);
  return s;
}
const strengthOf = (code) => (code ? ((code - 1) & (LEVELS - 1)) + 1 : 0);

function stampInto(mask, cam, zoom, light) {
  const [sx, sy] = toScreen(cam, light.x, light.y);
  const rx = Math.round((light.rx * zoom) / 100), ry = Math.round((light.ry * zoom) / 100);
  if (sx + rx < 0 || sy + ry < 0 || sx - rx >= frameW || sy - ry >= frameH) return;
  const s = stampOf(rx, ry, light.lv, light.kind, light.flat);
  const x0 = Math.max(0, rx - sx), x1 = Math.min(s.w, frameW - sx + rx), y0 = Math.max(0, ry - sy), y1 = Math.min(s.h, frameH - sy + ry);
  for (let y = y0; y < y1; y++) {
    let a = (sy - ry + y) * frameW + sx - rx + x0, b = y * s.w + x0;
    for (let x = x0; x < x1; x++, a++, b++) {
      const c = s.data[b];
      if (c && strengthOf(c) >= strengthOf(mask[a])) mask[a] = c;
    }
  }
}


let tableKey = '', tables = null;
function tablesFor(light) {
  const key = `${light.tint.join(',')};${light.lamps}`;
  if (key === tableKey) return tables;
  const n = 2 * LEVELS + 1, out = [new Uint32Array(n * 256), new Uint32Array(n * 256), new Uint32Array(n * 256)];
  const warmGain = [292, 262, 208], warmAdd = [16, 8, 0];
  for (let code = 0; code < n; code++) {
    const plain = code > LEVELS;
    const k = plain ? strengthOf(code) / LEVELS : (strengthOf(code) / LEVELS) * (light.lamps / 256);
    for (let ch = 0; ch < 3; ch++) for (let v = 0; v < 256; v++) {
      const dark = (v * light.tint[ch]) >> 8;
      const target = plain ? v : Math.min(255, ((v * warmGain[ch]) >> 8) + warmAdd[ch]);
      out[ch][code * 256 + v] = Math.round(dark + (target - dark) * k) << (8 * ch);
    }
  }
  tableKey = key;
  tables = out;
  return out;
}

const stars = (() => { // fixed places in the sky, the same in every run
  const out = [];
  for (let i = 0; i < 520; i++) out.push({ x: hash3(i, 3, 91) % WORLD_W, y: hash3(i, 17, 92) % SKY_ROWS, big: hash3(i, 29, 93) % 9 === 0, phase: hash3(i, 31, 94) % 4 });
  return out;
})();

const waterSeen = new WeakMap();
function waterMaskOf(baked, depth, world) {
  let m = waterSeen.get(baked);
  if (m) return m;
  m = new Uint8Array(WORLD_W * WORLD_H);
  for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) {
    const i = gy * GRID + gx;
    if (world.kind[i] !== 'water') continue;
    const [cx, cy] = project(gx, gy, world.h[i]), rank = tileRank(gx, gy);
    for (let dy = -15; dy <= 15; dy++) {
      const half = 32 - 2 * Math.abs(dy), row = (cy + dy) * WORLD_W;
      for (let dx = -half; dx <= half; dx++) if (depth[row + cx + dx] === rank) m[row + cx + dx] = 1;
    }
  }
  waterSeen.set(baked, m);
  return m;
}

function dab(px32, cam, zoom, wx, wy, c, a, only = null) {
  const x0 = Math.max(0, Math.ceil(((wx - cam.x) * zoom) / 100)), x1 = Math.min(frameW, Math.ceil(((wx + 1 - cam.x) * zoom) / 100));
  const y0 = Math.max(0, Math.ceil(((wy - cam.y) * zoom) / 100)), y1 = Math.min(frameH, Math.ceil(((wy + 1 - cam.y) * zoom) / 100));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = y * frameW + x, p = px32[i];
    if (only !== null && !only[i]) continue;
    const r = p & 255, g = (p >>> 8) & 255, b = (p >>> 16) & 255;
    px32[i] = (0xff000000 | (Math.round(b + (c[2] - b) * a) << 16) | (Math.round(g + (c[1] - g) * a) << 8) | Math.round(r + (c[0] - r) * a)) >>> 0;
  }
}

function drawBulbs(px32, cam, zoom, depth, bulbs, a) {
  if (a <= 0) return;
  for (const s of bulbs) {
    const show = (wx, wy, c, k) => { const d = depth[wy * WORLD_W + wx]; if (s.own ? d === s.rank : d <= s.rank) dab(px32, cam, zoom, wx, wy, c, k); };
    if (s.pane) {
      for (let i = 0; i < s.w; i++) { const dy = Math.round(i * s.slant); for (let j = 0; j < s.h; j++) show(s.x + i, s.y + dy - j, i === (s.w >> 1) || j === (s.h >> 1) ? GLOW_FIRE : GLOW_PANE, a); }
    } else for (let dy = -s.ry; dy <= s.ry; dy++) for (let dx = -s.rx; dx <= s.rx; dx++) if ((dx * dx) / (s.rx * s.rx) + (dy * dy) / (s.ry * s.ry) <= 1.1) show(s.x + dx, s.y + dy, s.c, a);
  }
}

function drawGlints(px32, cam, zoom, water, glints, a, tick, still) {
  for (const [gx, gy] of glints) for (let k = 2; k < 54; k += 4) {
    const half = Math.max(2, 8 - (k >> 3)), shift = still ? ((k >> 2) % 3) - 1 : (((k >> 2) + tick) % 3) - 1;
    for (let y = gy + k; y < gy + k + 2; y++) for (let x = gx - half + shift * 3; x <= gx + half + shift * 3; x++) if (x >= 0 && y >= 0 && x < WORLD_W && y < WORLD_H && water[y * WORLD_W + x]) dab(px32, cam, zoom, x, y, WATER_WARM, a * (1 - k / 72));
  }
}

function drawMoonlight(px32, cam, zoom, water, a, tick, still) {
  const vw = Math.ceil((frameW * 100) / zoom), vh = Math.ceil((frameH * 100) / zoom);
  for (let cy = Math.floor(cam.y / 14); cy * 14 < cam.y + vh; cy++) for (let cx = Math.floor(cam.x / 30); cx * 30 < cam.x + vw; cx++) {
    const h = hash3(cx, cy, 57);
    if (h % 5 !== 0) continue;
    const x = cx * 30 + ((h >>> 4) % 22) + (still ? 0 : (tick + (h >>> 9)) % 3), y = cy * 14 + ((h >>> 12) % 12);
    for (let i = 0; i < 7; i++) if (x + i < WORLD_W && y < WORLD_H && water[y * WORLD_W + x + i]) dab(px32, cam, zoom, x + i, y, WATER_MOON, a * (i === 0 || i === 6 ? 0.25 : 0.5));
  }
}

const isLit = (light) => !!light && (light.lamps > 0 || light.sky > 0 || light.tint.some((v) => v !== 256));

const ORB_AT = Object.freeze({ sunrise: [350, 66], sunset: [772, 92], night: [772, 66] });
const ORB_R = 28;
function drawOrb(px32, sky, phase) {
  const at = ORB_AT[phase];
  if (!at) return;
  const [ox, oy] = at, moon = phase === 'night';
  const core = moon ? [240, 242, 224] : phase === 'sunrise' ? [255, 222, 130] : [255, 132, 72];
  for (let y = oy - ORB_R * 2; y <= oy + ORB_R * 2; y++) for (let x = ox - ORB_R * 2; x <= ox + ORB_R * 2; x++) {
    if (x < 0 || y < 0 || x >= frameW || y >= frameH) continue;
    if (!sky[y * frameW + x]) continue; // behind the karst, the roofs, the far hills and whoever stands against the sky
    const d = Math.hypot(x - ox, y - oy);
    const bite = moon && Math.hypot(x - ox + 14, y - oy + 8) < ORB_R - 2; // a crescent
    let a = 0;
    if (d <= ORB_R && !bite) a = 1; else if (d < ORB_R * 2 && !bite) a = 0.28 * (1 - (d - ORB_R) / ORB_R);
    if (a <= 0) continue;
    const i = y * frameW + x, p = px32[i], r = p & 255, g = (p >>> 8) & 255, b = (p >>> 16) & 255;
    px32[i] = (0xff000000 | (Math.round(b + (core[2] - b) * a) << 16) | (Math.round(g + (core[1] - g) * a) << 8) | Math.round(r + (core[0] - r) * a)) >>> 0;
  }
}

let maskBuf = null, skyBuf = null;
let colBuf = null;
let frameW = VIEW_W, frameH = VIEW_H;

function applyDaylight(frame, baked, cam, view) {
  const light = view.light, depth = depthMapOf(baked), world = view.world;
  if (!isLit(light) || !depth || !world) return false;
  const zoom = cam.zoom ?? 100, still = !!view.a11y.reducedMotion;
  frameW = frame.width; frameH = frame.height;
  const px32 = new Uint32Array(frame.data.buffer, frame.data.byteOffset, frameW * frameH);
  const mask = maskBuf?.length === frameW * frameH ? maskBuf : (maskBuf = new Uint8Array(frameW * frameH));
  if (colBuf?.length !== frameW) colBuf = new Int32Array(frameW);
  mask.fill(0);
  const behind = baked.scenery?.ground ?? baked, bg32 = new Uint32Array(behind.data.buffer, behind.data.byteOffset, WORLD_W * WORLD_H);
  const openSky = skyBuf?.length === frameW * frameH ? skyBuf : (skyBuf = new Uint8Array(frameW * frameH)); // frame pixels of open sky, where stars and the sun or moon may go
  openSky.fill(0);
  const fixed = decorLamps(world), live = liveLamps(view);
  for (const l of fixed.pools) stampInto(mask, cam, zoom, l);
  for (const l of live.pools) stampInto(mask, cam, zoom, l);
  const [lr, lg, lb] = tablesFor(light);
  for (let x = 0; x < frameW; x++) colBuf[x] = cam.x + Math.floor((x * 100) / zoom);
  const k = light.sky / 256, land = backdropLandOf(baked), kl = k * LAND_SKY;
  for (let y = 0; y < frameH; y++) {
    const wy = cam.y + Math.floor((y * 100) / zoom), row = wy * WORLD_W;
    const t = Math.min(1, wy / SKY_ROWS);
    const sr = (light.skyTop[0] + (light.skyLow[0] - light.skyTop[0]) * t) * k, sg = (light.skyTop[1] + (light.skyLow[1] - light.skyTop[1]) * t) * k, sb = (light.skyTop[2] + (light.skyLow[2] - light.skyTop[2]) * t) * k;
    let i = y * frameW;
    for (let x = 0; x < frameW; x++, i++) {
      const p = px32[i];
      if (depth[row + colBuf[x]] === 0 && p === bg32[row + colBuf[x]]) {
        const r = lr[p & 255], g = lg[(p >>> 8) & 255] >>> 8, b = lb[(p >>> 16) & 255] >>> 16;
        if (land !== null && land[row + colBuf[x]]) px32[i] = (0xff000000 | ((sb * LAND_SKY + b * (1 - kl)) << 16) | ((sg * LAND_SKY + g * (1 - kl)) << 8) | (sr * LAND_SKY + r * (1 - kl))) >>> 0;
        else { openSky[i] = 1; px32[i] = (0xff000000 | ((sb + b * (1 - k)) << 16) | ((sg + g * (1 - k)) << 8) | (sr + r * (1 - k))) >>> 0; }
      } else {
        const at = mask[i] << 8;
        px32[i] = (0xff000000 | lr[at | (p & 255)] | lg[at | ((p >>> 8) & 255)] | lb[at | ((p >>> 16) & 255)]) >>> 0;
      }
    }
  }
  if (light.stars > 0) for (const s of stars) {
    if (depth[s.y * WORLD_W + s.x] !== 0 || land?.[s.y * WORLD_W + s.x]) continue;
    const a = (light.stars / 256) * (still || (view.tick + s.phase) % 4 !== 0 ? 0.95 : 0.4);
    dab(px32, cam, zoom, s.x, s.y, GLOW_HOT, a, openSky);
    if (s.big) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (depth[(s.y + dy) * WORLD_W + s.x + dx] === 0 && !land?.[(s.y + dy) * WORLD_W + s.x + dx]) dab(px32, cam, zoom, s.x + dx, s.y + dy, GLOW_HOT, a * 0.7, openSky);
  }
  drawOrb(px32, openSky, light.phase);
  const glow = light.lamps / 256;
  if (glow > 0) {
    const water = waterMaskOf(baked, depth, world);
    if (light.stars > 0) drawMoonlight(px32, cam, zoom, water, light.stars / 256, view.tick, still);
    drawGlints(px32, cam, zoom, water, fixed.glints.concat(live.glints), glow * 0.75, view.tick, still);
    const a = Math.min(1, glow * 1.3);
    drawBulbs(px32, cam, zoom, depth, fixed.bulbs, a);
    drawBulbs(px32, cam, zoom, depth, live.bulbs, a);
  }
  return true;
}

// render/sketch.js
const PIC_W = 456, PIC_H = 336;
const MOUNT = 18;

const VIEWS = {
  mekong: { landmark: [1030, 306, 2, 128], home: [752, 452, 8 / 3, 110], well: [600, 330, 8 / 3, 110], bench: [368, 312, 8 / 3, 120] },
  halong: { landmark: [822, 250, 2, 122], home: [704, 478, 8 / 3, 110], well: [418, 448, 8 / 3, 110], bench: [488, 204, 1.5, 150] },
  sapa: { landmark: [1082, 292, 2, 150], home: [760, 462, 8 / 3, 110], well: [630, 322, 8 / 3, 110], bench: [372, 236, 2, 150] },
  hue: { landmark: [1076, 340, 2, 130], home: [716, 458, 3, 110], well: [426, 374, 8 / 3, 110], bench: [392, 556, 8 / 3, 110] },
};

const pcBakes = createBakeCache(bakeStyle, 3);
const pcByte = (v) => (v < 0 ? 0 : v > 255 ? 255 : v | 0);

const SEASON = {
  mekong: [[262, 254, 240], [268, 250, 228], [244, 256, 254], [236, 252, 264]],
  halong: [[256, 258, 262], [268, 252, 238], [246, 254, 260], [236, 246, 262]],
  sapa: [[244, 260, 262], [244, 266, 236], [272, 252, 214], [250, 242, 236]],
  hue: [[262, 256, 244], [274, 250, 226], [232, 244, 262], [242, 252, 248]],
};
const WEATHER = { mekong: [null, null, null, null], halong: [null, null, 'mist', 'mist'], sapa: [null, null, null, 'mist'], hue: [null, null, 'rain', null] };

function viewWindow(region, view, baked) {
  const [cx, cy, scale, horizon] = VIEWS[region][view], cw = Math.round(PIC_W / scale), ch = Math.round(PIC_H / scale);
  return { x0: Math.max(0, Math.min(baked.width - cw, cx - (cw >> 1))), y0: Math.max(0, Math.min(baked.height - ch, cy - (ch >> 1))), scale, horizon };
}

function pcGround(baked, { x0, y0, scale }) {
  const g = (baked.scenery?.ground ?? baked).data, depth = baked.scenery?.depth ?? depthMapOf(baked);
  const data = new Uint8ClampedArray(PIC_W * PIC_H * 4), cover = new Float32Array(PIC_W * PIC_H);
  for (let y = 0; y < PIC_H; y++) for (let x = 0; x < PIC_W; x++) {
    const sx = x0 + (x + 0.5) / scale - 0.5, sy = y0 + (y + 0.5) / scale - 0.5, ix = Math.floor(sx), iy = Math.floor(sy), u = sx - ix, v = sy - iy;
    let sum = 0, r = 0, gr = 0, b = 0;
    for (let k = 0; k < 4; k++) {
      const px = Math.min(baked.width - 1, Math.max(0, ix + (k & 1))), py = Math.min(baked.height - 1, Math.max(0, iy + (k >> 1))), at = py * WORLD_W + px;
      const w = (k & 1 ? u : 1 - u) * (k >> 1 ? v : 1 - v);
      if (depth && depth[at] === 0) continue;
      sum += w; r += g[at * 4] * w; gr += g[at * 4 + 1] * w; b += g[at * 4 + 2] * w;
    }
    const o = (y * PIC_W + x) * 4;
    cover[y * PIC_W + x] = sum;
    if (sum > 0) { data[o] = r / sum; data[o + 1] = gr / sum; data[o + 2] = b / sum; }
    data[o + 3] = 255;
  }
  pcSoften(data, cover, scale > 2 ? 2 : 1);
  return { data, cover };
}

function pcSoften(data, cover, r) {
  const n = PIC_W * PIC_H, c = new Float32Array(n), weight = pnBlur(cover, PIC_W, PIC_H, r);
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < n; i++) c[i] = data[i * 4 + k] * cover[i];
    const soft = pnBlur(c, PIC_W, PIC_H, r);
    for (let i = 0; i < n; i++) if (cover[i] > 0) data[i * 4 + k] = soft[i] / weight[i];
  }
}

function pcThings(out, baked, win, opts) {
  const cover = new Float32Array(PIC_W * PIC_H), { x0, y0, scale } = win;
  const list = (baked.scenery?.list ?? []).slice().sort((p, q) => p.rank - q.rank);
  for (const t of list) {
    const s = raSprite(t.key, scale, opts, t.make), ax = Math.round((t.x - x0) * scale), ay = Math.round((t.y - y0) * scale);
    const inside = (from, len, max) => Math.max(0, Math.min(from + len, max - 16) - Math.max(from, 16)) / len;
    if (s.w * s.h < 6000 * scale && inside(ax + s.ox, s.w, PIC_W) * inside(ay + s.oy, s.h, PIC_H) < 0.6) continue;
    raBlit(out, s, ax, ay);
    for (let y = Math.max(0, -(ay + s.oy)); y < s.h && ay + s.oy + y < PIC_H; y++) for (let x = s.span[2 * y]; x < s.span[2 * y + 1]; x++) {
      const px = ax + s.ox + x;
      if (px < 0 || px >= PIC_W) continue;
      const i = (ay + s.oy + y) * PIC_W + px, a = (s.data[y * s.w + x] >>> 24) / 255;
      cover[i] = a + cover[i] * (1 - a);
    }
  }
  return cover;
}

function pcSkyColours(far, light) {
  const k = light.sky / 256;
  return [light.skyTop, light.skyLow].map((c, n) => far.sky[n].map((v, i) => v + (c[i] - v) * k));
}

function pcFar(region, far, horizon, time, light, flat, cbSafe) {
  const surf = new RaSurface(PIC_W, PIC_H, 1, 0, 0), [top, low] = pcSkyColours(far, light);
  const hour = (c) => c.map((v, i) => (v * (256 + light.tint[i])) / 512);
  const sky = (x, y) => (y < horizon ? top.map((v, i) => v + (low[i] - v) * Math.max(0, y / horizon)) : hour(far.below));
  if (flat) { surf.poly([[0, 0], [PIC_W, 0], [PIC_W, PIC_H], [0, PIC_H]], () => top); return surf; }
  surf.poly([[0, 0], [PIC_W, 0], [PIC_W, PIC_H], [0, PIC_H]], sky);
  const [ox, oy, r] = far.sun;
  if (time === 'night') {
    surf.ellipse(ox, oy, r, r, [240, 240, 222]); surf.ellipse(ox - r * 0.45, oy - r * 0.25, r * 0.85, r * 0.85, sky(ox, oy));
    for (let i = 0; i < 16; i++) { const x = (pnNoise(i, 71) * PIC_W) / 256, y = (pnNoise(i, 73) * (horizon - 40)) / 256; surf.ellipse(x, y, 1.3, 1.3, [232, 234, 220]); }
  } else {
    const c = cbSafe ? [226, 140, 40] : time === 'day' ? [226, 122, 84] : time === 'sunrise' ? [244, 176, 96] : [232, 110, 70];
    surf.ellipse(ox, oy, r * 1.5, r * 1.5, c, 0.2); surf.ellipse(ox, oy, r, r, c, 0.85);
  }
  for (const s of far.shapes) if (s.fill) surf.poly(s.pts, hour(s.fill), s.alpha);
  return surf;
}

function renderScene({ region, view, season, time, r, seed = 1, highContrast = false, cbSafe = false }) {
  const a11y = { reducedMotion: true, highContrast, cbSafe };
  const params = { styleId: region, seed, phase: season, restoration: r, a11y };
  const baked = pcBakes.get(params), world = STYLES[region].world({ seed, phase: season, restoration: r });
  const win = viewWindow(region, view, baked), ground = pcGround(baked, win);
  const out = { width: PIC_W, height: PIC_H, data: ground.data };
  const things = pcThings(out, baked, win, { hc: highContrast, cb: cbSafe });
  const flat = out.data.slice(), light = lightAt(PHASE_START[time], { stepped: true, soft: true });
  applyDaylight(out, baked, { x: win.x0, y: win.y0, zoom: 100 * win.scale }, { regionId: region, world, a11y, tick: 0, light, retiredSpots: [0, 1, 2, 3, 4, 5, 6, 7] });
  const far = distanceOf(region, PIC_W, win.horizon), back = pcFar(region, far, win.horizon, time, light, highContrast, cbSafe).px;
  const land = ground.cover, tint = SEASON[region][season];
  for (let i = 0; i < PIC_W * PIC_H; i++) {
    const open = (1 - land[i]) * (1 - things[i]), o = i * 4;
    if (open > 0) for (let k = 0; k < 3; k++) { const own = open < 1 ? out.data[o + k] : 0; out.data[o + k] = pcByte(own * (1 - open) + back[o + k] * open); flat[o + k] = pcByte(flat[o + k] * (1 - open) + back[o + k] * open); }
    for (let k = 0; k < 3; k++) out.data[o + k] = pcByte((out.data[o + k] * tint[k]) >> 8);
  }
  const rankMap = baked.scenery?.depth ?? depthMapOf(baked);
  const rankAt = (i) => {
    const x = win.x0 + Math.floor((i % PIC_W) / win.scale), y = win.y0 + Math.floor(Math.floor(i / PIC_W) / win.scale);
    return x < baked.width && y < baked.height ? rankMap[y * WORLD_W + x] : 0;
  };
  const peaks = region === 'halong' ? (kind) => kind === 'rock' : () => false; // the karst stands on tiles of water
  return { ...out, flat, land, things, world, win, far: highContrast ? [] : far.shapes, rankAt, peaks, light };
}

function pcMix(d, o, c, a) { for (let k = 0; k < 3; k++) d[o + k] = pcByte(d[o + k] + (((c[k] - d[o + k]) * a) >> 8)); }
function pcWeather(pic, kind) {
  const { width: w, height: h, data: d } = pic;
  if (kind === 'mist') {
    for (const [cy, half, a] of [[h * 0.3, h * 0.12, 150], [h * 0.55, h * 0.08, 90]]) for (let y = Math.max(0, (cy - half) | 0); y < Math.min(h, (cy + half) | 0); y++) {
      const fade = 1 - Math.abs(y - cy) / half;
      for (let x = 0; x < w; x++) pcMix(d, (y * w + x) * 4, [230, 236, 236], (a * fade * (1 - Math.abs(((x + y) % 240) - 120) / 360)) | 0);
    }
  } else if (kind === 'rain') {
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
      if (pnNoise(x, y) > 22) continue;
      for (let i = 0; i < 14; i++) { const px = x - (i >> 1), py = y + i; if (px >= 0 && py < h) pcMix(d, (py * w + px) * 4, [214, 226, 240], 120); }
    }
  }
}

const lumaOf = (d, i) => (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
const pcStep = (v, lo, hi) => Math.max(0, Math.min(1, (v - lo) / (hi - lo)));

function pcLines(scene, hand) {
  const w = PIC_W, h = PIC_H, n = w * h, { things, land, flat } = scene;
  const pad = { g: new Float32Array(n), w, h };
  const mask = new RaSurface(w, h, 1, 0, 0), shade = new Float32Array(n);
  for (const s of scene.far) {
    if (s.fill) {
      mask.poly(s.pts, [1, 1, 1], s.alpha);
      const xs = s.pts.map((p) => p[0]), ys = s.pts.map((p) => p[1]);
      for (let y = Math.max(0, Math.floor(Math.min(...ys))), ey = Math.min(h, Math.ceil(Math.max(...ys))); y < ey; y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))), ex = Math.min(w, Math.ceil(Math.max(...xs))); x < ex; x++) {
        const i = y * w + x, a = mask.px[i * 4 + 3];
        if (a <= 0) continue;
        pad.g[i] *= 1 - a; if (a > 0.5) shade[i] = s.shade;
        mask.px.fill(0, i * 4, i * 4 + 4);
      }
    }
    if (s.line > 0) pnStroke(pad, s.closed ? [...s.pts, s.pts[0]] : s.pts, { width: s.line, a: 0.7, wobble: 0.8, seed: s.pts.length, taper: !s.closed });
  }
  if (hand) pnHatch(pad, (i) => shade[i], { gap: 6, slope: 0.9, seed: 3 });
  for (let i = 0; i < n; i++) pad.g[i] *= (1 - land[i]) * (1 - things[i]);
  drawGroundLines(pad, { world: scene.world, peak: (i) => scene.peaks(scene.world.kind[i]), view: scene.win, blocked: (i) => things[i] > 0.3, rankAt: scene.rankAt, marks: hand });

  const lum = new Float32Array(n);
  for (let i = 0; i < n; i++) lum[i] = lumaOf(flat, i * 4);
  const local = pnBlur(lum, w, h, 3);
  const ink = new Float32Array(n);
  for (let i = 0; i < n; i++) if (things[i] > 0.45) ink[i] = pcStep(local[i] - lum[i], 6, 34) * (0.55 + 0.45 * pcStep(150 - lum[i], 0, 90));
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const dx = (pnSoft(x, y, 23, 31) - 0.5) * 2.6, dy = (pnSoft(x, y, 23, 37) - 0.5) * 2.6;
    const j = Math.max(1, Math.min(h - 2, Math.round(y + dy))) * w + Math.max(1, Math.min(w - 2, Math.round(x + dx)));
    const press = 0.7 + 0.5 * pnSoft(x, y, 29, 41);
    let v = Math.min(1, ink[j] * press);
    const rim = Math.max(Math.abs(things[j + 1] - things[j - 1]), Math.abs(things[j + w] - things[j - w]));
    if (rim > 0.3) v = Math.max(v, Math.min(1, rim * press) * 0.75);
    if (pnSoft(x, y, 31, 43) > 0.55 && things[j] > 0.45) v = Math.min(1, v + Math.min(v, ink[j - w - 1] * 0.35)); // here and there the line is gone over twice
    if (v > pad.g[i]) pad.g[i] = v;
  }
  return pad.g;
}

const MEDIUMS = {
  silk(d, i, x, y) { for (let k = 0; k < 3; k++) d[i + k] = pcByte(d[i + k] + (((236 - d[i + k]) * 34) >> 8) + (x % 3 === 0 || y % 3 === 0 ? -5 : 4)); },
  print(d, i, x, y) { for (let k = 0; k < 3; k++) d[i + k] = pcByte(d[i + k] + (((((d[i + k] + 16) >> 5) << 5) - d[i + k]) * 3 >> 2) + (pnNoise(x, y) & 7) - 3); },
  cloth(d, i, x, y) { const l = lumaOf(d, i), t = (x + (y >> 1)) % 6; for (let k = 0; k < 3; k++) d[i + k] = pcByte(l + (((d[i + k] - l) * 340) >> 8) + (t === 0 ? -22 : t === 3 ? 16 : 0) + (y % 4 === 0 ? -8 : 0)); },
  lacquer(d, i, x, y) { const l = lumaOf(d, i), deep = l < 120 ? 120 - l : 0, gloss = ((x + y) % 260) < 40 ? 10 : 0; const c = [d[i] + 14 - (deep >> 3), d[i + 1] - (deep >> 2), d[i + 2] - (deep >> 2) - 8]; for (let k = 0; k < 3; k++) d[i + k] = pcByte(l + (((c[k] - l) * 310) >> 8) + gloss); },
};
const pc_FRAMES = { silk: [[126, 96, 70], [226, 214, 186]], print: [[238, 228, 204], [150, 44, 34]], cloth: [[44, 66, 120], [236, 232, 220]], lacquer: [[58, 26, 20], [214, 170, 66]] };

function toPainting(scene, medium, q, pal, pat, sky) {
  const { width: w, height: h, data: d } = scene, line = medium === 'print' || medium === 'lacquer' ? pcLines(scene, false) : null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    MEDIUMS[medium](d, i, x, y);
    const v = line ? line[y * w + x] : 0;
    if (v > 0.12) pcMix(d, i, medium === 'print' ? [34, 26, 24] : [224, 182, 80], Math.min(medium === 'print' ? 230 : 190, (v * 270) | 0));
  }
  pcWeather(scene, sky);
  let [frame, inner] = pc_FRAMES[medium];
  if (pal === 1) { frame = [52, 40, 34]; inner = [232, 190, 74]; }
  const W = w + 2 * MOUNT, H = h + 2 * MOUNT, out = { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4, sx = x - MOUNT, sy = y - MOUNT, edge = Math.min(x, y, W - 1 - x, H - 1 - y);
    out.data[o + 3] = 255;
    if (sx >= 0 && sy >= 0 && sx < w && sy < h) { for (let k = 0; k < 3; k++) out.data[o + k] = d[(sy * w + sx) * 4 + k]; continue; }
    const grain = (pnNoise(x >> 1, y) & 7) - 4, shade = edge < 2 ? -40 : edge < 6 ? 14 : 0;
    const ring = (edge >= 12 && edge < 15) || (q >= 2 && edge >= 7 && edge < 9);
    const corner = q >= 1 && Math.min(x, W - 1 - x) < 14 && Math.min(y, H - 1 - y) < 14;
    const dot = pat > 0 && edge >= 3 && edge < 6 && (x + y) % (32 - pat * 4) < 4;
    const c = ring || corner || dot ? inner : frame;
    for (let k = 0; k < 3; k++) out.data[o + k] = pcByte(c[k] + grain + shade);
  }
  return out;
}

const pcCache = new Map();
const PC_CACHE_MAX = 24;
function pictureDesc(rec, { seed = 1, a11y = null } = {}) {
  const from = rec?.kind === 'sketch' ? rec : rec?.from;
  if (!from) return null;
  return { region: from.region, view: from.view, season: from.season, time: from.time, r: from.r, seed, medium: rec.kind, q: rec.q ?? 0, pal: rec.pal ?? 0, pat: rec.pat ?? 0, highContrast: !!a11y?.highContrast, cbSafe: !!a11y?.cbSafe };
}
function renderPicture(desc) {
  const key = JSON.stringify(desc);
  let p = pcCache.get(key);
  if (p) return p;
  const scene = renderScene(desc), sky = WEATHER[desc.region][desc.season]; // the lines are read from the scene as it was before the light, the rain and the mist
  if (desc.medium === 'sketch') p = toSketch(scene, pcLines(scene, true), desc);
  else p = toPainting(scene, desc.medium, desc.q, desc.pal, desc.pat, sky);
  pcCache.set(key, p);
  if (pcCache.size > PC_CACHE_MAX) pcCache.delete(pcCache.keys().next().value);
  return p;
}

const pcSmall = new Map();
let pcBudget = 1;
const pictureFrame = () => { pcBudget = 1; };
function thumbnail(desc, w, h) {
  const key = `${w}x${h}|${JSON.stringify(desc)}`;
  let t = pcSmall.get(key);
  if (t) return t;
  if (pcBudget < 1) return null;
  pcBudget--;
  const p = renderPicture(desc), data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x1 = Math.floor((x * p.width) / w), x2 = Math.floor(((x + 1) * p.width) / w), y1 = Math.floor((y * p.height) / h), y2 = Math.floor(((y + 1) * p.height) / h);
    const sum = [0, 0, 0];
    for (let sy = y1; sy < y2; sy++) for (let sx = x1; sx < x2; sx++) { const i = (sy * p.width + sx) * 4; sum[0] += p.data[i]; sum[1] += p.data[i + 1]; sum[2] += p.data[i + 2]; }
    const n = Math.max(1, (x2 - x1) * (y2 - y1)), o = (y * w + x) * 4;
    data[o] = sum[0] / n; data[o + 1] = sum[1] / n; data[o + 2] = sum[2] / n; data[o + 3] = 255;
  }
  t = { width: w, height: h, data };
  pcSmall.set(key, t);
  if (pcSmall.size > 80) pcSmall.delete(pcSmall.keys().next().value);
  return t;
}

// render/pieces.js
const PIECE_INK = [20, 18, 16], PIECE_LIGHT = [255, 252, 236];
const LOOKS = {
  print: [[[242, 232, 210], [176, 40, 32]], [[240, 218, 148], [112, 70, 22]]],
  cloth: [[[44, 70, 130], [236, 232, 220]], [[134, 42, 52], [236, 192, 72]]],
  silk: [[[206, 222, 212], [60, 92, 84]], [[238, 214, 148], [150, 96, 24]]],
  lacquer: [[[170, 38, 30], [236, 190, 72]], [[34, 28, 30], [236, 190, 72]]],
};
const LOOKS_CB = {
  print: [[[242, 232, 210], [0, 90, 160]], [[240, 218, 148], [150, 80, 0]]],
  cloth: [[[44, 70, 130], [236, 232, 220]], [[110, 60, 20], [250, 200, 80]]],
  silk: [[[206, 222, 230], [30, 70, 130]], [[238, 214, 148], [150, 80, 0]]],
  lacquer: [[[20, 70, 140], [250, 200, 80]], [[34, 28, 30], [250, 200, 80]]],
};
const looksFor = (a11y) => (a11y && a11y.cbSafe ? LOOKS_CB : LOOKS);

const pieceSwatch = (rec, a11y = null) => (rec.kind === 'sketch' ? [236, 228, 208] : looksFor(a11y)[rec.kind] ?? LOOKS.print)[rec.pal === 1 ? 1 : 0][0];
const swatchCss = (rgb) => `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;

const pieceLook = (lang, rec) => {
  if (rec.kind === 'sketch') return Number.isInteger(rec.season) ? sketchWhen(lang, rec) : '';
  const look = t(lang, 'piece.pal.' + (rec.pal === 1 ? 1 : 0)) + (rec.pat > 0 ? ', ' + t(lang, 'piece.pat', { n: rec.pat + 1 }) : '');
  return rec.from && rec.from.region !== rec.region ? `${look}, ${t(lang, 'sketch.from', { region: t(lang, 'region.' + rec.from.region) })}` : look;
};
const viewName = (lang, v) => (v.view === 'landmark' ? t(lang, 'sketch.view.landmark', { landmark: t(lang, 'place.landmark.' + v.region) }) : t(lang, 'sketch.view.' + v.view));
const sketchWhen = (lang, v) => t(lang, 'sketch.when', { season: t(lang, `phase.${v.region}.${v.season}`), time: t(lang, 'sketch.time.' + v.time) });
const pieceName = (lang, rec) => {
  if (rec.kind === 'sketch') return rec.view ? t(lang, 'sketch.name', { view: viewName(lang, rec) }) : t(lang, 'part.sketch');
  const base = t(lang, 'piece.name', { quality: t(lang, 'store.q.' + rec.q), piece: t(lang, 'part.' + rec.kind).toLowerCase() });
  return rec.from ? t(lang, 'sketch.painting', { base, view: viewName(lang, rec.from) }) : base;
};
const pieceLine = (lang, rec) => [pieceName(lang, rec), pieceLook(lang, rec), t(lang, 'region.' + rec.region)].filter(Boolean).join(', ');

const px = (v, k) => Math.round(v * k);
function outlineRect(f, x, y, w, h, fill, ink) {
  fillRect(f, x - 1, y - 1, w + 2, h + 2, ink);
  fillRect(f, x, y, w, h, fill);
}
let pictureSeed = 1;
const setPictureSeed = (seed) => { pictureSeed = seed; };
function blitPicture(f, pic, x0, y0) {
  for (let y = 0; y < pic.height; y++) for (let x = 0; x < pic.width; x++) {
    const px0 = x0 + x, py0 = y0 + y;
    if (px0 < 0 || py0 < 0 || px0 >= f.width || py0 >= f.height) continue;
    const s = (y * pic.width + x) * 4, d = (py0 * f.width + px0) * 4;
    f.data[d] = pic.data[s]; f.data[d + 1] = pic.data[s + 1]; f.data[d + 2] = pic.data[s + 2]; f.data[d + 3] = 255;
  }
}
function sketchDraw(f, cx, cy, rec, a11y, k, ink) {
  const w = Math.max(10, px(32, k)), h = Math.max(8, px(24, k)), x = cx - (w >> 1), y = cy - h - px(3, k);
  outlineRect(f, x - 1, y - 1, w + 2, h + 2, rec.kind === 'sketch' ? [176, 160, 130] : rec.q >= 2 ? [236, 190, 72] : [126, 90, 58], ink);
  fillRect(f, x, y, w, h, [238, 232, 214]);
  const desc = pictureDesc(rec, { seed: pictureSeed, a11y });
  const pic = desc && thumbnail(desc, w, h);
  if (pic) blitPicture(f, pic, x, y);
}

function pieceDraw(f, cx, cy, rec, a11y = null, k = 1) {
  const hc = !!(a11y && a11y.highContrast);
  const [base, acc] = looksFor(a11y)[rec.kind]?.[rec.pal === 1 ? 1 : 0] ?? LOOKS.print[0];
  const ink = hc ? PIECE_LIGHT : PIECE_INK;
  const rim = hc ? PIECE_INK : PIECE_LIGHT;
  if (rec.kind === 'sketch' || rec.from) { sketchDraw(f, cx, cy, rec, a11y, k, ink); return; }
  let top = cy;
  if (rec.kind === 'print') { // a tall sheet with a header bar and block lines
    const w = px(18, k), h = px(26, k), x = cx - (w >> 1), y = cy - h;
    outlineRect(f, x, y, w, h, base, ink);
    fillRect(f, x, y, w, Math.max(2, px(4, k)), acc);
    for (let i = 0; i < 4; i++) fillRect(f, x + 2, y + px(8, k) + i * px(4, k), w - 4 - (i % 2) * px(4, k), Math.max(1, px(2, k)), acc);
    top = y;
  } else if (rec.kind === 'cloth') { // a square with a scalloped hem and stitch crosses
    const w = px(22, k), h = px(22, k), x = cx - (w >> 1), y = cy - h - px(3, k);
    outlineRect(f, x, y, w, h, base, ink);
    for (let i = 0; i < 4; i++) fillTriangle(f, x + i * (w >> 2), y + h, x + (i + 1) * (w >> 2), y + h, x + i * (w >> 2) + (w >> 3), y + h + px(4, k), acc);
    for (const [dx, dy] of [[0.25, 0.3], [0.7, 0.3], [0.48, 0.62]]) { const sx = x + px(w * dx, 1), sy = y + px(h * dy, 1), r = Math.max(2, px(3, k)); drawLine(f, sx - r, sy - r, sx + r, sy + r, acc); drawLine(f, sx - r, sy + r, sx + r, sy - r, acc); }
    top = y;
  } else if (rec.kind === 'silk') { // a hanging scroll: rod on top, roller and knobs below, a wash of hills
    const w = px(14, k), h = px(28, k), x = cx - (w >> 1), y = cy - h - px(4, k);
    outlineRect(f, x, y, w, h, base, ink);
    fillRect(f, x - px(4, k), y - px(3, k), w + px(8, k), Math.max(2, px(3, k)), acc);
    fillRect(f, x - px(4, k), y + h, w + px(8, k), Math.max(2, px(3, k)), acc);
    fillEllipse(f, x - px(4, k), y + h + 1, Math.max(1, px(2, k)), Math.max(1, px(2, k)), ink);
    fillEllipse(f, x + w + px(4, k), y + h + 1, Math.max(1, px(2, k)), Math.max(1, px(2, k)), ink);
    fillTriangle(f, x + 1, y + h - 2, x + (w >> 1), y + px(14, k), x + w - 1, y + h - 2, acc);
    top = y - px(3, k);
  } else { // lacquer: a round plate with a rim and a gold inner ring
    const r = px(12, k), y = cy - r - 1;
    fillEllipse(f, cx, y, r + 1, r + 1, ink);
    fillEllipse(f, cx, y, r, r, rim);
    fillEllipse(f, cx, y, r - 2, r - 2, base);
    fillEllipse(f, cx, y, Math.max(2, px(7, k)), Math.max(2, px(7, k)), acc);
    fillEllipse(f, cx, y, Math.max(1, px(4, k)), Math.max(1, px(4, k)), base);
    top = y - r;
  }
  if (rec.pal === 1) { // the second palette: a small diamond in the top corner
    const dx = cx + px(9, k), dy = top + 2;
    fillTriangle(f, dx - 3, dy, dx + 3, dy, dx, dy - 3, ink); fillTriangle(f, dx - 3, dy, dx + 3, dy, dx, dy + 3, ink);
    fillRect(f, dx - 1, dy - 1, 3, 3, rim);
  }
  for (let i = 0; i < Math.min(5, rec.pat ?? 0); i++) fillRect(f, cx - px(10, k) + i * 4, cy + 2, 2, 2, ink); // the pattern: dots below
  for (let i = 0; i < (rec.q ?? 0); i++) { fillRect(f, cx - 5 + i * 4, cy - 1, 3, 3, ink); fillRect(f, cx - 4 + i * 4, cy, 1, 1, rim); } // the quality: pips on the bottom edge (hand-made has none)
}

function railDraw(f, cx, y, n, slot, hc) {
  const w = (n * slot) >> 1;
  fillRect(f, cx - w - 2, y, 2 * w + 4, 3, hc ? PIECE_LIGHT : [112, 80, 52]);
  fillRect(f, cx - w - 2, y + 3, 2 * w + 4, 1, PIECE_INK);
}
function rackDraw(f, cx, cy, a11y) {
  const hc = !!(a11y && a11y.highContrast);
  const wood = hc ? PIECE_LIGHT : [150, 108, 68];
  for (const dx of [-26, 26]) fillRect(f, cx + dx - 1, cy - 50, 3, 52, PIECE_INK);
  for (const dy of [0, -26]) { fillRect(f, cx - 28, cy + dy, 57, 3, wood); fillRect(f, cx - 28, cy + dy + 3, 57, 1, PIECE_INK); }
  fillRect(f, cx - 28, cy - 52, 57, 3, wood);
}

function pieceItems(state, places) {
  const region = state.player.region;
  const out = [];
  const list = (box) => (box ? state.pieces.list.filter((p) => p.at === box.id).map((p) => ({ kind: p.kind, region: p.region, q: p.q, pal: p.pal, pat: p.pat, ...(p.from ? { from: p.from } : {}), ...(p.kind === 'sketch' ? { view: p.view, season: p.season, time: p.time, r: p.r } : {}) })) : []);
  const home = places.find((p) => p.kind === 'home'), kitchen = places.find((p) => p.kind === 'kitchen'), craft = places.find((p) => p.kind === 'craft');
  const wall = list(containerOfKind(state, 'wall'));
  if (home && wall.length) out.push({ t: 'wall', gx: home.gx, gy: home.gy, pieces: wall });
  const gBox = containerOfKind(state, 'gallery', region), gal = list(gBox);
  if (kitchen && gBox) out.push({ t: 'gallery', gx: kitchen.gx, gy: kitchen.gy, pieces: gal, slots: gBox.slots });
  const rBox = containerOfKind(state, 'rack', region), rack = list(rBox);
  if (craft && rBox) out.push({ t: 'rack', gx: craft.gx, gy: craft.gy, pieces: rack, slots: 8 });
  return out;
}

const isOnShow = (state, p) => isDisplay(containerById(state, p.at));

function pieceLive(frame, depth, world, items, a11y) {
  const hc = !!(a11y && a11y.highContrast);
  const out = [];
  for (const it of items) {
    const rank = tileRank(it.gx, it.gy);
    const [cx, cy] = project(it.gx, it.gy, world.h[it.gy * GRID + it.gx]);
    const box = { x: cx - 64, y: cy - 110, w: 128, h: 130 };
    out.push({ rank: rank + 0.25, run: () => maskedDraw(frame, depth, rank, box, (f) => {
      if (it.t === 'wall') { // the home wall: a row of up to four on the cottage front, a rail above them
        railDraw(f, cx - 4, cy - 23, 4, 14, hc);
        it.pieces.slice(0, 4).forEach((p, i) => pieceDraw(f, cx - 19 + i * 13, cy - 8, p, a11y, 0.45));
      } else if (it.t === 'gallery') { // the plaza gallery by the kitchen: a rail and frames in one or two rows
        const slots = Math.min(6, it.slots ?? it.pieces.length);
        for (let i = 0; i < slots; i++) { // each place has a rail and, while empty, a small frame outline (a shape, not a colour)
          const x = cx + 18 + (i % 3) * 22, y = cy - 34 + Math.floor(i / 3) * 30;
          if (i % 3 === 0) railDraw(f, cx + 40, y - 20, 3, 24, hc);
          if (!it.pieces[i]) { const c = hc ? PIECE_LIGHT : PIECE_INK; fillRect(f, x - 7, y - 16, 15, 1, c); fillRect(f, x - 7, y, 15, 1, c); fillRect(f, x - 7, y - 16, 1, 17, c); fillRect(f, x + 7, y - 16, 1, 17, c); }
        }
        it.pieces.slice(0, 6).forEach((p, i) => pieceDraw(f, cx + 18 + (i % 3) * 22, cy - 34 + Math.floor(i / 3) * 30, p, a11y, 0.6));
      } else { // the workshop rack beside the craft station
        rackDraw(f, cx + 44, cy + 4, a11y);
        it.pieces.slice(0, 8).forEach((p, i) => pieceDraw(f, cx + 44 - 20 + (i % 4) * 13, cy + 2 - Math.floor(i / 4) * 26, p, a11y, 0.38));
      }
    }) });
  }
  return out;
}

const PIECE_ACTION_TYPES = ['sketch', 'sellPiece', 'hangPiece', 'takeDownPiece', 'exhibitPiece', 'givePiece', 'commissionFill'];
const shortWho = (lang, id) => t(lang, 'villager.' + id).split(',')[0];
function pieceResultText(lang, a, before, result) {
  if (a.type === 'sketch') { // the new sketch is not in `before`: it is named from what the action made
    if (!result?.ok) return t(lang, 'sketch.why.' + (typeof result?.reason === 'string' ? result.reason : 'unknownThing'));
    const made = { kind: 'sketch', view: a.view, region: before.player.region };
    return t(lang, result.reason ? 'sketch.did.' + result.reason : 'sketch.did', { piece: pieceName(lang, made) });
  }
  const rec = before.pieces.list.find((p) => p.id === a.piece);
  if (!result || !result.ok) return t(lang, 'piece.why.' + (result && typeof result.reason === 'string' && t(lang, 'piece.why.' + result.reason) !== 'piece.why.' + result.reason ? result.reason : 'unknownThing'));
  const piece = rec ? pieceName(lang, rec) : t(lang, 'piece.generic');
  switch (result.pieceOp) {
    case 'sell': return t(lang, result.atStall ? 'piece.did.sellStall' : 'piece.did.sell', { piece, coins: result.coins });
    case 'hang': return t(lang, 'piece.did.hang', { piece });
    case 'takeDown': return t(lang, result.reason === 'toChest' ? 'piece.did.takeDown.chest' : result.reason === 'toDoorstep' ? 'piece.did.takeDown.doorstep' : 'piece.did.takeDown', { piece });
    case 'exhibit': {
      const c = result.comments && result.comments[0];
      return t(lang, 'piece.did.exhibit', { piece }) + (c ? ' ' + t(lang, 'piece.comment', { who: shortWho(lang, c.villager), line: t(lang, result.festival ? `gallery.fest.${result.festival}.${c.n % 3}` : 'gallery.comment.' + c.n) }) : '');
    }
    case 'give': return t(lang, 'piece.did.give', { piece, who: shortWho(lang, a.villager ?? '') }) + ' ' + t(lang, 'piece.reply', { who: shortWho(lang, a.villager ?? ''), line: t(lang, 'gift.react.' + result.react) });
    case 'commission': return t(lang, 'piece.did.commission', { piece, coins: result.coins }) + (result.reason === 'toChest' || result.reason === 'toDoorstep' ? ' ' + t(lang, result.reason === 'toChest' ? 'ann.toChest' : 'ann.toDoorstep') : '');
    default: return '';
  }
}

const wallPieces = (state) => { const w = containerOfKind(state, 'wall'); return w ? state.pieces.list.filter((p) => p.at === w.id) : []; };
function craftResultText(lang, state, kind, misses, opts = null, sketch = null) {
  const made = craftMade(state, kind, misses, opts, sketch);
  return t(lang, 'craft.result', { piece: pieceName(lang, made), look: pieceLook(lang, made) });
}
function craftMade(state, kind, misses, opts = null, sketch = null) {
  const lim = craftLimits(state), o = /** @type {any} */ (opts ?? {});
  const rec = { kind, q: craftQuality(state, { misses, layer: o.layer === true && lim.layer, seal: o.seal === true && lim.seal }), pal: Math.max(0, Math.min(o.pal ?? 0, lim.pal - 1)), pat: Math.max(0, Math.min(o.pat ?? 0, lim.pat - 1)) };
  const from = sketch ? state.pieces.list.find((p) => p.id === sketch) : null;
  return from ? { ...rec, region: state.player.region, from } : rec;
}
function craftOptionRows(lang, state, opts) {
  const lim = craftLimits(state), o = opts ?? { pal: 0, pat: 0, layer: false, seal: false };
  const on = (b) => t(lang, b ? 'craft.opt.on' : 'craft.opt.off');
  const rows = [];
  if (lim.pal > 1) rows.push({ opt: 'pal', key: 'P', value: o.pal, text: t(lang, 'craft.opt.pal', { v: t(lang, 'piece.pal.' + o.pal), key: 'P' }) });
  if (lim.pat > 1) rows.push({ opt: 'pat', key: 'T', value: o.pat, text: t(lang, 'craft.opt.pat', { v: o.pat + 1, n: lim.pat, key: 'T' }) });
  if (lim.layer) rows.push({ opt: 'layer', key: 'B', value: o.layer, text: t(lang, 'craft.opt.layer', { v: on(o.layer), key: 'B' }) });
  if (lim.seal) rows.push({ opt: 'seal', key: 'M', value: o.seal, text: t(lang, 'craft.opt.seal', { v: on(o.seal), key: 'M' }) });
  return rows;
}
const FRAME_LOOKS = 4;
const frameOf = (q) => Math.max(0, Math.min(FRAME_LOOKS - 1, q | 0));
const frameWord = (lang, q) => t(lang, 'piece.frame.' + frameOf(q));
const FRAME_WOOD = [150, 106, 66], FRAME_GOLD = [236, 190, 72], FRAME_LACQUER = [150, 44, 36];
function pieceFrameDraw(f, cx, y, q, hc) {
  const k = frameOf(q), x0 = cx - 14, y0 = y - 35, w = 28, h = 38;
  const ink = hc ? PIECE_LIGHT : PIECE_INK;
  fillRect(f, x0 - 1, y0 - 1, w + 2, h + 2, ink);
  fillRect(f, x0, y0, w, h, k === 0 ? FRAME_WOOD : k === 1 ? FRAME_LACQUER : FRAME_GOLD);
  fillRect(f, x0 + 3, y0 + 3, w - 6, h - 6, k >= 2 ? FRAME_LACQUER : FRAME_WOOD);
  fillRect(f, x0 + 4, y0 + 4, w - 8, h - 8, [236, 230, 210]); // the mount behind the piece
  if (k >= 1) for (const [bx, by] of [[x0, y0], [x0 + w - 4, y0], [x0, y0 + h - 4], [x0 + w - 4, y0 + h - 4]]) fillRect(f, bx, by, 4, 4, ink); // corner blocks
  if (k >= 3) for (const [bx, by] of [[cx - 1, y0 + 1], [cx - 1, y0 + h - 3]]) fillRect(f, bx, by, 2, 2, FRAME_GOLD); // studs
}
function pieceWallDraw(frame, pieces, a11y, framed = false) {
  const hc = !!(a11y && a11y.highContrast);
  pieces.slice(0, 12).forEach((p, i) => {
    const tier = i < 6 ? 0 : 1, n = i % 6;
    const [cx, cy] = n < 3 ? homeProject(1 + n * 2, 0, 0) : homeProject(0, 1 + (n - 3) * 2, 0); // three on each back wall
    const lift = tier * 36;
    const y = cy - 22 - lift;
    fillRect(frame, cx - 14, y - 34, 28, 2, hc ? PIECE_LIGHT : [112, 80, 52]);
    if (framed) pieceFrameDraw(frame, cx, y, p.q, hc);
    pieceDraw(frame, cx, y, p, a11y, 0.9);
  });
}

// render/furniture.js
const FUR_KINDS = ['stool', 'table', 'mat', 'bench'];
const FUR_INLAY = { mekong: { shape: 'diamond', rgb: [60, 150, 110] }, halong: { shape: 'wave', rgb: [70, 130, 190] }, sapa: { shape: 'zigzag', rgb: [200, 70, 60] }, hue: { shape: 'ring', rgb: [226, 184, 64] } };
const FUR_INK = [30, 26, 24], FUR_GOLD = [236, 190, 72], FUR_LIGHT = [255, 252, 236];
const furnitureLookOf = (state, kind) => (FUR_KINDS.includes(kind) ? ['plain', 'carved', 'fine'][furnitureTier(state)] : 'plain');
const lanternShapeOf = (state, item) => (item.kind === 'lantern' && isOwned(state, 'HO6') ? ['paper', 'star', 'fish', 'paper'][item.rot & 3] : 'paper');

function furnitureDraw(frame, cx, cy0, hw, hpx, tier, region) {
  if (tier < 1) return;
  const hh = hw >> 1, top = cy0 - hpx;
  for (const off of [4, 8]) { // two grooves along the left and right faces
    drawLine(frame, cx - hw + 1, top + off, cx, top + hh + off, FUR_INK);
    drawLine(frame, cx, top + hh + off, cx + hw - 1, top + off, FUR_INK);
  }
  for (let k = -2; k <= 2; k++) fillRect(frame, cx + k * 9 - 1, top - hh + 2 + Math.abs(k), 3, 2, FUR_INK); // the notched edge on top
  if (tier < 2) return;
  const g = FUR_GOLD;
  drawLine(frame, cx - hw, top, cx, top - hh, g); drawLine(frame, cx, top - hh, cx + hw, top, g); drawLine(frame, cx + hw, top, cx, top + hh, g); drawLine(frame, cx, top + hh, cx - hw, top, g);
  const inlay = FUR_INLAY[region] ?? FUR_INLAY.mekong;
  const c = inlay.rgb;
  switch (inlay.shape) {
    case 'diamond': drawLine(frame, cx - 6, top, cx, top - 3, c); drawLine(frame, cx, top - 3, cx + 6, top, c); drawLine(frame, cx + 6, top, cx, top + 3, c); drawLine(frame, cx, top + 3, cx - 6, top, c); fillRect(frame, cx - 1, top - 1, 3, 2, FUR_LIGHT); break;
    case 'wave': for (let x = -8; x <= 8; x++) fillRect(frame, cx + x, top + Math.round(Math.sin(x / 2.2) * 2), 1, 1, c); break;
    case 'zigzag': for (let k = -4; k < 4; k++) drawLine(frame, cx + k * 2, top + (k % 2 ? -2 : 2), cx + k * 2 + 2, top + (k % 2 ? 2 : -2), c); break;
    default: fillEllipse(frame, cx, top, 6, 3, c); fillEllipse(frame, cx, top, 3, 1, FUR_LIGHT); break; // ring
  }
}

function lanternDraw(frame, cx, cy0, shape) {
  const y = cy0 - 26;
  if (shape === 'star') {
    const pts = [];
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 5 : 11; pts.push([Math.round(cx + Math.cos(a) * r), Math.round(y + Math.sin(a) * r)]); }
    for (let k = 0; k < 10; k += 2) { const a = pts[(k + 9) % 10], b = pts[k], c = pts[(k + 1) % 10]; fillTriangle(frame, a[0], a[1], b[0], b[1], c[0], c[1], FUR_GOLD); }
    fillEllipse(frame, cx, y, 6, 6, FUR_GOLD);
    for (let k = 0; k < 10; k++) drawLine(frame, pts[k][0], pts[k][1], pts[(k + 1) % 10][0], pts[(k + 1) % 10][1], FUR_INK);
  } else if (shape === 'fish') {
    fillEllipse(frame, cx - 2, y, 11, 6, [232, 96, 60]);
    fillTriangle(frame, cx + 7, y, cx + 15, y - 6, cx + 15, y + 6, [232, 96, 60]);
    fillRect(frame, cx - 9, y - 2, 2, 2, FUR_INK); // the eye
    drawLine(frame, cx - 2, y - 5, cx - 2, y + 5, FUR_LIGHT); // a band of light
    fillEllipse(frame, cx - 2, y + 7, 3, 1, FUR_INK);
  }
}

// render/upgrades.js
const UPG_DIRS = [[0, -1, 'NE'], [1, 0, 'SE'], [0, 1, 'SW'], [-1, 0, 'NW']];
const UPG_CORNER = { NE: [[0, -15], [30, 0]], SE: [[30, 0], [0, 15]], SW: [[0, 15], [-30, 0]], NW: [[-30, 0], [0, -15]] };
function upgOuterEdges(tiles) {
  const have = new Set(tiles.map(([x, y]) => `${x},${y}`));
  const out = [];
  for (const [x, y] of tiles) for (const [dx, dy, edge] of UPG_DIRS) if (!have.has(`${x + dx},${y + dy}`)) out.push({ gx: x, gy: y, edge });
  return out;
}
const upgPlotTiles = (state, region) => cropTiles(region).filter((c) => isOwned(state, patchNode(region, c.patch)) && groundOf(region, c.x, c.y) === 'soil').map((c) => [c.x, c.y]);
function festivalLanterns(state) {
  const made = houseOf(state).items.filter((i) => i.kind === 'lantern').slice(0, 6).map((i) => lanternShapeOf(state, i));
  while (made.length < 3) made.push('paper');
  return made;
}

function upgradeItems(state, regionId) {
  const out = [];
  const tier = workshopTier(state);
  const craft = stationsOf(regionId).find((s) => s.kind === 'craft');
  const kitchen = stationsOf(regionId).find((s) => s.kind === 'kitchen');
  if (tier > 0 && craft) out.push({ kind: 'awning', gx: craft.gx, gy: craft.gy, level: tier });
  if (isOwned(state, 'CR6') && kitchen) out.push({ kind: 'spice', gx: kitchen.gx, gy: kitchen.gy });
  const home = stationsOf(regionId).find((s) => s.kind === 'home');
  if (home && isOwned(state, 'HO18')) out.push({ kind: 'pantry', gx: home.gx, gy: home.gy, level: isOwned(state, 'HO19') ? 2 : 1 });
  const sites = SITES[regionId] ?? {};
  const at = (id) => sites[id];
  if (at('stall')) out.push({ kind: siteBuilt(state, regionId, 'stall') ? 'stall' : 'marketSpot', gx: at('stall')[0], gy: at('stall')[1] }); // the village market: a plain spot until the stall (VI2) is built there
  if (siteBuilt(state, regionId, 'bench')) out.push({ kind: 'bench', gx: at('bench')[0], gy: at('bench')[1] });
  for (const id of ['lanternA', 'lanternB']) if (siteBuilt(state, regionId, id)) out.push({ kind: 'lantern', gx: at(id)[0], gy: at(id)[1] });
  if (siteBuilt(state, regionId, 'compost')) out.push({ kind: 'compost', gx: at('compost')[0], gy: at('compost')[1], n: compostOf(state) });
  if (siteBuilt(state, regionId, 'shed')) out.push({ kind: 'shed', gx: at('shed')[0], gy: at('shed')[1], n: woodHeld(state) });
  if (siteBuilt(state, regionId, 'pond')) out.push({ kind: 'pond', gx: at('pond')[0], gy: at('pond')[1], n: pondStock(state) });
  if (siteBuilt(state, regionId, 'rack')) { const r = rackFish(state, regionId); out.push({ kind: 'rack', gx: at('rack')[0], gy: at('rack')[1], a: r.fresh, b: r.dried }); }
  const fence = fenceTier(state), hedge = isOwned(state, 'GR6');
  if (fence > 0 || hedge) {
    const edges = upgOuterEdges(upgPlotTiles(state, regionId));
    const gateAt = fence >= 3 ? edges.find((e) => e.edge === 'SE') ?? edges.find((e) => e.edge === 'SW') : null; // the carved gate stands at the first front edge of the plots
    for (const e of edges) {
      const back = e.edge === 'NE' || e.edge === 'NW';
      if (back && hedge) out.push({ kind: 'hedge', gx: e.gx, gy: e.gy, edge: e.edge });
      else if (fence > 0) out.push({ kind: 'fence', gx: e.gx, gy: e.gy, edge: e.edge, level: fence, gate: gateAt === e });
      else if (hedge) out.push({ kind: 'hedge', gx: e.gx, gy: e.gy, edge: e.edge });
    }
  }
  if (isOwned(state, 'LA6') && DITCH_PLOTS[regionId]) for (const e of upgOuterEdges(DITCH_PLOTS[regionId].map(([x, y]) => [x, y]))) out.push({ kind: 'ditch', gx: e.gx, gy: e.gy, edge: e.edge });
  if (isOwned(state, 'WA4')) { const sp = fishSpotsIn(regionId, dateOf(state).phase)[0]; if (sp) out.push({ kind: 'baitpot', gx: sp.at[0], gy: sp.at[1] }); }
  if (isOwned(state, 'WA9')) for (const sp of fishSpotsIn(regionId, dateOf(state).phase)) if (sp.boat) out.push({ kind: 'boat', gx: sp.water[0], gy: sp.water[1], roof: isOwned(state, 'WA10') }); // the skiff lies on the calm water of each boat spot
  if (isOwned(state, 'WA14') && regionId === 'mekong' && siteBuilt(state, regionId, 'pond')) { const part = dayPartOf(state.world.tick); for (const [dx, dy] of DUCK_SPOTS[part]) out.push({ kind: 'farmduck', gx: at('pond')[0], gy: at('pond')[1], dx, dy }); } // the ducks swim to a new place on the pond with each part of the day
  const fest = exhibitionOn(state);
  if (fest && kitchen) out.push(fest === 'tet' ? { kind: 'tetmarket', gx: kitchen.gx, gy: kitchen.gy } : { kind: 'lanternnight', gx: kitchen.gx, gy: kitchen.gy, shapes: festivalLanterns(state) }); // the festival exhibition of the day, over the gallery by the kitchen
  const well = WELLS[regionId];
  if (well) out.push({ kind: 'well', gx: well[0], gy: well[1] }); // amendment 65: always there
  const drop = state.gear.can.drop;
  if (drop && drop.region === regionId) out.push({ kind: 'can', gx: drop.x, gy: drop.y, dx: 0, dy: 4 });
  if (well && isOwned(state, 'LA5')) out.push({ kind: 'pulley', gx: well[0], gy: well[1] });
  return out;
}

function upgradeLive(frame, depth, world, items, a11y) {
  const o = { hc: !!(a11y && a11y.highContrast), cb: !!(a11y && a11y.cbSafe) };
  return items.filter((it) => it.kind === 'ditch' || it.kind === 'pond').map((it) => ({
    rank: tileRank(it.gx, it.gy) + (it.kind === 'ditch' ? -0.45 : 0.3),
    flat: true, // dug into the ground: under everything that stands
    run: () => {
      const [cx, cy] = project(it.gx, it.gy, world.h[it.gy * GRID + it.gx]);
      const [key, make] = it.kind === 'pond' ? [`pond|${it.n}`, () => mkPond(it.n, o)] : [`ditch|${it.edge}`, () => mkDitch(it.edge, o)];
      putMark(frame, depth, tileRank(it.gx, it.gy), key, make, cx, cy, o);
    },
  }));
}

// render/activity.js
const AX_ACTIONS = { water: 'water', waterTree: 'water', harvest: 'pick', pickFruit: 'pick', cutReeds: 'gather', gatherBranch: 'gather', gatherBranches: 'gather', pullWeed: 'gather', work: 'hoe', clear: 'hoe', plant: 'plant', plantSapling: 'plant', prune: 'prune', coppice: 'chop', castNet: 'net', rackHang: 'hangfish', rackTake: 'hangfish', pondHarvest: 'gather', fill: 'fill', canDrop: 'gather', canPick: 'gather', pull: 'catch' };
const AX_TEND = { clearWeeds: 'gather', cleanShore: 'gather', repairBund: 'hoe', repairChannel: 'hoe', mendGarden: 'hoe', plantReed: 'plant', plantTree: 'plant', tendLotus: 'prune' };
const AX_JOBS = { carryWater: ['fill', 'water'], hangPrints: ['hang', 'hang'], moveBoat: ['work', 'work'], gatherReeds: ['gather', 'gather'], rowBoat: ['work', 'work'], dryFish: ['gather', 'hangfish'], hangSilk: ['gather', 'hang'], mendNet: ['work', 'work'], spinThread: ['gather', 'work'], gatherHerbs: ['gather', 'gather'], mendFence: ['gather', 'work'], sweepCourtyard: ['work', 'sweep'], trimLotus: ['work', 'prune'], polishTray: ['work', 'work'], lightLamp: ['work', 'light'] };
const AX_FOLK = { pick: 'pick', trim: 'prune', sow: 'plant', work: 'work', plant: 'plant', fill: 'fill', water: 'water', harvest: 'pick', fish: 'wait', wood: 'gather', reeds: 'gather', sell: 'work', buy: 'work' };
const AX_ORDER = { hoe: [0, 1, 2, 2], chop: [0, 1, 2, 2], net: [0, 1, 2, 2, 2, 2] };
const AX_MS = 1500, AX_CAST_MS = 600;

const axFrame = (act, ms, each) => { const order = AX_ORDER[act]; return order ? order[Math.floor(ms / each) % order.length] : Math.floor(ms / each) % (AP_FRAMES[act] ?? 1); };
const axTurn = (from, to, dir) => Math.sign((to[0] - to[1]) - (from[0] - from[1])) || (dir <= 1 ? 1 : -1);

const createActivity = () => ({ job: null, water: null });

const axStart = (st, act, now, tile, region) => { st.job = { act, born: now, gx: tile[0], gy: tile[1], region }; };

function activityNote(st, action, now, tile, region) {
  const act = action.type === 'tend' ? AX_TEND[action.kind] : Object.hasOwn(AX_ACTIONS, action.type) ? AX_ACTIONS[action.type] : null;
  if (!act) return;
  if (act === 'catch' && !st.water) return;
  axStart(st, act, now, tile, region);
}

function activityJob(st, task, now, tile) {
  const def = AX_JOBS[task.kind];
  if (def) axStart(st, def[task.step ? 1 : 0], now, tile, task.region);
}

function activityView(st, c) {
  const playing = c.mode === 'play';
  if (c.walking || (!playing && c.mode !== 'sit' && c.mode !== 'sketch') || (st.job && (st.job.region !== c.region || st.job.gx !== c.tile[0] || st.job.gy !== c.tile[1]))) { st.job = null; st.water = null; }
  if (c.mode === 'sketch' && c.drawing) return { act: c.bench ? 'benchsketch' : 'sketch', k: c.still ? 0 : Math.floor(c.now / 420) % 2, turn: c.dir <= 1 ? 1 : -1 }; // sketching (FR-51): the board on the knees
  if (c.mode === 'sit') return { act: c.bench ? 'bench' : 'sit', k: 0, turn: c.dir <= 1 ? 1 : -1 };
  if (!playing || c.walking) return null;
  const f = c.fish;
  if (f && f.boat) { st.job = null; st.water = null; } // in the boat: render/boating.js draws them with the rod
  else if (f) {
    st.water = [f.wx, f.wy]; st.job = null;
    const turn = axTurn(c.tile, st.water, c.dir), age = Math.max(0, c.now - f.born);
    const act = f.bitten ? 'bite' : age < AX_CAST_MS && !c.still ? 'cast' : 'wait';
    const k = c.still ? AP_STILL[act] : act === 'cast' ? Math.min(2, Math.floor(age / (AX_CAST_MS / 3))) : Math.floor(age / (act === 'bite' ? 160 : 900)) % 2;
    return { act, k, turn, water: st.water };
  }
  const j = st.job;
  if (!j) return null;
  const ms = Math.max(0, c.now - j.born); // a frame's time stamp can be a little older than the action that started the pose
  if (ms >= AX_MS) { st.job = null; return null; }
  const turn = j.act === 'catch' && st.water ? axTurn(c.tile, st.water, c.dir) : c.dir <= 1 ? 1 : -1;
  return { act: j.act, k: c.still ? AP_STILL[j.act] : axFrame(j.act, ms, j.act === 'catch' ? 300 : 240), turn };
}

function folkActivity(job, v, now, still, routine = null) {
  const act = v.walking ? null : job && !(job.kind === 'work' && routine) ? (Object.hasOwn(AX_FOLK, job.kind) ? AX_FOLK[job.kind] : null) : routine;
  if (!act) return null;
  const phase = now + (v.index ?? 0) * 370;
  return { act, k: still ? AP_STILL[act] : axFrame(act, phase, 600), turn: (v.index ?? 0) % 2 ? -1 : 1 };
}

function drawActLine(frame, at, fx, fy, pose, world, colour = [232, 238, 236]) {
  const tip = pose.water && apTip(pose.act, pose.k, pose.turn);
  if (!tip || pose.act === 'cast' && pose.k < 2) return;
  const [wx, wy] = pose.water, [x, y] = project(wx, wy, world.h[wy * GRID + wx]);
  const [x0, y0] = at(fx + tip[0], fy + tip[1]), [x1, y1] = at(x, y - 15);
  drawLine(frame, x0, y0, x1, y1, colour);
}

// render/mekong.js
let mkDark = null, mkPale = null;
function mkLift(rec, depth) {
  const pad = 32;
  const x0 = Math.max(0, Math.floor(rec.box.x) - pad), y0 = Math.max(0, Math.floor(rec.box.y) - pad);
  const x1 = Math.min(WORLD_W, Math.ceil(rec.box.x + rec.box.w) + pad), y1 = Math.min(WORLD_H, Math.ceil(rec.box.y + rec.box.h) + pad);
  if (x1 <= x0 || y1 <= y0) return null;
  mkDark ??= { width: WORLD_W, height: WORLD_H, data: new Uint8ClampedArray(WORLD_W * WORLD_H * 4) };
  mkPale ??= { width: WORLD_W, height: WORLD_H, data: new Uint8ClampedArray(WORLD_W * WORLD_H * 4) };
  for (const [buf, v] of [[mkDark, 0], [mkPale, 255]]) for (let y = y0; y < y1; y++) {
    buf.data.fill(v, (y * WORLD_W + x0) * 4, (y * WORLD_W + x1) * 4);
    for (let i = (y * WORLD_W + x0) * 4 + 3, end = (y * WORLD_W + x1) * 4; i < end; i += 4) buf.data[i] = 255;
  }
  rec.draw(mkDark);
  rec.draw(mkPale);
  const w = x1 - x0, h = y1 - y0, data = new Uint32Array(w * h), d = mkDark.data, p = mkPale.data;
  for (let y = 0; y < h; y++) for (let x = 0, di = (y0 + y) * WORLD_W + x0, i = di * 4; x < w; x++, i += 4, di++) {
    const a = Math.max(0, Math.min(255, 255 - (p[i + 1] - d[i + 1])));
    if (a <= 3 || (depth && depth[di] > rec.rank)) continue;
    const k = 255 / a;
    data[y * w + x] = ((a << 24) | (Math.min(255, Math.round(d[i + 2] * k)) << 16) | (Math.min(255, Math.round(d[i + 1] * k)) << 8) | Math.min(255, Math.round(d[i] * k))) >>> 0;
  }
  return raFinish(w, h, x0, y0, data);
}

function mkEnlarged(frame, s, cam, zoom) {
  const dst = new Uint32Array(frame.data.buffer, frame.data.byteOffset, frame.width * frame.height);
  const fx0 = Math.max(0, Math.ceil(((s.ox - cam.x) * zoom) / 100)), fx1 = Math.min(frame.width, Math.ceil(((s.ox + s.w - cam.x) * zoom) / 100));
  const fy0 = Math.max(0, Math.ceil(((s.oy - cam.y) * zoom) / 100)), fy1 = Math.min(frame.height, Math.ceil(((s.oy + s.h - cam.y) * zoom) / 100));
  for (let y = fy0; y < fy1; y++) {
    const r = cam.y + Math.floor((y * 100) / zoom) - s.oy, a = s.span[2 * r], b = s.span[2 * r + 1];
    if (b <= a) continue;
    for (let x = fx0; x < fx1; x++) {
      const c = cam.x + Math.floor((x * 100) / zoom) - s.ox;
      if (c >= a && c < b) raOver(dst, y * frame.width + x, s.data[r * s.w + c]);
    }
  }
}

function mkMarks(frame, marks, depth, cam, zoom) {
  for (const m of marks) {
    const hide = depth ? (px, py) => depth[(cam.y + Math.floor((py * 100) / zoom)) * WORLD_W + cam.x + Math.floor((px * 100) / zoom)] > m.rank : null;
    raBlit(frame, raSprite(`mk|${m.key}`, zoom / 100, m.opts, m.make), Math.ceil(((m.x - cam.x) * zoom) / 100), Math.ceil(((m.y - cam.y) * zoom) / 100), hide);
  }
}

function mkRun(world, frame, depth, cam, zoom, run) {
  world.capture = [];
  world.marks = [];
  run();
  const lifted = world.capture, marks = world.marks;
  delete world.capture;
  delete world.marks;
  mkMarks(frame, marks, depth, cam, zoom);
  for (const rec of lifted) { const s = mkLift(rec, depth); if (s) mkEnlarged(frame, s, cam, zoom); }
}

const mkWaterMasks = new WeakMap();
function mkFlatWater(baked, depth, world) {
  let m = mkWaterMasks.get(baked);
  if (m) return m;
  m = new Uint8Array(WORLD_W * WORLD_H);
  for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) {
    const i = gy * GRID + gx;
    if (world.kind[i] !== 'water' || world.h[i] > 0) continue; // a raised stream (Sa Pa's upper steps) does stand in front of what is below it
    const [cx, cy] = project(gx, gy, world.h[i]), rank = tileRank(gx, gy);
    for (let dy = -16; dy <= 16; dy++) {
      const half = 32 - 2 * Math.abs(dy), row = (cy + dy) * WORLD_W;
      for (let dx = -half; dx <= half; dx++) if (depth[row + cx + dx] === rank) m[row + cx + dx] = 1;
    }
  }
  mkWaterMasks.set(baked, m);
  return m;
}

function mkStep(fy, walking, reducedMotion) { return walking && !reducedMotion ? Math.floor(fy / 4) & 3 : -1; }

const MK_NEAR = 3;
const mkSide = (v, player, or) => Math.sign((player[0] - v.gx) - (player[1] - v.gy)) || or;

function mkVillagerView(v, playerTile) {
  const still = (v.index ?? 0) % 2 ? -1 : 1;
  if (!playerTile) return { view: 'front', turn: still };
  const dx = playerTile[0] - v.gx, dy = playerTile[1] - v.gy;
  if (!(dx || dy) || (!v.talking && Math.max(Math.abs(dx), Math.abs(dy)) > MK_NEAR)) return { view: 'front', turn: still };
  const level = Math.abs(dx + dy) * 3 <= Math.abs(dx - dy), above = dx + dy < 0;
  return { view: level || above ? 'side' : 'front', turn: mkSide(v, playerTile, still) };
}

const mkActTurn = (v, playerTile) => (playerTile && Math.max(Math.abs(playerTile[0] - v.gx), Math.abs(playerTile[1] - v.gy)) <= MK_NEAR ? mkSide(v, playerTile, v.act.turn) : v.act.turn);

function mkStanding(view, scenery, cam, zoom) {
  const opts = { hc: !!view.a11y.highContrast, cb: !!view.a11y.cbSafe };
  return (scenery?.list ?? []).map((t) => ({ rank: t.rank, draw: (frame) => raBlit(frame, raSprite(t.key, zoom / 100, opts, t.make), Math.ceil(((t.x - cam.x) * zoom) / 100), Math.ceil(((t.y - cam.y) * zoom) / 100)) }));
}

const MK_UPGRADES = {
  awning: (u, o) => [`aw|${u.level}`, () => mpAwning(u.level, o)],
  spice: (u, o) => ['spice', () => mpSpice(o)],
  pantry: (u, o) => [`pantry|${u.level}`, () => mpPantry(u.level, o)],
  stall: (u, o) => ['stall', () => mpMarketStall(o)],
  marketSpot: (u, o) => ['spot', () => mpMarketSpot(o)],
  bench: () => ['bench', () => mpBench()],
  lantern: (u, o) => ['lamp', () => mpLamp(o)],
  compost: (u) => [`compost|${Math.min(5, u.n)}`, () => mpCompost(u.n)],
  shed: (u) => { const rows = Math.min(4, Math.ceil(u.n / 3)); return [`shed|${rows}`, () => mpShed(rows)]; },
  rack: (u) => [`rack|${Math.min(5, u.a)}|${Math.min(5, u.b)}`, () => mpFishRack(u.a, u.b)],
  pulley: () => ['pulley', () => mpPulley()],
  can: () => ['can', () => mpCanProp()],
  tetmarket: (u, o) => ['tet', () => mpTetMarket(o)],
  lanternnight: (u, o) => [`night|${u.shapes.join()}`, () => mpLanternNight(u.shapes, o)],
  baitpot: (u, o) => ['bait', () => mpBaitPot(o)],
  boat: (u) => [`skiff|${u.roof ? 1 : 0}`, () => mpSkiff(!!u.roof)],
  farmduck: () => ['duck', () => thDuck(0)],
  fence: (u, o) => [`fence|${u.edge}|${u.level}|${u.gate ? 1 : 0}`, () => mpFence(u.edge, u.level, u.gate, o)],
  hedge: (u, o) => [`hedge|${u.edge}`, () => mpHedge(u.edge, o)],
};
function mkJobProp(prop, state, o) {
  const done = state === 'done';
  if (prop === 'bucket') return state === 'current' ? ['well', () => mpWell()] : null;
  if (prop === 'paddy') return [`paddy|${done}`, () => mpPaddy(done, o)];
  if (prop === 'pole') return [`pole|${done}`, () => mpPole(done, o)];
  if (prop === 'reeds') return [`cut|${done}`, () => mpReedStand(done)];
  if (prop === 'boat') return state === 'current' ? ['jobboat', () => mpJobBoat()] : null;
  return prop === 'landing' ? ['landing', () => mpLanding()] : spJobProp(prop, state, o) ?? hlJobProp(prop, state) ?? huJobProp(prop, state);
}

function mkProps(view, depth, cam, zoom) {
  const out = [], world = view.world, a11y = view.a11y, o = { hc: !!a11y.highContrast, cb: !!a11y.cbSafe };
  const [boatKey, boat] = view.regionId === 'halong' ? ['hj|skiff', hlSkiff] : ['jobboat', mpJobBoat];
  const hideFrom = (rank) => (px, py) => depth[(cam.y + Math.floor((py * 100) / zoom)) * WORLD_W + cam.x + Math.floor((px * 100) / zoom)] > rank; // baked scenery nearer the viewer
  const add = (rank, key, make, wx, wy, behind = null) => out.push({ rank, draw: (frame) => raBlit(frame, raSprite(`mp|${key}`, zoom / 100, o, make), Math.ceil(((wx - cam.x) * zoom) / 100), Math.ceil(((wy - cam.y) * zoom) / 100), behind !== null && depth ? hideFrom(behind) : null) });
  const at = (gx, gy) => project(gx, gy, world ? world.h[gy * GRID + gx] : 0);
  if (!o.hc) SPOT_TILES.forEach(([gx, gy], i) => { // high contrast keeps the plain crate with its halo (styles/iso.js drawInteractive), which is tested for contrast
    if ((view.retiredSpots ?? []).includes(i)) return;
    const [x, y] = project(gx, gy, 0);
    add(tileRank(gx, gy), 'crate', () => mpCrate(o), x, y);
  });
  const sway = a11y.reducedMotion ? 0 : (view.tick % 8 < 4 ? 0 : 1);
  for (const it of view.land ?? []) {
    const [x, y] = at(it.gx, it.gy), rank = tileRank(it.gx, it.gy);
    if (it.t === 'tree') add(rank + 0.5, `orchard|${it.stage}|${it.fruiting}|${it.blossom}|${sway}`, () => mpOrchard(it.stage, it.fruiting, it.blossom, sway, o), x, y);
    else if (it.t === 'fruit') add(rank + 0.5, 'fruit', () => mpFruitBunch(o), x, y);
    else if (it.t === 'ground' && !it.locked && (it.ground === 'raft' || it.ground === 'pot')) add(rank / 4096 - 1, `bed|${it.ground}|${it.soil}`, () => (it.ground === 'raft' ? hlRaftBed(it.soil) : huPotBed(it.soil)), x, y, rank); // part of the ground: under everything that stands, and the walk's posts and rails in front stay in front
    if (it.t === 'ground' && it.crop) {
      const c = it.crop, look = CROP_LOOK[c.crop] ?? 'leaf', stage = c.ripe ? 3 : c.stage;
      const draw = look === 'seaweed' || look === 'oyster' ? hlRaftCrop : look === 'lotus' || look === 'tea' ? huCrop : mpCrop, make = () => draw(look, stage, c.ripe, sway, o);
      add(rank + 0.25, `crop|${look}|${stage}|${c.ripe}|${sway}`, make, x, y);
    }
  }
  const crew = view.crew && view.crew.k >= 1 ? view.crew : null;
  for (const u of view.upgrades ?? []) {
    const def = MK_UPGRADES[u.kind];
    if (!def || (crew && u.kind === 'boat' && u.gx === crew.gx && u.gy === crew.gy)) continue; // ditch and pond lie in the ground; the boat sat in is drawn with its rower
    const [x, y] = at(u.gx, u.gy), back = u.edge === 'NE' || u.edge === 'NW', [key, make] = def(u, o);
    add(tileRank(u.gx, u.gy) + (u.edge ? (back ? -0.25 : 0.45) : u.kind === 'farmduck' ? 0.4 : 0.3), key, make, x + (u.dx ?? 0), y + (u.dy ?? 0));
  }
  for (const s of view.taskSpots ?? []) {
    const { water, moored } = stopOnWater(view.regionId, s.gx, s.gy), [gx, gy] = water ?? [s.gx, s.gy], made = mkJobProp(s.prop, s.state, o);
    if (made) add(tileRank(gx, gy) - 0.5, made[0], made[1], ...at(gx, gy));
    if (moored && s.state === 'done' && !view.rowing) add(tileRank(moored[0], moored[1]) - 0.45, boatKey, () => boat(), ...at(moored[0], moored[1]));
  }
  if (view.tow) { const t = towAt(world, view.tow.path, view.tow.s); add(tileRank(t.gx, t.gy) - 0.4, boatKey, () => boat(), t.x, t.y); }
  return out;
}

function mkPeople(view, depth, flat, cam, zoom) {
  const out = [], scale = zoom / 100, a11y = view.a11y, still = !!a11y.reducedMotion;
  const at = (wx, wy) => [Math.ceil(((wx - cam.x) * zoom) / 100), Math.ceil(((wy - cam.y) * zoom) / 100)];
  const put = (rank, sprite, wx, wy) => out.push({ rank, draw: (frame) => {
    const [x, y] = at(wx, wy);
    const hide = depth ? (px, py) => { const i = (cam.y + Math.floor((py * 100) / zoom)) * WORLD_W + cam.x + Math.floor((px * 100) / zoom); return depth[i] > rank && !(flat && flat[i]); } : null;
    raBlit(frame, sprite(scale), x, y, hide);
  } });
  const p = view.player;
  const crew = view.crew && view.crew.k >= 1 ? view.crew : null; // seated in a boat (amendment 72): drawn with the boat
  if (crew) {
    const face = crew.face < 0 ? -1 : 1, hc = !!a11y.highContrast, cb = !!a11y.cbSafe, rowing = crew.mode === 'row';
    const u = crew.stroke === null || crew.stroke === undefined ? null : Math.floor(crew.stroke * 16) / 16;
    const eyes = view.regionId === 'mekong', key = rowing ? `bk|row|${u}|${eyes}` : `bk|fish|${crew.roof ? 1 : 0}`;
    put(crew.rank - 0.35, (s) => raSprite(key, s, { hc, cb, mirror: face < 0 }, () => (rowing ? bkRowing(ppLook('player', cb), u, eyes) : bkFishing(ppLook('player', cb), !!crew.roof))), crew.x, crew.y);
    if (!rowing && crew.float) out.push({ rank: crew.rank - 0.34, draw: (frame) => {
      const [x0, y0] = at(crew.x + BK_ROD_TIP[0] * face, crew.y + BK_ROD_TIP[1]), [x1, y1] = at(crew.float[0], crew.float[1] - 15);
      drawLine(frame, x0, y0, x1, y1, [232, 238, 236]);
    } });
  } else if (p && view.act) { // at work, fishing or sitting (render/activity.js): in front of what grows on their own tile
    const a = view.act, rank = p.rank + 0.35;
    put(rank, (s) => paFigure('player', a.act, a.k, a.turn, a11y, s), p.fx, p.fy);
    if (a.water) out.push({ rank: rank + 0.01, draw: (frame) => drawActLine(frame, at, p.fx, p.fy, a, view.world) });
  } else if (p) {
    const held = view.carry ? { carry: view.carry.prop, n: view.carry.n } : view.can ? { carry: 'can' } : {};
    const step = mkStep(p.fy, p.walking, still);
    const o = { ...ppFacing(p.dir), step, ...held };
    put(p.rank, (s) => ppFigure('player', o, a11y, s), p.fx, p.fy + (step < 0 ? p.bob : 0) + (view.sitting ? 6 : 0));
  }
  for (const v of view.villagers ?? []) {
    const [fx, fy] = v.errand ? [v.fx, v.fy] : placeFoot(view.world, v);
    const walking = !!(v.errand && v.walking);
    if (v.act && !walking && !v.talking) { const turn = mkActTurn(v, view.playerTile); put(tileRank(v.gx, v.gy) + 0.35, (s) => paFigure(v.id, v.act.act, v.act.k, turn, a11y, s), fx, fy); continue; } // one who is talked to stops work
    const o = walking ? { ...ppFacing(v.wdir), step: mkStep(fy, true, still) } : { ...mkVillagerView(v, view.playerTile), step: -1 };
    put(tileRank(v.gx, v.gy), (s) => ppFigure(v.id, o, a11y, s), fx, fy + (still || walking ? 0 : (v.bob ?? 0)));
  }
  return out;
}

function mkScene(baked, view, cam, zoom, w, h, parts) {
  const scenery = baked.scenery ?? null;
  const world = cloneBuffer(scenery ? scenery.ground : baked), depth = scenery ? scenery.depth : depthMapOf(baked) ?? null, flat = depth && view.world ? mkFlatWater(baked, depth, view.world) : null;
  world.marks = [];
  parts.flat(world);
  const marks = world.marks;
  delete world.marks;
  const frame = enlargeCrop(world, cam.x, cam.y, w, h, zoom);
  mkMarks(frame, marks, depth, cam, zoom);
  const list = mkStanding(view, scenery, cam, zoom).concat(mkProps(view, depth, cam, zoom), mkPeople(view, depth, flat, cam, zoom));
  for (const d of parts.standing(world)) list.push({ rank: d.rank, draw: (f) => mkRun(world, f, depth, cam, zoom, d.run) });
  list.sort((a, b) => a.rank - b.rank);
  for (const d of list) d.draw(frame);
  if (parts.top) mkRun(world, frame, depth, cam, zoom, () => parts.top(world));
  return frame;
}

// render/scene.js
const PLAYER_TILE = [7, 9];

function drawFestival(frame, tick, a11y, avoid) {
  const sway = a11y.reducedMotion ? 0 : (tick % 4 < 2 ? 0 : 1), hc = !!a11y.highContrast;
  for (let i = 0; 40 + i * 58 + 24 <= frame.width; i++) {
    const x = 40 + i * 58, y = 6 + ((i % 2) * 6) + sway;
    if (avoid && x + 20 + 4 > avoid.x && x - 4 < avoid.x + avoid.w) continue;
    fillRect(frame, x + 9, 0, 2, y, [70, 54, 40]); // its string
    raBlit(frame, raSprite(`mk|lantern|${i % 3}`, 1, { hc }, () => mkLantern(i % 3)), x + 10, y);
    coverText(frame, x, 0, 20, y + 30);
  }
}

function hudRect(view) {
  if (view.hideHud || view.hud === 'hidden') return null;
  const sc = view.textScale ?? 1;
  if (view.hudCompact || view.hud === 'compact') return { x: 12, y: 12, w: Math.min(FRAME_W - 24, textWidth(view.compactLine ?? '', sc) + 28), h: LINE * sc + 12 };
  const lines = view.lines ?? [];
  const widest = Math.max(textWidth(view.subtitle, sc), ...lines.map((l) => textWidth(l, sc)));
  return { x: 12, y: 12, w: Math.min(FRAME_W - 24, Math.max(240, widest + 28)), h: 6 + (1 + lines.length) * LINE * sc + 4 + 6 };
}

function composeFrame(baked, view) {
  const cam = view.camera ? clampCamera(view.camera.x, view.camera.y, view.camera.zoom ?? 100, view.camera) : cameraOnTile(START_TILE[0], START_TILE[1]);
  const zoom = cam.zoom ?? 100, fw = cam.fw ?? VIEW_W, fh = cam.fh ?? VIEW_H; // a phone's frame has the shape of its screen
  const frame = mkScene(baked, view.player ? view : fixedView(view), cam, zoom, fw, fh, villageParts(baked, view)); // the village's people and things are drawn at the screen's scale (render/mekong.js)
  applyDaylight(frame, baked, cam, view); // the hour's light (amendment 71): over the village only, before the chips and the panels
  if (view.player) for (const v of view.villagers ?? []) { // the job bubble over a giver keeps its size and its colour: drawn last, after the hour's light, its tip at the same spot
    if (!v.offer) continue;
    const [wx, wy] = v.errand ? [v.fx, v.fy] : placeFoot(view.world, v);
    const [sx, sy] = toScreen(cam, wx, wy - 56);
    drawOfferMark(frame, sx, sy + 56 + (view.a11y.reducedMotion ? 0 : (v.bob ?? 0)), view.a11y, view.tick);
  }
  if (view.player && view.label) drawPlaceLabel(frame, view.a11y, view.world, view.label.place, view.label.text, view.label.strong, cam, view.labelScale ?? 1); // a name chip is drawn in frame pixels, so it can be kept on screen
  return finishFrame(frame, view);
}

function fixedView(view) {
  const [fx, fy] = project(PLAYER_TILE[0], PLAYER_TILE[1], 0);
  return { ...view, player: { fx, fy, rank: tileRank(PLAYER_TILE[0], PLAYER_TILE[1]), dir: 1, bob: view.a11y.reducedMotion || view.sitting ? 0 : -(view.tick % 2), walking: false } };
}

function villageLive(frame, baked, view) {
  const S = STYLES[view.regionId];
  const depth = depthMapOf(baked), world = view.world;
  const pulse = view.a11y.reducedMotion ? 0 : (view.tick % 4 < 2 ? 0 : 1);
  const retired = view.retiredSpots ?? []; // the Clear-weeds crate is not a place any more where weeds sprout at random (decision D7)
  const live = SPOT_TILES.map(([sx, sy], i) => (retired.includes(i) || !view.a11y.highContrast ? null : /** @type {{ rank: number, flat?: boolean, run: () => void }} */ ({ rank: tileRank(sx, sy), run: () => {
    const [x, y] = S.interactiveSpots[i];
    maskedDraw(frame, depth, tileRank(sx, sy), { x: x - 28, y: y - 34, w: 56, h: 56 }, (f) => S.drawInteractive(f, x, y - 6, view.a11y));
  } }))).filter((x) => x !== null);
  if (view.land && view.land.length) live.push(...landLive(frame, depth, world, view.land, view.a11y)); // the soil of every plot (live, never baked); crops and trees are drawn by render/mekong.js
  if (view.fish && (view.fish.spots.length || view.fish.float)) live.push(...fishLive(frame, depth, world, view.fish, view.a11y)); // the float, net posts and hook marks of fishing (live, never baked)
  if (view.upgrades && view.upgrades.length) live.push(...upgradeLive(frame, depth, world, view.upgrades, view.a11y)); // the pond and the ditches the tree dug; what stands is drawn by render/mekong.js
  if (view.pieces && view.pieces.length) live.push(...pieceLive(frame, depth, world, view.pieces, view.a11y)); // hung and exhibited pieces: the home wall, the gallery and the workshop rack (live, never baked; they never fade)
  if (view.taskSpots && view.taskSpots.length) live.push(...taskItems(frame, depth, world, view.taskSpots, view)); // where to stand for an accepted job (amendment 36)
  live.sort((a, b) => a.rank - b.rank);
  const under = () => {
    const hc = !!view.a11y.highContrast;
    for (const d of live) if (d.flat) d.run();
    if (view.hover) drawMarker(frame, depth, world, view.hover.gx, view.hover.gy, view.hoverPick ? 'pick' : 'hover', 0, hc); // `hoverPick`: the pointer is over something that answers a click (item, neighbour, station, job stop)
    if (view.marker) drawMarker(frame, depth, world, view.marker.gx, view.marker.gy, 'go', pulse, hc);
    if (view.cue) drawMarker(frame, depth, world, view.cue.gx, view.cue.gy, 'blocked', 0, hc);
    if (view.ring) drawMarker(frame, depth, world, view.ring.gx, view.ring.gy, 'focus', 0, hc);
    for (const m of view.moveSpots ?? []) drawMarker(frame, depth, world, m.gx, m.gy, 'place', pulse, hc); // the free spots a trace being moved can go to (design 9B)
  };
  const over = () => { if (view.fx) landFx(frame, depth, world, view.fx, view.a11y); }; // the little mark of a land verb just done
  return { live, under, over };
}

function villageParts(baked, view) {
  let made = null;
  return {
    flat: (frame) => {
      if (view.player) { made = villageLive(frame, baked, view); made.under(); return; }
      const S = STYLES[view.regionId], depth = depthMapOf(baked); // the fixed headless view: the usable items only
      made = { live: S.interactiveSpots.map(([x, y], i) => ({ rank: tileRank(SPOT_TILES[i][0], SPOT_TILES[i][1]), run: () => maskedDraw(frame, depth, tileRank(SPOT_TILES[i][0], SPOT_TILES[i][1]), { x: x - 28, y: y - 34, w: 56, h: 56 }, (f) => S.drawInteractive(f, x, y - 6, view.a11y)) })), over: () => {} };
    },
    standing: () => made.live.filter((d) => !d.flat),
    top: () => made.over(),
  };
}

function composeWorld(baked, view, later = false) {
  const all = mkScene(baked, view.player ? view : fixedView(view), { x: 0, y: 0 }, 100, WORLD_W, WORLD_H, villageParts(baked, view));
  if (!later && view.player) for (const v of view.villagers ?? []) if (v.offer) { const [x, y] = v.errand ? [v.fx, v.fy] : placeFoot(view.world, v); drawOfferMark(all, x, y + (view.a11y.reducedMotion ? 0 : (v.bob ?? 0)), view.a11y, view.tick); }
  return all;
}

const timeIconX = (line, col, sc) => 22 + textWidth([...line].slice(0, col - 2).join(''), sc) + Math.round(4 * sc);

function drawTimeIcon(frame, x, y, sc, kind, ink) {
  const dot = (dx, dy) => fillRect(frame, x + Math.round(dx * sc), y + Math.round(dy * sc), Math.ceil(sc), Math.ceil(sc), ink);
  if (kind === 'night') {
    for (let dy = 0; dy < 11; dy++) for (let dx = 0; dx < 11; dx++) if (Math.hypot(dx - 5, dy - 5) <= 5 && Math.hypot(dx - 8, dy - 3) > 4) dot(dx, dy);
    return;
  }
  if (kind === 'day') {
    for (let dy = 2; dy < 9; dy++) for (let dx = 2; dx < 9; dx++) if (Math.hypot(dx - 5, dy - 5) <= 3) dot(dx, dy);
    for (const [dx, dy] of [[5, 0], [5, 10], [0, 5], [10, 5], [1, 1], [9, 1], [1, 9], [9, 9]]) dot(dx, dy);
    return;
  }
  for (let dy = 4; dy < 9; dy++) for (let dx = 1; dx < 10; dx++) if (Math.hypot(dx - 5, dy - 8) <= 4) dot(dx, dy);
  for (let dx = 0; dx < 11; dx++) dot(dx, 10);
  const up = kind === 'sunrise';
  for (let dy = 0; dy < 3; dy++) dot(5, dy);
  for (const [dx, dy] of up ? [[4, 1], [6, 1], [3, 2], [7, 2]] : [[4, 1], [6, 1], [3, 0], [7, 0]]) dot(dx, dy);
}

function finishFrame(frame, view) {
  const box = hudRect(view);
  if (view.festival) drawFestival(frame, view.tick, view.a11y, box);
  if (!box) return frame;
  const sc = view.textScale ?? 1;
  const ink = inkFor(view.a11y, view.textColor);
  panelFor(frame, view.regionId, box.x, box.y, box.w, box.h, view.a11y);
  if (view.hudCompact || view.hud === 'compact') { // one slim line (coins and day): leaves the scenery clear
    drawText(frame, view.compactLine ?? '', 22, 18, ink, sc, box.w - 20);
    if (view.timeIcon) drawTimeIcon(frame, timeIconX(view.compactLine ?? '', view.timeIcon.compactCol, sc), 18, sc, view.timeIcon.kind, ink);
    return frame;
  }
  const lines = view.lines ?? [];
  const step = LINE * sc;
  drawText(frame, view.subtitle, 22, 18, ink, sc, box.w - 20);
  lines.forEach((l, i) => drawText(frame, l, 22, 18 + step + 4 + i * step, ink, sc, box.w - 20));
  if (view.timeIcon) drawTimeIcon(frame, timeIconX(lines[0] ?? '', view.timeIcon.col, sc), 18 + step + 4, sc, view.timeIcon.kind, ink);
  return frame;
}

// render/homeparts.js
const HP_INK = [24, 20, 18], HP_WHITE = [255, 255, 255], HP_BLACK = [0, 0, 0];
const hpShade = (c, k) => c.map((q) => Math.max(0, Math.min(255, Math.round(q * k))));
const HP_REGION = {
  mekong: { wood: [186, 150, 88], woodD: [128, 98, 56], mat: [[168, 184, 96], [204, 200, 120]], matB: [92, 126, 70], lamp: [236, 150, 70] },
  halong: { wood: [160, 150, 134], woodD: [104, 98, 90], mat: [[210, 190, 140], [236, 222, 176]], matB: [60, 110, 150], lamp: [232, 110, 60] },
  sapa: { wood: [122, 84, 52], woodD: [76, 52, 32], mat: [[170, 60, 56], [40, 56, 110]], matB: [236, 226, 200], lamp: [226, 96, 70] },
  hue: { wood: [140, 66, 46], woodD: [88, 40, 30], mat: [[196, 52, 44], [226, 184, 64]], matB: [30, 24, 22], lamp: [214, 60, 50] },
};
const HP_GOLD = [226, 184, 64], HP_IRON = [96, 104, 120];
const hpFaces = (rot) => ({ u: rot < 2 ? 1 : 0, v: rot === 0 || rot === 3 ? 1 : 0 });

const hpCraftCol = (cb) => ({
  paper: [242, 232, 210], sun: [235, 190, 60], reed: cb ? [30, 110, 150] : [70, 130, 70], water: [60, 80, 150],
  indigo: [28, 40, 90], red: cb ? [214, 112, 20] : [170, 50, 60], white: [240, 236, 225],
  mist: [190, 200, 206], sea: [96, 130, 130], karst: cb ? [30, 60, 90] : [60, 70, 66],
  base: [30, 24, 22], lacred: cb ? [214, 112, 20] : [168, 40, 34], lotus: [236, 170, 190],
});
const HP_PATTERNS = {
  print: ['......S.', '...G.SSS', '.G.G..S.', '.G.G.G..', '.G.G.G.G', 'GGGGGGGG', 'wwwwwwww', 'WWWWWWWW'],
  cloth: ['rwrwrwrwrwrwrwrw', 'iiiiiiiiiiiiiiii', 'iirriiiirriiiirr', 'irwwrirwwrirwwri', 'iirriiiirriiiirr', 'iiiiiiiiiiiiiiii', 'rwrwrwrwrwrwrwrw', 'iiiiiiiiiiiiiiii'],
  silk: ['mmmmmmmmmmmmmmmm', 'mmmmkmmmmmmmkmmm', 'mmmkkkmmmmmkkkmm', 'mmkkkkkmmmkkkkkm', 'mkkkkkkkmkkkkkkk', 'ssssssssssssssss', 'sSsSsSsSsSsSsSsS', 'ssssssssssssssss'],
  lacquer: ['bbbbbbbb', 'bbbllbbb', 'bblrrlbb', 'blrrrrlb', 'bbrrrrbb', 'bbbgbbbb', 'bbgggggb', 'bbbbbbbb'],
};
const hpPatternCol = (ch, cc) => ({ S: cc.sun, G: cc.reed, w: cc.water, W: hpShade(cc.water, 0.8), r: cc.red, i: cc.indigo, m: cc.mist, k: cc.karst, s: cc.sea, b: cc.base, l: cc.lotus, g: HP_GOLD })[ch] ?? null;

const HP_RT = Math.SQRT2;

function hpScene(frame, item, p, o) {
  const rot = item.rot & 3, lw = p.w, lh = p.h;
  const W = (u, v) => (rot === 0 ? [u, v] : rot === 1 ? [lh - v, u] : rot === 2 ? [lw - u, lh - v] : [v, lw - u]);
  const S = (x, y, z) => [Math.round(HOME_ORIGIN_X + (item.gx + x - item.gy - y) * 32), Math.round(HOME_ORIGIN_Y + (item.gx + x + item.gy + y) * 16 - z)];
  const P = (u, v, z) => { const [x, y] = W(u, v); return S(x, y, z); };
  const ink = o.sel ? HP_WHITE : o.hc ? HP_BLACK : HP_INK;
  const ops = [];
  const add = (lay, key, z, fn) => ops.push({ lay, key, z, fn });
  const edge = (a, b, c) => {
    drawLine(frame, a[0], a[1], b[0], b[1], c);
    if (o.hc || o.sel) { drawLine(frame, a[0] + 1, a[1], b[0] + 1, b[1], c); drawLine(frame, a[0], a[1] + 1, b[0], b[1] + 1, c); }
  };
  const outline = (pts, c = ink) => { for (let i = 0; i < pts.length; i++) edge(pts[i], pts[(i + 1) % pts.length], c); };
  const flat = (pts, col, line = true) => { fillPolyShaded(frame, pts, () => col); if (line) outline(pts); };
  const sc = { frame, o, ink, P, W, S, rot, lw, lh, edge, outline, flat, add };
  const depth = (pts3) => { let k = 0, z = 0; for (const q of pts3) { const [x, y] = W(q[0], q[1]); k += x + y; z += q[2]; } return [k / pts3.length, z / pts3.length]; };

  sc.box = (lay, u0, v0, u1, v1, z0, z1, col) => {
    const a = W(u0, v0), b = W(u1, v1), x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
    add(lay, (x0 + x1 + y0 + y1) / 2, z0, () => {
      flat([S(x1, y0, z1), S(x1, y1, z1), S(x1, y1, z0), S(x1, y0, z0)], hpShade(col, 0.6));
      flat([S(x0, y1, z1), S(x1, y1, z1), S(x1, y1, z0), S(x0, y1, z0)], hpShade(col, 0.82));
      flat([S(x0, y0, z1), S(x1, y0, z1), S(x1, y1, z1), S(x0, y1, z1)], col);
    });
  };
  sc.cyl = (lay, u, v, r, z0, z1, col) => {
    const [x, y] = W(u, v), [cx, c0] = S(x, y, z0), c1 = S(x, y, z1)[1], rx = Math.round(r * 32 * HP_RT), ry = Math.round(r * 16 * HP_RT), t = o.hc || o.sel ? 2 : 1;
    add(lay, x + y, z0, () => {
      if (z1 > z0) {
        fillEllipse(frame, cx, c0, rx + t, ry + t, ink);
        fillRect(frame, cx - rx - t, c1, 2 * (rx + t) + 1, c0 - c1, ink);
        fillEllipse(frame, cx, c0, rx, ry, hpShade(col, 0.7));
        fillRect(frame, cx - rx, c1, rx, c0 - c1, hpShade(col, 0.84));
        fillRect(frame, cx, c1, rx + 1, c0 - c1, hpShade(col, 0.62));
      }
      fillEllipse(frame, cx, c1, rx + t, ry + t, ink);
      fillEllipse(frame, cx, c1, rx, ry, col);
    });
  };
  sc.quad = (lay, pts, col, line = true) => { const [k, z] = depth(pts); add(lay, k, z, () => flat(pts.map((q) => P(q[0], q[1], q[2])), col, line)); };
  sc.line = (lay, a, b, col, w = 1) => {
    const [k, z] = depth([a, b]);
    add(lay, k, z, () => { const pa = P(a[0], a[1], a[2]), pb = P(b[0], b[1], b[2]); drawLine(frame, pa[0], pa[1], pb[0], pb[1], col); if (w > 1) drawLine(frame, pa[0] + 1, pa[1], pb[0] + 1, pb[1], col); });
  };
  sc.blob = (lay, at, rx, ry, col) => {
    const [k, z] = depth([at]);
    add(lay, k, z, () => { const [x, y] = P(at[0], at[1], at[2]); fillEllipse(frame, x, y, rx + 1, ry + 1, ink); fillEllipse(frame, x, y, rx, ry, col); });
  };
  sc.prism = (lay, poly, z0, z1, col, top) => {
    const wp = poly.map(([u, v]) => W(u, v));
    let area = 0; for (let i = 0; i < wp.length; i++) { const a = wp[i], b = wp[(i + 1) % wp.length]; area += a[0] * b[1] - b[0] * a[1]; }
    const sg = area > 0 ? 1 : -1;
    let kx = 0; for (const q of wp) kx += q[0] + q[1];
    add(lay, kx / wp.length, z0, () => {
      const walls = [];
      for (let i = 0; i < wp.length; i++) {
        const a = wp[i], b = wp[(i + 1) % wp.length], nx = sg * (b[1] - a[1]), ny = -sg * (b[0] - a[0]);
        if (nx + ny > 0) walls.push({ a, b, k: (a[0] + a[1] + b[0] + b[1]) / 2, sh: 0.58 + 0.26 * (ny / (nx + ny)) });
      }
      walls.sort((m, n) => m.k - n.k);
      for (const w of walls) flat([S(w.a[0], w.a[1], z1), S(w.b[0], w.b[1], z1), S(w.b[0], w.b[1], z0), S(w.a[0], w.a[1], z0)], hpShade(col, w.sh));
      flat(wp.map((q) => S(q[0], q[1], z1)), top ?? col);
    });
  };
  sc.flush = () => {
    ops.sort((a, b) => a.lay - b.lay || a.key - b.key || a.z - b.z);
    for (const op of ops) op.fn();
  };
  return sc;
}

const hpWood = (o) => (HP_REGION[o.region] ?? HP_REGION.mekong);

function hpLookRect(sc, r, tier, region) {
  if (tier < 1) return;
  const { u0, v0, u1, v1, zt, zb } = r, zg = (zt + zb) / 2, ink = HP_INK;
  sc.add(9, 1000, zt, () => {
    const { frame, P } = sc;
    const e = [[[u0, v1, zg], [u1, v1, zg]], [[u0, v0, zg], [u1, v0, zg]], [[u0, v0, zg], [u0, v1, zg]], [[u1, v0, zg], [u1, v1, zg]]];
    for (const [a, b] of e) { const pa = P(...a), pb = P(...b); drawLine(frame, pa[0], pa[1], pb[0], pb[1], hpShade(ink, 1)); }
    const ticks = Math.max(3, Math.round((u1 - u0) * 4));
    for (let k = 0; k <= ticks; k++) { const u = u0 + ((u1 - u0) * (k + 0.5)) / (ticks + 1); for (const v of [v0, v1]) { const a = P(u, v, zt), b = P(u, v + (v === v0 ? 0.07 : -0.07), zt); drawLine(frame, a[0], a[1], b[0], b[1], ink); } }
    if (tier < 2) return;
    const g = HP_GOLD, ins = 0.06;
    const ring = [[u0 + ins, v0 + ins], [u1 - ins, v0 + ins], [u1 - ins, v1 - ins], [u0 + ins, v1 - ins]].map(([u, v]) => P(u, v, zt));
    for (let i = 0; i < 4; i++) drawLine(frame, ring[i][0], ring[i][1], ring[(i + 1) % 4][0], ring[(i + 1) % 4][1], g);
    hpInlay(sc, (u0 + u1) / 2, (v0 + v1) / 2, Math.min((u1 - u0) * 0.22, 0.34), Math.min((v1 - v0) * 0.22, 0.34), zt, region);
  });
}
function hpInlay(sc, cu, cv, su, sv, zt, region) {
  const { frame, P } = sc, inlay = FUR_INLAY[region] ?? FUR_INLAY.mekong, c = inlay.rgb;
  const ln = (a, b) => { const pa = P(a[0], a[1], zt), pb = P(b[0], b[1], zt); drawLine(frame, pa[0], pa[1], pb[0], pb[1], c); };
  switch (inlay.shape) {
    case 'diamond': { const q = [[cu - su, cv], [cu, cv - sv], [cu + su, cv], [cu, cv + sv]]; for (let i = 0; i < 4; i++) ln(q[i], q[(i + 1) % 4]); const m = P(cu, cv, zt); fillRect(frame, m[0] - 1, m[1] - 1, 3, 2, [255, 252, 236]); break; }
    case 'wave': { let prev = null; for (let k = 0; k <= 12; k++) { const u = cu - su + (2 * su * k) / 12, q = [u, cv + Math.sin(k * 1.05) * sv * 0.5]; if (prev) ln(prev, q); prev = q; } break; }
    case 'zigzag': for (let k = 0; k < 6; k++) ln([cu - su + (2 * su * k) / 6, cv + (k % 2 ? sv : -sv) * 0.5], [cu - su + (2 * su * (k + 1)) / 6, cv + (k % 2 ? -sv : sv) * 0.5]); break;
    default: { const m = P(cu, cv, zt); const rx = Math.max(4, Math.round(su * 32 * 1.2)), ry = Math.max(2, Math.round(rx / 2)); fillEllipse(frame, m[0], m[1], rx, ry, c); fillEllipse(frame, m[0], m[1], Math.max(2, rx - 3), Math.max(1, ry - 2), [255, 252, 236]); break; } // ring
  }
}
function hpLookRound(sc, u, v, r, zt, tier, region) {
  if (tier < 1) return;
  sc.add(9, 1000, zt, () => {
    const { frame, P } = sc, [cx, cy] = P(u, v, zt), rx = Math.round(r * 32 * HP_RT), ry = Math.round(r * 16 * HP_RT);
    for (let a = 0; a <= 12; a++) { const t = (Math.PI * a) / 12, x = Math.round(cx + Math.cos(t) * rx), y = Math.round(cy + 3 + Math.sin(t) * ry); setPx(frame, x, y, HP_INK); } // a groove under the rim
    for (let k = 1; k < 6; k++) { const t = (Math.PI * k) / 6, x = Math.round(cx + Math.cos(t) * (rx - 1)), y = Math.round(cy + Math.sin(t) * (ry - 1)); fillRect(frame, x, y - 1, 2, 3, HP_INK); } // notches
    if (tier < 2) return;
    for (let a = 0; a < 24; a++) { const t = (Math.PI * 2 * a) / 24; setPx(frame, Math.round(cx + Math.cos(t) * (rx - 2)), Math.round(cy + Math.sin(t) * (ry - 1)), HP_GOLD); }
    hpInlay(sc, u, v, r * 0.5, r * 0.5, zt, region);
  });
}

const HP_DRAW = {
  stool(sc, o) {
    const w = hpWood(o);
    for (const [u, v] of [[0.3, 0.3], [0.64, 0.3], [0.47, 0.66]]) sc.box(0, u - 0.04, v - 0.04, u + 0.04, v + 0.04, 0, 12, w.woodD);
    sc.cyl(1, 0.5, 0.5, 0.3, 12, 16, w.wood);
    hpLookRound(sc, 0.5, 0.5, 0.3, 16, o.tier, o.region);
  },
  table(sc, o) {
    const w = hpWood(o);
    for (const [u, v] of [[0.14, 0.2], [1.86, 0.2], [0.14, 0.8], [1.86, 0.8]]) sc.box(0, u - 0.05, v - 0.05, u + 0.05, v + 0.05, 0, 13, w.woodD);
    sc.box(1, 0.04, 0.08, 1.96, 0.92, 13, 18, w.wood);
    hpLookRect(sc, { u0: 0.04, v0: 0.08, u1: 1.96, v1: 0.92, zt: 18, zb: 13 }, o.tier, o.region);
  },
  mat(sc, o) {
    const w = hpWood(o), [c1, c2] = w.mat;
    sc.quad(0, [[0.06, 0.06, 0], [1.94, 0.06, 0], [1.94, 1.94, 0], [0.06, 1.94, 0]], w.matB);
    const n = 8, a = 0.16, b = 1.84, s = (b - a) / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const u = a + i * s, v = a + j * s, col = (i + j) % 2 ? c1 : c2;
      sc.quad(1, [[u, v, 1], [u + s, v, 1], [u + s, v + s, 1], [u, v + s, 1]], col, false);
      if ((i + j) % 2) sc.line(2, [u + 0.02, v + s / 2, 1], [u + s - 0.02, v + s / 2, 1], hpShade(col, 0.8)); else sc.line(2, [u + s / 2, v + 0.02, 1], [u + s / 2, v + s - 0.02, 1], hpShade(col, 0.8)); // the weave
    }
    hpLookRect(sc, { u0: 0.06, v0: 0.06, u1: 1.94, v1: 1.94, zt: 1, zb: 0 }, o.tier, o.region);
  },
  lantern(sc, o) {
    const w = hpWood(o);
    sc.box(0, 0.32, 0.32, 0.68, 0.68, 0, 3, [150, 146, 138]); // a stone foot
    sc.box(1, 0.46, 0.46, 0.54, 0.54, 3, 20, w.woodD); // the post
    sc.add(5, 500, 26, () => {
      const [cx, cy] = sc.S(...sc.W(0.5, 0.5), 0), { frame } = sc;
      if (o.lantern !== 'paper') { lanternDraw(frame, cx, cy, o.lantern); return; }
      for (let y = -17; y <= 17; y++) for (let x = -17; x <= 17; x++) if ((x * x) / 289 + (y * y) / 289 <= 1 && (x + y) % 2 === 0 && (x * x) / 100 + (y * y) / 121 > 1) setPx(frame, cx + x, cy - 26 + y, [255, 232, 160]); // a halo of light dots
      fillEllipse(frame, cx, cy - 26, 10, 11, sc.ink);
      fillEllipse(frame, cx, cy - 26, 9, 10, w.lamp);
      for (const dx of [-5, 0, 5]) for (let y = -9; y <= 9; y++) { const hw = Math.round(9 * Math.sqrt(1 - (y * y) / 110)); if (Math.abs(dx) <= hw) setPx(frame, cx + dx, cy - 26 + y, hpShade(w.lamp, 0.72)); } // the ribs of the paper
      fillRect(frame, cx - 5, cy - 37, 11, 2, sc.ink); fillRect(frame, cx - 5, cy - 16, 11, 2, sc.ink); // top and bottom caps
      fillRect(frame, cx, cy - 14, 1, 5, [226, 184, 64]); fillRect(frame, cx - 1, cy - 9, 3, 2, [226, 184, 64]); // a tassel
      fillEllipse(frame, cx - 3, cy - 29, 2, 3, [255, 214, 150]); // a shine
    });
  },
  landing(sc, o) {
    const w = hpWood(o);
    for (const [u, v] of [[0.2, 0.2], [1.8, 0.2], [0.2, 1.8], [1.8, 1.8]]) sc.box(0, u - 0.05, v - 0.05, u + 0.05, v + 0.05, 0, 3, w.woodD); // piles under the deck
    for (let i = 0; i < 8; i++) sc.box(1, 0.1 + i * 0.225, 0.1, 0.1 + (i + 1) * 0.225 - 0.02, 1.9, 3, 7, i % 2 ? hpShade(w.wood, 0.9) : w.wood); // the planks, each its own board
    sc.box(2, 0.1, 0.1, 0.24, 0.24, 7, 24, w.woodD); // the rope post
    sc.box(2, 0.1, 1.76, 0.24, 1.9, 7, 24, w.woodD);
    sc.cyl(3, 0.17, 0.17, 0.1, 21, 24, [226, 206, 150]); // the coil of rope on the first post
    let prev = null;
    for (let k = 0; k <= 8; k++) { const v = 0.2 + (1.6 * k) / 8, q = [0.17, v, 21 - Math.sin((Math.PI * k) / 8) * 7]; if (prev) sc.line(3, prev, q, [226, 206, 150], 2); prev = q; }
    for (const v of [0.6, 1.2]) sc.line(0, [1.93, v, 0], [1.93, v + 0.25, 0], [96, 150, 196], 2);
  },
  reed_screen(sc, o) {
    for (const u of [0.08, 1.92]) sc.box(0, u - 0.05, 0.45, u + 0.05, 0.55, 0, 40, [128, 98, 56]);
    const cols = [[110, 156, 72], [166, 182, 92], [200, 184, 112], [88, 132, 62]];
    for (let i = 0; i < 20; i++) { const u = 0.14 + i * 0.0975, top = 31 + ((i * 7) % 5) * 2; sc.line(1, [u, 0.5, 4], [u, 0.5, top], cols[i % 4], 2); }
    for (const z of [10, 24]) sc.line(2, [0.05, 0.54, z], [1.95, 0.54, z], [112, 86, 50], 2); // two ties
    sc.line(2, [0.03, 0.5, 40], [1.97, 0.5, 40], [112, 86, 50], 2); // the top rail
  },
  loom(sc, o) {
    const w = hpWood(o);
    for (const u of [0.12, 1.88]) sc.box(0, u - 0.06, 0.38, u + 0.06, 0.5, 0, 38, w.woodD);
    sc.box(1, 0.06, 0.36, 1.94, 0.5, 34, 38, w.wood); // the top beam
    sc.box(1, 0.06, 0.36, 1.94, 0.5, 8, 12, w.wood); // the cloth beam
    const warp = [[236, 226, 200], [170, 60, 56], [40, 56, 110]];
    for (let i = 0; i < 16; i++) sc.line(2, [0.22 + i * 0.1, 0.44, 12], [0.22 + i * 0.1, 0.44, 34], warp[i % 3]);
    const stripes = [[40, 56, 110], [170, 60, 56], [236, 226, 200], [170, 60, 56]];
    for (let j = 0; j < 4; j++) sc.quad(3, [[0.2, 0.44, 12 + j * 3], [1.8, 0.44, 12 + j * 3], [1.8, 0.44, 15 + j * 3], [0.2, 0.44, 15 + j * 3]], stripes[j], false); // the cloth woven so far
    sc.box(2, 0.4, 0.62, 1.6, 0.88, 0, 8, w.wood); // the weaver's seat
    sc.line(4, [0.2, 0.44, 26], [1.8, 0.44, 24], [226, 206, 150], 2); // the shed stick
  },
  herb_rack(sc, o) {
    const w = hpWood(o);
    for (const v of [0.14, 1.86]) { sc.box(0, 0.44, v - 0.05, 0.56, v + 0.05, 0, 40, w.woodD); }
    sc.box(1, 0.44, 0.1, 0.56, 1.9, 36, 40, w.wood); // the bar
    sc.box(1, 0.44, 0.1, 0.56, 1.9, 22, 25, w.wood); // a lower bar
    const cols = [[94, 140, 70], [140, 100, 156], [214, 150, 60], [120, 160, 80], [180, 80, 70]];
    for (let i = 0; i < 6; i++) {
      const v = 0.3 + i * 0.28, drop = 16 + (i % 3) * 6;
      sc.line(2, [0.5, v, 36], [0.5, v, 36 - drop + 6], [226, 206, 150]);
      sc.blob(3, [0.5, v, 36 - drop], 4, 7, cols[i % 5]);
    }
    for (let i = 0; i < 3; i++) sc.blob(3, [0.5, 0.45 + i * 0.5, 14], 3, 5, cols[(i + 2) % 5]); // bundles on the lower bar
  },
  print: (sc, o) => hpCraftStand(sc, o, 'print'),
  cloth: (sc, o) => hpCraftStand(sc, o, 'cloth'),
  silk: (sc, o) => hpCraftStand(sc, o, 'silk'),
  lacquer: (sc, o) => hpCraftStand(sc, o, 'lacquer'),
  junk_boat(sc, o) {
    const hull = [[0.04, 0.5], [0.34, 0.14], [1.7, 0.14], [1.96, 0.34], [1.96, 0.66], [1.7, 0.86], [0.34, 0.86]];
    for (const v of [0.02, 0.98]) sc.line(0, [0.3, v, 0], [0.75, v, 0], [96, 150, 196], 2);
    sc.line(0, [1.2, 0.99, 0], [1.7, 0.99, 0], [96, 150, 196], 2);
    sc.prism(1, hull, 0, 11, [124, 82, 52], [176, 134, 84]);
    sc.prism(2, [[1.5, 0.2], [1.96, 0.34], [1.96, 0.66], [1.5, 0.8]], 11, 16, [150, 100, 60], [196, 150, 96]); // the raised stern
    sc.line(2, [0.3, 0.5, 11], [1.45, 0.5, 11], [124, 82, 52]); // the plank seam on the deck
    sc.box(3, 1.55, 0.34, 1.85, 0.66, 16, 24, [150, 100, 60]); // the little cabin
    sc.box(4, 1.52, 0.3, 1.88, 0.7, 24, 26, [96, 64, 40]);
    sc.box(3, 0.96, 0.46, 1.04, 0.54, 11, 62, [96, 64, 40]); // the mast
    sc.quad(5, [[0.3, 0.5, 15], [1.0, 0.5, 15], [1.0, 0.5, 60], [0.3, 0.5, 52]], [188, 74, 52]);
    for (const z of [26, 37, 48]) sc.line(6, [0.3, 0.5, z], [1.0, 0.5, z + (z > 40 ? 3 : 1)], [110, 44, 32], 2);
    sc.quad(6, [[1.0, 0.5, 63], [1.24, 0.5, 59], [1.0, 0.5, 55]], [255, 232, 160]); // a pennant
  },
  net_rack(sc, o) {
    const w = hpWood(o);
    for (const v of [0.14, 1.86]) sc.box(0, 0.44, v - 0.05, 0.56, v + 0.05, 0, 42, w.woodD);
    sc.box(1, 0.44, 0.08, 0.56, 1.92, 38, 42, w.wood);
    const n = 10, a = 0.22, b = 1.78, s = (b - a) / n, deep = (i) => 12 + (i % 2 ? 6 : 0) + Math.round(Math.sin((i / n) * Math.PI) * 8);
    for (let i = 0; i < n; i++) sc.quad(2, [[0.5, a + i * s, 38], [0.5, a + (i + 1) * s, 38], [0.5, a + (i + 1) * s, deep(i + 1)], [0.5, a + i * s, deep(i)]], [64, 96, 118], false);
    for (let i = 0; i <= n; i++) sc.line(3, [0.5, a + i * s, 38], [0.5, a + i * s, deep(Math.min(i, n - 1))], [190, 210, 218]); // the mesh: verticals and cross lines
    for (const z of [32, 26, 20, 14]) sc.line(3, [0.5, a, z], [0.5, b, z], [190, 210, 218]);
    for (let i = 0; i <= n; i++) sc.blob(4, [0.5, a + i * s, deep(Math.min(i, n - 1)) - 1], 2, 2, i % 2 ? [236, 236, 236] : [214, 70, 56]); // floats on the hem
    sc.line(3, [0.5, a, 38], [0.5, a, deep(0)], hpShade(w.woodD, 1), 2);
    sc.line(3, [0.5, b, 38], [0.5, b, deep(n - 1)], hpShade(w.woodD, 1), 2);
  },
  lotus_pot(sc, o) {
    const glaze = [84, 128, 168], band = [236, 240, 244];
    sc.cyl(0, 0.5, 0.5, 0.2, 0, 3, [60, 96, 130]);
    sc.cyl(1, 0.5, 0.5, 0.32, 3, 16, glaze);
    sc.add(2, 502, 12, () => { // a white band and dots of glaze on the belly
      const [cx, cy] = sc.S(...sc.W(0.5, 0.5), 0), { frame } = sc;
      for (let x = -13; x <= 13; x++) { const y = Math.round(Math.sqrt(1 - (x * x) / 196) * 7); setPx(frame, cx + x, cy - 9 + y, band); setPx(frame, cx + x, cy - 10 + y, band); }
      for (const dx of [-8, -3, 3, 8]) fillRect(frame, cx + dx, cy - 6 + Math.round(Math.sqrt(Math.max(0, 1 - (dx * dx) / 196)) * 7), 2, 2, band);
    });
    sc.cyl(3, 0.5, 0.5, 0.24, 16, 19, glaze);
    sc.cyl(4, 0.5, 0.5, 0.2, 19, 19, [70, 120, 130]); // the water
    sc.blob(5, [0.34, 0.6, 20], 7, 3, [78, 140, 70]); // pads
    sc.blob(5, [0.66, 0.6, 20], 6, 3, [96, 156, 80]);
    sc.line(5, [0.5, 0.5, 19], [0.5, 0.5, 31], [78, 140, 70], 2); // the stem
    const petals = [{ dx: -6, dy: 2, rx: 4, ry: 6, c: [244, 190, 206] }, { dx: 6, dy: 2, rx: 4, ry: 6, c: [244, 190, 206] }, { dx: -3, dy: -2, rx: 4, ry: 7, c: [236, 156, 184] }, { dx: 3, dy: -2, rx: 4, ry: 7, c: [236, 156, 184] }, { dx: 0, dy: -4, rx: 4, ry: 8, c: [250, 208, 220] }];
    for (const { dx, dy, rx, ry, c } of petals) {
      sc.add(6, 510, 31, () => { const [cx, cy] = sc.S(...sc.W(0.5, 0.5), 0); fillEllipse(sc.frame, cx + dx, cy - 36 + dy, rx + 1, ry + 1, sc.ink); fillEllipse(sc.frame, cx + dx, cy - 36 + dy, rx, ry, c); });
    }
    sc.add(7, 520, 31, () => { const [cx, cy] = sc.S(...sc.W(0.5, 0.5), 0); fillEllipse(sc.frame, cx, cy - 36, 2, 2, HP_GOLD); });
  },
  lacquer_screen(sc, o) {
    const n = 3, pts = [];
    for (let i = 0; i <= n; i++) pts.push([(2 * i) / n, i % 2 ? 0.58 : 0.42]);
    const rank = [0, 1, 2].sort((m, k) => sc.W(...pts[m]).reduce((x, y) => x + y) - sc.W(...pts[k]).reduce((x, y) => x + y)); // back to front, panel by panel
    for (let i = 0; i < n; i++) {
      const [u0, v0] = pts[i], [u1, v1] = pts[i + 1], at = (a, z) => [u0 + (u1 - u0) * a, v0 + (v1 - v0) * a, z], lay = 10 + rank.indexOf(i) * 10;
      sc.quad(lay, [at(0, 4), at(1, 4), at(1, 40), at(0, 40)], [30, 24, 22]);
      for (const [a, b, c, d] of [[0.1, 8, 0.9, 8], [0.9, 8, 0.9, 36], [0.9, 36, 0.1, 36], [0.1, 36, 0.1, 8]]) sc.line(lay + 1, at(a, b), at(c, d), HP_GOLD, 1);
      const disc = (a, z, ra, rz, col) => sc.quad(lay + 2, Array.from({ length: 10 }, (_, k) => at(a + Math.cos((k * Math.PI) / 5) * ra, z + Math.sin((k * Math.PI) / 5) * rz)), col, false);
      if (i === 0) disc(0.5, 24, 0.22, 7, HP_GOLD); // a moon
      else if (i === 1) { for (const dx of [-0.2, 0, 0.2]) sc.line(lay + 2, at(0.5 + dx, 14), at(0.5 + dx * 0.4, 28), HP_GOLD, 2); disc(0.5, 30, 0.1, 3, HP_GOLD); } // a lotus on its stems
      else for (let k = 0; k < 5; k++) sc.line(lay + 2, at(0.2 + k * 0.15, 20 + (k % 2 ? 6 : 0)), at(0.2 + (k + 1) * 0.15, 20 + (k % 2 ? 0 : 6)), HP_GOLD, 2); // a wave
    }
    for (const [u, v] of pts) sc.box(0, Math.max(0, u - 0.04), v - 0.04, Math.min(2, u + 0.04), v + 0.04, 0, 5, [96, 40, 30]); // the feet
  },
  chest(sc, o) { // a wide, low, lidded wooden chest with two iron bands, a gold lock plate and a domed lid
    const w = hpWood(o), f = hpFaces(sc.rot), iron = HP_IRON, cv = f.v === 1 ? 0.86 : 0.14;
    sc.box(0, 0.08, 0.14, 1.92, 0.86, 0, 15, w.wood);
    sc.box(1, 0.06, 0.12, 1.94, 0.88, 15, 21, hpShade(w.wood, 0.9)); // the lid
    sc.box(2, 0.16, 0.28, 1.84, 0.72, 21, 24, hpShade(w.wood, 0.9)); // the dome of the lid
    const rv = f.v === 1 ? 0.72 : 0.28; // the ridge face that looks at the viewer
    for (const u of [0.34, 1.6]) { // the bands, laid on the faces that show (a solid slab through the body would be painted over its walls): down the long side, over the flat of the lid and the dome
      const a = u - 0.045, b = u + 0.045;
      sc.quad(3, [[a, cv, 0], [b, cv, 0], [b, cv, 21], [a, cv, 21]], iron);
      sc.quad(3, [[a, 0.12, 21], [b, 0.12, 21], [b, 0.88, 21], [a, 0.88, 21]], iron);
      sc.quad(4, [[a, rv, 21], [b, rv, 21], [b, rv, 24], [a, rv, 24]], iron);
      sc.quad(4, [[a, 0.28, 24], [b, 0.28, 24], [b, 0.72, 24], [a, 0.72, 24]], iron);
    }
    sc.line(5, [0.1, cv, 7], [1.9, cv, 7], hpShade(w.woodD, 0.9)); // the plank seam
    sc.quad(6, [[0.88, cv, 9], [1.12, cv, 9], [1.12, cv, 19], [0.88, cv, 19]], HP_GOLD); // the lock plate
    sc.line(7, [1.0, cv, 11], [1.0, cv, 15], HP_INK, 2); // the keyhole
  },
  pantry(sc, o) { // a tall narrow food cabinet: slatted doors above, an open shelf of jars below; with the cellar (HO19) a plank hatch with a ring lies in front of it
    const w = hpWood(o), f = hpFaces(sc.rot), cv = f.v === 1 ? 0.5 : 0.1, cu = f.u === 1 ? 0.86 : 0.14, dark = [58, 40, 30];
    if (o.cellar) {
      sc.quad(0, [[0.12, 0.58, 1], [0.88, 0.58, 1], [0.88, 0.94, 1], [0.12, 0.94, 1]], [120, 88, 56]);
      for (const v of [0.67, 0.76, 0.85]) sc.line(1, [0.12, v, 1], [0.88, v, 1], hpShade(w.woodD, 0.8));
      sc.blob(2, [0.5, 0.76, 2], 5, 3, HP_IRON); // the ring handle
    }
    sc.box(2, 0.14, 0.1, 0.86, 0.5, 0, 46, w.wood);
    sc.box(3, 0.1, 0.06, 0.9, 0.54, 46, 49, w.woodD); // the cornice
    sc.quad(4, [[0.2, cv, 4], [0.8, cv, 4], [0.8, cv, 21], [0.2, cv, 21]], dark); // the open shelf, dark inside
    sc.line(5, [0.2, cv, 12], [0.8, cv, 12], w.wood, 2);
    const jars = [[0.32, 5, [226, 184, 64]], [0.5, 5, [84, 128, 168]], [0.68, 5, [236, 226, 200]], [0.38, 14, [190, 96, 72]], [0.62, 14, [226, 184, 64]]];
    for (const [u, z, c] of jars) sc.blob(6, [u, cv, z + 3], 4, 5, c); // jars on the two shelves
    for (let u = 0.24; u < 0.8; u += 0.08) sc.line(5, [u, cv, 25], [u, cv, 44], dark); // the slats of the doors
    sc.line(5, [0.2, cv, 24], [0.8, cv, 24], dark, 2);
    sc.blob(7, [0.62, cv, 34], 2, 2, HP_GOLD); // the knob
    for (let z = 8; z <= 42; z += 6) sc.line(5, [cu, 0.14, z], [cu, 0.46, z], dark); // slats on the side
  },
  cupboard(sc, o) { // a two-door cupboard on short feet, a carved diamond on each door panel and a darker top
    const w = hpWood(o), f = hpFaces(sc.rot), cv = f.v === 1 ? 0.84 : 0.16, cu = f.u === 1 ? 1.92 : 0.08, dark = hpShade(w.woodD, 0.8);
    for (const [u, v] of [[0.14, 0.22], [1.86, 0.22], [0.14, 0.78], [1.86, 0.78]]) sc.box(0, u - 0.05, v - 0.05, u + 0.05, v + 0.05, 0, 4, w.woodD);
    sc.box(1, 0.08, 0.16, 1.92, 0.84, 4, 34, w.wood);
    sc.box(2, 0.04, 0.12, 1.96, 0.88, 34, 38, w.woodD); // the top slab
    sc.line(5, [1.0, cv, 5], [1.0, cv, 33], dark, 2); // where the two doors meet
    for (const [a, b] of [[0.16, 0.9], [1.1, 1.84]]) {
      for (const [p, q] of [[[a, 9], [b, 9]], [[b, 9], [b, 29]], [[b, 29], [a, 29]], [[a, 29], [a, 9]]]) sc.line(5, [p[0], cv, p[1]], [q[0], cv, q[1]], dark); // the raised panel
      const m = (a + b) / 2, d = [[m - 0.12, 19], [m, 25], [m + 0.12, 19], [m, 13]]; // the carved diamond
      for (let i = 0; i < 4; i++) sc.line(6, [d[i][0], cv, d[i][1]], [d[(i + 1) % 4][0], cv, d[(i + 1) % 4][1]], HP_GOLD);
    }
    sc.blob(7, [0.92, cv, 19], 2, 2, HP_GOLD); sc.blob(7, [1.08, cv, 19], 2, 2, HP_GOLD); // the knobs
    for (const [v0, v1, z0, z1] of [[0.26, 0.74, 9, 29]]) for (const [p, q] of [[[v0, z0], [v1, z0]], [[v1, z0], [v1, z1]], [[v1, z1], [v0, z1]], [[v0, z1], [v0, z0]]]) sc.line(5, [cu, p[0], p[1]], [cu, q[0], q[1]], dark); // a panel on the end
  },
  bench(sc, o) {
    const w = hpWood(o);
    for (const u of [0.18, 1.82]) sc.box(0, u - 0.05, 0.22, u + 0.05, 0.78, 0, 12, w.woodD); // an end board at each side
    sc.box(1, 0.08, 0.2, 1.92, 0.8, 12, 16, w.wood); // the long seat
    sc.box(0, 0.2, 0.46, 1.8, 0.54, 5, 7, w.woodD); // the stretcher between the boards
    hpLookRect(sc, { u0: 0.08, v0: 0.2, u1: 1.92, v1: 0.8, zt: 16, zb: 12 }, o.tier, o.region);
  },
};

function hpCraftStand(sc, o, kind) {
  const cc = hpCraftCol(o.cb), w = hpWood(o), rows = HP_PATTERNS[kind], rn = rows.length, cn = rows[0].length;
  const cells = (map, ins, fill) => { for (let j = 0; j < rn; j++) for (let i = 0; i < cn; i++) { const col = hpPatternCol(rows[j][i], cc) ?? fill; if (!col) continue; const a0 = ins + (1 - 2 * ins) * (i / cn), a1 = ins + (1 - 2 * ins) * ((i + 1) / cn), b0 = ins + (1 - 2 * ins) * (j / rn), b1 = ins + (1 - 2 * ins) * ((j + 1) / rn); sc.quad(4, [map(a0, b0), map(a1, b0), map(a1, b1), map(a0, b1)], col, false); } };
  if (kind === 'print') { // an easel: the paper stands on a ledge between splayed legs, with a prop behind
    const m = (a, b) => [0.16 + 0.68 * a, 0.5, 37 - 24 * b];
    sc.line(0, [0.22, 0.5, 34], [0.1, 0.64, 0], w.woodD, 2); sc.line(0, [0.78, 0.5, 34], [0.9, 0.64, 0], w.woodD, 2); sc.line(0, [0.5, 0.5, 36], [0.5, 0.06, 0], w.woodD, 2);
    sc.box(1, 0.12, 0.44, 0.88, 0.6, 10, 13, w.wood);
    sc.quad(2, [[0.12, 0.5, 40], [0.88, 0.5, 40], [0.88, 0.5, 11], [0.12, 0.5, 11]], w.wood);
    cells(m, 0.1, cc.paper);
  } else if (kind === 'cloth') {
    sc.box(0, 0.06, 0.1, 1.94, 0.9, 0, 3, w.woodD);
    const m = (a, b) => [0.1 + 1.8 * a, 0.14 + 0.72 * b, 3];
    sc.quad(2, [m(0, 0), m(1, 0), m(1, 1), m(0, 1)], cc.white);
    cells(m, 0.04, null);
    for (let k = 0; k < 8; k++) { const v = 0.18 + k * 0.1; for (const u of [0.1, 1.9]) sc.line(5, [u, v, 3], [u + (u < 1 ? -0.06 : 0.06), v, 0], cc.white); } // the fringe
  } else if (kind === 'silk') {
    const m = (a, b) => [0.2 + 1.6 * a, 0.5, 38 - 28 * b];
    for (const u of [0.1, 1.9]) sc.box(0, u - 0.04, 0.46, u + 0.04, 0.54, 0, 46, w.woodD);
    sc.box(1, 0.08, 0.45, 1.92, 0.55, 38, 41, [166, 120, 70]); sc.box(1, 0.08, 0.45, 1.92, 0.55, 7, 10, [166, 120, 70]); // the two rods
    sc.quad(2, [m(0, 0), m(1, 0), m(1, 1), m(0, 1)], cc.paper);
    cells(m, 0.06, null);
    sc.line(5, [1.0, 0.5, 41], [1.0, 0.5, 49], [226, 184, 64], 2); sc.blob(5, [1.0, 0.5, 50], 3, 3, [196, 50, 44]); // the hanging cord and its knob
  } else {
    const m = (a, b) => [0.14 + 0.72 * a, 0.5, 38 - 30 * b];
    for (const u of [0.2, 0.8]) sc.box(0, u - 0.06, 0.4, u + 0.06, 0.6, 0, 8, [60, 30, 26]);
    sc.quad(2, [m(0, 0), m(1, 0), m(1, 1), m(0, 1)], HP_GOLD);
    cells(m, 0.07, null);
  }
}

function homePartDraw(frame, item, o) {
  const p = HOME_PARTS[item.kind], draw = HP_DRAW[item.kind];
  if (!p || !draw) return;
  const opts = { sel: false, hc: false, cb: false, region: 'mekong', tier: 0, lantern: 'paper', cellar: false, ...o };
  if (!FUR_KINDS.includes(item.kind)) opts.tier = 0;
  const sc = hpScene(frame, item, p, opts);
  if (opts.sel) { // the floor squares of a selected part: a white outline, so a thin sprite is still easy to find
    const w = item.rot % 2 ? p.h : p.w, h = item.rot % 2 ? p.w : p.h, S = sc.S;
    sc.outline([S(0, 0, 0), S(w, 0, 0), S(w, h, 0), S(0, h, 0)], HP_WHITE);
  }
  draw(sc, opts);
  sc.flush();
}
const HP_KINDS = Object.keys(HP_DRAW);

const hpThumbs = new Map();
function homePartThumb(kind, rot = 0, o = {}) {
  if (!Object.hasOwn(HP_DRAW, kind)) return null;
  const key = [kind, rot & 3, o.region ?? '', o.cb ? 1 : 0, o.hc ? 1 : 0, o.tier ?? 0, o.lantern ?? '', o.cellar ? 1 : 0].join('|');
  const hit = hpThumbs.get(key);
  if (hit) return hit;
  const KEY = [255, 0, 255], frame = createBuffer(960, 540, KEY);
  homePartDraw(frame, { kind, gx: 3, gy: 3, rot: rot & 3 }, { ...o, sel: false });
  let x0 = frame.width, y0 = frame.height, x1 = -1, y1 = -1;
  for (let y = 0; y < frame.height; y++) for (let x = 0; x < frame.width; x++) { const i = (y * frame.width + x) * 4; if (frame.data[i] !== KEY[0] || frame.data[i + 1] !== KEY[1] || frame.data[i + 2] !== KEY[2]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y + y0) * frame.width + x + x0) * 4, j = (y * w + x) * 4; const clear = frame.data[i] === KEY[0] && frame.data[i + 1] === KEY[1] && frame.data[i + 2] === KEY[2]; data[j] = frame.data[i]; data[j + 1] = frame.data[i + 1]; data[j + 2] = frame.data[i + 2]; data[j + 3] = clear ? 0 : 255; }
  const th = { w, h, data };
  hpThumbs.set(key, th);
  return th;
}

// render/away.js
function awayText(state, lang, item) {
  return storedElsewhere(state, item).map((x) => t(lang, 'away.line', { n: x.n, item: thingName(lang, item), region: t(lang, 'region.' + x.region) })).join(' ');
}
const awayTexts = (state, lang, items) => items.map((i) => awayText(state, lang, i)).filter(Boolean).join(' ');
const awayPiecesText = (state, lang, kind) => { const n = piecesElsewhere(state, kind); return n ? t(lang, n === 1 ? 'away.pieces.one' : 'away.pieces', { n }) : ''; };

function awayModel(state, lang) {
  return REGION_LIST.filter((r) => r !== state.player.region).map((region) => {
    const lines = state.containers.list.filter((c) => c.at === region).flatMap((c) => {
      const totals = new Map();
      for (const s of c.stacks) totals.set(s.item, (totals.get(s.item) ?? 0) + s.qty);
      const things = [...[...totals].map(([id, n]) => `${n} ${thingName(lang, id)}`), ...state.pieces.list.filter((p) => p.at === c.id).map((p) => t(lang, 'part.' + p.kind))];
      return things.length ? [t(lang, 'away.box', { box: t(lang, c.kind === 'dryingRack' ? 'away.c.dryingRack' : 'store.c.' + c.kind), list: things.join(', ') })] : [];
    });
    return { region, title: t(lang, 'region.' + region), lines };
  }).filter((v) => v.lines.length);
}

// render/homeinfo.js
const boxSlots = (state, box) => containerOfKind(state, box)?.slots ?? (box === 'pantry' ? pantrySlotsOf(state) || CONTAINER_KINDS.pantry.slots : CONTAINER_KINDS[box].slots);
function homePartWhy(lang, state, kind, short = false) {
  const p = HOME_PARTS[kind];
  const parts = [t(lang, 'home.why.' + kind, p.box ? { n: boxSlots(state, p.box) } : undefined)];
  if (p.box) { if (kind === 'pantry' && isOwned(state, 'HO19')) parts.push(t(lang, 'home.why.cellar')); return parts.join(' '); } // a container is furniture that works: no "decoration only"
  if (p.craft) {
    parts.push(t(lang, 'home.why.have', { n: Math.max(0, craftStock(state, p.craft)) }));
    const away = awayPiecesText(state, lang, p.craft);
    if (away) parts.push(away);
  }
  if (!short) parts.push(t(lang, 'home.why.deco')); // the phone's help line leaves it out (the general line under the parts says it: the space above the palette is scarce)
  if (kind === 'lantern' && isOwned(state, 'HO6')) parts.push(t(lang, 'home.lantern.line'));
  return parts.join(' ');
}
const homeGeneralWhy = (lang) => t(lang, 'home.why.general');

// render/craftcue.js
const layerKey = (d, l) => (l === 'outline' && d.id !== 'mekong' ? 'layer.outline.' + d.id : 'layer.' + l);

const layerName = (c, lang, index) => {
  const d = c.machine.design;
  return `${index + 1}. ${t(lang, layerKey(d, d.layers[index]))}`;
};

function craftCueText(c, lang) {
  const cue = craftCue(c);
  if (cue.done || !cue.next) return { ...cue, progress: '', next: '', note: '', key: 'done' };
  const layered = !!c.machine.design;
  const nextName = (n) => (layered ? layerName(c, lang, c.machine.design.layers.indexOf(n)) : '');
  const cell = (i) => t(lang, 'craft.cell.pos', { r: Math.floor(i / c.machine.pattern.w) + 1, c: (i % c.machine.pattern.w) + 1 });
  const next = layered ? t(lang, 'craft.next.layer', { name: layerName(c, lang, cue.next.index) }) : t(lang, 'craft.next.cell', { pos: cell(cue.next.index) });
  let note = '';
  const n = cue.note;
  if (n && n.kind === 'early') note = t(lang, 'craft.note.early', { next: nextName(n.next) });
  else if (n && n.kind === 'again') note = t(lang, 'craft.note.again', { name: nextName(n.layer), next: nextName(n.next) });
  else if (n && n.kind === 'empty' && n.next !== null) note = t(lang, 'craft.note.empty', { pos: cell(n.next) });
  return { ...cue, progress: t(lang, 'craft.step', { n: cue.step, m: cue.total }), next, note, key: `${cue.step}|${n ? n.kind + n.n : ''}` };
}

// render/overlays.js
const PAPER = [242, 232, 210], CLOTH = [240, 236, 225], INK = [20, 18, 16];
const layerColour = (layer, cb, design) => ({
  sun: [235, 190, 60], reed: cb ? [30, 110, 150] : [70, 130, 70], bloom: cb ? [214, 112, 20] : [200, 50, 40], water: [60, 80, 150],
  mist: [190, 200, 206], sea: [96, 130, 130], karst: cb ? [30, 60, 90] : [60, 70, 66], // Ha Long silk and ink
  base: [30, 24, 22], red: cb ? [214, 112, 20] : [168, 40, 34], lotus: [236, 170, 190], // Hue lacquer
  outline: design === 'hue' ? [222, 176, 60] : INK,
})[layer];
const stitchColour = (c, cb) => (c === 1 ? (cb ? [214, 112, 20] : [170, 50, 60]) : [28, 40, 90]);

function para(frame, text, x, y, width, ink, scale) {
  for (const line of wrapText(text, width, scale)) { drawText(frame, line, x, y, ink, scale); y += (LINE + 2) * scale; }
  return y;
}

function frameBox(frame, x, y, w, h, c) {
  fillRect(frame, x, y, w, 2, c); fillRect(frame, x, y + h - 2, w, 2, c); fillRect(frame, x, y, 2, h, c); fillRect(frame, x + w - 2, y, 2, h, c);
}

const introKeys = (region) => ['intro.l1', 'intro.l2', 'intro.l3', 'intro.l4'].map((k, i) => ((i === 1 || i === 2) && region !== 'mekong' ? k + '.' + region : k));
function drawIntro(frame, S, v) {
  const { ui, lang, textColor, a11y } = v;
  if (ui.intro.step < 0) return; // the village is being chosen (a DOM dialog)
  const ink = inkFor(a11y, textColor);
  if (ui.intro.step === 0) {
    const lines = wrapText(t(lang, 'intro.open'), 400, v.textScale).length;
    const h = 176 + lines * (LINE + 2) * v.textScale + 16, top = Math.floor((frame.height - h) / 2);
    panelFor(frame, S.id, 250, top, 460, h, a11y);
    const ex = 410, ey = top + 56;
    fillRect(frame, ex, ey, 140, 90, [236, 226, 200]); frameBox(frame, ex, ey, 140, 90, [90, 70, 50]);
    fillPolyShaded(frame, [[ex, ey], [ex + 140, ey], [ex + 70, ey + 52]], () => [214, 200, 168]);
    drawLine(frame, ex, ey, ex + 70, ey + 52, [90, 70, 50]); drawLine(frame, ex + 140, ey, ex + 70, ey + 52, [90, 70, 50]);
    fillRect(frame, ex + 64, ey + 46, 12, 12, [200, 50, 40]);
    drawText(frame, t(lang, 'title'), 480 - textWidth(t(lang, 'title'), 3) / 2, top + 14, ink, 3);
    para(frame, t(lang, 'intro.open'), 270, ey + 112, 420, ink, v.textScale);
    return;
  }
  const sc = v.textScale, step = (LINE + 2) * sc;
  const paras = [...introKeys(v.regionId), 'intro.sign', 'intro.begin'].map((k) => wrapText(t(lang, k), 540, sc));
  const tall = paras.reduce((n, p) => n + p.length * step + 4, 0) + 20;
  const h = Math.min(frame.height - 16, Math.max(380, tall + 48)), top = Math.max(8, Math.min(80, Math.floor((frame.height - h) / 2)));
  panelFor(frame, S.id, 170, top, 620, h, a11y);
  let y = top + 28;
  paras.forEach((p, i) => {
    if (i === paras.length - 2) y += 8;
    if (i === paras.length - 1) y = Math.max(y + 8, Math.min(400, top + h - 20 - p.length * step));
    for (const line of p) { drawText(frame, line, 210, y, ink, sc); y += step; }
    y += 4;
  });
}

const NEXT_RING = [255, 213, 79];
function nextRing(frame, x, y, w, h, v) {
  const wide = v.a11y.reducedMotion || Math.floor((v.nowMs ?? 0) / 450) % 2 === 0;
  const g = wide ? 6 : 4;
  frameBox(frame, x - g, y - g, w + 2 * g, h + 2 * g, NEXT_RING);
  frameBox(frame, x - g + 2, y - g + 2, w + 2 * g - 4, h + 2 * g - 4, NEXT_RING);
  frameBox(frame, x - g + 4, y - g + 4, w + 2 * g - 8, h + 2 * g - 8, INK);
}

function drawPrint(frame, c, v) {
  const m = c.machine, d = m.design, cb = v.a11y.cbSafe;
  fillRect(frame, PRINT.x - 8, PRINT.y - 8, PRINT.w * PRINT.cell + 16, PRINT.h * PRINT.cell + 16, PAPER);
  frameBox(frame, PRINT.x - 8, PRINT.y - 8, PRINT.w * PRINT.cell + 16, PRINT.h * PRINT.cell + 16, [150, 120, 80]);
  for (let i = 0; i < m.stage; i++) {
    const col = layerColour(d.layers[i], cb, d.id);
    for (const [x, y] of layerCells(d, d.layers[i])) fillRect(frame, PRINT.x + x * PRINT.cell, PRINT.y + y * PRINT.cell, PRINT.cell, PRINT.cell, col);
  }
  d.layers.forEach((layer, i) => {
    const x = SWATCH.x + i * SWATCH.step;
    fillRect(frame, x, SWATCH.y, SWATCH.w, SWATCH.h, PAPER);
    fillRect(frame, x + 6, SWATCH.y + 6, SWATCH.w - 12, SWATCH.h - 24, layerColour(layer, cb, d.id));
    frameBox(frame, x, SWATCH.y, SWATCH.w, SWATCH.h, i < m.stage ? [60, 140, 60] : [90, 70, 50]);
    drawText(frame, String(i + 1), x + (SWATCH.w - textWidth(String(i + 1))) / 2, SWATCH.y + SWATCH.h - 18, INK, 1);
    if (i < m.stage) drawText(frame, '+', x + SWATCH.w - 12, SWATCH.y - 2, [60, 140, 60], 1);
  });
  if (!m.finished) { // the next block to press: a ring and a pointer above it
    const x = SWATCH.x + m.stage * SWATCH.step;
    nextRing(frame, x, SWATCH.y, SWATCH.w, SWATCH.h, v);
    for (let k = 0; k < 8; k++) fillRect(frame, x + SWATCH.w / 2 - (8 - k), SWATCH.y - 22 + k * 2, (8 - k) * 2, 2, NEXT_RING);
  }
}

function drawStitch(frame, c, v) {
  const s = c.machine, p = s.pattern, cb = v.a11y.cbSafe;
  fillRect(frame, STITCH.x - 8, STITCH.y - 8, p.w * STITCH.cell + 16, p.h * STITCH.cell + 16, CLOTH);
  const hint = s.finished ? -1 : s.pattern.cells.findIndex((cell, i) => cell !== 0 && !s.stitched[i]);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const i = y * p.w + x, px = STITCH.x + x * STITCH.cell, py = STITCH.y + y * STITCH.cell;
    frameBox(frame, px, py, STITCH.cell, STITCH.cell, [214, 208, 192]);
    const col = stitchColour(p.cells[i], cb);
    if (s.stitched[i]) { // an X of thread
      for (let k = 6; k < STITCH.cell - 6; k++) for (const o of [0, 1, 2]) { setPx(frame, px + k + o, py + k, col); setPx(frame, px + STITCH.cell - 1 - k - o, py + k, col); }
    } else if (p.cells[i] !== 0) {
      fillRect(frame, px + 12, py + 12, 8, 8, col.map((q) => Math.min(255, q + 120)));
      if (i === hint) nextRing(frame, px + 4, py + 4, STITCH.cell - 8, STITCH.cell - 8, v);
    }
  }
  const cur = v.ui.stitchCursor;
  frameBox(frame, STITCH.x + cur.x * STITCH.cell - 1, STITCH.y + cur.y * STITCH.cell - 1, STITCH.cell + 2, STITCH.cell + 2, INK);
  fillRect(frame, PREVIEW.x - 6, PREVIEW.y - 6, p.w * PREVIEW.cell + 12, p.h * PREVIEW.cell + 12, CLOTH);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.cells[y * p.w + x]) fillRect(frame, PREVIEW.x + x * PREVIEW.cell, PREVIEW.y + y * PREVIEW.cell, PREVIEW.cell - 1, PREVIEW.cell - 1, stitchColour(p.cells[y * p.w + x], cb));
}

function drawCraft(frame, S, v) {
  const { ui, lang, textColor, a11y, textScale } = v;
  const ink = inkFor(a11y, textColor);
  const c = ui.craft;
  panelFor(frame, S.id, 20, 12, 920, 516, a11y);
  drawText(frame, t(lang, 'craft.title.' + c.kind), 40, 24, ink, 2);
  if (isLayered(c.kind)) drawPrint(frame, c, v); else drawStitch(frame, c, v);
  if (c.sketch && craftDone(c)) { // the painting the sketch became, over the work (FR-51)
    const desc = pictureDesc(craftMade(v.state, c.kind, c.machine.misses, c.opts, c.sketch), { seed: v.state.world.seed, a11y });
    const pic = desc && thumbnail(desc, 304, 236);
    if (pic) blitPicture(frame, pic, 328, 90);
  }
  if (v.compact) return 0; // phones: the help, miss count and done lines are DOM text under or beside the canvas
  const help = t(lang, 'craft.help.' + c.kind), onTop = wrapText(help, 880, textScale).length === 1;
  const y = onTop ? para(frame, help, 40, 60, 880, ink, textScale) : 60;
  const cue = craftCueText(c, lang);
  let by = isLayered(c.kind) ? 396 : 312;
  if (cue.progress) by = para(frame, `${cue.progress}. ${cue.next}`, 40, by, 880, ink, textScale);
  if (cue.note) by = para(frame, cue.note, 40, by, 880, ink, textScale);
  if (!onTop) by = para(frame, help, 40, by, 880, ink, textScale);
  const misses = c.machine.misses;
  if (misses > 0) by = para(frame, t(lang, 'craft.misses', { n: misses }), 40, by, 880, ink, textScale);
  const rows = craftOptionRows(lang, v.state, c.opts);
  if (rows.length) by = para(frame, t(lang, 'craft.opt.line', { list: rows.map((r) => r.text).join('. ') }), 40, by, 880, ink, textScale); // the choices the owned workshops allow (letters P, T, B, M)
  if (craftDone(c)) { // what the finished piece will be (quality and palette), and what is still to come
    by = para(frame, t(lang, 'craft.done'), 40, by, 880, ink, textScale);
    para(frame, craftResultText(lang, v.state, c.kind, c.machine.misses, c.opts, c.sketch), 40, by, 880, ink, textScale);
  }
  return y;
}

function homeBoxBubble(frame, S, v) {
  const { ui, state, lang, a11y } = v;
  const cur = ui.home.cursor, here = houseOf(state).items.find((i) => i.id === ui.home.sel) ?? houseOf(state).items.find((i) => isBoxKind(i.kind) && cur.gx >= i.gx && cur.gx < i.gx + footprint(i).w && cur.gy >= i.gy && cur.gy < i.gy + footprint(i).h);
  const verb = here && boxVerb(state, here);
  if (!verb) return;
  const f = footprint(here), [cx, cy] = homeProject(here.gx + f.w / 2 - 0.5, here.gy + f.h / 2 - 0.5, 0);
  const text = t(lang, 'home.box.bubble', { name: t(lang, 'part.' + here.kind), used: verb.used, total: verb.total }), w = textWidth(text) + 16, x = Math.max(8, Math.min(frame.width - w - 8, cx - w / 2)), above = cy - 80, y = above >= 64 ? above : cy + 20; // over the object, or under it when it stands against the back edge
  coverText(frame, x - 2, y - 2, w + 4, 24);
  fillRect(frame, x - 2, y - 2, w + 4, 24, [24, 20, 18]);
  fillRect(frame, x, y, w, 20, a11y.highContrast ? [255, 255, 255] : [255, 248, 226]);
  drawText(frame, text, x + 8, y + 3, a11y.highContrast ? [0, 0, 0] : [40, 32, 26], 1);
}

function drawHome(frame, S, v) {
  const { ui, state, lang, textColor, a11y, textScale } = v;
  const regionId = v.regionId ?? state.player.region;
  const ink = inkFor(a11y, textColor);
  coverText(frame, 0, 0, frame.width, frame.height); // nothing of the village, a job mark's "!" included, shows through
  fillRect(frame, 0, 0, frame.width, frame.height, [40, 36, 46]);
  for (let gy = 0; gy < HOME_GRID; gy++) for (let gx = 0; gx < HOME_GRID; gx++) {
    const [cx, cy] = homeProject(gx, gy, 0);
    const base = (gx + gy) % 2 ? [150, 128, 96] : [166, 142, 108];
    const hw = TILE_W / 2, hh = TILE_H / 2;
    fillPolyShaded(frame, [[cx, cy - hh], [cx + hw, cy], [cx, cy + hh], [cx - hw, cy]], () => base);
    drawLine(frame, cx - hw, cy, cx, cy - hh, [110, 90, 66]); drawLine(frame, cx, cy - hh, cx + hw, cy, [110, 90, 66]);
  }
  const wall = wallPieces(state);
  pieceWallDraw(frame, wall, a11y, isOwned(state, 'HO14')); // the pieces hung on the home wall (they never fade); with the frames (HO14) each one is framed
  const items = houseOf(state).items.slice().sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy) || a.id - b.id);
  for (const it of items) { // each part is a small drawn model of its own (render/homeparts.js), turned by its rotation
    homePartDraw(frame, it, { sel: ui.home.sel === it.id, hc: a11y.highContrast, cb: a11y.cbSafe, region: regionId, tier: furnitureTier(state), lantern: lanternShapeOf(state, it), cellar: isOwned(state, 'HO19') });
  }
  homeBoxBubble(frame, S, v);
  const [kx, ky] = homeProject(ui.home.cursor.gx, ui.home.cursor.gy, 0);
  const hw = TILE_W / 2, hh = TILE_H / 2;
  for (const [a, b] of [[[0, -hh], [hw, 0]], [[hw, 0], [0, hh]], [[0, hh], [-hw, 0]], [[-hw, 0], [0, -hh]]]) drawLine(frame, kx + a[0], ky + a[1], kx + b[0], ky + b[1], [255, 240, 140]);
  panelFor(frame, S.id, 8, 8, 330, 52, a11y);
  drawText(frame, t(lang, 'home.title'), 20, 16, ink, 2);
  if (!v.compact) { // phones: the help is DOM text beside or under the canvas
    const subject = ui.home.part ?? houseOf(state).items.find((i) => i.id === ui.home.sel)?.kind ?? null; // what is armed or selected: say what it is and what it is for (owner feedback 2026-12-21)
    const step = (LINE + 2) * textScale;
    const keys = t(lang, 'home.help1') + ' ' + t(lang, 'home.help2') + ' ' + t(lang, 'home.wall.line', { n: wall.length, m: wallSlotsOf(state) });
    const floorEnd = homeProject(HOME_GRID - 1, HOME_GRID - 1, 0)[1] + TILE_H / 2;
    const room = Math.floor((frame.height - 24 - 8 - (floorEnd + 4)) / step);
    const fits = (extra) => wrapText(keys + extra, 680, textScale);
    let help = fits(' ' + (subject ? t(lang, 'part.' + subject) + ': ' + homePartWhy(lang, state, subject) : homeGeneralWhy(lang)));
    if (help.length > room && subject) help = fits(' ' + t(lang, 'part.' + subject) + ': ' + homePartWhy(lang, state, subject, true));
    if (help.length > room) help = fits('');
    const first = frame.height - 24 - help.length * step;
    panelFor(frame, S.id, 232, first - 8, 716, help.length * step + 16, a11y); // right of the palette column, which now runs the whole height
    help.forEach((l, i) => drawText(frame, l, 244, first + i * step, ink, textScale));
  }
  HOME_PART_IDS.forEach((id, i) => {
    const y = PALETTE.y + i * PALETTE.step;
    const stock = HOME_PARTS[id].craft ? craftStock(state, HOME_PARTS[id].craft) : partOpen(state, id) ? 1 : 0;
    const holds = HOME_PARTS[id].box ? ' *' : ''; // furniture that holds things: marked (the help line says so in words)
    coverText(frame, PALETTE.x, y, PALETTE.w, PALETTE.h);
    fillRect(frame, PALETTE.x, y, PALETTE.w, PALETTE.h, ui.home.part === id ? [255, 240, 140] : [226, 218, 200]);
    drawText(frame, `${partShortcut(i) || ' '} ${t(lang, 'part.' + id)}${holds}${stock > 0 ? '' : ' (' + t(lang, HOME_PARTS[id].node ? 'home.locked.node' : 'home.locked.short') + ')'}`, PALETTE.x + 4, y + 2, stock > 0 ? INK : [110, 100, 92], 1, PALETTE.w - 8);
  });
}

function drawSit(frame, S, v) {
  const { lang, textColor, a11y, textScale } = v;
  if (v.compact) return;
  const ink = inkFor(a11y, textColor);
  panelFor(frame, S.id, 12, 12, 440, Math.max(90, 48 + wrapText(t(lang, 'sit.help'), 420, textScale).length * (LINE + 2) * textScale), a11y);
  drawText(frame, t(lang, 'sit.title'), 24, 18, ink, 2);
  para(frame, t(lang, 'sit.help'), 24, 54, 420, ink, textScale);
}

function drawOverlay(frame, view) {
  const S = STYLES[view.regionId];
  switch (view.ui.mode) {
    case 'intro': return view.compact ? undefined : drawIntro(frame, S, view); // phones read the letter in a DOM dialog
    case 'craft': return drawCraft(frame, S, view);
    case 'home': return drawHome(frame, S, view);
    case 'sit': return drawSit(frame, S, view);
    default: return undefined;
  }
}

// render/feedback.js
const TOAST_MS = 3200;
const MAX_TOASTS = 3;
const PULSE_MS = 700;
const RISE_MS = 220;
const TOAST_W = 420;
const CHIP_BG = [34, 30, 26];
const CHIP_INK = [252, 244, 214];

function pushToasts(list, entries, nowMs) {
  let out = list;
  for (const e of entries) {
    if (!e || !e.text) continue;
    out = [...out.filter((x) => x.text !== e.text), { text: e.text, kind: e.kind ?? '', born: nowMs }];
  }
  return out.slice(-MAX_TOASTS);
}

const liveToasts = (list, nowMs) => list.filter((x) => nowMs - x.born < TOAST_MS && nowMs >= x.born);

function drawToasts(frame, S, list, view) {
  const { nowMs, a11y, textColor, textScale = 1 } = view;
  const boxes = liveToasts(list, nowMs).map((toast) => {
    const lines = wrapText(toast.text, TOAST_W - 40, textScale);
    return { toast, lines, w: Math.min(TOAST_W, Math.max(...lines.map((l) => textWidth(l, textScale))) + 40), h: lines.length * LINE * textScale + 10 };
  });
  let y = FRAME_H - 12 - boxes.reduce((n, b) => n + b.h + 8, -8);
  const rects = [];
  for (const { toast, lines, w, h } of boxes) {
    const age = nowMs - toast.born;
    const rise = a11y.reducedMotion || age >= RISE_MS ? 0 : Math.floor(((RISE_MS - age) * 8) / RISE_MS);
    const x = 12;
    panelFor(frame, view.regionId ?? S.id, x, y + rise, w, h, a11y);
    lines.forEach((l, i) => drawText(frame, l, x + 12, y + rise + 5 + i * LINE * textScale, inkFor(a11y, textColor), textScale));
    rects.push({ x, y: y + rise, w, h, text: toast.text });
    y += h + 8;
  }
  return rects;
}

function headStrip(title, titleX) {
  const x = Math.max(350, titleX + textWidth(title, 2) + 24);
  return { x, y: 2, w: 800 - x, h: 58 };
}

function drawStripToast(frame, S, list, view) {
  const { nowMs, a11y, textColor, textScale = 1, strip } = view;
  const toast = liveToasts(list, nowMs).pop();
  if (!toast) return [];
  const inner = strip.w - 24;
  let lines = wrapText(toast.text, inner, textScale);
  if (lines.length > 2) lines = [lines[0], lines.slice(1).join(' ')];
  const w = Math.min(strip.w, Math.max(...lines.map((l) => textWidth(l, textScale))) + 24), h = lines.length * LINE * textScale + 10;
  panelFor(frame, view.regionId ?? S.id, strip.x, strip.y, w, h, a11y);
  lines.forEach((l, i) => drawText(frame, l, strip.x + 12, strip.y + 5 + i * LINE * textScale, inkFor(a11y, textColor), textScale, inner));
  return [{ x: strip.x, y: strip.y, w, h, text: toast.text }];
}

function drawPulse(frame, S, spot, ageMs, a11y, cam = { x: 0, y: 0 }) {
  if (a11y.reducedMotion || spot < 0 || ageMs < 0 || ageMs >= PULSE_MS) return false;
  const [sx, sy] = toScreen(cam, S.interactiveSpots[spot][0], S.interactiveSpots[spot][1]);
  const z = (cam.zoom ?? 100) / 100;
  const k = Math.floor((ageMs * 100) / PULSE_MS); // 0..99
  const r = Math.round((8 + Math.floor((k * 26) / 100)) * z);
  const size = k < 60 ? 4 : 2;
  const gold = [255, 226, 110], pale = [255, 250, 220];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const px = sx + Math.floor((dx * r * (dy ? 7 : 10)) / 10), py = sy - Math.round(12 * z) + Math.floor((dy * r * 5) / 10);
    fillRect(frame, px - (size >> 1), py - (size >> 1), size, size, dx + dy === 0 || (dx && dy) ? pale : gold);
  }
  return true;
}

function tendIcon(regionId, kind) {
  const d = CONTENT[regionId].tend[kind];
  return !d.feature ? 'weed' : d.grow === 0 ? 'build' : 'plant';
}

function drawGlyph(frame, icon, cx, cy) {
  const white = [255, 252, 236], dark = [40, 36, 30];
  const strokes = {
    weed: [[-3, 3, -4, -3], [0, 3, 0, -4], [3, 3, 4, -3], [-3, 3, 4, -3]],
    build: [[-3, 4, 1, 0], [1, 0, 3, -2], [2, -4, 4, -1]],
    plant: [[0, 4, 0, -1], [0, 0, -4, -3], [0, -1, 4, -4]],
  }[icon];
  for (const [dxo, dyo] of [[1, 1], [-1, 1], [1, -1], [-1, -1], [0, 1], [1, 0]]) for (const [a, b, c, d] of strokes) drawLine(frame, cx + a + dxo, cy + b + dyo, cx + c + dxo, cy + d + dyo, dark);
  for (const [a, b, c, d] of strokes) drawLine(frame, cx + a, cy + b, cx + c, cy + d, white);
}

function drawSpotLabels(frame, S, regionId, lang, a11y, retired = [], cam = { x: 0, y: 0 }, avoid = /** @type {{x: number, y: number, w: number, h: number} | null} */ (null)) {
  const kinds = Object.keys(CONTENT[regionId].tend);
  const out = [];
  S.interactiveSpots.forEach(([wx, wy], i) => {
    const [sx, sy] = toScreen(cam, wx, wy);
    const at = (n) => Math.round((n * (cam.zoom ?? 100)) / 100); // the offsets from the cube grow with it; the chip and icon keep their size
    const kind = kinds[i];
    if (!kind || retired.includes(i)) return;
    const icon = tendIcon(regionId, kind);
    const label = t(lang, 'tend.' + kind);
    const w = textWidth(label) + 12;
    const [x, y] = i === 0 ? [sx - at(24) - w, sy - at(8)] : i === 1 ? [sx + at(24), sy - at(22)] : [sx - (w >> 1), sy - at(50)];
    const hc = !!(a11y && a11y.highContrast);
    if (avoid && x < avoid.x + avoid.w && x + w > avoid.x && y < avoid.y + avoid.h && y + 20 > avoid.y) return; // the status box is there: the chip (and its icon) wait until the camera moves on
    drawGlyph(frame, icon, sx, sy - at(14));
    coverText(frame, x, y, w, 20);
    fillRect(frame, x, y, w, 20, hc ? HC_INK : CHIP_BG);
    fillRect(frame, x + (hc ? 2 : 1), y + (hc ? 2 : 1), w - (hc ? 4 : 2), hc ? 16 : 18, hc ? HC_PANEL : [58, 52, 44]);
    drawText(frame, label, x + 6, y + 2, hc ? HC_INK : CHIP_INK, 1);
    out.push({ kind, icon, x, y, w, h: 20 });
  });
  return out;
}

function hintBox(lang, textScale = 1) {
  const w = 400;
  const lines = wrapText(t(lang, 'hint.tend'), w - 24, textScale);
  const h = lines.length * LINE * textScale + 10;
  return { x: FRAME_W - 12 - w, y: FRAME_H - 12 - h, w, h, lines };
}

const inHint = (box, x, y) => x >= box.x && y >= box.y && x < box.x + box.w && y < box.y + box.h;

function drawHint(frame, S, lang, view) {
  const box = hintBox(lang, view.textScale);
  panelFor(frame, view.regionId ?? S.id, box.x, box.y, box.w, box.h, view.a11y);
  box.lines.forEach((l, i) => drawText(frame, l, box.x + 12, box.y + 5 + i * LINE * (view.textScale ?? 1), inkFor(view.a11y, view.textColor), view.textScale ?? 1));
  return box;
}

function drawFeedback(frame, view) {
  const S = STYLES[view.regionId];
  if (view.labels) drawSpotLabels(frame, S, view.regionId, view.lang, view.a11y, view.retired ?? [], view.camera, view.avoid ?? null);
  if (view.pulse && !(view.retired ?? []).includes(view.pulse.spot)) drawPulse(frame, S, view.pulse.spot, view.nowMs - view.pulse.born, view.a11y, view.camera);
  if (view.hint) drawHint(frame, S, view.lang, view);
  if (view.strip) drawStripToast(frame, S, view.toasts, view);
  else drawToasts(frame, S, view.toasts, view);
}

// render/live.js
function createLiveRegion(doc) {
  const el = doc.createElement('div');
  el.id = 'live';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.setAttribute('aria-atomic', 'true');
  el.className = 'sr-only';
  el.dataset.count = '0';
  doc.body.appendChild(el);
  let last = '';
  let count = 0;
  return {
    el,
    say(text) {
      if (!text) return;
      el.textContent = text === last ? text + '\u00a0' : text;
      last = el.textContent;
      count++;
      el.dataset.count = String(count);
    },
    get count() { return count; },
  };
}

// render/phone.js
const PHONE_GROUPS = [
  ['village', ['letters', 'friends', 'board', 'notebook', 'travel', 'sit']],
  ['things', ['craft', 'cook', 'market', 'home', 'tree']],
  ['settings', ['settings', 'credits']],
];

function createPhoneLayout(doc, p) {
  const { lab, make, stage, side, nav, menuButtons, menuToggle, menuClose, setMenuOpen } = p;
  const byMode = (mode) => menuButtons.find((b) => b.getAttribute('data-mode') === mode);
  const quickSet = make(doc, 'div', { id: 'quick-set', role: 'group' }); // speed and zoom, under Settings
  const groups = PHONE_GROUPS.map(([id]) => make(doc, 'div', { className: 'menu-group', 'data-group': id, role: 'group', 'aria-labelledby': 'menu-group-' + id }, [lab(make(doc, 'h2', { id: 'menu-group-' + id }), 'menu.group.' + id)]));
  const barButton = (id, key, mode) => { const b = lab(make(doc, 'button', { type: 'button', id }), key); b.addEventListener('click', () => p.onMode(mode)); return b; };
  const here = make(doc, 'button', { type: 'button', id: 'bar-here' });
  here.addEventListener('click', () => { if (here.getAttribute('aria-disabled') !== 'true') p.onHere(); });
  const bar = make(doc, 'div', { id: 'bar', role: 'group' }, [here, barButton('bar-today', 'bar.today', 'today'), barButton('bar-bag', 'bar.bag', 'bag'), barButton('bar-map', 'bar.map', 'overview')]);
  const overlay = make(doc, 'div', { id: 'stage-foot' }); // what lies over the bottom of the village: the hint and the help of a mode
  const top = make(doc, 'div', { id: 'topline' });
  nav.addEventListener('keydown', (e) => { if (e.key === 'Escape' && doc.documentElement.getAttribute('data-menu') === 'open') { e.preventDefault(); e.stopPropagation(); setMenuOpen(false); menuToggle.focus({ preventScroll: true }); } });

  let on = false;
  let moved = [];
  const move = (e, to, before = null) => { if (!e) return; moved.push({ e, parent: e.parentNode, next: e.nextSibling }); to.insertBefore(e, before); };

  return {
    top, quickSet,
    get on() { return on; },
    set(phone) {
      if (phone === on) return;
      on = phone;
      if (phone) {
        stage.insertBefore(top, stage.firstChild); // first: the status line comes before the village in the Tab order
        move(p.hudBox, top);
        move(p.hintBtn, overlay); move(p.helpBox, overlay);
        stage.appendChild(overlay);
        side.appendChild(bar);
        move(menuToggle, bar);
        move(menuClose, nav, nav.firstChild);
        groups.forEach((g, i) => {
          nav.appendChild(g);
          if (PHONE_GROUPS[i][0] === 'village') move(p.quickBox, g);
          if (PHONE_GROUPS[i][0] === 'settings') g.appendChild(quickSet);
          for (const mode of PHONE_GROUPS[i][1]) move(byMode(mode), g);
          if (PHONE_GROUPS[i][0] === 'settings') move(p.windowButton, g);
        });
      } else {
        setMenuOpen(false);
        for (const m of moved.reverse()) m.parent.insertBefore(m.e, m.next && m.next.parentNode === m.parent ? m.next : null);
        moved = [];
        for (const e of [top, overlay, bar, quickSet, ...groups]) e.remove();
      }
    },
    here(model) {
      if (here.textContent !== model.text) here.textContent = model.text;
      if (here.getAttribute('aria-label') !== model.label) here.setAttribute('aria-label', model.label);
      if (model.disabled) here.setAttribute('aria-disabled', 'true'); else here.removeAttribute('aria-disabled');
    },
    menu(open) {
      if (!on) { nav.removeAttribute('role'); nav.removeAttribute('aria-modal'); }
      else if (open) { nav.setAttribute('role', 'dialog'); nav.setAttribute('aria-modal', 'true'); }
      else { nav.removeAttribute('role'); nav.removeAttribute('aria-modal'); }
      for (const e of [stage, bar]) e.inert = on && open;
    },
  };
}

// render/exportbox.js
function selectExportText(box) {
  box.setAttribute('inputmode', 'none');
  box.removeAttribute('readonly');
  try {
    box.focus({ preventScroll: true });
    box.setSelectionRange(0, box.value.length);
  } finally {
    box.setAttribute('readonly', '');
  }
  return box.selectionStart === 0 && box.selectionEnd === box.value.length;
}

const copyExportText = async (box, text) => {
  if (box.value !== text) box.value = text;
  const doc = box.ownerDocument; // the floating window's document in Window Mode
  if (selectExportText(box)) {
    try { if (doc.execCommand('copy') === true) return true; } catch { /* refused: try the other way */ }
  }
  try {
    await doc.defaultView.navigator.clipboard.writeText(text);
    return true;
  } catch { return false; }
};

// render/savecode.js
function createSaveCode(doc, { lab, make, handlers }) {
  let lang = 'en', asked = '';
  const status = make(doc, 'p', { id: 'code-status', className: 'report-status', role: 'status' });
  const say = (key) => { status.textContent = key ? t(lang, key) : ''; };
  const show = lab(make(doc, 'button', { type: 'button', id: 'code-show' }), 'code.show');
  const mine = make(doc, 'textarea', { id: 'code-mine', readonly: '', rows: '4', spellcheck: 'false', hidden: '' });
  const copy = lab(make(doc, 'button', { type: 'button', id: 'code-copy', hidden: '' }), 'code.copy');
  const field = make(doc, 'textarea', { id: 'code-in', rows: '4', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off' });
  const load = lab(make(doc, 'button', { type: 'button', id: 'code-load' }), 'code.load');
  const question = make(doc, 'p', { id: 'code-question' });
  const yes = lab(make(doc, 'button', { type: 'button', id: 'code-yes' }), 'code.yes');
  const no = lab(make(doc, 'button', { type: 'button', id: 'code-no' }), 'code.no');
  const confirm = make(doc, 'div', { id: 'code-confirm', role: 'group', 'aria-labelledby': 'code-question', hidden: '' }, [question, make(doc, 'div', { className: 'btns' }, [no, yes])]);
  const reset = () => { confirm.hidden = true; asked = ''; };
  show.addEventListener('click', () => { mine.value = handlers.exportCode(); mine.hidden = copy.hidden = false; say(''); selectExportText(mine); });
  copy.addEventListener('click', async () => { const ok = await copyExportText(mine, mine.value); say(ok ? 'code.copied' : 'code.copyfail'); if (!ok) selectExportText(mine); });
  field.addEventListener('input', () => { reset(); say(''); });
  load.addEventListener('click', () => {
    reset();
    const r = handlers.check(field.value);
    if (!r.ok) { say(r.message ?? 'code.bad'); return; }
    say('');
    asked = field.value;
    question.textContent = t(lang, 'code.question', { d1: r.here.day, c1: r.here.coins, d2: r.there.day, c2: r.there.coins });
    confirm.hidden = false;
    no.focus({ preventScroll: false });
  });
  no.addEventListener('click', () => { reset(); load.focus({ preventScroll: true }); });
  yes.addEventListener('click', () => { const code = asked; reset(); if (code) { field.value = ''; handlers.load(code); } });
  const section = make(doc, 'section', { id: 'savecode', 'aria-labelledby': 'code-title' }, [
    lab(make(doc, 'h3', { id: 'code-title' }), 'code.title'), lab(make(doc, 'p'), 'code.intro'),
    make(doc, 'div', { className: 'btns' }, [show, copy]), mine,
    lab(make(doc, 'label', { for: 'code-in' }), 'code.paste'), field, make(doc, 'div', { className: 'btns' }, [load]), confirm, status,
  ]);
  return {
    section,
    setLang(l) { lang = l; },
    clear() { reset(); say(''); mine.value = ''; mine.hidden = copy.hidden = true; field.value = ''; },
  };
}

// render/start.js
const START_VILLAGES = ['mekong', 'halong', 'sapa', 'hue'];

function createStartChooser(doc, { lab, make, onPick }) {
  const wait = lab(make(doc, 'p', { id: 'start-wait', role: 'status' }), 'start.wait');
  const picks = START_VILLAGES.map((id) => {
    const b = make(doc, 'button', { type: 'button', 'data-village': id }, [lab(make(doc, 'strong'), 'region.' + id), lab(make(doc, 'span'), 'start.' + id)]);
    b.addEventListener('click', () => onPick(id));
    return b;
  });
  const list = make(doc, 'div', { id: 'start-list' }, picks);
  const card = make(doc, 'div', { id: 'start-card' }, [lab(make(doc, 'h1', { id: 'start-title' }), 'start.title'), lab(make(doc, 'p'), 'start.intro'), wait, list]);
  const box = make(doc, 'div', { id: 'start', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'start-title', hidden: '' }, [card]);
  let shown = '';
  return {
    box,
    set(model) {
      const next = model ? (model.waiting ? 'wait' : 'on') : '';
      if (next === shown) return;
      shown = next;
      box.hidden = !model;
      if (!model) return;
      wait.hidden = !model.waiting;
      list.hidden = model.waiting;
      if (!model.waiting) picks[0].focus({ preventScroll: true });
    },
  };
}

// render/newgame.js
function createNewGame(doc, { lab, make, xButton, dlgHead, handlers }) {
  let lang = 'en', busy = false, said = '';
  const open = lab(make(doc, 'button', { type: 'button', id: 'newgame-open', 'aria-haspopup': 'dialog' }), 'new.button');
  const section = make(doc, 'section', { id: 'newgame-box' }, [lab(make(doc, 'p'), 'new.intro'), open]);
  const status = make(doc, 'p', { id: 'newgame-status', role: 'status' });
  const say = (key) => { said = key; status.textContent = key ? t(lang, key) : ''; };
  const code = make(doc, 'textarea', { id: 'newgame-code', readonly: '', rows: '3', spellcheck: 'false', hidden: '' });
  const codeLabel = lab(make(doc, 'label', { for: 'newgame-code', hidden: '' }), 'new.code.label');
  const copy = lab(make(doc, 'button', { type: 'button', id: 'newgame-copy' }), 'new.code');
  const cancel = lab(make(doc, 'button', { type: 'button', id: 'newgame-cancel' }), 'new.cancel');
  const yes = lab(make(doc, 'button', { type: 'button', id: 'newgame-yes' }), 'new.yes');
  const close = () => { if (busy || dialog.hidden) return false; dialog.hidden = true; say(''); code.value = ''; code.hidden = codeLabel.hidden = true; return true; };
  const back = () => { if (close()) open.focus({ preventScroll: true }); };
  const x = xButton('newgame-close', back);
  const dialog = make(doc, 'div', { id: 'newgame', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'newgame-title', 'aria-describedby': 'newgame-warn', hidden: '' }, [
    dlgHead(lab(make(doc, 'h2', { id: 'newgame-title' }), 'new.title'), x),
    lab(make(doc, 'p', { id: 'newgame-warn' }), 'new.warn'), lab(make(doc, 'p'), 'new.stays'),
    make(doc, 'div', { className: 'btns' }, [copy]), codeLabel, code, status,
    make(doc, 'div', { className: 'btns' }, [cancel, yes]),
  ]);
  const setBusy = (value) => { busy = value; for (const b of [x, copy, cancel, yes]) b.setAttribute('aria-disabled', value ? 'true' : 'false'); };
  open.addEventListener('click', () => { dialog.hidden = false; dialog.scrollTop = 0; cancel.focus({ preventScroll: true }); });
  cancel.addEventListener('click', back);
  copy.addEventListener('click', async () => {
    if (busy) return;
    code.value = handlers.exportCode();
    code.hidden = codeLabel.hidden = false;
    const ok = await copyExportText(code, code.value);
    say(ok ? 'code.copied' : 'code.copyfail');
    if (!ok) selectExportText(code);
  });
  yes.addEventListener('click', async () => {
    if (busy) return;
    setBusy(true);
    say('new.busy');
    let result;
    try { result = await handlers.confirm(); } catch { result = { ok: false }; }
    setBusy(false);
    if (result.ok) { close(); return; }
    say(result.reason === 'newer' ? 'new.fail.newer' : result.reason === 'locked' ? 'new.fail.locked' : 'new.fail');
    cancel.focus({ preventScroll: true });
  });
  dialog.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); back(); } });
  return {
    section,
    dialog,
    setLang(l) { lang = l; say(said); },
    close() { close(); },
  };
}

// render/dom.js
const MENU = [['today', 'nav.today'], ['bag', 'nav.bag'], ['tree', 'nav.tree'], ['settings', 'nav.settings'], ['credits', 'nav.credits'], ['craft', 'nav.craft'], ['home', 'nav.home'], ['sit', 'nav.sit'], ['letters', 'nav.letters'], ['notebook', 'nav.notebook'], ['market', 'nav.market'], ['cook', 'nav.cook'], ['friends', 'nav.friends'], ['travel', 'nav.travel'], ['board', 'nav.board'], ['overview', 'nav.overview']];
const CHECKS = ['reducedMotion', 'cbSafe', 'highContrast', 'muted', 'dayLight', 'catchAssist', 'hideButtons'];
const ZOOMS = [100, 150, 200, 300];
const HUD_CHOICES = ['full', 'compact', 'hidden'];
const PIP_NAV = [['today', 'pip.today'], ['letters', 'pip.letters'], ['market', 'pip.market'], ['cook', 'pip.cook'], ['friends', 'pip.friends'], ['travel', 'pip.travel']];
const PIP_SPEEDS = [500, 1000, 2000];
const DOM_PANELS = ['today', 'letters', 'notebook', 'market', 'cook', 'friends', 'travel', 'tree', 'board', 'overview', 'booth', 'sketch'];
const STORE_MODES_DOM = ['bag', 'storage'];
const TMAP_KEYS = { ArrowLeft: 'prereq', ArrowRight: 'next', ArrowUp: 'up', ArrowDown: 'down', Home: 'first', End: 'last', PageUp: 'branchPrev', PageDown: 'branchNext' };

function el(doc, tag, props = {}, kids = []) {
  const e = doc.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'text') e.textContent = v; else if (k === 'className') e.className = v; else e.setAttribute(k, v); }
  for (const kid of kids) e.appendChild(kid);
  return e;
}

function createDomUi(doc, { onSetting, onMode, onPanel, onWindow, onQuick = () => {}, onHint = () => {}, onHud = () => {}, onHere = () => {}, onCode = null, onNewGame, onVillage = () => {}, onLetter = () => {}, onArrive = () => {}, onStore = () => {}, onWork = () => {}, onReport = { run() {}, cancel() {}, copy() {}, selected() {}, download() {} }, onTelemetry = { copy() {}, selected() {}, download() {}, remove() {} }, windowSupported = false }) {
  const labels = []; // [element, key] pairs re-labelled on language change
  const lab = (e, key) => { labels.push([e, key]); return e; };
  const named = []; // [element, key]: the accessible name of a button that shows only a sign
  const xButton = (id, onClose) => { const b = el(doc, 'button', { type: 'button', id, className: 'x-close' }); b.textContent = '\u00d7'; named.push([b, 'close']); b.addEventListener('click', onClose); return b; };
  const dlgHead = (title, x) => el(doc, 'div', { className: 'dlg-head' }, [title, x]);

  let host = doc;
  const roots = () => (host === doc ? [doc.documentElement] : [doc.documentElement, host.documentElement]);
  const setAttr = (name, value) => { for (const r of roots()) { if (value === null) r.removeAttribute(name); else r.setAttribute(name, value); } };
  const byId = (id) => (doc.getElementById ? doc.getElementById(id) : null);
  const side = byId('side') ?? doc.body; // the column beside or under the canvas on phones, the strip under it on desktops
  const stage = byId('stage') ?? doc.body;
  const nav = lab(el(doc, 'nav', { id: 'menu' }), null);
  const menuButtons = MENU.map(([mode, key]) => {
    const b = lab(el(doc, 'button', { type: 'button', 'data-mode': mode }), key);
    b.addEventListener('click', () => onMode(mode));
    nav.appendChild(b);
    return b;
  });

  let windowButton = null;
  if (windowSupported && onWindow) {
    windowButton = lab(el(doc, 'button', { type: 'button', id: 'window-mode' }), 'nav.window');
    windowButton.setAttribute('title', 'Document Picture-in-Picture');
    windowButton.addEventListener('click', () => onWindow());
    nav.appendChild(windowButton);
  }

  const menuToggle = lab(el(doc, 'button', { type: 'button', id: 'menu-toggle', 'aria-expanded': 'false', 'aria-controls': 'menu' }), 'menu.open');
  const menuClose = lab(el(doc, 'button', { type: 'button', id: 'menu-close' }), 'menu.close');
  const setMenuOpen = (open) => {
    setAttr('data-menu', open ? 'open' : null);
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    phone?.menu(open);
  };
  let phone = null;
  menuToggle.addEventListener('click', () => { setMenuOpen(true); menuClose.focus({ preventScroll: true }); });
  menuClose.addEventListener('click', () => { setMenuOpen(false); menuToggle.focus({ preventScroll: true }); });
  nav.addEventListener('click', (e) => { if (e.target && e.target !== menuClose && e.target.closest && e.target.closest('button')) setMenuOpen(false); });
  nav.insertBefore?.(menuClose, nav.firstChild);
  if (!nav.insertBefore) nav.appendChild(menuClose);

  const langSel = el(doc, 'select', { id: 'set-lang' }, ['en', 'vi'].map((l) => el(doc, 'option', { value: l, text: STRINGS[l]['lang.' + l] })));
  langSel.addEventListener('change', () => onSetting('lang', langSel.value));
  const sizeSel = el(doc, 'select', { id: 'set-textSize' }, ['normal', 'large'].map((s) => lab(el(doc, 'option', { value: s }), 'settings.size.' + s)));
  sizeSel.addEventListener('change', () => onSetting('textSize', sizeSel.value));
  const checks = Object.fromEntries(CHECKS.map((k) => {
    const c = el(doc, 'input', { type: 'checkbox', id: 'set-' + k });
    c.addEventListener('change', () => onSetting(k, c.checked));
    return [k, c];
  }));
  const hudSel = el(doc, 'select', { id: 'set-hud' }, HUD_CHOICES.map((h) => lab(el(doc, 'option', { value: h }), 'settings.hud.' + h)));
  const zoomSel = el(doc, 'select', { id: 'set-zoom' }, ZOOMS.map((z) => el(doc, 'option', { value: String(z), text: z / 100 + 'x' })));
  zoomSel.addEventListener('change', () => onSetting('zoom', Number(zoomSel.value)));
  let zoomChosen = 100;
  const paintZoom = () => { for (const o of zoomSel.children) o.hidden = !!phone?.on && o.value === '100'; zoomSel.value = String(phone?.on && zoomChosen === 100 ? 200 : zoomChosen); };
  const floatOpen = windowSupported ? lab(el(doc, 'button', { type: 'button', id: 'set-window' }), 'nav.window') : null;
  if (floatOpen) floatOpen.addEventListener('click', () => { onMode('play'); if (onWindow) onWindow(); }); // the click itself must open the window
  hudSel.addEventListener('change', () => onSetting('hud', hudSel.value));
  const vol = el(doc, 'input', { type: 'range', id: 'set-volume', min: '0', max: '100', step: '5' });
  vol.addEventListener('input', () => onSetting('volume', Number(vol.value)));
  const row = (control, key, id) => el(doc, 'div', { className: 'row' }, [lab(el(doc, 'label', { for: id }), key), control]);
  const closeS = xButton('settings-close', () => onMode('play'));
  const preview = lab(el(doc, 'p', { id: 'set-preview', role: 'note' }), 'settings.preview');
  const settingsTitle = lab(el(doc, 'h2', { id: 'settings-title' }), 'settings.title');
  const durSel = el(doc, 'select', { id: 'report-duration' }, [['120', 'report.dur.120'], ['15', 'report.dur.15']].map(([v, k]) => lab(el(doc, 'option', { value: v }), k)));
  const runBtn = lab(el(doc, 'button', { type: 'button', id: 'report-run' }), 'report.run');
  runBtn.addEventListener('click', () => { if (reportModel.status !== 'running') onReport.run(Number(durSel.value)); });
  const copyBtn = lab(el(doc, 'button', { type: 'button', id: 'report-copy', hidden: '' }), 'report.copy');
  copyBtn.addEventListener('click', () => onReport.copy());
  const dlBtn = lab(el(doc, 'button', { type: 'button', id: 'report-download', hidden: '' }), 'report.download');
  dlBtn.addEventListener('click', () => onReport.download());
  const reportStatus = el(doc, 'p', { id: 'report-status', className: 'report-status' });
  const summaryLabel = lab(el(doc, 'h4', { id: 'report-summary-label' }), 'report.summary');
  const reportText = el(doc, 'pre', { id: 'report-text', tabindex: '0', 'aria-labelledby': 'report-summary-label' });
  const jsonLabel = lab(el(doc, 'label', { for: 'report-json', id: 'report-json-label', hidden: '' }), 'report.json');
  const reportJson = el(doc, 'textarea', { id: 'report-json', readonly: '', rows: '8', hidden: '', spellcheck: 'false', 'aria-describedby': 'report-hint' });
  const selectButton = (id, box, handlers) => {
    const b = lab(el(doc, 'button', { type: 'button', id, hidden: '' }), 'export.select');
    b.addEventListener('click', () => handlers.selected(selectExportText(box)));
    return b;
  };
  const reportSelect = selectButton('report-select', reportJson, onReport);
  const reportHint = lab(el(doc, 'p', { id: 'report-hint', className: 'hint', hidden: '' }), 'export.hint');
  const telCheck = el(doc, 'input', { type: 'checkbox', id: 'set-telemetry', 'aria-describedby': 'tel-intro tel-never' });
  telCheck.addEventListener('change', () => onSetting('telemetry', telCheck.checked));
  const telCopy = lab(el(doc, 'button', { type: 'button', id: 'tel-copy', hidden: '' }), 'tel.copy');
  telCopy.addEventListener('click', () => onTelemetry.copy());
  const telDl = lab(el(doc, 'button', { type: 'button', id: 'tel-download', hidden: '' }), 'tel.download');
  telDl.addEventListener('click', () => onTelemetry.download());
  const telDel = lab(el(doc, 'button', { type: 'button', id: 'tel-delete', hidden: '' }), 'tel.delete');
  telDel.addEventListener('click', () => onTelemetry.remove());
  const telStatus = el(doc, 'p', { id: 'tel-status', className: 'report-status' });
  const telSumLabel = lab(el(doc, 'h4', { id: 'tel-summary-label' }), 'tel.what');
  const telSummary = el(doc, 'ul', { id: 'tel-summary', 'aria-labelledby': 'tel-summary-label' });
  const telJsonLabel = lab(el(doc, 'label', { for: 'tel-json', id: 'tel-json-label', hidden: '' }), 'tel.json');
  const telJson = el(doc, 'textarea', { id: 'tel-json', readonly: '', rows: '8', hidden: '', spellcheck: 'false' });
  telJson.setAttribute('aria-describedby', 'tel-hint');
  const telSelect = selectButton('tel-select', telJson, onTelemetry);
  const telHint = lab(el(doc, 'p', { id: 'tel-hint', className: 'hint', hidden: '' }), 'export.hint');
  const telBox = el(doc, 'section', { id: 'telemetry', 'aria-labelledby': 'tel-title' }, [
    lab(el(doc, 'h3', { id: 'tel-title' }), 'tel.title'),
    lab(el(doc, 'p', { id: 'tel-intro' }), 'tel.intro'), lab(el(doc, 'p', { id: 'tel-never', className: 'note' }), 'tel.never'),
    row(telCheck, 'settings.telemetry', 'set-telemetry'),
    telSumLabel, telSummary,
    el(doc, 'div', { className: 'btns' }, [telCopy, telSelect, telDl, telDel]), telStatus, telHint, telJsonLabel, telJson,
  ]);
  let telModel = { on: false, lines: [], hasData: false, copyFailed: false, json: '' };
  const paintTelemetry = () => {
    const m = telModel, lang = curLang;
    telStatus.textContent = m.copyFailed ? t(lang, 'tel.ann.copyfail') : m.notice ? t(lang, m.notice) : t(lang, m.on ? 'tel.state.on' : 'tel.state.off');
    while (telSummary.firstChild) telSummary.removeChild(telSummary.firstChild);
    for (const line of m.lines) telSummary.appendChild(el(doc, 'li', { text: line }));
    telCopy.hidden = telDl.hidden = telDel.hidden = !m.hasData;
    if (telJson.value !== m.json) telJson.value = m.json; // setting the same text again could drop the player's selection
    telJsonLabel.hidden = telJson.hidden = telHint.hidden = telSelect.hidden = !m.json;
  };
  const reportBox = el(doc, 'section', { id: 'report', 'aria-labelledby': 'report-title' }, [
    lab(el(doc, 'h3', { id: 'report-title' }), 'report.title'), lab(el(doc, 'p'), 'report.intro'), lab(el(doc, 'p', { className: 'note' }), 'report.privacy'),
    row(durSel, 'report.duration', 'report-duration'),
    el(doc, 'div', { className: 'btns' }, [runBtn]), summaryLabel, reportText,
    el(doc, 'div', { className: 'btns' }, [copyBtn, reportSelect, dlBtn]), reportStatus, reportHint, jsonLabel, reportJson,
  ]);
  const onCheck = el(doc, 'input', { type: 'checkbox', id: 'set-onlineSave', 'aria-describedby': 'online-privacy' });
  onCheck.addEventListener('change', () => onSetting('onlineSave', onCheck.checked));
  const onStatus = el(doc, 'p', { id: 'online-status', className: 'report-status', role: 'status' });
  const onSwap = lab(el(doc, 'button', { type: 'button', id: 'online-swap', hidden: '' }), 'online.swap');
  const onBox = el(doc, 'section', { id: 'online', 'aria-labelledby': 'online-title', hidden: '' }, [
    lab(el(doc, 'h3', { id: 'online-title' }), 'online.title'), lab(el(doc, 'p', { id: 'online-privacy' }), 'online.privacy'),
    row(onCheck, 'settings.onlineSave', 'set-onlineSave'), onStatus, el(doc, 'div', { className: 'btns' }, [onSwap]),
  ]);
  const onChip = el(doc, 'p', { id: 'online-chip', 'aria-hidden': 'true', hidden: '' });
  const placeChip = () => { if (onBox.hidden) return; (phone?.on ? phone.top : doc.body).appendChild(onChip); };
  let onModel = { status: 'off', backup: false }, onHandlers = { swap: () => {}, choose: (_which) => {} };
  onSwap.addEventListener('click', () => onHandlers.swap());
  const chooseHere = el(doc, 'button', { type: 'button', id: 'choose-here' });
  const chooseOnline = el(doc, 'button', { type: 'button', id: 'choose-online' });
  const chooseTitle = el(doc, 'h2', { id: 'save-choose-title' }), chooseBody = el(doc, 'p', { id: 'save-choose-body' });
  const chooseCard = el(doc, 'section', { id: 'save-choose', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'save-choose-title', 'aria-describedby': 'save-choose-body', hidden: '' }, [
    chooseTitle, chooseBody,
    el(doc, 'div', { className: 'btns' }, [chooseHere, chooseOnline]),
  ]);
  const pickGame = (which) => { chooseCard.hidden = true; onHandlers.choose(which); };
  chooseHere.addEventListener('click', () => pickGame('here'));
  chooseOnline.addEventListener('click', () => pickGame('online'));
  let chooseModel = null;
  const paintOnline = (lang) => {
    const word = t(lang, onModel.status === 'saved' ? 'online.saved' : 'online.unsaved');
    onStatus.textContent = word;
    onChip.textContent = word;
    onChip.hidden = onModel.status === 'off';
    onChip.dataset.status = onModel.status;
    onSwap.hidden = !onModel.backup;
    if (chooseModel) { // two games that differ, or (erased) a new game started on another device
      const { here, there, erased } = chooseModel;
      chooseTitle.textContent = t(lang, erased ? 'new.other.title' : 'online.choose.title');
      chooseBody.textContent = t(lang, erased ? 'new.other.body' : 'online.choose.body');
      chooseHere.textContent = t(lang, erased ? 'new.other.keep' : 'online.choose.here', here);
      chooseOnline.textContent = erased ? t(lang, 'new.other.drop') : t(lang, 'online.choose.there', there);
    }
  };
  const saveCode = onCode ? createSaveCode(doc, { lab, make: el, handlers: onCode }) : null;
  const newGame = onCode && onNewGame !== undefined ? createNewGame(doc, { lab, make: el, xButton, dlgHead, handlers: { exportCode: onCode.exportCode, confirm: onNewGame } }) : null;
  const settings = el(doc, 'div', { id: 'settings', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'settings-title', hidden: '' }, [
    dlgHead(settingsTitle, closeS), row(langSel, 'settings.lang', 'set-lang'), row(sizeSel, 'settings.textSize', 'set-textSize'),
    row(hudSel, 'settings.hud', 'set-hud'), row(zoomSel, 'settings.zoom', 'set-zoom'), ...CHECKS.map((k) => row(checks[k], 'settings.' + k, 'set-' + k)), row(vol, 'settings.volume', 'set-volume'), ...(floatOpen ? [floatOpen] : []), preview, onBox, ...(saveCode ? [saveCode.section] : []), ...(newGame ? [newGame.section] : []), telBox, reportBox,
  ]);
  const stripText = el(doc, 'p', { id: 'report-strip-text' });
  const stripBar = el(doc, 'progress', { id: 'report-strip-bar', max: '100', value: '0', 'aria-hidden': 'true' });
  const stripCancel = lab(el(doc, 'button', { type: 'button', id: 'report-cancel' }), 'report.cancel');
  stripCancel.addEventListener('click', () => onReport.cancel());
  const strip = el(doc, 'div', { id: 'report-strip', role: 'group', 'aria-label': '', hidden: '' }, [stripText, stripBar, stripCancel]);
  let reportModel = { status: 'idle', progress: null, lines: [], json: '', copyFailed: false };
  const paintReport = () => {
    const m = reportModel, lang = curLang;
    const running = m.status === 'running';
    const p = m.progress;
    const line = running && p ? (p.stage === 'bake' ? t(lang, 'report.bake', { n: Math.min(p.total, p.done + 1), m: p.total }) : t(lang, 'report.sample', { s: p.done, total: p.total })) : '';
    strip.hidden = !running;
    strip.setAttribute('aria-label', t(lang, 'report.strip'));
    stripText.textContent = line;
    stripBar.setAttribute('value', String(p ? (p.stage === 'bake' ? Math.round((p.done / Math.max(1, p.total)) * 20) : 20 + Math.round(((p.elapsedMs ?? 0) / Math.max(1, p.totalMs ?? 1)) * 80)) : 0));
    runBtn.setAttribute('aria-disabled', running ? 'true' : 'false');
    reportStatus.textContent = running ? line : m.copyFailed ? t(lang, 'report.copyfail') : m.notice ? t(lang, m.notice) : m.lines.length ? '' : t(lang, 'report.empty');
    reportText.textContent = m.lines.join('\n');
    reportText.hidden = !m.lines.length;
    summaryLabel.hidden = !m.lines.length;
    copyBtn.hidden = dlBtn.hidden = !m.json;
    if (reportJson.value !== m.json) reportJson.value = m.json;
    reportJson.hidden = jsonLabel.hidden = reportHint.hidden = reportSelect.hidden = !m.json;
  };

  const list = el(doc, 'ul', { id: 'credits-list' });
  const mounted = []; // parts other modules add (AI villagers): they move into the floating window with the rest
  const itemParts = CREDITS.map((c) => {
    const li = el(doc, 'li', { 'data-credit': c.id });
    const name = lab(el(doc, 'strong'), c.nameKey);
    li.appendChild(name);
    if (c.noteKey) li.appendChild(lab(el(doc, 'p'), c.noteKey));
    if (c.url) li.appendChild(el(doc, 'a', { href: c.url, target: '_blank', rel: 'noopener noreferrer', text: c.url }));
    list.appendChild(li);
    return li;
  });
  const creditsTitle = lab(el(doc, 'h2', { id: 'credits-title', tabindex: '-1' }), 'credits.title');
  const closeC = xButton('credits-close', () => onMode('play'));
  const credits = el(doc, 'div', { id: 'credits', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'credits-title', hidden: '' }, [
    dlgHead(creditsTitle, closeC), lab(el(doc, 'p'), 'credits.intro'), list,
    lab(el(doc, 'p'), 'credits.own'), lab(el(doc, 'p', { id: 'credits-privacy' }), 'credits.privacy'),
  ]);

  const panelTitle = el(doc, 'h2', { id: 'panel-title', tabindex: '-1' });
  const panelBody = el(doc, 'div', { id: 'panel-body' });
  const closeP = xButton('panel-close', () => onMode('play'));
  const panel = el(doc, 'div', { id: 'panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'panel-title', hidden: '' }, [dlgHead(panelTitle, closeP), panelBody]);
  let lastPanel = '';
  let lastFocusTok = ''; // the last focus request of the Tree screen that was carried out (the model's `focus`: a key and a counter)
  function paintTreeMap(map, mkAct) {
    const wrap = el(doc, 'div', { className: 'tmap' });
    for (const br of map.branches) {
      wrap.appendChild(el(doc, 'h3', { id: 'panel-sec-' + br.id, className: 'sec-head', text: br.heading }));
      const scroll = el(doc, 'div', { className: 'tmap-scroll', role: 'region', tabindex: '0', 'aria-label': br.label });
      const canvas = el(doc, 'div', { className: 'tmap-canvas', style: `width:${br.w}em;height:${br.h}em` });
      const holder = doc.createElement('div');
      const paths = br.edges.map((e) => { const mid = (e.x1 + e.x2) / 2; return `<path class="tmap-edge${e.any ? ' any' : ''}${e.lit ? ' lit' : ''}" d="M${e.x1} ${e.y1}C${mid} ${e.y1} ${mid} ${e.y2} ${e.x2} ${e.y2}"/>`; }).join('');
      holder.innerHTML = `<svg class="tmap-edges" aria-hidden="true" focusable="false" viewBox="0 0 ${br.w} ${br.h}" preserveAspectRatio="none" style="width:${br.w}em;height:${br.h}em">${paths}</svg>`;
      const svg = /** @type {Element} */ (holder.firstChild);
      canvas.appendChild(svg);
      const list = el(doc, 'ul', { className: 'tmap-list' });
      for (const n of br.nodes) {
        const bt = el(doc, 'button', { type: 'button', className: 'tmap-node ' + n.state, 'aria-label': n.label, 'aria-expanded': n.open ? 'true' : 'false', 'data-fk': 'n:' + n.id, tabindex: n.cursor ? '0' : '-1' }, [
          el(doc, 'span', { className: 'tmap-glyph', 'aria-hidden': 'true', text: n.glyph }),
          el(doc, 'span', { className: 'tmap-name', text: n.name }),
          el(doc, 'span', { className: 'tmap-state', text: n.stateText }),
        ]);
        if (n.cross) bt.appendChild(el(doc, 'span', { className: 'tmap-link', 'aria-hidden': 'true', text: '\u21E0' }));
        bt.addEventListener('click', () => onPanel(n.action));
        list.appendChild(el(doc, 'li', { style: `left:${n.x}em;top:${n.y}em` }, [bt]));
      }
      canvas.appendChild(list);
      scroll.appendChild(canvas);
      wrap.appendChild(scroll);
      if (br.peek) {
        const pk = br.peek;
        const hid = 'peek-title';
        const box = el(doc, 'section', { className: 'card tmap-peek', 'aria-labelledby': hid }, [el(doc, 'h4', { id: hid, className: 'card-name', tabindex: '-1', 'data-fk': 'peek', text: pk.title })]);
        for (const l of pk.lines) box.appendChild(el(doc, 'p', { className: 'line ' + (l.cls ?? ''), text: l.text }));
        const bs = el(doc, 'div', { className: 'btns' });
        for (const b of pk.buttons) bs.appendChild(mkAct(b));
        const close = el(doc, 'button', { type: 'button', 'data-fk': 'peekclose', text: map.closeLabel });
        close.addEventListener('click', () => onPanel({ type: 'treePeekClose' }));
        bs.appendChild(el(doc, 'div', { className: 'act' }, [close]));
        box.appendChild(bs);
        wrap.appendChild(box);
      }
    }
    panelBody.appendChild(wrap);
  }
  function paintOverview(ov, mkAct) {
    const wrap = el(doc, 'div', { className: 'ov' });
    const readout = el(doc, 'p', { className: 'ov-read', role: 'status', 'aria-live': 'polite', text: ov.here + ' ' + ov.cursorNone });
    const hold = el(doc, 'div', { className: 'ov-hold', role: 'img', 'aria-label': ov.grid.label });
    const grid = el(doc, 'div', { className: 'ov-grid', style: `--n:${ov.grid.n}` });
    for (const c of ov.grid.cells) {
      const cell = el(doc, 'div', { className: 'ov-cell ' + c.cls, 'data-x': String(c.x), 'data-y': String(c.y), 'data-what': c.what, text: c.glyph });
      cell.addEventListener('click', () => onPanel({ type: 'goTile', gx: c.x, gy: c.y }));
      cell.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'touch') return; /* a touch must not shift the layout under the finger */ readout.textContent = ov.here + ' ' + ov.cursorLabel.replace('{x}', String(c.x)).replace('{y}', String(c.y)).replace('{what}', c.what); });
      grid.appendChild(cell);
    }
    hold.appendChild(grid);
    wrap.appendChild(readout);
    wrap.appendChild(hold);
    wrap.appendChild(el(doc, 'p', { className: 'note ov-legend', text: ov.legend }));
    wrap.appendChild(el(doc, 'h3', { id: 'panel-sec-ov', className: 'sec-head', text: ov.list.title }));
    const ul = el(doc, 'ul', { className: 'rows', 'aria-labelledby': 'panel-sec-ov' });
    for (const r of ov.list.rows) {
      const li = el(doc, 'li', {});
      li.appendChild(el(doc, 'strong', { text: r.text }));
      li.appendChild(el(doc, 'span', { className: 'note', text: ' ' + r.note }));
      const bs = el(doc, 'div', { className: 'btns' });
      for (const b of r.buttons) bs.appendChild(mkAct(b));
      li.appendChild(bs);
      ul.appendChild(li);
    }
    wrap.appendChild(ul);
    panelBody.appendChild(wrap);
  }
  panel.addEventListener('keydown', (e) => {
    if (panel.dataset.mode === 'tree' && panel.querySelector('.tmap')) { // the map: arrows follow the prerequisites; the game's reducer keeps the cursor and the DOM follows it
      const dir = TMAP_KEYS[e.key];
      if (dir && !e.ctrlKey && !e.metaKey && !e.altKey && e.target && e.target.closest && e.target.closest('.tmap-list')) { e.preventDefault(); onPanel({ type: 'treeMove', dir }); }
      return;
    }
    if (panel.dataset.mode !== 'tree' || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    const bs = [...panel.querySelectorAll('#panel-body button')];
    const i = bs.indexOf(host.activeElement);
    const next = bs[i < 0 ? (e.key === 'ArrowDown' ? 0 : bs.length - 1) : Math.max(0, Math.min(bs.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
    if (next) { e.preventDefault(); next.focus({ preventScroll: false }); }
  });

  const storeTitle = el(doc, 'h2', { id: 'store-title', tabindex: '-1' });
  const storeIntro = el(doc, 'p', { id: 'store-intro' });
  const storeLine = el(doc, 'p', { id: 'store-line', className: 'store-line' });
  const storeBelt = el(doc, 'section', { id: 'store-belt', className: 'store-belt' });
  const storeTabs = el(doc, 'div', { id: 'store-tabs', className: 'store-tabs', role: 'group' });
  const storePanes = el(doc, 'div', { id: 'store-panes', className: 'store-panes' });
  const storeStatus = el(doc, 'p', { id: 'store-status', className: 'store-status' });
  const storeAway = el(doc, 'section', { id: 'store-away', className: 'store-away', 'aria-labelledby': 'store-away-h', hidden: '' });
  const storeActions = el(doc, 'div', { id: 'store-actions', className: 'store-actions' });
  const storeKeys = el(doc, 'p', { id: 'store-keys', className: 'note' });
  const storeClose = xButton('store-close', () => onMode('play'));
  storeClose.setAttribute('data-id', 'close');
  const storage = el(doc, 'div', { id: 'storage', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'store-title', hidden: '' }, [dlgHead(storeTitle, storeClose), storeIntro, storeLine, storeBelt, storeTabs, storePanes, storeStatus, storeActions, storeAway, storeKeys]);
  let storeOpening = false, storeCursorId = '', storeNav = false;
  storage.addEventListener('keydown', (e) => { storeNav = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', '[', ']'].includes(e.key); }, true);
  function paintStorage(m) {
    const was = host.activeElement && storage.contains(host.activeElement) ? host.activeElement : null;
    const wasId = was ? was.getAttribute('data-id') : null;
    const wasSlot = !!was && was.getAttribute('data-slot') === '1';
    for (const box of [storeBelt, storeTabs, storePanes, storeActions, storeAway]) while (box.firstChild) box.removeChild(box.firstChild);
    storage.setAttribute('data-kind', m.id);
    storeTitle.textContent = m.title;
    storeIntro.textContent = m.intro;
    storeLine.textContent = m.line;
    storeBelt.appendChild(el(doc, 'h3', { id: 'store-belt-h', text: m.belt.title }));
    if (m.belt.items.length) {
      const bl = el(doc, 'ul', { className: 'belt', 'aria-labelledby': 'store-belt-h' });
      for (const it of m.belt.items) bl.appendChild(el(doc, 'li', { className: 'belt-tool', 'data-tool': it.id, text: it.text }));
      storeBelt.appendChild(bl);
    } else storeBelt.appendChild(el(doc, 'p', { className: 'belt-none', text: m.belt.none }));
    storeStatus.textContent = m.status;
    storeKeys.textContent = m.keys;
    storeKeys.hidden = !m.keys;
    storeTabs.hidden = !m.tabs.length;
    storeTabs.setAttribute('aria-label', m.tabsLabel ?? '');
    for (const tab of m.tabs) {
      const b = el(doc, 'button', { type: 'button', 'data-id': 'tab-' + tab.id, 'aria-pressed': tab.selected ? 'true' : 'false', text: tab.text });
      b.addEventListener('click', () => onStore(tab.event));
      storeTabs.appendChild(b);
    }
    storeAway.hidden = !m.away.length; // what is kept in the other villages' houses, to read only
    if (m.away.length) {
      storeAway.appendChild(el(doc, 'h3', { id: 'store-away-h', text: m.awayTitle }));
      for (const v of m.away) storeAway.appendChild(el(doc, 'div', { className: 'away-village', 'data-region': v.region }, [el(doc, 'h4', { text: v.title }), el(doc, 'ul', {}, v.lines.map((text) => el(doc, 'li', { text })))]));
    }
    storePanes.setAttribute('data-n', String(m.panes.length));
    let cursorEl = null;
    for (const pane of m.panes) {
      const head = el(doc, 'h3', { id: 'pane-h-' + pane.id, text: pane.label });
      const ul = el(doc, 'ul', { className: 'slots', 'aria-labelledby': 'pane-h-' + pane.id });
      for (const sl of pane.slots) {
        const li = el(doc, 'li', { className: 'slot ' + sl.kind + (sl.cursor ? ' cur' : '') });
        if (sl.kind === 'empty') { li.setAttribute('aria-hidden', 'true'); li.appendChild(el(doc, 'span', { className: 'slot-body' })); ul.appendChild(li); continue; }
        const kids = [...(sl.swatch ? [el(doc, 'span', { className: 'swatch', 'aria-hidden': 'true', style: `background:rgb(${sl.swatch[0]},${sl.swatch[1]},${sl.swatch[2]})` })] : []), el(doc, 'span', { className: 's-name', text: sl.name }), ...(sl.qty !== null ? [el(doc, 'span', { className: 's-qty', text: String(sl.qty) })] : []), ...(sl.extra ? [el(doc, 'span', { className: 's-extra', text: sl.extra })] : []), ...(sl.look ? [el(doc, 'span', { className: 's-extra s-look', text: sl.look })] : [])];
        if (sl.event) { // at home: a button, one tap moves one
          const b = el(doc, 'button', { type: 'button', 'data-id': 'slot-' + sl.id, 'data-slot': '1', 'aria-label': sl.label, tabindex: pane.active && sl.cursor ? '0' : '-1' }, kids);
          b.addEventListener('click', () => onStore(sl.event));
          b.addEventListener('focus', () => { if (!sl.cursor) onStore(sl.select); });
          b.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); onStore({ type: 'store', action: { ...sl.event.action, all: true } }); } });
          li.appendChild(b);
          if (pane.active && sl.cursor) cursorEl = b;
        } else { li.setAttribute('aria-label', sl.label); li.appendChild(el(doc, 'span', { className: 'slot-body' }, kids)); }
        ul.appendChild(li);
      }
      const sec = el(doc, 'section', { className: 'pane', 'data-pane': pane.id, 'data-active': pane.active ? 'true' : 'false' }, [head, ul]);
      if (pane.nothing) sec.appendChild(el(doc, 'p', { className: 'pane-empty', text: pane.nothing }));
      storePanes.appendChild(sec);
    }
    for (const a of m.actions) {
      const b = el(doc, 'button', { type: 'button', 'data-id': 'act-' + a.id, 'aria-label': a.label, text: a.text });
      if (a.pieceVerb) b.setAttribute('data-verb', a.pieceVerb);
      const box = el(doc, 'div', { className: 'act' }, [b]);
      if (a.disabled) {
        b.setAttribute('aria-disabled', 'true');
        const id = 'why-' + whySeq++;
        box.appendChild(el(doc, 'span', { className: 'why', id, text: a.reason }));
        b.setAttribute('aria-describedby', id);
      }
      b.addEventListener('click', () => { if (!a.disabled) onStore(a.event); });
      storeActions.appendChild(box);
    }
    const nowCursor = cursorEl ? cursorEl.getAttribute('data-id') : '';
    const find = (id) => [...storage.querySelectorAll('[data-id]')].find((e) => e.getAttribute('data-id') === id) ?? null;
    if (storeOpening) { storeOpening = false; storeTitle.focus({ preventScroll: true }); }
    else if (was) {
      const target = wasSlot || wasId === null || storeNav ? cursorEl : find(wasId) ?? cursorEl;
      if (target) target.focus({ preventScroll: true });
      else storeTitle.focus({ preventScroll: true });
    }
    storeCursorId = nowCursor;
    storeNav = false;
  }

  const standBtn = lab(el(doc, 'button', { type: 'button', id: 'standup', hidden: '' }), 'sit.stand');
  standBtn.addEventListener('click', () => onMode('play'));

  const lettersBtn = menuButtons[MENU.findIndex((m) => m[0] === 'letters')];
  let unread = 0;
  const paintBadge = (lang) => {
    for (const [b, key, shown] of [[lettersBtn, 'nav.letters', true], [pipLetters, 'pip.letters', true], [menuToggle, 'menu.open', !!phone?.on]]) {
      for (const old of [...b.querySelectorAll('.badge')]) b.removeChild(old);
      b.removeAttribute('aria-label');
      if (unread < 1 || !shown) continue;
      b.appendChild(el(doc, 'span', { className: 'badge', 'aria-hidden': 'true', text: String(unread) }));
      b.setAttribute('aria-label', t(lang, key) + ', ' + t(lang, 'letters.unread', { n: unread }));
    }
  };
  let curLang = 'en';
  let whySeq = 0;

  const hudBox = el(doc, 'div', { id: 'hud', role: 'group' });
  const hudBtn = (id) => { const b = el(doc, 'button', { type: 'button', id, className: 'hud-toggle' }); b.addEventListener('pointerdown', (e) => e.stopPropagation()); b.addEventListener('click', () => onHud()); return b; };
  const hudToggle = hudBtn('hud-toggle');
  const hudTab = hudBtn('hud-tab');
  hudTab.hidden = true;
  const mapTab = lab(el(doc, 'button', { type: 'button', id: 'map-tab' }), 'nav.overview');
  mapTab.addEventListener('pointerdown', (e) => e.stopPropagation());
  mapTab.addEventListener('click', () => onMode('overview'));
  const zoomTab = el(doc, 'button', { type: 'button', id: 'zoom-tab', hidden: '' });
  zoomTab.addEventListener('pointerdown', (e) => e.stopPropagation());
  zoomTab.addEventListener('click', (e) => { onQuick({ type: 'zoom', step: 0 }); if (e.detail) zoomTab.blur(); });
  const pipBar = el(doc, 'div', { id: 'pipbar', role: 'group' });
  const pipBtns = PIP_NAV.map(([mode, key]) => { const b = lab(el(doc, 'button', { type: 'button', 'data-pip': mode }), key); b.addEventListener('click', () => onMode(mode)); pipBar.appendChild(b); return b; });
  const pipLetters = pipBtns[1];
  const pipMenu = lab(el(doc, 'button', { type: 'button', 'data-pip': 'menu', 'aria-controls': 'menu' }), 'pip.menu');
  pipMenu.addEventListener('click', () => { setMenuOpen(true); menuClose.focus({ preventScroll: true }); });
  pipBar.appendChild(pipMenu);
  const pipSpeeds = PIP_SPEEDS.map((sp) => { const b = el(doc, 'button', { type: 'button', 'data-speed': String(sp), text: sp / 1000 + 'x' }); b.addEventListener('click', () => onQuick({ type: 'setSpeed', permille: sp })); pipBar.appendChild(b); return b; });
  const pipReturn = lab(el(doc, 'button', { type: 'button', id: 'pip-return', className: 'pip-return' }), 'pip.return');
  pipReturn.addEventListener('click', () => { if (onWindow) onWindow(); });
  pipBar.appendChild(pipReturn);
  const floatBack = lab(el(doc, 'button', { type: 'button', id: 'float-return' }), 'pip.return');
  floatBack.addEventListener('click', () => { if (onWindow) onWindow(); });
  const floatNote = el(doc, 'div', { id: 'floating-note', role: 'status', hidden: '' }, [lab(el(doc, 'h2'), 'pip.note.title'), lab(el(doc, 'p'), 'pip.note.body'), floatBack]);
  const quickBox = el(doc, 'div', { id: 'quick', role: 'group' });
  const helpBox = el(doc, 'div', { id: 'modehelp', hidden: '' });
  const helpBack = lab(el(doc, 'button', { type: 'button', id: 'modehelp-back' }), 'compact.back');
  helpBack.addEventListener('click', () => onMode('play'));
  const toastBox = el(doc, 'div', { id: 'toasts', 'aria-hidden': 'true' });
  const hintBtn = el(doc, 'button', { type: 'button', id: 'hint', hidden: '' });
  hintBtn.addEventListener('pointerdown', (e) => e.stopPropagation()); // a tap on the hint must not also tend the spot under it
  hintBtn.addEventListener('click', () => onHint());
  const toastList = el(doc, 'div', { id: 'toast-list' });
  toastBox.appendChild(toastList);
  const letterText = el(doc, 'div', { id: 'letter-text' });
  const letterBtn = el(doc, 'button', { type: 'button', id: 'letter-go' });
  letterBtn.addEventListener('click', () => onLetter());
  const letter = el(doc, 'div', { id: 'letter', role: 'dialog', 'aria-modal': 'true', 'aria-label': '', hidden: '' }, [letterText, letterBtn]);
  const arriveBox = el(doc, 'div', { id: 'arrive', role: 'group', hidden: '' });
  arriveBox.addEventListener('pointerdown', (e) => e.stopPropagation());
  let arriveKey = '', arrivePos = '';
  const memo = { tab: '', hud: '', quick: '', toasts: '', hint: '', help: '', letter: '', store: '', zoom: '' };

  const workbar = el(doc, 'div', { id: 'workbar', role: 'group', hidden: '' });
  let workbarKey = '';
  const workBox = el(doc, 'div', { id: 'work', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'work-title', hidden: '' });
  let workKey = '';
  const workButton = (cls, text, action, extra = {}) => {
    const b = el(doc, 'button', { type: 'button', className: cls, ...extra });
    b.textContent = text;
    b.addEventListener('click', () => onWork(action));
    return b;
  };
  const thumbEl = (spec) => {
    const th = homePartThumb(spec.kind, spec.rot, spec.o);
    if (!th || typeof ImageData === 'undefined') return null;
    const c = el(doc, 'canvas', { className: 'thumb', width: String(th.w), height: String(th.h), 'aria-hidden': 'true' });
    const cx = c.getContext && c.getContext('2d');
    if (!cx) return null;
    cx.putImageData(new ImageData(th.data, th.w, th.h), 0, 0);
    return c;
  };
  const place = (b, col, row, w = 1, h = 1) => { b.style.gridColumn = `${col} / span ${w}`; b.style.gridRow = `${row} / span ${h}`; return b; };
  const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
  function pictureCanvas(picture, paint) {
    const pic = paint(picture.desc);
    const cv = el(doc, 'canvas', { className: 'picture', width: String(pic.width), height: String(pic.height), role: 'img', 'aria-label': picture.alt });
    const g = cv.getContext && cv.getContext('2d');
    if (g) { const img = g.createImageData(pic.width, pic.height); img.data.set(pic.data); g.putImageData(img, 0, 0); }
    return cv;
  }
  function buildWork(model, paintPicture) {
    const head = el(doc, 'div', { className: 'work-head' }, [el(doc, 'h2', { id: 'work-title', tabindex: '-1', text: model.title }), el(doc, 'p', { className: 'work-help', text: model.help })]);
    const out = workButton('x-close', '\u00d7', { type: model.id === 'craft' ? 'craftBack' : 'homeDone' }, { 'data-id': 'back', 'aria-label': t(curLang, 'close') });
    if (model.cue && model.cue.progress) { // the craft clarity cue: step count and what comes next, then the gentle note after a wrong tap
      const cueBox = el(doc, 'div', { className: 'work-cue', role: 'group', 'aria-label': model.cue.label });
      cueBox.appendChild(el(doc, 'p', { className: 'work-step', text: model.cue.progress }));
      cueBox.appendChild(el(doc, 'p', { className: 'work-next', text: model.cue.next }));
      if (model.cue.note) cueBox.appendChild(el(doc, 'p', { className: 'work-note', text: model.cue.note }));
      head.appendChild(cueBox);
    }
    for (const line of model.status ? model.status.split('\n') : []) head.appendChild(el(doc, 'p', { className: 'work-status', text: line }));
    const stage = el(doc, 'div', { className: 'work-stage' + (model.id === 'craft' && model.grid ? ' stitching' : '') });
    const sidebar = el(doc, 'div', { className: 'work-side' });
    const label = (text) => el(doc, 'p', { className: 'work-label', text });
    const actions = el(doc, 'div', { className: 'work-actions' });
    if (model.id === 'craft') {
      if (model.picture && paintPicture) stage.appendChild(pictureCanvas(model.picture, paintPicture));
      else if (model.grid) {
        const g = el(doc, 'div', { className: 'work-grid stitch', role: 'group', 'aria-label': model.gridLabel, style: `grid-template-columns:repeat(${model.grid.w},var(--cell))` });
        for (const c of model.grid.cells) {
          const b = workButton('cell' + (c.stitched ? ' stitched' : c.target ? ' target' : '') + (c.hint ? ' hint' + (model.cue && model.cue.pulse ? ' pulse' : '') : ''), c.stitched ? '\u2715' : c.target ? '\u2022' : '', { type: 'stitch', x: c.x, y: c.y }, { 'aria-label': c.label, 'data-id': `s${c.x}-${c.y}` });
          b.style.color = rgb(c.stitched ? c.rgb : c.rgb.map((q) => Math.min(255, q + 90)));
          place(b, c.x + 1, c.y + 1);
          g.appendChild(b);
        }
        stage.appendChild(g);
      } else {
        const pv = model.preview;
        const cv = el(doc, 'canvas', { className: 'work-preview', width: String(pv.w), height: String(pv.h), role: 'img', 'aria-label': model.previewLabel });
        const cx = cv.getContext ? cv.getContext('2d') : null;
        if (cx) {
          cx.fillStyle = rgb(pv.paper); cx.fillRect(0, 0, pv.w, pv.h);
          for (const l of pv.layers) { cx.fillStyle = rgb(l.rgb); for (const [x, y] of l.cells) cx.fillRect(x, y, 1, 1); }
        }
        stage.appendChild(cv);
        sidebar.appendChild(label(model.layersLabel));
        const pal = el(doc, 'div', { className: 'work-palette swatches', role: 'group', 'aria-label': model.layersLabel });
        for (const l of model.layers) {
          const b = workButton('swatch ' + l.state + (l.state === 'next' && model.cue && model.cue.pulse ? ' pulse' : ''), '', { type: 'swatch', index: l.index }, { 'data-id': 'l' + l.index, 'aria-label': l.label + (l.mark ? ', ' + l.mark : ''), ...(model.done ? { 'aria-disabled': 'true' } : {}) });
          b.appendChild(el(doc, 'span', { className: 'chip', style: `background:${rgb(l.rgb)}`, 'aria-hidden': 'true' }));
          b.appendChild(el(doc, 'span', { className: 'name', text: l.label + (l.state === 'done' ? ' \u2713' : l.state === 'next' ? ' \u25C0' : '') }));
          pal.appendChild(b);
        }
        sidebar.appendChild(pal);
      }
      if (model.options && model.options.length) { // the choices the owned workshops and pattern books allow (phase 6): real buttons, the state in words
        sidebar.appendChild(label(model.optionsLabel));
        const og = el(doc, 'div', { className: 'work-palette parts', role: 'group', 'aria-label': model.optionsLabel });
        for (const o of model.options) og.appendChild(workButton('part', o.text, o.action, { 'data-id': 'o-' + o.opt }));
        sidebar.appendChild(og);
      }
      if (model.done) actions.appendChild(workButton('primary', model.keep, { type: 'craftKeep' }, { 'data-id': 'keep' }));
    } else {
      const n = model.grid.n;
      const g = el(doc, 'div', { className: 'work-grid floor', role: 'group', 'aria-label': model.gridLabel, style: `grid-template-columns:repeat(${n},var(--cell))` });
      for (const c of model.grid.cells) {
        const b = workButton('cell', '', { type: 'homeCell', gx: c.gx, gy: c.gy }, { 'aria-label': c.label, 'data-id': `c${c.gx}-${c.gy}` });
        place(b, c.gx + 1, c.gy + 1);
        g.appendChild(b);
      }
      for (const it of model.items) {
        const b = workButton('item' + (it.sel ? ' sel' : '') + (it.holds ? ' holds' : ''), it.thumb && thumbEl(it.thumb) ? '' : it.w >= 2 ? it.label : it.short, { type: 'homeCell', gx: it.gx, gy: it.gy }, { 'aria-label': it.label + (it.sel ? ', selected' : ''), 'aria-pressed': it.sel ? 'true' : 'false', 'data-id': 'i' + it.id });
        b.style.background = `hsl(${Math.round((it.hue * 360) / 255)}deg 45% 68%)`;
        const th = it.thumb && thumbEl(it.thumb); // the part drawn tiny (the same drawing as the desktop floor), so a phone sees a chest, a loom or a boat and not two letters
        if (th) b.appendChild(th);
        place(b, it.gx + 1, it.gy + 1, it.w, it.h);
        g.appendChild(b);
      }
      stage.appendChild(g);
      sidebar.appendChild(label(model.partsLabel));
      const pal = el(doc, 'div', { className: 'work-palette parts', role: 'group', 'aria-label': model.partsLabel });
      for (const p of model.parts) {
        const b = workButton('part' + (p.armed ? ' armed' : '') + (p.holds ? ' holds' : ''), p.label, { type: 'homePart', part: p.id }, { 'aria-pressed': p.armed ? 'true' : 'false', 'aria-description': p.why, 'data-id': 'p-' + p.id, ...(p.disabled ? { 'aria-disabled': 'true' } : {}) });
        const th = p.thumb && thumbEl(p.thumb);
        if (th) { // a tiny picture beside the name; furniture that holds things says so in words under the name
          b.textContent = '';
          b.classList.add('has-thumb');
          b.appendChild(th);
          b.appendChild(el(doc, 'span', { className: 'part-name' }, [el(doc, 'span', { text: p.label }), ...(p.holds ? [el(doc, 'span', { className: 'part-holds', text: p.holdsText })] : [])]));
        }
        pal.appendChild(b);
      }
      sidebar.appendChild(pal);
      if (model.wall) { // what hangs on the wall (never fades): words with a swatch
        const wl = el(doc, 'ul', { className: 'work-wall', 'aria-label': model.wall.label });
        for (const w of model.wall.items) wl.appendChild(el(doc, 'li', {}, [el(doc, 'span', { className: 'swatch', 'aria-hidden': 'true', style: `background:rgb(${w.rgb[0]},${w.rgb[1]},${w.rgb[2]})` }), el(doc, 'span', { text: w.label })]));
        sidebar.appendChild(label(model.wall.label));
        if (!model.wall.items.length) sidebar.appendChild(el(doc, 'p', { className: 'work-wall-none', text: model.wall.none })); else sidebar.appendChild(wl);
      }
      if (model.general) sidebar.appendChild(el(doc, 'p', { className: 'work-general', text: model.general })); // where the chest, pantry, cellar, cupboard and wall are opened, and that parts are decoration
      for (const [id, text, off] of [['homeOpen', model.open, model.openDisabled], ['homeRotate', model.rotate, model.rotateDisabled], ['homeRemove', model.remove, model.removeDisabled], ['homeUndo', model.undo, model.undoDisabled]]) actions.appendChild(workButton('', text, { type: id }, { 'data-id': id, ...(off ? { 'aria-disabled': 'true' } : {}), ...(id === 'homeRemove' && model.removeWhy ? { title: model.removeWhy } : {}) }));
    }
    sidebar.appendChild(actions);
    return [out, head, stage, sidebar];
  }

  side.appendChild(pipBar); // the floating window's strip comes first
  side.appendChild(menuToggle); // first, so it is always on screen in the landscape column
  side.appendChild(hintBtn);
  side.appendChild(hudBox);
  side.appendChild(quickBox);
  side.appendChild(helpBox);
  side.appendChild(workbar);
  side.appendChild(nav);
  const start = createStartChooser(doc, { lab, make: el, onPick: onVillage });
  (doc.body ?? stage).appendChild(start.box);
  const shell = byId('shell');
  phone = createPhoneLayout(doc, { lab, make: el, stage, side, nav, menuButtons, menuToggle, menuClose, windowButton, hudBox, quickBox, helpBox, hintBtn, standBtn, onMode, onHere, setMenuOpen });
  let hudOpen = false; // phones: is the status line unfolded (view state only)
  const daytime = el(doc, 'p', { id: 'daytime', className: 'sr-only' });
  stage.appendChild(daytime);
  stage.appendChild(toastBox);
  stage.appendChild(hudTab);
  stage.appendChild(mapTab);
  stage.appendChild(zoomTab);
  stage.appendChild(arriveBox);
  doc.body.appendChild(floatNote);
  doc.body.appendChild(workBox);
  doc.body.appendChild(letter);
  doc.body.appendChild(standBtn);
  if (stage.parentNode && side.parentNode === stage.parentNode) stage.parentNode.insertBefore(strip, side); else doc.body.appendChild(strip);
  doc.body.appendChild(panel);
  doc.body.appendChild(storage);
  doc.body.appendChild(settings);
  doc.body.appendChild(credits);
  if (newGame) { doc.body.appendChild(newGame.dialog); mounted.push(newGame.dialog); }

  const badBox = el(doc, 'textarea', { id: 'save-problem-text', readonly: '', rows: '5', spellcheck: 'false', 'aria-labelledby': 'save-problem-title' });
  const badStatus = el(doc, 'p', { id: 'save-problem-status', role: 'status' });
  const badCopy = lab(el(doc, 'button', { type: 'button', id: 'save-problem-copy' }), 'save.bad.copy');
  const badHide = lab(el(doc, 'button', { type: 'button', id: 'save-problem-hide' }), 'save.bad.hide');
  const badShow = lab(el(doc, 'button', { type: 'button', id: 'save-problem-show' }), 'save.bad.show');
  const badCard = el(doc, 'section', { id: 'save-problem', role: 'alertdialog', 'aria-labelledby': 'save-problem-title', 'aria-describedby': 'save-problem-body' }, [
    lab(el(doc, 'h2', { id: 'save-problem-title' }), 'save.bad.title'), lab(el(doc, 'p', { id: 'save-problem-body' }), 'save.bad.body'),
    badBox, el(doc, 'div', { className: 'btns' }, [badCopy, badHide]), badStatus,
  ]);
  let badLang = 'en';
  const badOpen = (open) => { badCard.hidden = !open; badShow.hidden = open; };
  badHide.addEventListener('click', () => { badOpen(false); badShow.focus({ preventScroll: true }); });
  badShow.addEventListener('click', () => { badOpen(true); badCopy.focus({ preventScroll: true }); });
  badCopy.addEventListener('click', async () => {
    const ok = await copyExportText(badBox, badBox.value);
    badStatus.textContent = t(badLang, ok ? 'save.bad.copied' : 'save.bad.copyfail');
    if (!ok) selectExportText(badBox);
  });

  return {
    render(lang, s) {
      badLang = lang;
      setAttr('lang', lang);
      for (const r of roots()) r.style.setProperty('--fs', s.textSize === 'large' ? '22px' : '16px');
      setAttr('data-hc', s.highContrast ? 'on' : null);
      setAttr('data-buttons', s.hideButtons ? 'off' : null); // shown unless the player hides them; keyboard and screen reader focus still brings them up (CSS)
      for (const [e, key] of named) e.setAttribute('aria-label', t(lang, key));
      for (const [e, key] of labels) {
        if (key === null) e.setAttribute('aria-label', t(lang, 'nav.label'));
        else e.textContent = t(lang, key);
      }
      preview.setAttribute('data-hc', s.highContrast ? 'on' : 'off');
      langSel.value = s.lang;
      sizeSel.value = s.textSize;
      for (const k of CHECKS) checks[k].checked = s[k];
      hudSel.value = s.hud ?? (s.hudCompact ? 'compact' : 'full');
      vol.value = String(s.volume);
      zoomChosen = s.zoom ?? 100;
      paintZoom();
      for (const b of menuButtons) b.setAttribute('aria-pressed', 'false');
      curLang = lang;
      saveCode?.setLang(lang);
      newGame?.setLang(lang);
      paintBadge(lang);
      telCheck.checked = !!s.telemetry;
      onCheck.checked = !!s.onlineSave;
      paintOnline(lang);
      paintReport();
      paintTelemetry();
    },
    setReport(model) { reportModel = { ...reportModel, ...model }; paintReport(); },
    setTelemetry(model) { telModel = { ...telModel, notice: '', ...model }; paintTelemetry(); },
    async copyExport(which, text) {
      const box = which === 'tel' ? telJson : reportJson;
      const button = which === 'tel' ? telCopy : copyBtn;
      box.hidden = false;
      const ok = await copyExportText(box, text);
      if (ok) button.focus({ preventScroll: true });
      else { selectExportText(box); box.scrollIntoView?.({ block: 'nearest' }); }
      return ok;
    },
    focusReport() { reportText.focus({ preventScroll: false }); },
    setOnlineHandlers(handlers) { onHandlers = handlers; onBox.hidden = false; placeChip(); doc.body.appendChild(chooseCard); },
    setOnline(model) { onModel = { ...onModel, ...model }; paintOnline(curLang); },
    askGames(here, there, erased = false) { chooseModel = { here, there, erased }; paintOnline(curLang); chooseCard.hidden = false; chooseHere.focus({ preventScroll: true }); },
    setSaveProblem(raw) {
      badBox.value = raw;
      doc.body.appendChild(badCard);
      doc.body.appendChild(badShow);
      badOpen(true);
    },
    setUnread(n) {
      if (n === unread) return;
      unread = n;
      paintBadge(curLang);
    },
    show(mode) {
      if (mode !== 'settings') { saveCode?.clear(); newGame?.close(); }
      settings.hidden = mode !== 'settings';
      credits.hidden = mode !== 'credits';
      const isPanel = DOM_PANELS.includes(mode);
      if (panel.hidden === isPanel) { lastPanel = ''; lastFocusTok = ''; } // reopened: rebuild and refocus
      panel.hidden = !isPanel;
      panel.dataset.mode = isPanel ? mode : '';
      if (isPanel && panelBody.firstChild) while (panelBody.firstChild) panelBody.removeChild(panelBody.firstChild);
      standBtn.hidden = mode !== 'sit';
      const isStore = STORE_MODES_DOM.includes(mode);
      if (storage.hidden === isStore) { storeOpening = isStore; memo.store = ''; } // reopened: rebuild and put the focus on the title
      storage.hidden = !isStore;
      if (mode === 'settings') langSel.focus({ preventScroll: true });
      else if (mode === 'credits') creditsTitle.focus({ preventScroll: true });
      for (const d of [settings, credits, panel, storage]) d.scrollTop = 0;
    },
    renderPanel(model, paintPicture = null) {
      const key = JSON.stringify(model);
      if (!model || key === lastPanel) return;
      lastPanel = key;
      const buttons = () => [...panel.querySelectorAll('#panel-body button')];
      const focused = buttons().indexOf(host.activeElement);
      const focusKey = host.activeElement && (/** @type {any} */ (host.activeElement)).dataset && panel.contains(host.activeElement) ? /** @type {any} */ (host.activeElement).dataset.fk ?? '' : ''; // a Tree screen control that keeps focus through a rebuild
      const firstOpen = panelBody.childNodes.length === 0;
      panelTitle.textContent = model.title;
      while (panelBody.firstChild) panelBody.removeChild(panelBody.firstChild);
      if (model.picture && paintPicture) panelBody.appendChild(pictureCanvas(model.picture, paintPicture)); // a sketch or a painting (FR-51)
      for (const p of model.paras) panelBody.appendChild(el(doc, 'p', { text: p }));
      if (model.toggle) { // the Tree screen: List and Map, two real buttons (aria-pressed)
        const grp = el(doc, 'div', { className: 'tree-view', role: 'group', 'aria-label': model.toggle.label });
        for (const it of model.toggle.items) {
          const tb = el(doc, 'button', { type: 'button', 'aria-pressed': it.pressed ? 'true' : 'false', 'data-fk': 'view:' + it.view, text: it.label });
          tb.addEventListener('click', () => { if (!it.pressed) onPanel(it.action); });
          grp.appendChild(tb);
        }
        panelBody.appendChild(grp);
      }
      const mkAct = (b) => {
        const bt = el(doc, 'button', { type: 'button', text: b.label });
        const act = el(doc, 'div', { className: 'act' }, [bt]);
        if (b.disabled) bt.setAttribute('aria-disabled', 'true');
        if (b.disabled && b.reason) { // why it is off, shown next to the button and read with it
          const id = 'why-' + whySeq++;
          act.appendChild(el(doc, 'span', { className: 'why', id, text: b.reason }));
          bt.setAttribute('aria-describedby', id);
        }
        bt.addEventListener('click', () => { if (!b.disabled) onPanel(b.action); });
        return act;
      };
      const paintRows = (ul, rows) => {
      for (const r of rows) {
        const li = el(doc, 'li', r.note === 'heading' ? { className: 'heading' } : r.lines ? { className: r.text ? 'card' : 'check' } : {});
        if (r.swatch) li.appendChild(el(doc, 'span', { className: 'swatch', 'aria-hidden': 'true', style: `background:rgb(${r.swatch[0]},${r.swatch[1]},${r.swatch[2]})` })); // a palette swatch; the palette is also in the words beside it
        if (r.text) li.appendChild(el(doc, r.note === 'heading' ? 'h3' : 'strong', r.lines ? { className: 'card-name', text: r.text } : { text: r.text }));
        if (r.note && r.note !== 'heading') li.appendChild(el(doc, 'span', { className: 'note', text: ' ' + r.note }));
        for (const l of r.lines ?? []) li.appendChild(el(doc, 'p', { className: 'line ' + (l.cls ?? ''), text: l.text }));
        const bs = el(doc, 'div', { className: 'btns' });
        for (const b of r.buttons) bs.appendChild(mkAct(b));
        if (r.buttons.length) li.appendChild(bs);
        ul.appendChild(li);
      }
      };
      const ul = el(doc, 'ul', { className: 'rows' });
      paintRows(ul, model.rows);
      for (const sec of model.sections ?? []) {
        const hid = 'panel-sec-' + sec.id;
        panelBody.appendChild(el(doc, 'h3', { id: hid, className: 'sec-head', text: sec.heading }));
        const sul = el(doc, 'ul', { className: 'rows', 'aria-labelledby': hid });
        paintRows(sul, sec.rows);
        panelBody.appendChild(sul);
      }
      if (model.rows.length || !model.sections) panelBody.appendChild(ul);
      if (model.map) paintTreeMap(model.map, mkAct);
      if (model.overview) paintOverview(model.overview, mkAct);
      const bs = buttons();
      const want = model.focus && model.focus !== lastFocusTok ? model.focus.split('#')[0] : focusKey; // a new focus request wins, else whatever held focus keeps it
      if (model.focus) lastFocusTok = model.focus;
      const target = want ? [...panel.querySelectorAll('[data-fk]')].find((x) => x.dataset.fk === want) : null;
      if (target) target.focus({ preventScroll: false });
      else if (focused >= 0 && bs.length) bs[Math.min(focused, bs.length - 1)].focus({ preventScroll: true });
      else if (firstOpen && bs.length && !model.sections) bs[0].focus({ preventScroll: true }); // a long list (the Tree) opens on its title, so the reader hears the heading first
      else if (firstOpen) panelTitle.focus({ preventScroll: true });
      if (firstOpen) panel.scrollTop = 0;
    },
    setStorage(model) {
      if (!model) return;
      const key = JSON.stringify(model);
      if (key === memo.store) return;
      memo.store = key;
      paintStorage(model);
    },
    setWindowOpen(open, lang) {
      if (windowButton) { labels.find((p) => p[0] === windowButton)[1] = open ? 'nav.window.close' : 'nav.window'; windowButton.textContent = t(lang, open ? 'nav.window.close' : 'nav.window'); }
      floatNote.hidden = !open;
      doc.documentElement.setAttribute('data-floating', open ? 'on' : 'off');
      if (open) floatBack.focus({ preventScroll: true });
    },
    setHost(hostDoc) {
      if (host !== doc) { for (const a of ['data-pip', 'data-menu', 'data-workbar', 'data-hc', 'data-layout', 'data-buttons']) host.documentElement.removeAttribute(a); }
      host = hostDoc ?? doc;
      if (host !== doc) {
        host.documentElement.setAttribute('data-pip', 'on');
        if (doc.documentElement.hasAttribute('data-workbar')) host.documentElement.setAttribute('data-workbar', 'on');
      }
      memo.hud = memo.tab = '';
    },
    movables: () => [byId('shell'), workBox, letter, standBtn, strip, panel, storage, settings, credits, ...mounted].filter(Boolean),
    mount({ section, dialog, overlay, box }) {
      settings.appendChild(section);
      doc.body.appendChild(dialog);
      mounted.push(dialog);
      stage.appendChild(overlay);
      stage.appendChild(box);
    },
    get host() { return host; },
    setDaytime(text) { if (daytime.textContent !== text) daytime.textContent = text; },
    setHud(lines, label = '', ctl = /** @type {{ state: string, text: string, line?: string, time?: string } | null} */ (null)) {
      const key = lines ? label + '|' + lines.join('\n') + '|' + (ctl ? ctl.state + ctl.text + (ctl.line ?? '') + (ctl.time ?? '') : '') + (phone?.on ? '|phone' + hudOpen : '') : '';
      if (key === memo.hud) return;
      memo.hud = key;
      hudBox.hidden = !lines;
      while (hudBox.firstChild) hudBox.removeChild(hudBox.firstChild);
      if (!lines) return;
      hudBox.setAttribute('aria-label', label);
      hudBox.setAttribute('data-state', ctl ? ctl.state : 'full');
      if (phone?.on && ctl) { // one thin line (coins, day, time) over the village; a tap unfolds the rest of the status
        const off = ctl.state === 'hidden';
        hudBox.setAttribute('data-state', off ? 'hidden' : hudOpen ? 'full' : 'compact');
        const b = el(doc, 'button', { type: 'button', id: 'hud-line', 'aria-expanded': hudOpen && !off ? 'true' : 'false', ...(!off && ctl.time ? { 'data-time': ctl.time } : {}), text: off ? label : (ctl.line ?? lines[0]).trim().replace(/\s{2,}/g, ' \u00b7 ') });
        b.addEventListener('pointerdown', (e) => e.stopPropagation());
        b.addEventListener('click', () => { if (off) { hudOpen = true; onHud(); } else hudOpen = !hudOpen; memo.hud = ''; });
        const held = host.activeElement && host.activeElement.id === 'hud-line';
        hudBox.appendChild(b);
        if (held) b.focus({ preventScroll: true });
        if (hudOpen && !off) for (const l of lines) hudBox.appendChild(el(doc, 'p', { text: l }));
        return;
      }
      if (ctl) { hudToggle.textContent = ctl.text; hudToggle.setAttribute('aria-expanded', ctl.state === 'hidden' ? 'false' : 'true'); hudBox.appendChild(hudToggle); }
      const shown = ctl && ctl.state === 'compact' ? [ctl.line ?? lines[0]] : ctl && ctl.state === 'hidden' ? [] : lines;
      shown.forEach((l, i) => hudBox.appendChild(el(doc, 'p', ctl?.time && i === (shown.length > 1 ? 1 : 0) ? { text: l, 'data-time': ctl.time } : { text: l })));
    },
    setArrival(model) {
      if (!model) { if (!arriveBox.hidden) { arriveBox.hidden = true; arriveKey = ''; arrivePos = ''; while (arriveBox.firstChild) arriveBox.removeChild(arriveBox.firstChild); } return; }
      const more = model.more ?? [];
      const k = model.key + '|' + model.label + '|' + model.buttons.map((b) => b.text + (b.disabled ? '!' : '')).join('/') + '|' + more.map((b) => b.text + (b.disabled ? '!' : '')).join('/') + '|' + (model.moreText ?? '') + '|' + (model.line ? model.line.text : '') + '|' + model.buttons.map((b) => (b.primary ? '*' : '-')).join('') + '|' + (model.text ?? '');
      if (k !== arriveKey) {
        arriveKey = k;
        while (arriveBox.firstChild) arriveBox.removeChild(arriveBox.firstChild);
        arriveBox.setAttribute('aria-label', model.label);
        arriveBox.appendChild(el(doc, 'p', { className: 'arrive-name', text: model.name }));
        if (model.text) arriveBox.appendChild(el(doc, 'p', { className: 'arrive-text', text: model.text })); // a landmark's description
        const verb = (b, rowEl, whyEl) => {
          const btn = el(doc, 'button', { type: 'button', 'data-id': b.id, 'aria-label': b.label, text: b.text, className: b.id === 'open' || b.primary ? 'primary' : '' });
          if (b.disabled) {
            btn.setAttribute('aria-disabled', 'true');
            const id = 'why-' + whySeq++;
            whyEl.appendChild(el(doc, 'p', { className: 'arrive-why', id, text: b.reason }));
            btn.setAttribute('aria-describedby', id);
          } else btn.addEventListener('click', () => onArrive(b.event));
          rowEl.appendChild(btn);
        };
        const row = el(doc, 'div', { className: 'arrive-btns' });
        const whys = el(doc, 'div', { className: 'arrive-whys' });
        for (const b of model.buttons) verb(b, row, whys);
        if (more.length) { // a fourth verb and any more wait under "More": one button that opens a second row
          const extra = el(doc, 'div', { className: 'arrive-btns arrive-more', hidden: '' });
          for (const b of more) verb(b, extra, whys);
          const toggle = el(doc, 'button', { type: 'button', 'data-id': 'more', 'aria-expanded': 'false', 'aria-label': model.moreLabel ?? model.moreText ?? '', text: model.moreText ?? '' });
          toggle.addEventListener('click', () => { extra.hidden = !extra.hidden; toggle.setAttribute('aria-expanded', extra.hidden ? 'false' : 'true'); arrivePos = ''; });
          row.appendChild(toggle);
          arriveBox.appendChild(row);
          arriveBox.appendChild(extra);
        } else arriveBox.appendChild(row);
        if (model.line) { // the broad hoe's row control: one button under the verbs that changes where the row goes
          const lb = el(doc, 'button', { type: 'button', 'data-id': 'line', 'aria-label': model.line.label, text: model.line.text, className: 'arrive-line' });
          lb.addEventListener('click', () => onArrive(model.line.event));
          arriveBox.appendChild(el(doc, 'div', { className: 'arrive-btns' }, [lb]));
        }
        arriveBox.appendChild(whys);
      }
      const pk = k + '|' + model.left + '|' + model.top + '|' + model.below + '|' + model.bound;
      if (pk === arrivePos && !arriveBox.hidden) return; // nothing moved: no layout work this frame
      arrivePos = pk;
      arriveBox.hidden = false;
      const w = arriveBox.offsetWidth || 0, h = arriveBox.offsetHeight || 0;
      const left = Math.max(w / 2 + 2, Math.min((model.bound || 0) - w / 2 - 2, model.left));
      arriveBox.style.left = Math.round(left) + 'px';
      const roof = model.roof ?? 2, floor = (model.floor || 1e6) - 2; // on a phone the status line is up there
      const under = model.top - h < roof;
      arriveBox.style.top = Math.round(under ? Math.max(roof, Math.min(floor - h, model.below)) : Math.min(floor, model.top)) + 'px';
      arriveBox.setAttribute('data-place', under ? 'below' : 'above');
    },
    setHudTab(model) {
      const key = model ? `${model.text}|${model.state}|${model.left}|${model.top}` : '';
      if (key === memo.tab) return;
      memo.tab = key;
      hudTab.hidden = !model;
      if (!model) return;
      hudTab.textContent = model.text;
      hudTab.setAttribute('data-state', model.state);
      hudTab.setAttribute('aria-expanded', model.state === 'hidden' ? 'false' : 'true');
      hudTab.style.left = model.left + 'px';
      hudTab.style.top = model.top + 'px';
    },
    setZoomTab(model) {
      const key = model ? model.text + '|' + model.label : '';
      if (key === memo.zoom) return;
      memo.zoom = key;
      zoomTab.hidden = !model;
      if (!model) return;
      zoomTab.textContent = model.text;
      zoomTab.setAttribute('aria-label', model.label);
    },
    setPipSpeed(speed) { for (const b of pipSpeeds) b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-speed')) === speed)); },
    setQuick(model) {
      const key = JSON.stringify(model) + (phone?.on ? '|phone' : '');
      if (key === memo.quick) return;
      memo.quick = key;
      quickBox.hidden = !model;
      const inQuick = (e) => (quickBox.contains && quickBox.contains(e)) || (phone?.on && phone.quickSet.contains(e));
      const held = host.activeElement && inQuick(host.activeElement) ? host.activeElement.getAttribute('data-quick') : null;
      while (quickBox.firstChild) quickBox.removeChild(quickBox.firstChild);
      if (!model) return;
      const add = (text, ev, id, box = quickBox) => { const b = el(doc, 'button', { type: 'button', text, 'data-quick': id }); b.addEventListener('click', () => onQuick(ev)); box.appendChild(b); return b; };
      const setBox = phone?.on ? phone.quickSet : quickBox; // on a phone speed and zoom sit under Settings in the Menu
      while (phone && phone.quickSet.firstChild) phone.quickSet.removeChild(phone.quickSet.firstChild);
      model.tend.forEach((name, i) => add(name, { type: 'tendIndex', index: i }, 'tend' + i));
      add(model.job, { type: 'jobNext' }, 'job');
      add(model.sell, { type: 'sellAll' }, 'sell');
      add(model.speed.label, { type: 'setSpeed', permille: model.speed.next }, 'speed', setBox);
      add(model.zoom.text, { type: 'zoom', step: 0 }, 'zoom', setBox).setAttribute('aria-label', model.zoom.label);
      if (held) [...quickBox.children, ...(phone?.on ? phone.quickSet.children : [])].find((b) => b.getAttribute('data-quick') === held)?.focus({ preventScroll: true });
    },
    setToasts(texts) {
      const key = texts.join('\n');
      if (key === memo.toasts) return;
      memo.toasts = key;
      while (toastList.firstChild) toastList.removeChild(toastList.firstChild);
      for (const x of texts) toastList.appendChild(el(doc, 'p', { text: x }));
    },
    setHint(text) {
      if ((text ?? '') === memo.hint) return;
      memo.hint = text ?? '';
      hintBtn.hidden = !text;
      hintBtn.textContent = text ?? '';
    },
    setWork(model, key = '', paintPicture = null) {
      const k = model ? key || JSON.stringify(model) : '';
      if (k === workKey) return;
      const opening = workBox.hidden && !!model;
      workKey = k;
      workBox.hidden = !model;
      if (!model) { while (workBox.firstChild) workBox.removeChild(workBox.firstChild); return; }
      const focusId = host.activeElement && workBox.contains && workBox.contains(host.activeElement) ? host.activeElement.getAttribute('data-id') : null;
      const scrolls = [...workBox.querySelectorAll('.work-stage, .work-palette')].map((e) => [e.scrollLeft, e.scrollTop]);
      const top = workBox.scrollTop;
      while (workBox.firstChild) workBox.removeChild(workBox.firstChild);
      for (const part of buildWork(model, paintPicture)) workBox.appendChild(part);
      workBox.setAttribute('data-kind', model.id === 'craft' ? model.kind : 'home');
      if (opening) { workBox.scrollTop = 0; workBox.querySelector('#work-title').focus({ preventScroll: true }); return; }
      [...workBox.querySelectorAll('.work-stage, .work-palette')].forEach((e, i) => { if (scrolls[i]) { e.scrollLeft = scrolls[i][0]; e.scrollTop = scrolls[i][1]; } });
      workBox.scrollTop = top;
      const again = focusId ? [...workBox.querySelectorAll('[data-id]')].find((e) => e.getAttribute('data-id') === focusId) : null;
      if (again) again.focus({ preventScroll: true });
      else if (focusId) workBox.querySelector('#work-title').focus({ preventScroll: true });
    },
    setWorkbar(model) {
      const k = model ? JSON.stringify(model) : '';
      if (k === workbarKey) return;
      workbarKey = k;
      workbar.hidden = !model;
      setAttr('data-workbar', model ? 'on' : null);
      const focusId = host.activeElement && workbar.contains && workbar.contains(host.activeElement) ? host.activeElement.getAttribute('data-id') : null;
      while (workbar.firstChild) workbar.removeChild(workbar.firstChild);
      if (!model) return;
      workbar.setAttribute('aria-label', model.label);
      if (model.status) workbar.appendChild(el(doc, 'p', { className: 'bar-status', role: 'status', text: model.status }));
      const row = el(doc, 'div', { className: 'bar-btns' });
      for (const b of model.buttons) {
        const bt = el(doc, 'button', { type: 'button', text: b.text, 'data-id': b.id, ...(b.primary ? { className: 'primary' } : {}) });
        if (b.disabled) { bt.setAttribute('aria-disabled', 'true'); if (b.reason) bt.setAttribute('title', b.reason); }
        bt.addEventListener('click', (ev) => {
          if (!b.disabled) onWork(b.action);
          const cv = host.querySelector('canvas');
          if (ev.detail > 0 && cv && cv.focus) cv.focus({ preventScroll: true }); // after a mouse click, keys (Enter to stitch, R to rotate) go to the game, not back to this button; a keyboard user keeps their place
        });
        row.appendChild(bt);
      }
      workbar.appendChild(row);
      if (focusId) { const again = [...workbar.querySelectorAll('[data-id]')].find((e) => e.getAttribute('data-id') === focusId); if (again) again.focus({ preventScroll: true }); }
    },
    setModeHelp(model) {
      const key = JSON.stringify(model);
      if (key === memo.help) return;
      memo.help = key;
      helpBox.hidden = !model;
      while (helpBox.firstChild) helpBox.removeChild(helpBox.firstChild);
      if (!model) return;
      if (model.title) helpBox.appendChild(el(doc, 'h2', { text: model.title }));
      for (const l of model.lines) helpBox.appendChild(el(doc, 'p', { text: l }));
      if (model.back) helpBox.appendChild(helpBack);
    },
    setLetter(model) {
      const key = JSON.stringify(model);
      if (key === memo.letter) return;
      memo.letter = key;
      const was = letter.hidden;
      letter.hidden = !model;
      while (letterText.firstChild) letterText.removeChild(letterText.firstChild);
      if (!model) return;
      letter.setAttribute('aria-label', model.label);
      for (const p of model.paras) letterText.appendChild(el(doc, 'p', { text: p }));
      letterBtn.textContent = model.button;
      if (was) letterBtn.focus({ preventScroll: true });
    },
    closeMenu: () => setMenuOpen(false),
    setPhone(on) {
      if (!phone || phone.on === on) return;
      phone.set(on);
      if (on) setAttr('data-phone', 'on'); else setAttr('data-phone', null);
      memo.hud = memo.quick = '';
      paintOnline(curLang); placeChip(); paintBadge(curLang);
      paintZoom();
    },
    setHere(model) { phone?.here(model); },
    setStart(model) { if (shell) shell.inert = !!model; start.set(model); },
    setStatusOpen(open) { hudOpen = !!open; memo.hud = ''; },
    hasWindowButton: !!windowButton,
    itemCount: itemParts.length,
  };
}

// render/rolecard.js
const cardItem = (lang, id) => t(lang, 'item.' + id);
const routineDoing = (state, lang, id) => t(lang, 'role.doing.' + (modeOf(state, id) === 'static' ? 'static' : routineAt(id, state.world.tick).doing));

function roleCard(state, lang, id) {
  const line = (text) => ({ text, cls: 'meta' });
  const lines = [line(t(lang, 'role.line', { role: t(lang, 'role.' + ROLES[id].role) }) + ' ' + t(lang, 'role.now', { doing: routineDoing(state, lang, id) }))];
  const v = folkOf(state, id);
  if (!v || modeOf(state, id) === 'static') return { lines, buttons: [] };
  const stock = stockOf(state, id), wants = wantsOf(state, id);
  lines.push(line(stock.length ? t(lang, 'role.offers', { list: stock.map((s) => t(lang, 'role.offer', { qty: s.qty, item: cardItem(lang, s.item), price: s.price })).join(', ') }) : t(lang, 'role.offers.none')));
  lines.push(line(t(lang, 'role.wants', { list: wants.map((i) => t(lang, 'role.want', { item: cardItem(lang, i), price: bidPrice(i) })).join(', '), coins: v.coins })));
  const button = (label, action, why) => /** @type {any} */ (why ? { label, action: { type: 'roleTrade', villager: id, ...action }, disabled: true, reason: t(lang, 'role.why.' + why) } : { label, action: { type: 'roleTrade', villager: id, ...action } });
  const buttons = stock.map((s) => button(t(lang, 'role.buy', { item: cardItem(lang, s.item), price: s.price }), { side: 'buy', item: s.item, qty: 1 }, state.economy.coins < s.price ? 'coins' : null));
  for (const w of wants.filter((i) => Object.hasOwn(ITEMS, i) && countOf(state, i) > 0)) {
    const have = v.bag[w] ?? 0;
    buttons.push(button(t(lang, 'role.sell', { item: cardItem(lang, w), price: bidPrice(w) }), { side: 'sell', item: w, qty: 1 }, have >= WANT_MAX ? 'full' : v.coins < bidPrice(w) ? 'theyPoor' : null));
    for (const s of stock) {
      const n = Math.ceil(askPrice(s.item) / bidPrice(w));
      if (countOf(state, w) >= n && have + n <= WANT_MAX) buttons.push(button(t(lang, 'role.swap', { n, item: cardItem(lang, w), get: cardItem(lang, s.item) }), { side: 'swap', item: w, get: s.item }, null));
    }
  }
  return { lines, buttons };
}

function roleTradeText(lang, action, result) {
  if (!result?.ok) return t(lang, 'role.fail');
  const side = (d) => [...Object.entries(d.items).map(([i, n]) => `${n} ${cardItem(lang, i)}`), ...(d.coins ? [t(lang, 'ai.ncoins', { n: d.coins })] : [])].join(', ');
  return t(lang, 'role.done', { give: side(result.want), get: side(result.give) });
}

// render/tree-hints.js
const hName = (lang, id) => t(lang, 'tree.n.' + id);
const hRegions = (lang, regions) => (regions.length >= REGION_LIST.length ? t(lang, 'hint.any.village') : regions.map((r) => t(lang, 'region.' + r)).join(', '));
const hNodeBy = (test) => TREE_NODES.find(test)?.id ?? '';

function requirementsOf(node) {
  return [
    ...node.needs.map((id) => ({ kind: 'need', id })),
    ...(node.any.length ? [{ kind: 'any', id: node.any.join(' ') }] : []),
    ...(node.milestone ? [{ kind: 'milestone', id: node.milestone.kind }] : []),
    ...Object.keys(node.materials).map((id) => ({ kind: 'material', id })),
    ...(node.coins ? [{ kind: 'coins', id: 'coins' }] : []),
  ];
}

function materialSources(lang, item, region = null) {
  if (PENDING_MATERIALS.includes(item)) return [];
  const out = [];
  if (item === 'fish' || FISH_IDS.includes(item)) out.push(t(lang, 'hint.src.fishing', { name: hName(lang, hNodeBy((n) => n.tool?.id === 'line')) }));
  if (item === 'wood') out.push(t(lang, 'hint.src.tree.wood'));
  if (item === 'fruit') out.push(t(lang, 'hint.src.tree.fruit'));
  const jobs = itemSources(item, region);
  if (jobs.length) out.push(t(lang, 'hint.src.jobs', { list: jobs.map((x) => t(lang, 'source.region', { region: t(lang, 'region.' + x.region), jobs: x.jobs.map((j) => t(lang, 'job.' + j)).join(', ') })).join('; ') }));
  for (const [crop, c] of Object.entries(CROPS)) if (c.item === item) out.push(t(lang, 'hint.src.crop', { crop: t(lang, 'crop.' + crop).toLowerCase(), where: hRegions(lang, c.regions) }));
  if (SHOP[item]) out.push(t(lang, 'hint.src.market', { n: SHOP[item].buy }));
  return out;
}

function travelHint(state, lang, region) {
  if (region === state.player.region) return [];
  const places = [...new Set([boothNameKey(state.player.region, 'travel')])].map((k) => t(lang, k)).join(', ');
  return [t(lang, 'hint.travel', { places, n: SHOP.ticket.buy }), ...(state.progress.travel.unlocked ? [] : [t(lang, 'hint.travel.locked')])];
}

function milestoneHint(state, lang, m) {
  switch (m.kind) {
    case 'counter': {
      const job = COUNTER_JOBS[m.key];
      if (job) {
        const regions = REGION_LIST.filter((r) => CONTENT[r].jobs.includes(job));
        const giver = t(lang, 'villager.' + TASKS[regions[0]][job].giver);
        return [t(lang, 'hint.ms.netsMended', { job: t(lang, 'job.' + job), where: hRegions(lang, regions), giver, n: JOBS_PER_DAY, m: CONTENT[regions[0]].jobs.length }), ...travelHint(state, lang, regions[0])];
      }
      if (m.key === 'treesFruiting') return [t(lang, 'hint.ms.treesFruiting', { name: hName(lang, hNodeBy((n) => n.effect === 'grove.saplings')), n: SHOP.sapling.buy, days: ORCHARD.matureDays })];
      if (m.key === 'compost') return [t(lang, 'hint.ms.compost', { name: hName(lang, hNodeBy((n) => n.effect === 'land.compost')) })];
      return [t(lang, 'hint.ms.' + m.key)];
    }
    case 'friend': return [t(lang, 'hint.ms.friend', { days: Math.ceil(ARC_POINTS[m.min] / TALK_POINTS) })];
    case 'crafted': return [t(lang, 'hint.ms.crafted', { list: TREE_NODES.filter((n) => n.effect.startsWith('craft.station.')).map((n) => t(lang, 'hint.ms.station', { name: hName(lang, n.id), where: hRegions(lang, n.regions) })).join(', ') })];
    case 'visited': return [t(lang, 'hint.ms.visited', { where: t(lang, 'region.' + m.region) }), ...travelHint(state, lang, m.region)];
    case 'species': {
      const sp = CONTENT[m.region].species.find((s) => s.id === m.id);
      const tend = Object.entries(CONTENT[m.region].tend).find(([, x]) => x.feature === sp.feature && x.grow > 0)?.[0] ?? '';
      return [
        t(lang, 'hint.ms.species', { where: t(lang, 'region.' + m.region), tend: t(lang, 'tend.' + tend), species: t(lang, 'species.' + m.id) }),
        ...(sp.after.length ? [t(lang, 'hint.ms.species.after', { list: sp.after.map((a) => t(lang, 'species.' + a)).join(', ') })] : []),
        ...travelHint(state, lang, m.region),
      ];
    }
    case 'festival': {
      const today = dayIndex(state) % DAYS_PER_YEAR + 1;
      return (m.id ? [m.id] : Object.keys(FESTIVALS)).map((id) => {
        const n = (FESTIVALS[id].dayOfYear - today + DAYS_PER_YEAR) % DAYS_PER_YEAR;
        return t(lang, 'hint.ms.festival', { festival: t(lang, 'festival.' + id), day: FESTIVALS[id].dayOfYear, len: DAYS_PER_YEAR, when: n ? t(lang, 'hint.ms.festival.in', { n }) : t(lang, 'hint.ms.festival.today') });
      });
    }
    default: return [];
  }
}

function requirementHint(state, lang, node, req) {
  if (req.kind === 'need') {
    const need = NODE_BY_ID[req.id];
    const kind = SHOP_KINDS.find((k) => BOOTH_BRANCHES[k].includes(need.branch));
    return t(lang, 'hint.node', { name: hName(lang, need.id), booth: t(lang, boothNameKey(availableIn(need, state.player.region) ? state.player.region : need.regions[0], kind)), where: hRegions(lang, need.regions) });
  }
  if (req.kind === 'any') return t(lang, 'hint.node.any', { list: node.any.map((id) => t(lang, 'hint.quoted', { name: hName(lang, id) })).join(', ') });
  if (req.kind === 'milestone') return milestoneHint(state, lang, node.milestone).join(' ');
  if (req.kind === 'material') {
    const item = t(lang, 'tree.mat.' + req.id), list = materialSources(lang, req.id, state.player.region);
    const cap = item.charAt(0).toUpperCase() + item.slice(1);
    return list.length ? t(lang, 'hint.mat', { item: cap, list: list.join(t(lang, 'hint.or')) }) : t(lang, 'hint.mat.none', { item: cap });
  }
  return t(lang, 'hint.coins');
}

function hintLines(state, lang, node) {
  const c = nodeCheck(state, node.id);
  if (!c || c.owned || c.buy === 'soon' || !c.here) return [];
  const unmet = (r) => (r.kind === 'need' ? c.missingNeeds.includes(r.id) : r.kind === 'any' ? c.missingAny.length > 0 : r.kind === 'milestone' ? !c.milestone.met : r.kind === 'material' ? (c.materialsShort[r.id] ?? 0) > 0 : c.coinsShort > 0);
  return requirementsOf(node).filter(unmet).map((r) => ({ text: t(lang, 'hint.line', { text: requirementHint(state, lang, node, r) }), cls: 'meta hint' }));
}

// render/tree.js
const name = (lang, id) => t(lang, 'tree.n.' + id);
const matText = (lang, item, n) => t(lang, 'tree.mat.n', { n, mat: t(lang, 'tree.mat.' + item) });
const LAND_TOOLS = ['hoe', 'can', 'scythe', 'pruner', 'axe'];

function costText(lang, node) {
  if (node.coins === 0 && !Object.keys(node.materials).length) return t(lang, 'tree.cost.free');
  return [...(node.coins ? [t(lang, 'tree.cost.coins', { n: node.coins })] : []), ...Object.entries(node.materials).map(([item, n]) => matText(lang, item, n))].join(', ');
}
function milestoneText(lang, ms) {
  const d = ms.def;
  switch (d.kind) {
    case 'counter': return t(lang, 'tree.ms.' + d.key, { have: ms.have, need: ms.need });
    case 'friend': return t(lang, 'tree.ms.friend', { need: ms.need });
    case 'crafted': return t(lang, 'tree.ms.crafted');
    case 'visited': return t(lang, 'tree.ms.visited', { region: t(lang, 'region.' + d.region) });
    case 'species': return t(lang, 'tree.ms.species', { species: t(lang, 'species.' + d.id) });
    case 'festival': return d.id ? t(lang, 'tree.ms.festival', { festival: t(lang, 'festival.' + d.id) }) : t(lang, 'tree.ms.festival.any');
    default: return '';
  }
}

const stateOf = (c) => (c.owned ? 'owned' : c.buy === 'soon' ? 'soon' : !c.here ? 'elsewhere' : c.reason === 'prereq' || c.reason === 'milestone' ? 'locked' : 'available');

const villagesText = (lang, regions) => regions.map((r) => t(lang, 'region.' + r)).join(', ');

function whyText(lang, c) {
  if (!c) return t(lang, 'tree.why.unknown');
  if (c.owned) return t(lang, 'tree.why.owned');
  if (c.buy === 'soon') return t(lang, 'tree.why.soon');
  if (!c.here) return t(lang, 'tree.why.region', { list: villagesText(lang, c.where) });
  const out = [];
  if (c.missingNeeds.length) out.push(t(lang, 'tree.why.prereq', { list: c.missingNeeds.map((id) => name(lang, id)).join(', ') }));
  if (c.missingAny.length) out.push(t(lang, 'tree.why.prereq.any', { list: c.missingAny.map((id) => name(lang, id)).join(', ') }));
  if (c.milestone && !c.milestone.met) out.push(t(lang, 'tree.why.milestone', { list: milestoneText(lang, c.milestone) }));
  if (c.pending.length) out.push(t(lang, 'tree.why.pending', { list: c.pending.map((m) => t(lang, 'tree.mat.' + m)).join(', ') }));
  const short = [...(c.coinsShort ? [t(lang, 'tree.cost.coins', { n: c.coinsShort })] : []), ...Object.entries(c.materialsShort).filter(([m]) => !c.pending.includes(m)).map(([m, n]) => matText(lang, m, n))];
  if (short.length) out.push(t(lang, 'tree.why.short', { list: short.join(', ') }));
  for (const [item, list] of Object.entries(c.materialsAway ?? {})) for (const x of list) out.push(t(lang, 'away.line', { n: x.n, item: t(lang, 'tree.mat.' + item), region: t(lang, 'region.' + x.region) }));
  return out.join(' ');
}

function treeResultText(lang, result, before) {
  if (!result) return '';
  if (!result.ok) return whyText(lang, nodeCheck(before, result.id));
  const node = NODE_BY_ID[result.id];
  if (node.tool) return t(lang, LAND_TOOLS.includes(node.tool.id) ? 'tree.done.tool.land' : 'tree.done.tool', { name: name(lang, node.id) });
  if (node.bagTier !== null) return t(lang, 'tree.done.bag', { name: name(lang, node.id), slots: BAG_TIERS[node.bagTier].slots });
  return t(lang, 'tree.done', { name: name(lang, node.id) });
}

function beltModel(state, lang) {
  const items = ownedTools(state).map((tool) => ({ id: tool.id, text: name(lang, /** @type {any} */ (toolNode(tool.id, tool.tier)).id) }));
  return { title: t(lang, 'belt.title'), none: items.length ? '' : t(lang, 'belt.none'), items, label: items.length ? t(lang, 'belt.label', { list: items.map((i) => i.text).join(', ') }) : t(lang, 'belt.none') };
}

function treeToggle(lang, view) {
  return { label: t(lang, 'tree.view.label'), items: ['list', 'map'].map((v) => ({ view: v, label: t(lang, 'tree.view.' + v), pressed: v === view, action: { type: 'treeView', view: v } })) };
}

function nodeRow(state, lang, node) {
  const c = nodeCheck(state, node.id);
  const st = stateOf(c);
  const lines = [
    { text: t(lang, 'tree.d.' + node.id), cls: 'meta' },
    { text: t(lang, 'tree.cost', { cost: costText(lang, node) }), cls: 'meta' },
    { text: t(lang, 'tree.state.line', { state: t(lang, 'tree.state.' + st) }), cls: 'tree-state ' + st },
  ];
  if (st === 'soon') lines.push({ text: t(lang, 'tree.why.soon'), cls: 'meta' });
  else if (!c.here) lines.push({ text: c.owned ? t(lang, 'tree.owned.elsewhere', { list: villagesText(lang, c.where) }) : whyText(lang, c), cls: 'meta' });
  else if (!c.owned && node.tool) lines.push({ text: t(lang, LAND_TOOLS.includes(node.tool.id) ? 'tree.tool.note.land' : 'tree.tool.note'), cls: 'meta' });
  else if (!c.owned && node.bagTier !== null) lines.push({ text: t(lang, 'tree.bag.note'), cls: 'meta' });
  if (st !== 'owned' && st !== 'soon') lines.push(...hintLines(state, lang, node));
  const buttons = st === 'owned' || st === 'soon' ? [] : [{ label: t(lang, 'tree.unlock', { name: name(lang, node.id) }), action: { type: 'unlockNode', id: node.id }, disabled: !c.canUnlock, ...(c.canUnlock ? {} : { reason: whyText(lang, c) }) }];
  return { text: name(lang, node.id), note: '', lines, buttons, id: node.id, state: st };
}

function treeModel(state, lang, tu = {}) {
  const owned = ownedIds(state);
  const sections = TREE_BRANCHES.map((b) => {
    const nodes = nodesOfBranch(b);
    const rows = nodes.map((node) => nodeRow(state, lang, node));
    return { id: b, heading: t(lang, 'tree.section', { branch: t(lang, 'tree.branch.' + b), owned: nodes.filter((n) => owned.has(n.id)).length, total: nodes.length }), rows };
  });
  return { title: t(lang, 'tree.title'), paras: [t(lang, 'tree.intro'), t(lang, 'tree.coins', { n: state.economy.coins }), t(lang, 'tree.keys')], sections, rows: [], toggle: treeToggle(lang, 'list'), focus: tu.focus ? tu.focus + '#' + (tu.fseq ?? 0) : '' };
}

// render/storage.js
const containerFor = (state, name) => storeBoxOf(state, name) ?? { id: -1, kind: name, stacks: [], slots: name === 'wall' ? wallSlotsOf(state) : 0 };
const storePlaceSuffix = (at) => (at === 'rack' || at === 'gallery' ? '.' + at : '');

const bagLineText = (state, lang) => { const b = bagLine(state); return t(lang, b.used >= b.slots ? 'bag.line.full' : 'bag.line', { used: b.used, slots: b.slots }); };

function storeMessage(lang, msg) {
  if (!msg) return '';
  const to = msg.to ? t(lang, 'store.to.' + msg.to) : '';
  const piece = msg.piece !== undefined ? t(lang, 'part.' + msg.piece) : '';
  const item = msg.item !== undefined ? thingName(lang, msg.item) : '';
  switch (msg.kind) {
    case 'moved': return piece ? t(lang, 'store.moved.piece', { piece, to }) : t(lang, 'store.moved', { n: msg.n, item, to });
    case 'partial': return t(lang, 'store.partial', { n: msg.n, item: item || piece, to });
    case 'full': return t(lang, 'store.full', { to: t(lang, 'store.in.' + msg.to) });
    case 'wrong': return t(lang, 'store.wrong');
    case 'gone': return t(lang, 'store.gone');
    case 'undone': return piece ? t(lang, 'store.undone.piece', { piece }) : t(lang, 'store.undone', { n: msg.n, item });
    case 'undoNone': return t(lang, 'store.undo.none');
    case 'undoFailed': return t(lang, 'store.undo.failed');
    case 'collected': return t(lang, 'store.collected', { n: msg.n });
    case 'collectedLeft': return t(lang, 'store.collected.left', { n: msg.n });
    case 'collectNone': return t(lang, 'store.collect.none');
    case 'notat': return t(lang, 'store.notat' + (msg.at === 'rack' || msg.at === 'gallery' ? '.' + msg.at : ''));
    case 'text': return msg.text ?? '';
    default: return '';
  }
}

function storageModel(state, ui, lang) {
  const st = ui.store;
  if (!st) return null;
  const home = !!st.at; // at a container: things can be moved (at home, the rack or the gallery)
  const names = home ? ['bag', st.other] : ['bag'];
  const active = st.tab === 'bag' ? 'bag' : st.other;
  const target = active === 'bag' ? st.other : 'bag';
  let cursorSlot = null;
  const panes = names.map((name) => {
    const c = containerFor(state, name);
    const list = c.id < 0 ? Array(c.slots).fill(null) : slotsOf(state, c.id);
    const used = slotsUsed(state, c);
    let idx = -1;
    const slots = list.map((s, pos) => {
      if (!s) return { kind: 'empty', id: `${name}-e${pos}`, text: t(lang, 'store.empty') };
      idx++;
      const i = idx, where = t(lang, 'store.in.' + name), to = t(lang, 'store.to.' + (name === 'bag' ? st.other : 'bag'));
      const cursor = name === active && i === st.cur;
      const what = s.item !== undefined ? s.item : s.piece;
      let slot;
      if (s.item !== undefined) {
        const label = home ? t(lang, 'store.slot.stack', { item: thingName(lang, s.item), qty: s.qty, where, to }) : t(lang, 'store.read.stack', { item: thingName(lang, s.item), qty: s.qty, where });
        slot = { kind: 'stack', id: `${name}-${i}`, name: thingName(lang, s.item), qty: s.qty, extra: isFresh(state, c.kind, s.item) ? t(lang, 'store.fresh') : '', label, what };
      } else {
        const rec = state.pieces.list.find((p) => p.id === s.piece) ?? { kind: s.kind, q: s.q, pal: 0, pat: 0, region: 'mekong' };
        const vars = { piece: rec.kind === 'sketch' || rec.from ? pieceName(lang, rec) : t(lang, 'part.' + s.kind), quality: rec.kind === 'sketch' ? t(lang, 'part.sketch').toLowerCase() : t(lang, 'store.q.' + s.q), look: pieceLook(lang, rec), region: t(lang, 'region.' + rec.region), where, to };
        slot = { kind: 'piece', id: `${name}-${i}`, name: vars.piece, qty: null, extra: vars.quality, look: `${vars.look}, ${vars.region}`, swatch: pieceSwatch(rec), pieceId: s.piece, label: t(lang, home ? 'store.slot.piece' : 'store.read.piece', vars), what };
      }
      if (home) slot = { ...slot, event: { type: 'store', action: { type: 'move', from: name, what } }, select: { type: 'store', action: { type: 'select', from: name, i } } };
      if (cursor) cursorSlot = slot;
      return { ...slot, cursor, pane: name, i };
    });
    const label = name === 'doorstep' ? t(lang, 'store.list.doorstep', { used: list.length }) : t(lang, 'store.list.' + name, { used: c.id < 0 ? 0 : used, slots: c.slots });
    return { id: name, label, title: t(lang, 'store.c.' + name), active: name === active, slots, nothing: list.filter(Boolean).length === 0 ? t(lang, 'store.nothing') : '' };
  });
  const actions = [];
  if (home) {
    actions.push({ id: 'moveAll', text: t(lang, 'store.moveAll'), label: cursorSlot ? t(lang, 'store.moveAll.label', { item: cursorSlot.name, to: t(lang, 'store.to.' + target) }) : t(lang, 'store.moveAll'), disabled: !cursorSlot, reason: cursorSlot ? '' : t(lang, 'store.nothing'), event: { type: 'store', action: { type: 'moveAll' } } });
    actions.push({ id: 'undo', text: t(lang, 'store.undo'), label: t(lang, 'store.undo'), disabled: st.undo.length === 0, reason: st.undo.length ? '' : t(lang, 'store.undo.none'), event: { type: 'store', action: { type: 'undo' } } });
    const cp = cursorSlot && cursorSlot.pieceId !== undefined ? state.pieces.list.find((p) => p.id === cursorSlot.pieceId) : null;
    if (cp) {
      const shown = isDisplay(state.containers.list.find((c) => c.id === cp.at));
      const nm = cursorSlot.name;
      const verbs = shown ? ['takeDown'] : st.at === 'home' ? ['hang'] : st.at === 'gallery' ? ['exhibit'] : [];
      for (const verb of verbs) actions.push({ id: verb, pieceVerb: verb, text: t(lang, 'store.verb.' + verb), label: t(lang, 'store.verb.' + verb + '.label', { piece: nm }), disabled: false, reason: '', event: { type: 'store', action: { type: 'pieceVerb', verb, piece: cp.id } } });
    }
    if (names.includes('doorstep')) {
      const empty = (panes.find((p) => p.id === 'doorstep')?.slots ?? []).every((s) => s.kind === 'empty');
      actions.push({ id: 'collect', text: t(lang, 'store.collect'), label: t(lang, 'store.collect'), disabled: empty, reason: empty ? t(lang, 'store.collect.none') : '', event: { type: 'store', action: { type: 'collect' } } });
    }
  }
  const gear = (id, text, action) => actions.push({ id, text, label: text, disabled: false, reason: '', event: { type: 'gear', action } });
  if (state.gear.can.drop) gear('recallCan', t(lang, 'gear.recall'), { type: 'canRecall' });
  else if (!home && canOwnerHeld(state, 'player') === 'player') gear('dropCan', t(lang, 'gear.drop'), { type: 'canDrop' });
  for (const l of state.gear.loans) if (l.owner === 'player' || l.holder === 'player') gear('loan' + l.id, t(lang, l.owner === 'player' ? 'gear.takeBack' : 'gear.giveBack', { thing: thingWords(lang, l), name: holderName(lang, l.owner === 'player' ? l.holder : l.owner) }), { type: 'loanEnd', id: l.id });
  const can = canOwnerHeld(state, 'player') !== null ? ' ' + t(lang, 'gear.can', { n: canFill(state, 'player'), max: CAN_FILLS }) : state.gear.can.drop ? ' ' + t(lang, 'gear.can.away', { region: t(lang, 'region.' + state.gear.can.drop.region) }) : '';
  return {
    id: home ? 'storage' : 'bag', title: t(lang, home ? 'storage.title' + storePlaceSuffix(st.at) : 'bag.title'), intro: t(lang, home ? 'storage.intro' + storePlaceSuffix(st.at) : 'bag.intro'), keys: home ? t(lang, 'storage.keys') : '',
    line: bagLineText(state, lang) + can, belt: beltModel(state, lang), status: storeMessage(lang, st.msg),
    tabsLabel: t(lang, 'store.tabs'),
    tabs: home ? storeTabsOf(state, st.at).map((id) => ({ id, text: t(lang, 'store.c.' + id), selected: id === st.tab, event: { type: 'store', action: { type: 'tab', tab: id } } })) : [],
    panes, actions, away: awayModel(state, lang), awayTitle: t(lang, 'away.title'), close: t(lang, 'store.close'),
  };
}

// render/booth.js
function boothModel(state, lang, kind) {
  const booth = SHOP_KINDS.includes(kind) ? kind : SHOP_KINDS[0];
  const stock = boothListing(booth).map((id) => NODE_BY_ID[id]);
  const sections = TREE_BRANCHES.filter((b) => stock.some((n) => n.branch === b))
    .map((b) => ({ id: b, heading: t(lang, 'tree.branch.' + b), rows: stock.filter((n) => n.branch === b).map((n) => nodeRow(state, lang, n)) }));
  const rows = booth === 'farm' ? [{ text: '', note: '', lines: [{ text: t(lang, 'booth.seeds'), cls: 'meta' }], buttons: [{ label: t(lang, 'booth.market'), action: { type: 'openPanel', mode: 'market' }, disabled: false }] }] : [];
  return { title: t(lang, 'place.booth.' + booth), paras: [t(lang, 'booth.intro'), t(lang, 'tree.coins', { n: state.economy.coins })], sections, rows };
}

// render/tree-map.js
const tmapName = (lang, id) => t(lang, 'tree.n.' + id);
const TMAP_GLYPH = { owned: '\u2713', available: '\u25CB', locked: '\u2715', soon: '\u2026', elsewhere: '\u2013' };
const tmapNamed = (lang, id, branch) => (NODE_BY_ID[id].branch === branch ? tmapName(lang, id) : t(lang, 'tree.map.from', { name: tmapName(lang, id), branch: t(lang, 'tree.branch.' + NODE_BY_ID[id].branch) }));

function tmapNeedsText(lang, id) {
  const n = NODE_BY_ID[id];
  const out = [];
  if (n.needs.length) out.push(t(lang, 'tree.map.needs', { list: n.needs.map((p) => tmapNamed(lang, p, n.branch)).join(', ') }));
  if (n.any.length) out.push(t(lang, 'tree.map.needs.any', { list: n.any.map((p) => tmapNamed(lang, p, n.branch)).join(', ') }));
  return out.length ? out.join(' ') : t(lang, 'tree.map.needs.none');
}
function tmapLeadsText(lang, id) {
  const n = NODE_BY_ID[id];
  const list = tmapDependents(id);
  return list.length ? t(lang, 'tree.map.leads', { list: list.map((d) => tmapNamed(lang, d, n.branch)).join(', ') }) : t(lang, 'tree.map.leads.none');
}

function tmapLabel(lang, node, st) {
  return [tmapName(lang, node.id), t(lang, 'tree.state.' + st), t(lang, 'tree.cost', { cost: costText(lang, node) }), tmapNeedsText(lang, node.id)].join('. ');
}

function treeMapModel(state, lang, tu) {
  const owned = ownedIds(state);
  const cursor = tu.node && Object.hasOwn(TMAP.pos, tu.node) ? tu.node : TMAP.order[0];
  const peekId = tu.peek && Object.hasOwn(TMAP.pos, cursor) ? cursor : null;
  const branches = TMAP.branches.map((b) => {
    const nodes = b.nodes.map((p) => {
      const node = NODE_BY_ID[p.id];
      const st = stateOf(nodeCheck(state, p.id));
      const cross = tmapPrereqs(p.id).some((q) => NODE_BY_ID[q].branch !== b.id);
      return { id: p.id, x: p.x, y: p.y, name: tmapName(lang, p.id), glyph: TMAP_GLYPH[st], state: st, stateText: t(lang, 'tree.state.' + st), cross, label: tmapLabel(lang, node, st), cursor: p.id === cursor, open: p.id === peekId, action: { type: 'treeNode', id: p.id } };
    });
    const edges = TMAP.edges.filter((e) => !e.cross && TMAP.pos[e.to].branch === b.id).map((e) => {
      const a = TMAP.pos[e.from], z = TMAP.pos[e.to];
      return { x1: a.x + TMAP_NODE_W, y1: a.y + TMAP_NODE_H / 2, x2: z.x, y2: z.y + TMAP_NODE_H / 2, any: e.kind === 'any', lit: owned.has(e.from) };
    });
    return {
      id: b.id, w: b.w, h: b.h, nodes, edges,
      heading: t(lang, 'tree.section', { branch: t(lang, 'tree.branch.' + b.id), owned: b.nodes.filter((p) => owned.has(p.id)).length, total: b.nodes.length }),
      label: t(lang, 'tree.map.branch.label', { branch: t(lang, 'tree.branch.' + b.id) }),
      peek: peekId && TMAP.pos[peekId].branch === b.id ? tmapPeek(state, lang, peekId) : null,
    };
  });
  return {
    title: t(lang, 'tree.title'),
    paras: [t(lang, 'tree.intro'), t(lang, 'tree.coins', { n: state.economy.coins }), t(lang, 'tree.map.keys'), t(lang, 'tree.map.legend')],
    sections: [], rows: [],
    toggle: treeToggle(lang, 'map'),
    map: { branches, closeLabel: t(lang, 'tree.peek.close') },
    focus: tu.focus ? tu.focus + '#' + (tu.fseq ?? 0) : '',
  };
}

function tmapPeek(state, lang, id) {
  const node = NODE_BY_ID[id];
  const c = nodeCheck(state, id);
  const st = stateOf(c);
  const lines = [
    { text: t(lang, 'tree.d.' + id), cls: 'meta' },
    { text: t(lang, 'tree.cost', { cost: costText(lang, node) }), cls: 'meta' },
    { text: t(lang, 'tree.state.line', { state: t(lang, 'tree.state.' + st) }), cls: 'tree-state ' + st },
  ];
  const why = whyText(lang, c);
  if (why) lines.push({ text: c.owned && !c.here ? t(lang, 'tree.owned.elsewhere', { list: villagesText(lang, c.where) }) : why, cls: 'meta' });
  lines.push({ text: tmapNeedsText(lang, id), cls: 'meta' });
  if (c.milestone) lines.push({ text: t(lang, c.milestone.met ? 'tree.map.milestone.met' : 'tree.map.milestone', { text: milestoneText(lang, c.milestone) }), cls: 'meta' });
  if (st !== 'owned' && st !== 'soon') lines.push(...hintLines(state, lang, node));
  lines.push({ text: tmapLeadsText(lang, id), cls: 'meta' });
  const buttons = st === 'owned' || st === 'soon' ? [] : [{ label: t(lang, 'tree.unlock', { name: tmapName(lang, id) }), action: { type: 'unlockNode', id }, disabled: !c.canUnlock, ...(c.canUnlock ? {} : { reason: whyText(lang, c) }) }];
  return { id, title: tmapName(lang, id), label: t(lang, 'tree.peek.label', { name: tmapName(lang, id) }), lines, buttons };
}

// render/overview.js
const ovStepsOf = (from, to) => Math.abs(from[0] - to[0]) + Math.abs(from[1] - to[1]);
const OV_DOOR_GLYPH = { market: '\u25C8', travel: '\u21C4', post: '\u2709', board: '\u25A6' };
const ovPlaceName = (lang, p) => (p.kind === 'villager' ? t(lang, 'villager.' + p.id).split(',')[0] : p.kind === 'craft' ? t(lang, 'place.craft.' + (p.craft ?? p.id)) : p.kind === 'target' ? t(lang, 'overview.what.job') : p.kind === 'booth' ? t(lang, p.name) : p.kind === 'landmark' ? t(lang, 'place.landmark.' + p.id) : t(lang, 'place.' + p.kind));

function overviewModel(v) {
  const { state, lang, world, places, tile } = v;
  const region = state.player.region;
  const farm = new Set(cropTiles(region).map((c) => c.x + ',' + c.y));
  const orchard = new Set((LAND_MAPS[region]?.orchard ?? []).map(([x, y]) => x + ',' + y));
  const fish = new Set(spotsIn(state, region).map((f) => f.at[0] + ',' + f.at[1]));
  const marks = new Map();
  const mark = (x, y, cls, glyph, what) => { if (!marks.has(x + ',' + y)) marks.set(x + ',' + y, { cls, glyph, what }); };
  mark(tile[0], tile[1], 'you', '\u2605', t(lang, 'overview.what.you'));
  for (const p of places) {
    if (p.kind === 'station' || p.kind === 'craft' || p.kind === 'kitchen' || p.kind === 'home') mark(p.gx, p.gy, 'station', '\u25B2', ovPlaceName(lang, p));
    else if (p.kind === 'villager') mark(p.gx, p.gy, 'person', '\u25CF', ovPlaceName(lang, p));
    else if (p.kind === 'booth') mark(p.gx, p.gy, 'booth', OV_DOOR_GLYPH[p.id] ?? '\u25A4', ovPlaceName(lang, p));
    else if (p.kind === 'landmark') for (const [x, y] of LANDMARKS[region].tiles) mark(x, y, 'landmark', '\u2726', ovPlaceName(lang, p));
    else if (p.kind === 'target') mark(p.gx, p.gy, 'job', '\u25C6', t(lang, 'overview.what.job'));
  }
  const well = WELLS[region];
  if (well) mark(well[0], well[1], 'well', '\u25CB', t(lang, 'overview.what.well'));
  const cells = [];
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
    const k = x + ',' + y, m = marks.get(k);
    const water = world.kind[y * GRID + x] === 'water';
    if (m) { cells.push({ x, y, ...m }); continue; }
    if (fish.has(k)) { cells.push({ x, y, cls: 'fish', glyph: '\u2248', what: t(lang, 'overview.what.fish') }); continue; }
    if (farm.has(k)) { cells.push({ x, y, cls: 'farm', glyph: '\u2592', what: t(lang, 'overview.what.farm') }); continue; }
    if (orchard.has(k)) { cells.push({ x, y, cls: 'farm', glyph: '\u2592', what: t(lang, 'overview.what.orchard') }); continue; }
    if (water) { cells.push({ x, y, cls: 'water', glyph: '', what: t(lang, 'overview.what.water') }); continue; }
    const open = walkable(world, x, y);
    cells.push({ x, y, cls: open ? 'ground' : 'block', glyph: '', what: t(lang, open ? 'overview.what.ground' : 'overview.what.block') });
  }
  const dest = [];
  for (const p of places) {
    if (p.kind === 'craft' || p.kind === 'kitchen' || p.kind === 'home') dest.push({ d: ovStepsOf(tile, [p.gx, p.gy]), text: ovPlaceName(lang, p), action: { type: 'goPlace', station: p.kind } });
    else if (p.kind === 'villager') dest.push({ d: ovStepsOf(tile, [p.gx, p.gy]), text: ovPlaceName(lang, p), action: { type: 'goPerson', id: p.id } });
    else if (p.kind === 'booth' || p.kind === 'landmark') dest.push({ d: ovStepsOf(tile, p.stand), text: ovPlaceName(lang, p), action: { type: 'goPlace', station: p.kind === 'booth' ? 'booth:' + p.id : p.kind } });
    else if (p.kind === 'target') dest.push({ d: ovStepsOf(tile, [p.gx, p.gy]), text: ovPlaceName(lang, p), action: { type: 'goTile', gx: p.gx, gy: p.gy } });
  }
  for (const f of spotsIn(state, region)) dest.push({ d: ovStepsOf(tile, f.at), text: t(lang, 'overview.what.fish'), action: { type: 'goTile', gx: f.at[0], gy: f.at[1] } });
  if (well) dest.push({ d: ovStepsOf(tile, well), text: t(lang, 'overview.what.well'), action: { type: 'goTile', gx: well[0], gy: well[1] } });
  dest.sort((a, b) => a.d - b.d);
  return {
    grid: { n: GRID, label: t(lang, 'overview.grid', { n: GRID }), cells },
    here: t(lang, 'overview.here', { x: tile[0], y: tile[1] }),
    cursorNone: t(lang, 'overview.cursor.none'),
    cursorLabel: t(lang, 'overview.cursor', { x: '{x}', y: '{y}', what: '{what}' }),
    legend: t(lang, 'overview.legend') + ' ' + t(lang, 'overview.legend.sights'),
    list: { title: t(lang, 'overview.list'), rows: dest.map((e) => ({ text: e.text, note: t(lang, 'overview.steps', { n: e.d }), buttons: [{ label: t(lang, 'overview.go'), action: e.action, disabled: false }] })) },
  };
}

function overviewPanel(v) {
  return { title: t(v.lang, 'overview.title'), paras: [t(v.lang, 'overview.intro')], rows: [], overview: overviewModel(v) };
}

// render/panels.js
const row = (text, buttons = [], note = '', lines = /** @type {{ text: string, cls: string }[] | null} */ (null)) => (lines ? { text, note, lines, buttons } : { text, note, buttons });
const btn = (label, action, disabled = false, reason = '') => (reason ? { label, action, disabled, reason } : { label, action, disabled });
const bagPieces = (state) => { const b = bagOf(state); return state.pieces.list.filter((p) => p.at === b.id); };
const pieceRow = (lang, state, p, buttons, note = '') => ({ text: pieceName(lang, p), note: note || `${pieceLook(lang, p)}, ${t(lang, 'region.' + p.region)}`, swatch: pieceSwatch(p), buttons });
const needsText = (lang, dish) => Object.entries(DISHES[dish].needs).map(([i, n]) => `${n} ${t(lang, 'item.' + i)}`).join(', ');

const sourceList = (lang, item, region = null) => itemSources(item, region)
  .map((x) => t(lang, 'source.region', { region: t(lang, 'region.' + x.region), jobs: x.jobs.map((j) => t(lang, 'job.' + j)).join(', ') })).join('; ');

function letterBody(lang, letter, seed = 1) {
  return t(lang, letter.id.startsWith('milestone:') ? 'letter.milestone' : `letter.${letter.region}.${letterVariant(seed, letter.region, letter.day)}`);
}

function giftLogModel(v) {
  const { state, lang } = v;
  const rows = state.people.gifts.map((g) => row(t(lang, 'gift.log.line', { day: g.day + 1, piece: pieceName(lang, { kind: g.kind, q: g.q }), who: t(lang, 'villager.' + g.villager).split(',')[0] }), [], t(lang, 'gift.react.' + g.react)));
  if (!rows.length) rows.push(row(t(lang, 'gift.log.none')));
  rows.push(row('', [btn(t(lang, 'gift.log.back'), { type: 'hideGifts' })]));
  return { title: t(lang, 'gift.log.title'), paras: [t(lang, 'gift.log.intro', { n: state.people.gifts.length })], rows };
}

function lettersModel(v) {
  const { state, ui, lang } = v;
  if (ui.panel.sel === 'gifts') return giftLogModel(v);
  const paras = [t(lang, 'letters.intro')];
  const sel = ui.panel.sel ? state.people.letters.find((l) => l.id === ui.panel.sel) : null;
  if (sel) paras.push(t(lang, 'letters.from', { region: t(lang, 'region.' + sel.region), d: sel.day + 1 }) + ': ' + letterBody(lang, sel, state.world.seed));
  if (!state.people.letters.length) paras.push(t(lang, 'letters.empty'));
  const rows = state.people.letters.slice().reverse().map((l) => row(
    t(lang, 'letters.from', { region: t(lang, 'region.' + l.region), d: l.day + 1 }) + (l.read ? '' : ' (' + t(lang, 'letters.new') + ')'),
    [btn(t(lang, 'letters.open'), { type: 'selectLetter', id: l.id })],
  ));
  rows.push(row(t(lang, 'gift.log.title'), [btn(t(lang, 'gift.log.open'), { type: 'showGifts' })], t(lang, 'gift.log.count', { n: state.people.gifts.length })));
  return { title: t(lang, 'letters.title'), paras, rows };
}

function notebookModel(v) {
  const { state, lang } = v;
  const rows = [];
  for (const r of REGION_LIST) {
    rows.push(row(t(lang, 'region.' + r), [], 'heading'));
    for (const sp of CONTENT[r].species) {
      const seen = state.regions[r].species[sp.id].returned;
      rows.push(row(seen ? t(lang, 'species.' + sp.id) : '???', [], t(lang, seen ? 'notebook.seen' : 'notebook.unseen')));
    }
  }
  return { title: t(lang, 'notebook.title'), paras: [t(lang, 'notebook.intro')], rows };
}

function marketModel(v) {
  const { state, lang } = v;
  const open = isMarketDay(dayIndex(state));
  const rows = [];
  for (const item of SELLABLE_IDS) {
    const q = countOf(state, item);
    if (q < 1) continue;
    const unit = open ? ITEMS[item].sell : Math.floor(ITEMS[item].sell / 2);
    const type = open ? 'sell' : 'stallSell', name = t(lang, 'item.' + item);
    rows.push(row(t(lang, 'market.have', { item: name, n: q }), [
      btn(t(lang, 'market.sell1', { item: name, n: unit }), { type, item, qty: 1 }),
      btn(t(lang, 'market.sellall', { item: name, q, n: unit * q }), { type, item, qty: q }),
    ]));
  }
  for (const d of DISH_IDS) {
    const q = carriedOf(state, d);
    if (q < 1) continue;
    const unit = dishUnit(d, { stall: !open }), name = t(lang, 'dish.' + d), type = open ? 'sellDish' : 'stallSellDish', sfx = open ? '' : '.stall';
    rows.push(row(t(lang, 'market.dish.have', { dish: name, n: q }), [
      btn(t(lang, 'market.dish.sell1' + sfx, { dish: name, n: unit }), { type, dish: d, qty: 1 }),
      btn(t(lang, 'market.dish.sellall' + sfx, { dish: name, q, n: unit * q }), { type, dish: d, qty: q }),
    ], t(lang, open ? 'market.price.full' : 'market.price.stall', { n: unit })));
  }
  for (const p of bagPieces(state)) {
    const price = open ? piecePrice(p) : pieceStallPrice(p);
    rows.push(pieceRow(lang, state, p, [btn(t(lang, open ? 'market.sellpiece' : 'market.sellpiece.stall', { piece: pieceName(lang, p), n: price }), { type: 'sellPiece', piece: p.id, stall: !open })], `${pieceLook(lang, p)}, ${t(lang, 'region.' + p.region)}. ${t(lang, open ? 'market.price.full' : 'market.price.stall', { n: price })}`));
  }
  if (!rows.length) rows.push(row(t(lang, 'market.nothing')));
  for (const item of Object.keys(SHOP)) {
    const name = t(lang, 'item.' + item);
    const sold = goodRegions(item), here = sold.includes(state.player.region);
    const why = !here ? (sold.length ? t(lang, 'market.why.region', { list: villagesText(lang, sold) }) : t(lang, 'market.why.unused')) : !open ? t(lang, 'market.closed') : state.economy.coins < SHOP[item].buy ? t(lang, 'market.poor') : '';
    rows.push(row(t(lang, 'market.have', { item: name, n: countOf(state, item) }), [btn(t(lang, SHOP[item].per > 1 ? 'market.buy.packet' : 'market.buy1', { item: name, n: SHOP[item].buy, per: SHOP[item].per }), { type: 'buy', item, qty: 1 }, why !== '', why)]));
  }
  rows.push(row(t(lang, 'market.where.title'), [], 'heading'));
  for (const item of FOUND_ITEMS) rows.push(row('', [], '', [{ text: t(lang, 'market.where.line', { item: t(lang, 'item.' + item), n: countOf(state, item), list: sourceList(lang, item, state.player.region) }), cls: 'meta' }]));
  const dishAnywhere = DISH_IDS.some((d) => countOf(state, d) > 0);
  return { title: t(lang, 'market.title'), paras: [t(lang, open ? 'market.open' : 'market.closed'), t(lang, 'market.coins', { n: state.economy.coins }), ...(dishAnywhere ? [t(lang, 'market.dish.hint')] : [])], rows };
}

function cookModel(v) {
  const { state, ui, lang } = v;
  const c = ui.cook;
  if (c) {
    const dish = t(lang, 'dish.' + c.dish);
    if (c.finished) return { title: t(lang, 'cook.title'), paras: [t(lang, 'cook.done', { dish })], rows: [row('', [btn(t(lang, 'cook.again'), { type: 'cookEnd' })])] };
    const hint = cookHint(c);
    return {
      title: t(lang, 'cook.title'),
      paras: [dish, t(lang, 'cook.progress', { n: c.stage + 1, m: c.steps.length }), t(lang, 'cook.hint', { step: t(lang, 'step.' + hint) }), ...(c.miss ? [t(lang, 'cook.notyet')] : [])],
      rows: [row('', COOK_STEPS.map((s) => btn(t(lang, 'step.' + s), { type: 'cookStep', step: s }))), row('', [btn(t(lang, 'cook.cancel'), { type: 'cookEnd' })])],
    };
  }
  const rows = DISH_IDS.map((d) => {
    const ings = dishIngredients(d, { ...itemCounts(state), fish: dishCount(state, 'fish') }); // a dish takes any fish
    const ok = ings.every((x) => x.ok);
    const lines = ings.map((x) => ({ text: t(lang, x.ok ? 'cook.ing.ok' : 'cook.ing.missing', { item: t(lang, 'item.' + x.item), have: x.have, need: x.need, list: sourceList(lang, x.item, state.player.region) }) + (x.ok ? '' : ' ' + awayText(state, lang, x.item)).trimEnd(), cls: x.ok ? 'done' : 'todo' }));
    return row(t(lang, 'dish.' + d), [btn(t(lang, 'cook.start', { dish: t(lang, 'dish.' + d) }), { type: 'cookStart', dish: d }, !ok, ok ? '' : t(lang, 'cook.missing'))], t(lang, 'cook.needs', { list: needsText(lang, d) }) + '. ' + t(lang, 'cook.have', { n: countOf(state, d) }), lines);
  });
  return { title: t(lang, 'cook.title'), paras: [t(lang, 'cook.intro')], rows };
}

function giftPickerModel(v, who) {
  const { state, lang } = v;
  const day = dayIndex(state);
  const f = state.people.friends[who];
  const name = t(lang, 'villager.' + who).split(',')[0];
  const rows = bagPieces(state).map((p) => {
    const like = likingOf(who, p, state.player.region);
    return pieceRow(lang, state, p, [btn(t(lang, 'gift.give.piece', { piece: pieceName(lang, p), name }), { type: 'givePiece', villager: who, piece: p.id }, f.gifted === day, f.gifted === day ? t(lang, 'friends.why.gifted') : '')], `${pieceLook(lang, p)}, ${t(lang, 'region.' + p.region)}. ${t(lang, 'gift.like.' + like)}`);
  });
  if (!rows.length) rows.push(row(t(lang, 'gift.why.none')));
  rows.push(row('', [btn(t(lang, 'gift.back'), { type: 'giveCancel' })]));
  return { title: t(lang, 'gift.pick.title', { name }), paras: [t(lang, 'gift.pick.intro', { name }), ...(festivalOnDay(day) ? [t(lang, 'festival.banner', { festival: t(lang, 'festival.' + festivalOnDay(day)) })] : [])], rows };
}

function sellPickerModel(v, who) {
  const { state, lang } = v;
  const name = t(lang, 'villager.' + who).split(',')[0];
  const rows = DISH_IDS.filter((d) => carriedOf(state, d) > 0).map((d) => {
    const price = dishOffer(state, who, d);
    const fav = VILLAGERS[state.player.region].some((x) => x.id === who && x.fav === d);
    return row(t(lang, 'dish.' + d), [btn(t(lang, 'sell.pick.dish', { dish: t(lang, 'dish.' + d), n: carriedOf(state, d), price }), { type: 'sellDishToVillager', villager: who, dish: d })], t(lang, fav ? 'sell.pick.fav' : 'sell.pick.note', { price }));
  });
  if (!rows.length) rows.push(row(t(lang, 'sell.why.nodish')));
  rows.push(row('', [btn(t(lang, 'gift.back'), { type: 'sellCancel' })]));
  return { title: t(lang, 'sell.pick.title', { name }), paras: [t(lang, 'sell.pick.intro', { name }), ...(boughtToday(state, who) ? [t(lang, 'sell.pick.full', { name })] : [])], rows };
}

function friendsModel(v) {
  const { state, ui, lang } = v;
  const day = dayIndex(state);
  const fest = festivalOnDay(day);
  const paras = [t(lang, 'friends.intro')];
  if (fest) paras.push(t(lang, 'festival.banner', { festival: t(lang, 'festival.' + fest) }));
  const owned = DISH_IDS.filter((d) => countOf(state, d) > 0);
  if (ui.panel.give && VILLAGERS[state.player.region].some((x) => x.id === ui.panel.give)) return giftPickerModel(v, ui.panel.give);
  if (ui.panel.sell && VILLAGERS[state.player.region].some((x) => x.id === ui.panel.sell)) return sellPickerModel(v, ui.panel.sell);
  if (!owned.length) paras.push(t(lang, 'friends.nodish'));
  const here = ui.panel.sel && VILLAGERS[state.player.region].some((x) => x.id === ui.panel.sel) ? ui.panel.sel : null; // walked up to in the village: first in the list
  if (here) paras.unshift(t(lang, 'friends.here', { name: t(lang, 'villager.' + here).split(',')[0] }));
  const offers = offersFor(state.world.seed, state.player.region, day, state.regions[state.player.region]);
  const rows = [...VILLAGERS[state.player.region]].sort((a, b) => Number(b.id === here) - Number(a.id === here)).map((vl) => {
    const f = state.people.friends[vl.id];
    const name = t(lang, 'villager.' + vl.id);
    const buttons = [f.talked === day
      ? btn(t(lang, 'friends.talk', { name: name.split(',')[0] }), { type: 'talk', id: vl.id }, true, t(lang, 'friends.why.talked'))
      : btn(t(lang, 'friends.talk', { name: name.split(',')[0] }), { type: 'talk', id: vl.id })];
    if (!owned.length) buttons.push(btn(t(lang, 'friends.givedish'), { type: 'gift', id: vl.id, dish: DISH_IDS[0] }, true, t(lang, 'friends.why.nodish')));
    for (const d of owned) {
      const label = t(lang, 'friends.gift', { dish: t(lang, 'dish.' + d), n: countOf(state, d) }) + ' - ' + t(lang, giftPoints(state, vl.id, d) >= GIFT_FAV ? 'friends.gift.fav' : 'friends.gift.ok');
      buttons.push(btn(label, { type: 'gift', id: vl.id, dish: d }, f.gifted === day, f.gifted === day ? t(lang, 'friends.why.gifted') : ''));
    }
    const have = bagPieces(state).length;
    buttons.push(have < 1 ? btn(t(lang, 'gift.give'), { type: 'pickGift', id: vl.id }, true, t(lang, 'gift.why.none')) : btn(t(lang, 'gift.give'), { type: 'pickGift', id: vl.id }, f.gifted === day, f.gifted === day ? t(lang, 'friends.why.gifted') : ''));
    const bagDishes = DISH_IDS.some((d) => carriedOf(state, d) > 0);
    buttons.push(bagDishes ? btn(t(lang, 'friends.selldish'), { type: 'pickSell', id: vl.id }) : btn(t(lang, 'friends.selldish'), { type: 'pickSell', id: vl.id }, true, t(lang, 'sell.why.nodish')));
    const offer = openOfferOf(offers, vl.id, taskValid(ui.task, state.player.region, day, offers));
    const folk = v.folk?.(vl.id); // amendment 66: how this villager lives, and the way to trade or write
    if (folk?.talk) buttons.push(btn(folk.talk, { type: 'aiTalk', id: vl.id }));
    if (folk) buttons.push(btn(folk.mode, { type: 'folkMode', id: vl.id, mode: folk.next }));
    if (folk?.log?.button) buttons.push(btn(folk.log.button, { type: 'folkLog', id: vl.id }));
    if (folk?.log?.forget) buttons.push(btn(folk.log.forget, { type: 'folkForget', id: vl.id }));
    if (offer) buttons.push(btn(t(lang, 'friends.accept', { job: t(lang, 'job.' + offer.kind) }), { type: 'acceptJob', index: offer.index }));
    const card = roleCard(state, lang, vl.id);
    buttons.push(...card.buttons);
    const level = t(lang, f.pts === 1 ? 'friends.stage.one' : 'friends.stage', { stage: t(lang, 'arc.' + arcStage(f.pts)), pts: f.pts });
    const lines = [
      ...(offer ? [{ text: t(lang, 'friends.offer', { line: t(lang, 'offer.' + offer.kind) }), cls: 'offer' }] : []),
      { text: '\u201c' + t(lang, 'line.' + vl.id) + '\u201d', cls: 'quote' },
      { text: t(lang, 'friends.level', { level }) + (arcResolved(state, state.player.region, vl.id) ? '. ' + t(lang, 'arc.resolved') : ''), cls: 'meta' },
      { text: t(lang, 'friends.fav', { dish: t(lang, 'dish.' + vl.fav) }), cls: 'meta' },
      ...card.lines,
      ...(folk?.log?.lines.map((text) => ({ text, cls: 'meta' })) ?? []),
    ];
    return row(name, buttons, '', lines);
  });
  const all = v.folk?.('*');
  if (all) rows.push(row('', [btn(all.mode, { type: 'folkMode', id: '*', mode: all.next })]));
  return { title: t(lang, 'friends.title', { region: t(lang, 'region.' + state.player.region) }), paras, rows };
}

const daysToMarket = (day) => (6 - (day % 7) + 7) % 7;

function travelModel(v) {
  const { state, lang } = v;
  const day = dayIndex(state);
  const price = SHOP.ticket.buy;
  const tickets = countOf(state, 'ticket');
  const unlocked = state.progress.travel.unlocked;
  const wait = daysToMarket(day);
  const letterWaiting = !unlocked && hasMilestoneLetter(state);
  const steps = [
    { done: unlocked, text: t(lang, unlocked ? 'travel.step.letter.done' : letterWaiting ? 'travel.step.letter.wait' : 'travel.step.letter.none'), button: letterWaiting ? btn(t(lang, 'travel.openletters'), { type: 'openPanel', mode: 'letters' }) : null },
    { done: tickets >= 1, text: t(lang, 'travel.step.tickets', { n: tickets }), button: null },
    { done: tickets >= 1 || state.economy.coins >= price, text: t(lang, 'travel.step.coins', { coins: state.economy.coins, price }), button: null },
    { done: tickets >= 1 || wait === 0, text: t(lang, wait === 0 ? 'travel.step.market.open' : wait === 1 ? 'travel.step.market.tomorrow' : 'travel.step.market.closed', { n: wait }), button: tickets < 1 ? btn(t(lang, 'travel.openmarket'), { type: 'openPanel', mode: 'market' }) : null },
  ];
  const done = steps.filter((x) => x.done).length;
  const paras = [t(lang, 'travel.intro'), t(lang, 'travel.tickets', { n: tickets })];
  if (!unlocked) paras.push(t(lang, 'travel.locked'));
  const rows = [row(t(lang, 'travel.check.title'), [], 'heading'), row('', [], '', [{ text: t(lang, 'travel.check.progress', { n: done, m: steps.length }), cls: 'meta' }])];
  for (const x of steps) rows.push(row('', x.button ? [x.button] : [], '', [{ text: t(lang, x.done ? 'travel.check.done' : 'travel.check.todo') + ': ' + x.text, cls: x.done ? 'done' : 'todo' }]));
  rows.push(row(t(lang, 'travel.dest.title'), [], 'heading'));
  for (const r of REGION_LIST) {
    const name = t(lang, 'region.' + r);
    if (r === state.player.region) { rows.push(row(t(lang, 'travel.here', { region: name }))); continue; }
    const c = travelCheck(state, r);
    const label = t(lang, r === homeOf(state) ? 'travel.home' : 'travel.go', { region: name });
    const reason = c.ok ? '' : c.reason === 'locked' ? t(lang, 'travel.why.locked') : `${t(lang, 'travel.why.tickets', { n: tickets })} ${awayText(state, lang, 'ticket')}`.trimEnd();
    rows.push(row(name, [btn(label, { type: 'travel', regionId: r }, !c.ok, reason)], '', c.ok ? [{ text: t(lang, ticketCost(r) ? 'travel.dest.ready' : 'travel.dest.free'), cls: 'meta' }] : null));
  }
  return { title: t(lang, 'travel.title'), paras, rows };
}

const tendEffectKey = (regionId, kind) => {
  const d = CONTENT[regionId].tend[kind];
  return 'tendfx.' + (!d.feature ? 'weed' : d.grow === 0 ? 'build' : 'plant');
};

function todayModel(v) {
  const { state, lang } = v;
  const day = dayIndex(state);
  const r = state.regions[state.player.region];
  const flags = doneFlags(r, day);
  const offers = offersFor(state.world.seed, state.player.region, day, r);
  const doneN = flags.slice(0, JOBS_PER_DAY).filter(Boolean).length;
  const rows = [row(t(lang, 'today.jobs'), [], 'heading')];
  const active = taskValid(v.ui && v.ui.task, state.player.region, day, offers);
  offers.forEach((o, i) => {
    const name = t(lang, 'job.' + o.kind), item = t(lang, 'item.' + o.reward);
    const quick = btn(t(lang, flags[i] ? 'today.job.done' : 'today.job.do', { job: name }), { type: 'completeJob', index: i }, !!flags[i]);
    if (!o.task) { rows.push(row('', [quick], t(lang, 'today.job.note', { item }))); return; }
    const who = t(lang, 'villager.' + o.giver).split(',')[0];
    const doing = active && active.index === i ? ' ' + t(lang, 'today.job.doing', { step: t(lang, `task.${o.kind}.${active.step}`) }) : '';
    const note = (flags[i] ? t(lang, 'today.job.note', { item }) : t(lang, 'today.job.note.task', { name: who, where: t(lang, 'spot.at.' + o.where), item })) + doing;
    const buttons = flags[i] ? [quick] : [btn(t(lang, 'today.job.start', { job: name }), { type: 'acceptJob', index: i }), quick];
    rows.push(row('', buttons, note));
  });
  rows.push(row(t(lang, 'around.title'), [], 'heading'));
  const around = Array.isArray(v.around) ? v.around : [];
  if (!around.length) rows.push(row('', [], '', [{ text: t(lang, 'around.none'), cls: 'meta' }]));
  for (const a of around) {
    if (a.kind === 'storage') rows.push(row('', [btn(t(lang, a.tab === 'doorstep' ? 'bag.doorstep.open' : a.tab === 'rack' ? 'piece.rack.open' : a.tab === 'gallery' ? 'piece.gallery.open' : 'bag.chest.open'), { type: 'openStorage', tab: a.tab, ...(a.at ? { at: a.at } : {}) })]));
    else if (a.kind === 'station') rows.push(row('', [btn(t(lang, 'around.go'), { type: 'goPlace', station: a.station })], `${t(lang, 'around.' + a.what)}. ${t(lang, 'around.steps', { n: a.d })}`)); // the gallery and the workshop rack (a walk to their station), and the shop booths
    else if (a.kind === 'board') rows.push(row(t(lang, 'around.board', { n: a.n }), [btn(t(lang, 'around.board.open'), { type: 'openPanel', mode: 'board' })]));
    else if (a.kind === 'trace') { // what a job left near here (design 9B): its name and how long it stays; the verbs only when the villager is on or beside it
      const verbs = a.near ? ['takeDown', 'move'].map((id) => btn(t(lang, 'tile.verb.' + id), { type: 'tileVerb', id, gx: a.gx, gy: a.gy })) : [];
      rows.push(row(t(lang, 'trace.name.' + a.traceKind), verbs, t(lang, 'trace.until.' + a.left) + (a.near ? '' : '. ' + t(lang, 'trace.walk'))));
    } else if (a.kind === 'farm') { // a ripe crop, a tree with fruit, a weed or fallen branches farther than a step: one button walks there
      const what = t(lang, 'around.farm.' + a.farm);
      rows.push(row('', [btn(t(lang, 'around.go'), { type: 'goTile', gx: a.gx, gy: a.gy })], `${what}. ${t(lang, 'around.steps', { n: a.d })}`));
    } else if (a.kind === 'fish') { // a fishing spot within a walk (phase 3): one button walks there
      rows.push(row('', [btn(t(lang, 'around.go'), { type: 'goTile', gx: a.gx, gy: a.gy })], `${t(lang, 'around.fish')}. ${t(lang, 'around.steps', { n: a.d })}`));
    } else rows.push(row('', [btn(t(lang, 'tile.verb.' + a.verb), { type: 'tileVerb', id: a.verb, gx: a.gx, gy: a.gy })], tileNameOf(state, { gx: a.gx, gy: a.gy }, tileClassOf(state, { gx: a.gx, gy: a.gy }), lang)));
  }
  rows.push(row('', [], '', [{ text: bagLineText(state, lang), cls: 'meta' }]));
  const tends = r.act.day === day ? Math.max(0, r.act.n - doneN) : 0;
  if (active) rows.push(row(t(lang, 'village.current', { job: t(lang, 'job.' + active.kind) }), [btn(t(lang, 'village.go'), { type: 'goTile', gx: taskTarget(active)?.gx, gy: taskTarget(active)?.gy }), btn(t(lang, 'village.drop'), { type: 'dropJob' })], t(lang, `task.${active.kind}.${active.step}`)));
  rows.push(row(t(lang, 'village.on.board'), [btn(t(lang, 'village.open'), { type: 'openPanel', mode: 'board' })]));
  rows.push(row(t(lang, 'today.tend'), [], 'heading'));
  rows.push(row(t(lang, 'today.tended', { n: tends })));
  for (const kind of Object.keys(CONTENT[state.player.region].tend)) rows.push(row('', [btn(t(lang, 'tend.' + kind), { type: 'tend', kind })], t(lang, tendEffectKey(state.player.region, kind))));
  rows.push(row(t(lang, 'today.speed'), [], 'heading'));
  rows.push(row('', SPEEDS.map((sp) => { const label = `${sp / 1000}x`; return btn(t(lang, sp === state.world.speed ? 'today.speed.on' : 'today.speed.set', { speed: label }), { type: 'setSpeed', permille: sp }, sp === state.world.speed); })));
  const carrying = SELLABLE_IDS.some((i) => countOf(state, i) > 0);
  rows.push(row(t(lang, 'today.sell'), [], 'heading'));
  rows.push(row(t(lang, isMarketDay(day) ? 'market.open' : 'market.closed'), [btn(t(lang, 'today.sell.all'), { type: 'sellAll' }, !carrying)], carrying ? '' : t(lang, 'today.sell.none')));
  return { title: t(lang, 'today.title'), paras: [t(lang, 'hud.jobs', { n: doneN, m: JOBS_PER_DAY }) + '. ' + t(lang, 'today.intro'), ...(keysAreShown() ? [t(lang, 'today.keys')] : [])], rows };
}

const commissionWhat = (lang, c) => t(lang, c.pal === null ? 'commission.what' : 'commission.what.pal', { quality: t(lang, 'store.q.' + c.minQ), craft: t(lang, 'part.' + c.kind).toLowerCase(), palette: t(lang, 'piece.pal.' + (c.pal ?? 0)) });

function boardWork(v) {
  const { state, ui, lang } = v;
  const region = state.player.region;
  const active = taskValid(ui && ui.task, region, dayIndex(state), []);
  return [row(t(lang, 'village.heading'), [], 'heading'), ...Object.keys(WORK_SPOTS[region] ?? {}).map((kind) => {
    const doing = !!active && !!active.work && active.kind === kind;
    const buttons = doing ? [btn(t(lang, 'village.drop'), { type: 'dropJob' })] : [btn(t(lang, 'village.take', { job: t(lang, 'tend.' + kind) }), { type: 'acceptWork', kind })];
    return row(t(lang, 'tend.' + kind), buttons, `${t(lang, 'village.desc.' + kind)} ${t(lang, 'village.where', { where: t(lang, 'village.at.' + region + '.' + kind) })} ${t(lang, 'village.reward', { effect: t(lang, tendEffectKey(region, kind)) })}${doing ? ' ' + t(lang, 'village.doing') : ''}`);
  })];
}

function keptAt(lang, state, p) {
  const c = state.containers.list.find((x) => x.id === p.at);
  if (!c) return '';
  const name = t(lang, 'store.c.' + c.kind);
  return c.at && c.at !== state.player.region && REGION_LIST.includes(c.at) ? `${name}, ${t(lang, 'region.' + c.at)}` : name;
}
const pictureOf = (lang, state, rec, a11y) => ({ desc: pictureDesc(rec, { seed: state.world.seed, a11y }), alt: t(lang, 'sketch.alt', { name: pieceName(lang, rec) }) });
const isPicture = (p) => p.kind === 'sketch' || !!p.from;

function sketchModel(v) {
  const { state, ui, lang } = v, sel = ui.panel ?? {}, a11y = v.a11y ?? null;
  const price = (p) => t(lang, 'sketch.price', { n: piecePrice(p) });
  const shown = sel.id !== undefined ? state.pieces.list.find((p) => p.id === sel.id && isPicture(p)) : null;
  if (shown) {
    return { title: pieceName(lang, shown).replace(/^./, (c) => c.toUpperCase()), paras: [[pieceLook(lang, shown), keptAt(lang, state, shown)].filter(Boolean).join('. '), price(shown)], picture: pictureOf(lang, state, shown, a11y), rows: [row('', [btn(t(lang, 'sketch.back'), { type: 'picturesBack' })])] };
  }
  if (sel.view) {
    const now = sketchNow(state, sel.view);
    const made = [...state.pieces.list].reverse().find((p) => { const f = p.kind === 'sketch' ? p : p.from; return !!f && f.region === now.region && f.view === now.view && f.season === now.season && f.time === now.time; });
    const can = sketchCheck(state, sel.view), why = can.ok ? '' : t(lang, 'sketch.why.' + can.reason);
    const paras = [t(lang, 'sketch.before', { view: viewName(lang, now), season: t(lang, `phase.${now.region}.${now.season}`), time: t(lang, 'sketch.time.' + now.time) })];
    if (made) paras.push(`${pieceName(lang, made)}. ${t(lang, 'sketch.drawn')}`);
    paras.push(t(lang, 'sketch.left', { n: Math.max(0, SKETCHES_PER_DAY - sketchesToday(state)) }));
    const rows = [];
    if (!made) rows.push(row('', [btn(t(lang, 'sketch.draw'), { type: 'sketchMake', view: sel.view }, !can.ok, why)]));
    else if (!can.ok) paras.push(why);
    if (state.pieces.list.some(isPicture)) rows.push(row('', [btn(t(lang, 'sketch.mine'), { type: 'openPictures' })]));
    return { title: t(lang, 'sketch.title'), paras, ...(made ? { picture: pictureOf(lang, state, made, a11y) } : {}), rows };
  }
  const paint = sel.paint === true;
  const list = paint ? sketchesInBag(state) : state.pieces.list.filter(isPicture);
  const rows = list.map((p) => row(pieceName(lang, p), [
    btn(t(lang, 'sketch.look'), { type: 'lookPicture', id: p.id }),
    ...(paint ? [btn(t(lang, 'sketch.paint.this'), { type: 'paintSketch', id: p.id })] : []),
  ], [pieceLook(lang, p), t(lang, 'region.' + p.region), keptAt(lang, state, p)].filter(Boolean).join(', ')));
  if (!rows.length) rows.push(row(t(lang, paint ? 'sketch.paint.none' : 'sketch.list.none')));
  return { title: t(lang, paint ? 'sketch.paint' : 'sketch.mine'), paras: [t(lang, paint ? 'sketch.paint.intro' : 'sketch.list.intro')], rows };
}

function boardModel(v) {
  const { state, ui, lang } = v;
  const title = t(lang, 'village.board.title');
  const work = boardWork(v);
  if (!isOwned(state, 'VI5')) return { title, paras: [t(lang, 'piece.why.noBoard'), t(lang, 'village.board.intro')], rows: work };
  const open = commissionsOf(state, state.player.region);
  const paras = [t(lang, 'commission.intro'), t(lang, 'commission.reward')];
  const fillId = ui.panel.fill;
  const c = fillId !== undefined ? open.find((x) => x.id === fillId) : null;
  if (c) { // the picker: only the pieces that fit are listed, each with what filling would pay
    const who = t(lang, 'villager.' + c.villager).split(',')[0];
    const fits = bagPieces(state).filter((p) => commissionFits(c, p).ok);
    const rows = fits.map((p) => { const r = commissionReward(c, p); return pieceRow(lang, state, p, [btn(t(lang, 'commission.fill.piece', { piece: pieceName(lang, p), coins: r.coins }), { type: 'commissionFill', id: c.id, piece: p.id })], `${pieceLook(lang, p)}, ${t(lang, 'region.' + p.region)}. ${t(lang, 'commission.pay', { coins: r.coins })}`); });
    if (!rows.length) rows.push(row(t(lang, 'commission.nofit')));
    rows.push(row('', [btn(t(lang, 'commission.back'), { type: 'fillCancel' })]));
    return { title: t(lang, 'commission.title'), paras: [t(lang, 'commission.ask', { who, what: commissionWhat(lang, c) }), t(lang, 'commission.decline')], rows };
  }
  const rows = open.map((x) => row(t(lang, 'commission.ask', { who: t(lang, 'villager.' + x.villager).split(',')[0], what: commissionWhat(lang, x) }), [btn(t(lang, 'commission.fill'), { type: 'pickFill', id: x.id })]));
  if (!rows.length) rows.push(row(t(lang, 'commission.none')));
  paras.push(t(lang, 'commission.decline'));
  return { title, paras: [t(lang, 'village.board.intro'), ...paras], rows: [...work, row(t(lang, 'commission.title'), [], 'heading'), ...rows] };
}

const MODELS = { sketch: sketchModel, overview: (v) => overviewPanel(v), booth: (v) => boothModel(v.state, v.lang, v.ui.panel.sel), board: boardModel, today: todayModel,  letters: lettersModel, notebook: notebookModel, market: marketModel, cook: cookModel, friends: friendsModel, travel: travelModel, tree: (v) => (v.ui.tree && v.ui.tree.view === 'map' ? treeMapModel(v.state, v.lang, v.ui.tree) : treeModel(v.state, v.lang, v.ui.tree)) };

function panelModel(mode, v) {
  return Object.hasOwn(MODELS, mode) ? MODELS[mode](v) : null;
}

// render/work.js
const PREVIEW_PAPER = [242, 232, 210];
const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0]).join('').toUpperCase();
const layerCellCache = new Map();
const cellsOf = (d, l) => { const k = d.id + '/' + l; if (!layerCellCache.has(k)) layerCellCache.set(k, layerCells(d, l)); return layerCellCache.get(k); };

function workKey(view) {
  const { ui, state, lang, a11y } = view;
  if (ui.mode === 'craft' && ui.craft) {
    const m = ui.craft.machine;
    return ['craft', lang, a11y.cbSafe ? 1 : 0, a11y.reducedMotion ? 1 : 0, ui.craft.kind, m.stage ?? m.stitched?.join(''), m.misses, m.finished ? 1 : 0, JSON.stringify(ui.craft.opts ?? null), m.note ? m.note.kind + m.note.n : '', ui.stitchCursor.x, ui.stitchCursor.y].join('|');
  }
  if (ui.mode === 'home') return ['home', lang, JSON.stringify(houseOf(state).items), houseOf(state).items.map((i) => { const b = boxVerb(state, i); return b ? b.used + '/' + b.total : ''; }).join(','), a11y.cbSafe ? 1 : 0, isOwned(state, 'HO19') ? 'c' : '', ui.home.part, ui.home.sel, ui.home.undo.length, JSON.stringify(craftCounts(state)), wallPieces(state).map((p) => p.id).join(','), isOwned(state, 'HO14') ? 'f' : '', furnitureLookOf(state, 'stool'), isOwned(state, 'HO3') ? 'b' : '', isOwned(state, 'HO6') ? 'l' : ''].join('|');
  return '';
}

function paintedPicture({ ui, lang, a11y, state }) {
  const c = ui.craft, made = craftMade(state, c.kind, c.machine.misses, c.opts, c.sketch);
  return { desc: pictureDesc(made, { seed: state.world.seed, a11y }), alt: t(lang, 'sketch.alt', { name: pieceName(lang, made) }) };
}

function craftModel(view) {
  const { ui, lang, a11y, state } = view;
  const c = ui.craft, m = c.machine, cb = a11y.cbSafe;
  const done = craftDone(c);
  const from = c.sketch ? state.pieces.list.find((p) => p.id === c.sketch) : null;
  const status = [from ? t(lang, 'sketch.craft', { view: viewName(lang, from) }) : '', m.misses > 0 ? t(lang, 'craft.misses', { n: m.misses }) : '', done ? t(lang, 'craft.done.touch') : '', done ? craftResultText(lang, state, c.kind, m.misses, c.opts, c.sketch) : ''].filter(Boolean).join('\n');
  const cue = craftCueText(c, lang);
  const base = {
    id: 'craft', kind: c.kind, title: t(lang, 'craft.title.' + c.kind), status, done, options: craftOptionRows(lang, state, c.opts).map((r) => ({ ...r, action: { type: 'craftOpt', opt: r.opt } })), optionsLabel: t(lang, 'craft.opt.label'), keep: t(lang, 'work.keep'), back: t(lang, 'compact.back'),
    cue: { progress: cue.progress, next: cue.next, note: cue.note, label: t(lang, 'craft.cue.label'), pulse: !a11y.reducedMotion },
    ...(done && from ? { picture: paintedPicture(view) } : {}),
  };
  if (isLayered(c.kind)) {
    const d = m.design;
    return {
      ...base, help: t(lang, 'craft.touch.layered'), layersLabel: t(lang, 'work.layers'), previewLabel: t(lang, 'work.preview'),
      layers: d.layers.map((l, i) => ({ index: i, label: `${i + 1}. ${t(lang, layerKey(d, l))}`, rgb: layerColour(l, cb, d.id), state: i < m.stage ? 'done' : i === m.stage ? 'next' : 'todo', mark: i < m.stage ? t(lang, 'work.printed') : i === m.stage ? t(lang, 'work.next') : '' })),
      preview: { w: d.w, h: d.h, paper: PREVIEW_PAPER, layers: d.layers.slice(0, m.stage).map((l) => ({ rgb: layerColour(l, cb, d.id), cells: cellsOf(d, l) })) },
      grid: null,
    };
  }
  const p = m.pattern;
  const hint = done ? -1 : p.cells.findIndex((x, i) => x !== 0 && !m.stitched[i]);
  const cells = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const i = y * p.w + x;
    cells.push({ x, y, target: p.cells[i], rgb: stitchColour(p.cells[i], cb), stitched: !!m.stitched[i], hint: i === hint, label: t(lang, 'work.cell', { r: y + 1, c: x + 1 }) + (m.stitched[i] ? ', ' + t(lang, 'work.stitched') : p.cells[i] ? ', ' + t(lang, 'work.target') : '') });
  }
  return { ...base, help: t(lang, 'craft.touch.cloth'), gridLabel: t(lang, 'work.grid'), grid: { w: p.w, h: p.h, cells }, layers: null, preview: null };
}

function partLabel(state, lang, it) {
  const name = t(lang, 'part.' + it.kind);
  const look = furnitureLookOf(state, it.kind), shape = lanternShapeOf(state, it);
  if (look === 'fine') return `${name}, ${t(lang, 'home.look.fine', { inlay: t(lang, 'home.inlay.' + FUR_INLAY[state.player.region].shape) })}`;
  if (look !== 'plain') return `${name}, ${t(lang, 'home.look.' + look)}`;
  if (shape !== 'paper') return `${name}, ${t(lang, 'home.lantern.' + shape)}`;
  return name;
}

const thumbOf = (state, view, kind, rot) => ({ kind, rot, o: { region: state.player.region, cb: view.a11y.cbSafe, hc: view.a11y.highContrast, tier: furnitureTier(state), lantern: lanternShapeOf(state, { kind, rot }), cellar: isOwned(state, 'HO19') } });

function homeModel(view) {
  const { ui, state, lang } = view;
  const h = ui.home;
  const sel = h.sel === null ? null : houseOf(state).items.find((i) => i.id === h.sel) ?? null;
  const covered = new Set();
  const items = houseOf(state).items.map((it) => {
    const f = footprint(it);
    for (let dx = 0; dx < f.w; dx++) for (let dy = 0; dy < f.h; dy++) covered.add((it.gy + dy) * HOME_GRID + it.gx + dx);
    const box = boxVerb(state, it);
    return { id: it.id, kind: it.kind, gx: it.gx, gy: it.gy, rot: it.rot, w: f.w, h: f.h, sel: it.id === h.sel, hue: (HOME_PART_IDS.indexOf(it.kind) * 47) % 255, label: partLabel(state, lang, it) + (box ? ` ${box.used}/${box.total}, ${t(lang, 'home.holds.mark')}` : ''), short: initials(t(lang, 'part.' + it.kind)), holds: !!box, thumb: thumbOf(state, view, it.kind, it.rot) };
  });
  const cells = [];
  for (let gy = 0; gy < HOME_GRID; gy++) for (let gx = 0; gx < HOME_GRID; gx++) if (!covered.has(gy * HOME_GRID + gx)) cells.push({ gx, gy, label: t(lang, 'work.cell', { r: gy + 1, c: gx + 1 }) });
  const parts = HOME_PART_IDS.map((id) => {
    const craft = HOME_PARTS[id].craft;
    const stock = craft ? craftStock(state, craft) : null;
    const name = t(lang, 'part.' + id);
    const needsNode = !partOpen(state, id);
    const holds = !!HOME_PARTS[id].box;
    return { id, holds, thumb: thumbOf(state, view, id, 0), holdsText: holds ? t(lang, 'home.holds.mark') : '', label: craft ? `${name} (${stock !== null && stock >= 1 ? stock : t(lang, 'home.locked.short')})` : needsNode ? `${name} (${t(lang, 'home.locked.node')})` : name, armed: h.part === id || (!!HOME_PARTS[id].box && !!sel && sel.kind === id), why: homePartWhy(lang, state, id), disabled: (craft !== null && stock !== null && stock < 1) || needsNode };
  });
  const locked = h.part && ((HOME_PARTS[h.part].craft && craftStock(state, HOME_PARTS[h.part].craft) < 1) || !partOpen(state, h.part));
  const selBox = sel && boxVerb(state, sel);
  const help = selBox ? t(lang, 'work.selected.box', { part: t(lang, 'part.' + sel.kind), used: selBox.used, total: selBox.total }) + ' ' + homePartWhy(lang, state, sel.kind, true) + ' ' + t(lang, 'home.box.keep') : locked ? t(lang, !partOpen(state, h.part) ? 'bar.part.node' : 'bar.part.locked', { part: t(lang, 'part.' + h.part) }) : h.part ? t(lang, 'work.armed', { part: t(lang, 'part.' + h.part) }) + ' ' + homePartWhy(lang, state, h.part, true) : sel ? t(lang, 'work.selected', { part: t(lang, 'part.' + sel.kind) }) + ' ' + homePartWhy(lang, state, sel.kind, true) : t(lang, 'work.nothing'); // phones: the part's purpose beside what to do (the general line and "decoration only" sit under the parts)
  return {
    id: 'home', title: t(lang, 'home.title'), help, back: t(lang, 'compact.back'), partsLabel: t(lang, 'work.parts'), gridLabel: t(lang, 'work.floor'),
    rotate: t(lang, 'work.rotate'), remove: t(lang, 'work.remove'), undo: t(lang, 'work.undo'),
    open: t(lang, 'work.open'), openDisabled: !selBox, rotateDisabled: !sel, removeDisabled: !sel || isBoxKind(sel.kind), removeWhy: sel && isBoxKind(sel.kind) ? t(lang, 'home.box.keep') : '', undoDisabled: h.undo.length === 0,
    grid: { n: HOME_GRID, cells }, items, parts, general: homeGeneralWhy(lang),
    wall: { label: t(lang, 'home.wall.title', { n: wallPieces(state).length, m: wallSlotsOf(state) }), none: t(lang, 'home.wall.none'), items: wallPieces(state).map((p) => ({ id: p.id, label: isOwned(state, 'HO14') ? `${pieceLine(lang, p)}, ${frameWord(lang, p.q)}` : pieceLine(lang, p), rgb: pieceSwatch(p) })) },
  };
}

function workModel(view) {
  if (view.ui.mode === 'craft' && view.ui.craft) return craftModel(view);
  if (view.ui.mode === 'home') return homeModel(view);
  return null;
}

function workbarModel(view) {
  const { ui, state, lang } = view;
  const b = (id, text, action, extra = {}) => ({ id, text, action, disabled: false, reason: '', primary: false, ...extra });
  const back = b('back', t(lang, 'compact.back') + ' (Esc)', { type: ui.mode === 'craft' ? 'craftBack' : 'homeDone' });
  if (ui.mode === 'craft' && ui.craft) {
    const done = craftDone(ui.craft);
    const opts = craftOptionRows(lang, state, ui.craft.opts).map((r) => b('opt-' + r.opt, r.text, { type: 'craftOpt', opt: r.opt }));
    return { label: t(lang, 'bar.label'), status: done ? t(lang, 'craft.done') : '', buttons: [...(done ? [b('keep', t(lang, 'work.keep') + ' (Enter)', { type: 'craftKeep' }, { primary: true }), back] : [back]), ...opts] };
  }
  if (ui.mode === 'home') {
    const h = ui.home;
    const sel = h.sel === null ? null : houseOf(state).items.find((i) => i.id === h.sel) ?? null;
    const locked = h.part && ((HOME_PARTS[h.part].craft && craftStock(state, HOME_PARTS[h.part].craft) < 1) || !partOpen(state, h.part));
    const selBox = sel && boxVerb(state, sel);
    const status = selBox ? t(lang, 'bar.selected.box', { part: t(lang, 'part.' + sel.kind), used: selBox.used, total: selBox.total }) + ' ' + homePartWhy(lang, state, sel.kind) + ' ' + t(lang, 'home.box.keep') : locked ? t(lang, !partOpen(state, h.part) ? 'bar.part.node' : 'bar.part.locked', { part: t(lang, 'part.' + h.part) }) + ' ' + homePartWhy(lang, state, h.part) : h.part ? t(lang, 'bar.armed', { part: t(lang, 'part.' + h.part) }) + ' ' + homePartWhy(lang, state, h.part) : sel ? t(lang, 'bar.selected', { part: t(lang, 'part.' + sel.kind) }) + ' ' + homePartWhy(lang, state, sel.kind) : t(lang, 'bar.nothing') + ' ' + homeGeneralWhy(lang);
    const off = (key, cond) => (cond ? { disabled: true, reason: t(lang, key) } : {});
    return { label: t(lang, 'bar.label'), status, buttons: [
      back,
      b('homeOpen', t(lang, 'work.open') + ' (Enter)', { type: 'homeOpen' }, off('bar.open.off', !selBox)),
      b('homeRotate', t(lang, 'work.rotate') + ' (R)', { type: 'homeRotate' }, off('bar.rotate.off', !sel)),
      b('homeRemove', t(lang, 'work.remove') + ' (X)', { type: 'homeRemove' }, !sel ? off('bar.remove.off', true) : off('bar.remove.box', isBoxKind(sel.kind))),
      b('homeUndo', t(lang, 'work.undo') + ' (Z)', { type: 'homeUndo' }, off('bar.undo.off', h.undo.length === 0)),
    ] };
  }
  return null;
}

// render/arrive.js
const shortName = (full) => String(full).split(',')[0];

const screens = (lang, name, modes) => modes.map((mode) => ({ id: mode, text: t(lang, 'nav.' + mode), label: `${t(lang, 'nav.' + mode)}: ${name}`, event: { type: 'mode', mode } }));

function arrivalModel(arrival, ctx) {
  if (!arrival || (arrival.kind !== 'villager' && arrival.kind !== 'craft' && arrival.kind !== 'kitchen' && arrival.kind !== 'home' && arrival.kind !== 'booth' && arrival.kind !== 'landmark')) return null;
  const { lang, offers, task } = ctx;
  const name = shortName(ctx.name);
  const key = `${arrival.kind}:${arrival.id}`;
  const sketch = (view) => ({ id: 'sketch', text: t(lang, 'sketch.btn'), label: t(lang, 'sketch.btn.label', { name }), event: { type: 'panel', action: { type: 'openSketch', view } } }); // sketching (FR-51): a view from where one stands
  if (arrival.kind === 'landmark') { // its name and what it is, a seat to draw it from, and a button to put the words away
    const text = t(lang, 'landmark.about.' + arrival.id); // the map and the settings are found here (owner 2026-12-23)
    return { key, name, text, label: name, buttons: [sketch('landmark'), ...screens(lang, name, ['overview', 'settings', 'credits']), { id: 'close', text: t(lang, 'arrive.close'), label: `${t(lang, 'arrive.close')}: ${name}`, event: { type: 'closeArrival' } }], say: t(lang, 'arrive.say.landmark', { name, about: text }) };
  }
  if (arrival.kind === 'booth') {
    const shop = SHOP_KINDS.includes(arrival.id), text = t(lang, shop ? 'arrive.browse' : 'arrive.open.' + arrival.id);
    const more = arrival.id === 'board' ? screens(lang, name, ['today', 'tree', 'friends']) : []; // the village's notices: the day, the village tree, the neighbours
    return { key, name, label: t(lang, 'arrive.label', { name }), buttons: [{ id: 'open', text, label: `${text}: ${name}`, event: { type: 'interact', kind: 'booth', id: arrival.id } }, ...more], say: t(lang, shop ? 'arrive.say.booth' : 'arrive.say.door', { name }) };
  }
  const buttons = [];
  const offer = arrival.kind === 'villager' ? openOfferOf(offers, arrival.id, task) : null;
  if (offer) {
    const job = t(lang, 'job.' + offer.kind);
    buttons.push({ id: 'job', text: t(lang, 'friends.accept', { job }), label: t(lang, 'friends.accept', { job }) + ', ' + name, event: { type: 'panel', action: { type: 'acceptJob', index: offer.index } } });
  }
  const verb = t(lang, arrival.kind === 'villager' ? 'arrive.talk' : 'arrive.open');
  buttons.push({ id: 'open', text: verb, label: `${verb}: ${name}`, event: { type: 'interact', kind: arrival.kind, id: arrival.id } });
  const folk = arrival.kind === 'villager' ? ctx.folk : null; // amendment 66
  if (folk?.talk) buttons.push({ id: 'ai', text: folk.short, label: folk.talk, event: { type: 'panel', action: { type: 'aiTalk', id: arrival.id } } });
  if (folk?.bubble) buttons.push({ id: 'mode', text: folk.brief, label: `${folk.mode} (${name})`, event: { type: 'panel', action: { type: 'folkMode', id: arrival.id, mode: folk.next } } });
  if (arrival.kind === 'villager' && (ctx.pieces ?? 0) > 0) buttons.push({ id: 'give', text: t(lang, 'arrive.give'), label: t(lang, 'arrive.give.label', { name }), event: { type: 'panel', action: { type: 'pickGift', id: arrival.id } } });
  if (arrival.kind === 'villager' && (ctx.dishes ?? 0) > 0) buttons.push({ id: 'selldish', text: t(lang, 'arrive.selldish'), label: t(lang, 'arrive.selldish.label', { name }), event: { type: 'panel', action: { type: 'pickSell', id: arrival.id } } });
  if (arrival.kind === 'craft' && ctx.rack) buttons.push({ id: 'rack', text: t(lang, 'piece.rack.open'), label: t(lang, 'piece.rack.label'), event: { type: 'openStorage', tab: 'rack', at: 'rack' } });
  if (arrival.kind === 'craft' && (ctx.sketches ?? 0) > 0) buttons.push({ id: 'paint', text: t(lang, 'sketch.paint'), label: t(lang, 'sketch.paint'), event: { type: 'panel', action: { type: 'openPictures', paint: true } } });
  if (arrival.kind === 'kitchen') {
    if (ctx.gallery) buttons.push({ id: 'gallery', text: t(lang, 'piece.gallery.open'), label: t(lang, 'piece.gallery.label'), event: { type: 'openStorage', tab: 'gallery', at: 'gallery' } });
    if (ctx.board) buttons.push({ id: 'board', text: t(lang, 'arrive.requests'), label: t(lang, 'arrive.requests.label'), event: { type: 'panel', action: { type: 'openPanel', mode: 'board' } } });
  }
  if (arrival.kind === 'home') { // the chest (and the basket by the door, when it holds something) can be reached only here (decision S1)
    buttons.push({ id: 'chest', text: t(lang, 'bag.chest.open'), label: t(lang, 'bag.chest.label'), event: { type: 'openStorage', tab: 'chest' } });
    if (ctx.doorstep) buttons.push({ id: 'doorstep', text: t(lang, 'bag.doorstep.open'), label: t(lang, 'bag.doorstep.label'), event: { type: 'openStorage', tab: 'doorstep' } });
    if (ctx.wall) buttons.push({ id: 'wall', text: t(lang, 'piece.wall.open'), label: t(lang, 'piece.wall.label'), event: { type: 'openStorage', tab: 'wall' } });
    buttons.push(sketch('home'));
    if ((ctx.pictures ?? 0) > 0) buttons.push({ id: 'pictures', text: t(lang, 'sketch.mine'), label: t(lang, 'sketch.mine'), event: { type: 'panel', action: { type: 'openPictures' } } });
    buttons.push(...screens(lang, name, ['bag', 'notebook', 'sit'])); // and what is one's own (owner 2026-12-23)
  }
  const say = t(lang, offer ? 'arrive.say.offer' : arrival.kind === 'villager' ? 'arrive.say.villager' : 'arrive.say.station', { name });
  return { key, name, label: t(lang, 'arrive.label', { name }), buttons, say };
}

// render/pip.js
function windowModeSupported(win) {
  try {
    const api = win && win.documentPictureInPicture;
    return !!api && typeof api.requestWindow === 'function';
  } catch { return false; }
}

function copyStyles(from, to) {
  try {
    if (!to.head || !from.querySelectorAll) return;
    for (const s of from.querySelectorAll('style')) to.head.appendChild(s.cloneNode(true));
  } catch { /* unstyled is better than not opening */ }
}

function createWindowMode(win, { canvas, movables = /** @type {(() => any[]) | null} */ (null), onChange = () => {}, onWindow = () => {} }) {
  let pip = null;
  let homes = []; // [{ el, parent, next, width?, height? }] in the order they were taken out of the page
  const restore = () => {
    if (!pip) return;
    const gone = pip;
    pip = null;
    try { onWindow(gone, false); } catch { /* input forwarding must never block closing */ }
    for (const h of homes.reverse()) {
      try { h.parent.insertBefore(h.el, h.next); } catch { /* the page is gone */ }
      if (h.width !== undefined) { h.el.style.width = h.width; h.el.style.height = h.height; }
    }
    homes = [];
    onChange(false);
  };
  return {
    get supported() { return windowModeSupported(win); },
    get open() { return pip !== null; },
    get window() { return pip; },
    check() { if (pip && pip.closed === true) restore(); },
    async toggle() {
      if (!windowModeSupported(win)) return false;
      if (pip) { try { pip.close(); } catch { /* already closed */ } restore(); return false; }
      try {
        const w = await win.documentPictureInPicture.requestWindow({ width: 480, height: 320 });
        pip = w;
        const body = w.document.body;
        body.style.margin = '0';
        body.style.background = '#1e1e1e';
        const els = movables ? movables().filter(Boolean) : [canvas];
        const whole = movables !== null;
        if (whole) copyStyles(win.document, w.document);
        homes = els.map((el) => ({ el, parent: el.parentNode, next: el.nextSibling, ...(whole ? {} : { width: el.style.width, height: el.style.height }) }));
        if (!whole) { canvas.style.width = '100%'; canvas.style.height = 'auto'; }
        for (const el of els) body.appendChild(el);
        w.addEventListener('pagehide', restore);
        try { onWindow(w, true); } catch { /* the game stays playable from the main tab */ }
        onChange(true);
        return true;
      } catch { pip = null; homes = []; return false; }
    },
  };
}

// audio/synth.js
function karplusStrong({ freq, rate = 22050, seconds = 1.2, seed = 1, decay = 0.996 }) {
  if (!Number.isFinite(freq) || freq <= 0 || freq > rate / 4) throw new RangeError('freq out of range');
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 10) throw new RangeError('seconds out of range');
  const n = Math.round(seconds * rate);
  const period = Math.max(2, Math.round(rate / freq));
  const rnd = mulberry32(seed);
  const line = new Float32Array(period);
  for (let i = 0; i < period; i++) line[i] = (rnd() / 2147483648) - 1;
  const out = new Float32Array(n);
  let idx = 0, peak = 0;
  for (let i = 0; i < n; i++) {
    const a = line[idx];
    const b = line[(idx + 1) % period];
    out[i] = a;
    line[idx] = decay * 0.5 * (a + b);
    idx = (idx + 1) % period;
    peak = Math.max(peak, Math.abs(a));
  }
  const scale = peak > 0 ? 0.85 / peak : 0;
  const fade = Math.max(1, Math.floor(n * 0.05));
  for (let i = 0; i < n; i++) {
    const f = i >= n - fade ? (n - 1 - i) / fade : 1;
    out[i] = Math.max(-1, Math.min(1, out[i] * scale * f));
  }
  return out;
}

function chime({ notes, rate = 22050, seconds = 1, seed = 1 }) {
  if (!Array.isArray(notes) || !notes.length) throw new RangeError('no notes');
  const n = Math.round(seconds * rate);
  const out = new Float32Array(n);
  notes.forEach((nt, k) => {
    const start = Math.round(nt.at * rate);
    const body = karplusStrong({ freq: nt.freq, rate, seconds: Math.max(0.2, seconds - nt.at), seed: seed + k, decay: 0.994 });
    for (let i = 0; i < body.length && start + i < n; i++) out[start + i] += body[i] * (nt.gain ?? 1);
  });
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
  const scale = peak > 0 ? 0.8 / peak : 0;
  const fade = Math.max(1, Math.floor(n * 0.08));
  for (let i = 0; i < n; i++) out[i] = Math.max(-1, Math.min(1, out[i] * scale * (i >= n - fade ? (n - 1 - i) / fade : 1)));
  return out;
}

// audio/voices.js
const SCALES = {
  mekong: [293.66, 329.63, 369.99, 440.0, 493.88],
  halong: [261.63, 293.66, 329.63, 392.0, 440.0],
  sapa: [220.0, 261.63, 293.66, 329.63, 392.0],
  hue: [196.0, 220.0, 246.94, 293.66, 329.63],
};
const VOICES = Object.entries(SCALES).flatMap(([region, notes]) => notes.map((freq, i) => ({ id: `${region}.${i}`, region, freq, seed: hashParts(region, i) })));

function ambientNote(regionId, tick, seed, calm) {
  if (tick % 3 !== 0) return null;
  const r = hashParts('ambient', regionId, seed | 0, Math.floor(tick / 3));
  if (r % (calm ? 2 : 3) !== 0) return null;
  return (r >>> 8) % 5;
}

const SFX = [
  { id: 'sfx.tend', seconds: 0.6, notes: [{ freq: 261.63, at: 0 }] },
  { id: 'sfx.job', seconds: 0.8, notes: [{ freq: 329.63, at: 0 }, { freq: 392.0, at: 0.14 }] },
  { id: 'sfx.coin', seconds: 0.6, notes: [{ freq: 880.0, at: 0, gain: 0.8 }, { freq: 1174.66, at: 0.09, gain: 0.8 }] },
  { id: 'sfx.species', seconds: 1.4, notes: [{ freq: 392.0, at: 0 }, { freq: 493.88, at: 0.16 }, { freq: 587.33, at: 0.32 }, { freq: 783.99, at: 0.48 }] },
  { id: 'sfx.bite', seconds: 0.7, notes: [{ freq: 987.77, at: 0, gain: 0.9 }, { freq: 783.99, at: 0.12, gain: 0.9 }, { freq: 987.77, at: 0.24, gain: 0.9 }] },
  { id: 'sfx.letter', seconds: 1.0, notes: [{ freq: 659.25, at: 0 }, { freq: 523.25, at: 0.2 }] },
];
const SFX_FOR = { tend: 'sfx.tend', job: 'sfx.job', cooked: 'sfx.job', crafted: 'sfx.job', placed: 'sfx.tend', sold: 'sfx.coin', bought: 'sfx.coin', species: 'sfx.species', letter: 'sfx.letter', festival: 'sfx.letter', unlocked: 'sfx.species', friend: 'sfx.letter', gift: 'sfx.letter', talk: 'sfx.tend', bite: 'sfx.bite' };

// audio/engine.js
function createAudioEngine({ out, rate = 22050, seed = 1 }) {
  const samples = new Map(VOICES.map((v) => [v.id, karplusStrong({ freq: v.freq, rate, seconds: 1.4, seed: v.seed })]));
  for (const f of SFX) samples.set(f.id, chime({ notes: f.notes, rate, seconds: f.seconds, seed: 7 }));
  const engine = {
    started: false,
    samplesOf: (id) => samples.get(id),
    unlock() {
      if (engine.started) return;
      engine.started = true;
      out.resume();
      for (const [id, s] of samples) out.load(id, s, rate);
    },
    sfx(kind, { volume, muted }) {
      const id = SFX_FOR[kind];
      if (!engine.started || muted || volume <= 0 || !id || !samples.has(id)) return null;
      out.play(id, Math.min(1, (volume / 100) * 0.7));
      return id;
    },
    tick(regionId, tick, { calm, volume, muted }) {
      if (!engine.started || muted || volume <= 0) return null;
      const i = ambientNote(regionId, tick, seed, calm);
      if (i === null) return null;
      const id = `${regionId}.${i}`;
      if (!samples.has(id)) return null;
      out.play(id, Math.min(1, (volume / 100) * 0.6));
      return id;
    },
  };
  return engine;
}

// audio/webaudio.js
function createWebAudioOut(win) {
  let ctx = null;
  const buffers = new Map();
  return {
    resume() {
      if (!ctx) {
        const C = /** @type {any} */ (win).AudioContext ?? /** @type {any} */ (win).webkitAudioContext;
        if (!C) return;
        ctx = new C();
      }
      if (ctx.state === 'suspended') ctx.resume();
    },
    load(id, samples, rate) {
      if (!ctx) return;
      const b = ctx.createBuffer(1, samples.length, rate);
      b.copyToChannel(samples, 0);
      buffers.set(id, b);
    },
    play(id, gain) {
      const b = buffers.get(id);
      if (!ctx || !b) return;
      const src = ctx.createBufferSource();
      const g = ctx.createGain();
      src.buffer = b;
      g.gain.value = gain;
      src.connect(g);
      g.connect(ctx.destination);
      src.start();
    },
  };
}

// render/bubble.js
const BUBBLE_VERBS = 3;
const tileKey = (gx, gy) => `tile:${gx},${gy}`;

const reasonText = (lang, reason) => t(lang, `tile.why.${reason}`) !== `tile.why.${reason}` ? t(lang, `tile.why.${reason}`) : t(lang, 'tile.why.generic');

function lookText(lang, cls, soil) {
  return [t(lang, `tile.see.${cls}`), soil ? t(lang, `tile.soil.${soil}`) : ''].filter(Boolean).join(' ');
}

const traceLookText = (lang, kind, left) => t(lang, 'trace.look', { name: t(lang, `trace.name.${kind}`), until: t(lang, `trace.until.${left}`) });
const traceMoveHint = (lang, kind) => t(lang, 'trace.move.start', { name: t(lang, `trace.name.${kind}`) });

const verbReasonText = (lang, a) => [((a.reason === 'noTool' && a.tool && t(lang, `tile.why.noTool.${a.tool}`) !== `tile.why.noTool.${a.tool}` ? t(lang, `tile.why.noTool.${a.tool}`) : reasonText(lang, a.reason))), ...(a.away ?? []).map((x) => t(lang, 'away.line', { n: x.n, item: t(lang, 'item.' + x.item), region: t(lang, 'region.' + x.region) }))].join(' ');

function tileBubbleModel(ctx) {
  const { lang, tile, cls, actions } = ctx;
  if (!actions.length) return null;
  const key = tileKey(tile.gx, tile.gy);
  const pk = ctx.picker;
  if (pk) {
    const btns = pk.kind === 'seed'
      ? [...pk.seeds.map((s, i) => { const text = t(lang, 'farm.pick.seed', { crop: s.name, n: s.have }); return { id: 'seed-' + s.crop, text, label: text, disabled: false, reason: '', primary: i === pk.sel, event: { type: 'tileVerb', id: 'plant', gx: tile.gx, gy: tile.gy, crop: s.crop } }; }),
        { id: 'back', text: t(lang, 'farm.pick.back'), label: t(lang, 'farm.pick.back'), disabled: false, reason: '', event: { type: 'tileBack', gx: tile.gx, gy: tile.gy } }]
      : [{ id: 'coppice', text: t(lang, 'farm.coppice.yes'), label: t(lang, 'farm.coppice.yes'), disabled: false, reason: '', primary: true, event: { type: 'tileVerb', id: 'coppice', gx: tile.gx, gy: tile.gy, confirmed: true } },
        { id: 'back', text: t(lang, 'farm.coppice.no'), label: t(lang, 'farm.coppice.no'), disabled: false, reason: '', event: { type: 'tileBack', gx: tile.gx, gy: tile.gy } }];
    const name = t(lang, pk.kind === 'seed' ? 'farm.pick.name' : 'farm.coppice.name');
    const say = pk.kind === 'seed' ? t(lang, 'farm.pick.say', { list: pk.seeds.map((s) => t(lang, 'farm.pick.seed', { crop: s.name, n: s.have })).join(', '), first: pk.seeds[pk.sel ?? 0].name }) : t(lang, 'farm.coppice.say');
    return { key, name, label: t(lang, 'tile.label', { name }), buttons: btns, more: [], moreText: t(lang, 'tile.more'), moreLabel: t(lang, 'tile.more.label'), say };
  }
  const name = ctx.name ?? t(lang, `tile.name.${cls}`);
  const make = (a) => {
    const fishing = a.id === (ctx.fishBoat ? 'fishBoat' : 'fish') && ctx.fish && a.enabled ? ctx.fish : null;
    const own = ctx.ground && ctx.ground !== 'soil' && t(lang, `tile.verb.${a.id}.${ctx.ground}`) !== `tile.verb.${a.id}.${ctx.ground}` ? `tile.verb.${a.id}.${ctx.ground}` : `tile.verb.${a.id}`; // a lotus pot is filled, not worked
    const text = t(lang, fishing ? `tile.verb.fish.${fishing}` : own);
    const why = fishing === 'wait' ? t(lang, 'fish.waiting') : a.enabled ? '' : verbReasonText(lang, a);
    if (fishing === 'wait') return { id: a.id, text, label: `${text}. ${why}`, disabled: true, reason: why, event: { type: 'tileVerb', id: a.id, gx: tile.gx, gy: tile.gy } };
    return {
      id: a.id, text, label: a.enabled ? text : `${text}. ${why}`, disabled: !a.enabled,
      reason: why, event: { type: 'tileVerb', id: a.id, gx: tile.gx, gy: tile.gy },
    };
  };
  const all = actions.map(make);
  const first = all.find((b) => !b.disabled) ?? all[0];
  return {
    key, name, ...(ctx.text ? { text: ctx.text } : {}), label: t(lang, 'tile.label', { name }), buttons: all.slice(0, BUBBLE_VERBS), more: all.slice(BUBBLE_VERBS), moreText: t(lang, 'tile.more'), moreLabel: t(lang, 'tile.more.label'),
    say: t(lang, 'tile.say', { name, verbs: all.map((b) => b.text).join(', '), first: first.text }) + (ctx.text ? ' ' + ctx.text : '') + (ctx.line ? ' ' + ctx.line.say : ''),
    ...(ctx.line ? { line: ctx.line } : {}),
  };
}

// render/aitalk.js
function aiEl(doc, tag, props = {}, kids = []) {
  const e = doc.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'text') e.textContent = v; else if (k === 'className') e.className = v; else e.setAttribute(k, v); }
  for (const kid of kids) e.appendChild(kid);
  return e;
}

function createAiUi(doc, on) {
  const button = (id, fn) => { const b = aiEl(doc, 'button', { type: 'button', id }); b.addEventListener('click', fn); return b; };

  const sTitle = aiEl(doc, 'h3', { id: 'ai-title' });
  const sAbout = aiEl(doc, 'p', { id: 'ai-about' });
  const check = aiEl(doc, 'input', { type: 'checkbox', id: 'set-aiVillagers', 'aria-describedby': 'ai-about' });
  check.addEventListener('change', () => on.onToggle(check.checked));
  const checkLabel = aiEl(doc, 'label', { for: 'set-aiVillagers' });
  const checkRow = aiEl(doc, 'div', { className: 'row' }, [checkLabel, check]);
  const sCount = aiEl(doc, 'p', { id: 'ai-count' });
  const sRaise = button('ai-raise-settings', () => on.onRaise());
  const sForget = button('ai-forget-all', () => on.onForgetAll());
  const sBtns = aiEl(doc, 'div', { className: 'btns' }, [sRaise, sForget]);
  const section = aiEl(doc, 'section', { id: 'ai-settings', 'aria-labelledby': 'ai-title' }, [sTitle, sAbout, checkRow, sCount, sBtns]);

  const title = aiEl(doc, 'h2', { id: 'aitalk-title', tabindex: '-1' });
  const note = aiEl(doc, 'p', { id: 'aitalk-note', className: 'ai-note' });
  const log = aiEl(doc, 'ul', { className: 'ai-log', tabindex: '0', 'aria-labelledby': 'aitalk-title' });
  const doing = aiEl(doc, 'p', { id: 'aitalk-doing' });
  const status = aiEl(doc, 'p', { id: 'aitalk-status', className: 'ai-status' });
  const inputLabel = aiEl(doc, 'label', { for: 'aitalk-input' });
  const input = aiEl(doc, 'textarea', { id: 'aitalk-input', rows: '3', maxlength: '300', 'aria-describedby': 'aitalk-note' });
  const send = () => { if (input.value.trim()) on.onSend(input.value); };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } }); // isComposing: a Vietnamese keyboard's Enter ends the word first
  const stay = (fn) => () => { fn(); input.focus({ preventScroll: true }); };
  const sendBtn = button('aitalk-send', stay(send));
  const cancelBtn = button('aitalk-cancel', stay(() => on.onCancel()));
  const raiseBtn = button('aitalk-raise', stay(() => on.onRaise()));
  const routineBtn = button('aitalk-routine', stay(() => on.onRoutine()));
  const forgetBtn = button('aitalk-forget', stay(() => on.onForget()));
  const closeBtn = button('aitalk-close', () => on.onClose());
  closeBtn.className = 'x-close'; closeBtn.textContent = '\u00d7';
  const count = aiEl(doc, 'p', { id: 'aitalk-count', className: 'ai-note' });
  const dialog = aiEl(doc, 'div', { id: 'aitalk', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'aitalk-title', hidden: '' }, [
    aiEl(doc, 'div', { className: 'dlg-head' }, [title, closeBtn]), note, log, doing, status, inputLabel, input,
    aiEl(doc, 'div', { className: 'btns' }, [sendBtn, cancelBtn, raiseBtn, routineBtn, forgetBtn]), count,
  ]);

  const who = aiEl(doc, 'p', { className: 'ai-who' });
  const words = aiEl(doc, 'p', { className: 'ai-words' });
  const dismiss = button('aisay-close', () => on.onDismiss());
  dismiss.className = 'x-close'; dismiss.textContent = '\u00d7';
  const overlay = aiEl(doc, 'div', { id: 'aisay', role: 'group', hidden: '' }, [aiEl(doc, 'div', { className: 'dlg-head' }, [who, dismiss]), words]);
  overlay.addEventListener('pointerdown', (e) => e.stopPropagation()); // a tap on it is not a walk

  let sKey = '', dKey = '', logKey = '', oKey = '', openFor = '';
  return {
    section, dialog, overlay,
    setSettings(m) {
      const k = JSON.stringify(m);
      if (k === sKey) return;
      sKey = k;
      sTitle.textContent = t(m.lang, 'ai.title');
      sAbout.textContent = t(m.lang, m.available ? 'ai.about' : 'ai.unavailable');
      checkRow.hidden = !m.available;
      check.checked = !!m.on;
      checkLabel.textContent = t(m.lang, 'ai.setting');
      sCount.hidden = sRaise.hidden = !m.on;
      sForget.hidden = !m.available;
      sCount.textContent = t(m.lang, 'ai.counter', { n: m.used, cap: m.cap });
      sRaise.textContent = t(m.lang, 'ai.raise');
      sForget.textContent = t(m.lang, 'ai.forgetall');
    },
    setDialog(m) {
      if (!m) { if (!dialog.hidden) { dialog.hidden = true; openFor = ''; dKey = ''; } return; }
      const opening = dialog.hidden || openFor !== m.id;
      const k = JSON.stringify(m);
      dialog.hidden = false;
      if (k !== dKey) {
        dKey = k;
        title.textContent = t(m.lang, m.trade ? 'ai.dialog.trade' : 'ai.dialog.title', { name: m.name });
        note.textContent = t(m.lang, m.trade ? 'ai.dialog.auto' : 'ai.dialog.note', { name: m.name });
        inputLabel.textContent = t(m.lang, 'ai.input');
        const lk = m.lang + JSON.stringify(m.log);
        if (lk !== logKey) {
          logKey = lk;
          while (log.firstChild) log.removeChild(log.firstChild);
          for (const e of m.log) log.appendChild(aiEl(doc, 'li', { text: e.who === 'did' || e.who === 'saw' ? t(m.lang, 'ai.' + e.who, { text: e.text }) : `${e.who === 'me' ? t(m.lang, 'ai.tag', { name: m.name }) : t(m.lang, 'ai.you')}: ${e.text}` }));
          log.scrollTop = log.scrollHeight;
        }
        log.hidden = !m.log.length;
        doing.hidden = !m.doing; doing.textContent = m.doing;
        status.textContent = m.status;
        sendBtn.textContent = t(m.lang, 'ai.send');
        sendBtn.setAttribute('aria-disabled', m.busy ? 'true' : 'false');
        cancelBtn.textContent = t(m.lang, 'ai.cancel'); cancelBtn.hidden = !m.busy;
        raiseBtn.textContent = t(m.lang, 'ai.raise'); raiseBtn.hidden = m.used < m.cap;
        routineBtn.textContent = t(m.lang, 'ai.routine'); routineBtn.hidden = !m.canRoutine;
        forgetBtn.textContent = t(m.lang, 'ai.forget'); forgetBtn.hidden = !m.canForget;
        closeBtn.setAttribute('aria-label', t(m.lang, 'close'));
        for (const e of [inputLabel, input, sendBtn, count]) e.hidden = !!m.trade;
        if (m.trade) log.hidden = true;
        count.textContent = t(m.lang, 'ai.counter', { n: m.used, cap: m.cap });
      }
      if (opening) { openFor = m.id; dialog.scrollTop = 0; input.value = ''; (m.trade ? closeBtn : input).focus({ preventScroll: true }); }
    },
    clearInput() { input.value = ''; },
    setSpeech(m) {
      const k = m ? m.lang + m.name + '\n' + m.text : '';
      if (k === oKey) return;
      oKey = k;
      overlay.hidden = !m;
      if (!m) return;
      who.textContent = t(m.lang, 'ai.tag', { name: m.name });
      words.textContent = m.text;
      dismiss.setAttribute('aria-label', t(m.lang, 'close'));
      overlay.setAttribute('aria-label', who.textContent);
    },
  };
}

// render/aimarket.js
function mkEl(doc, tag, props = {}, kids = []) {
  const e = doc.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'text') e.textContent = v; else if (k === 'className') e.className = v; else e.setAttribute(k, v); }
  for (const kid of kids) e.appendChild(kid);
  return e;
}
const emptyNode = (e) => { while (e.firstChild) e.removeChild(e.firstChild); };

function createMarketUi(doc, on) {
  const button = (props, fn) => { const b = mkEl(doc, 'button', { type: 'button', ...props }); b.addEventListener('click', fn); return b; };
  function offerList(list, items, lang, keep) {
    emptyNode(list);
    for (const o of items) {
      const kids = [mkEl(doc, 'p', { text: o.text, className: 'ai-offer-text' })];
      const after = (fn) => () => { fn(); keep?.(); };
      if (o.canAccept) kids.push(button({ 'data-accept': String(o.id), className: 'primary', 'aria-label': `${t(lang, 'ai.accept')}: ${o.text}` }, after(() => on.onAccept(o.id))));
      kids.push(button({ 'data-decline': String(o.id), 'aria-label': `${t(lang, o.mine ? 'ai.withdraw' : 'ai.decline')}: ${o.text}` }, after(() => on.onDecline(o.id))));
      if (o.canAccept) kids[1].textContent = t(lang, 'ai.accept');
      kids[kids.length - 1].textContent = t(lang, o.mine ? 'ai.withdraw' : 'ai.decline');
      list.appendChild(mkEl(doc, 'li', {}, kids));
    }
  }

  const purse = mkEl(doc, 'p', { id: 'aim-purse' });
  const garden = mkEl(doc, 'p', { id: 'aim-garden', className: 'ai-note' });
  const offers = mkEl(doc, 'ul', { id: 'aim-offers', className: 'ai-offers' });
  const legend = mkEl(doc, 'legend');
  const side = (prefix) => {
    const label = mkEl(doc, 'span', { className: 'aim-side' });
    const coins = mkEl(doc, 'input', { type: 'number', min: '0', step: '1', inputmode: 'numeric', id: `aim-${prefix}-coins` });
    const item = mkEl(doc, 'select', { id: `aim-${prefix}-item` });
    const qty = mkEl(doc, 'input', { type: 'number', min: '1', step: '1', inputmode: 'numeric', id: `aim-${prefix}-qty`, value: '1' });
    const coinsLabel = mkEl(doc, 'label', { for: coins.getAttribute('id') });
    const itemLabel = mkEl(doc, 'label', { for: item.getAttribute('id') });
    const qtyLabel = mkEl(doc, 'label', { for: qty.getAttribute('id') });
    const row = mkEl(doc, 'div', { className: 'aim-row', role: 'group' }, [label, coinsLabel, coins, itemLabel, item, qtyLabel, qty]);
    const read = () => { const i = item.value, n = Math.floor(Number(qty.value)); return { coins: Math.max(0, Math.floor(Number(coins.value) || 0)), items: i && n > 0 ? { [i]: n } : {} }; };
    const clear = () => { coins.value = ''; item.value = ''; qty.value = '1'; };
    return { row, label, coinsLabel, itemLabel, qtyLabel, item, read, clear };
  };
  const mine = side('give');
  const theirs = side('want');
  const giveBtn = button({ id: 'aim-give' }, () => { on.onGive(mine.read()); mine.clear(); });
  const askBtn = button({ id: 'aim-propose' }, () => { on.onPropose(theirs.read(), mine.read()); }); // the offer is told from the villager's side: what they give is what you want
  const form = mkEl(doc, 'fieldset', { id: 'aim-form' }, [legend, mine.row, theirs.row, mkEl(doc, 'div', { className: 'btns' }, [giveBtn, askBtn])]);
  const result = mkEl(doc, 'p', { id: 'aim-result', className: 'ai-status', role: 'status' });
  const loanList = mkEl(doc, 'ul', { id: 'aim-loans', className: 'ai-offers' });
  const pickRow = (prefix, fn) => {
    const select = mkEl(doc, 'select', { id: `aim-${prefix}-thing` });
    const label = mkEl(doc, 'label', { for: select.getAttribute('id') });
    const b = button({ id: `aim-${prefix}` }, () => fn(select.value));
    return { select, label, b, row: mkEl(doc, 'div', { className: 'aim-row' }, [label, select, b]) };
  };
  const lendRow = pickRow('lend', (v) => on.onLend(v));
  const borrowRow = pickRow('borrow', (v) => on.onBorrow(v));
  const loanLegend = mkEl(doc, 'legend');
  const loanForm = mkEl(doc, 'fieldset', { id: 'aim-loanform' }, [loanLegend, lendRow.row, borrowRow.row]);
  const section = mkEl(doc, 'section', { id: 'aim' }, [purse, garden, offers, result, form, loanList, loanForm]);
  const fill = (row, list) => {
    const was = row.select.value;
    emptyNode(row.select);
    for (const i of list) row.select.appendChild(mkEl(doc, 'option', { value: i.id, text: i.label }));
    if (list.some((i) => i.id === was)) row.select.value = was;
    row.row.hidden = !list.length;
  };

  const boxList = mkEl(doc, 'ul', { className: 'ai-offers' });
  const counter = mkEl(doc, 'span', { id: 'aim-count' });
  const pause = button({ id: 'aim-pause' }, () => on.onPause());
  const box = mkEl(doc, 'div', { id: 'aioffers', role: 'group', hidden: '' }, [boxList, mkEl(doc, 'div', { className: 'aim-bar' }, [counter, pause])]);
  box.addEventListener('pointerdown', (e) => e.stopPropagation()); // a tap on it is not a walk

  let sKey = '', bKey = '', itemKey = '';
  return {
    section, box,
    setSection(m) {
      section.hidden = !m;
      if (!m) { sKey = ''; return; }
      const k = JSON.stringify(m);
      if (k === sKey) return;
      sKey = k;
      purse.textContent = m.purse;
      garden.textContent = m.garden + ' ' + m.can;
      emptyNode(loanList);
      for (const l of m.loans) loanList.appendChild(mkEl(doc, 'li', {}, [button({ 'data-loan': String(l.id) }, () => on.onEnd(l.id))]));
      [...loanList.children].forEach((li, i) => { li.firstChild.textContent = m.loans[i].label; });
      loanList.hidden = !m.loans.length;
      fill(lendRow, m.lendable);
      fill(borrowRow, m.borrowable);
      loanLegend.textContent = t(m.lang, 'ai.lending');
      lendRow.label.textContent = t(m.lang, 'ai.lendWhat'); lendRow.b.textContent = t(m.lang, 'ai.lend');
      borrowRow.label.textContent = t(m.lang, 'ai.borrowWhat', { name: m.name }); borrowRow.b.textContent = t(m.lang, 'ai.borrow');
      offerList(offers, m.offers, m.lang, () => giveBtn.focus({ preventScroll: true }));
      offers.hidden = !m.offers.length;
      result.textContent = m.result;
      legend.textContent = t(m.lang, 'ai.deal');
      mine.label.textContent = t(m.lang, 'ai.youGive'); theirs.label.textContent = t(m.lang, 'ai.youGet', { name: m.name });
      for (const s of [mine, theirs]) { s.coinsLabel.textContent = t(m.lang, 'ai.coins'); s.itemLabel.textContent = t(m.lang, 'ai.item'); s.qtyLabel.textContent = t(m.lang, 'ai.qty'); }
      const ik = m.lang + m.id + JSON.stringify([m.give, m.want]);
      if (ik !== itemKey) {
        itemKey = ik;
        for (const [s, list] of /** @type {[any, any[]][]} */ ([[mine, m.give], [theirs, m.want]])) {
          const was = s.item.value;
          emptyNode(s.item);
          s.item.appendChild(mkEl(doc, 'option', { value: '', text: t(m.lang, 'ai.noitem') }));
          for (const i of list) s.item.appendChild(mkEl(doc, 'option', { value: i.id, text: i.label }));
          s.item.value = was;
        }
      }
      giveBtn.textContent = t(m.lang, 'ai.give');
      askBtn.textContent = t(m.lang, 'ai.propose');
    },
    setBox(m) {
      box.hidden = !m;
      if (!m) { bKey = ''; return; }
      const k = JSON.stringify(m);
      if (k === bKey) return;
      bKey = k;
      offerList(boxList, m.offers, m.lang);
      boxList.hidden = !m.offers.length;
      counter.textContent = m.count;
      pause.hidden = counter.hidden = !m.ai;
      pause.textContent = t(m.lang, m.paused ? 'ai.resume' : 'ai.pause');
      pause.setAttribute('aria-pressed', m.paused ? 'true' : 'false');
      box.setAttribute('aria-label', t(m.lang, 'ai.box'));
    },
  };
}
Object.assign(__shared, { LARGE_SCALE, PIECE_ACTION_TYPES, STYLES, activityJob, activityNote, activityView, arrivalModel, awayTexts, bagLineText, bakeStyle, blit, composeFrame, craftCueText, craftOptionRows, createActivity, createAiUi, createAudioEngine, createDomUi, createKeyboardInput, createLiveRegion, createMarketUi, createPointerInput, createTextLayer, createUi, createWebAudioOut, createWindowMode, crewPose, crewStep, cropName, drawFeedback, drawOverlay, farmFeedback, farmLookText, fishFeedback, folkActivity, headStrip, hintBox, homePartWhy, hudRect, inHint, introKeys, landItems, layoutFor, liveToasts, lookText, onCrossing, panelModel, pictureFrame, pieceItems, pieceLive, pieceLook, pieceName, pieceResultText, playerPose, pushToasts, renderPicture, ripeDayText, roleTradeText, routineDoing, sellAllActions, setPictureSeed, speedFor, storageModel, storeMessage, targetAt, thingWords, tileBubbleModel, tileKey, tileNameOf, towAt, towStep, traceLookText, traceMoveHint, treeResultText, uiReduce, upgradeItems, verbReasonText, waterFeedback, windowModeSupported, workKey, workModel, workbarModel });
});
