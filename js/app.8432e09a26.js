/*! Làng Quê. Copyright (c) 2026 Ly Thanh Phan. All rights reserved. See index.html and LICENSE. */
LQ.chunk('app', '0.0.0-bc7bf1687c', function (__shared) {
'use strict';
const { ASSIST_WAIT_MS, BAIT_ITEM, BAIT_KINDS, CAN_FILLS, CLOUD_BACKUP_KEY, CLOUD_META_KEY, CONTENT, CROPS, CROP_IDS, DISH_IDS, DISH_PRICE, ERASED_KEY, FARM_VERB_IDS, FISH_SPOTS, FISH_VERB_IDS, FOLK_JOBS, FOLK_MODES, FRAME_H, FRAME_W, GEAR_VERB_IDS, GRID, JOBS_PER_DAY, KEY_DIRS, LAND_MAPS, LARGE_SCALE, NODE_BY_ID, PHONE_ZOOM_LEVELS, PHONE_ZOOM_START, PIECE_ACTION_TYPES, REGION_LIST, ROLES, ROUTINE_EVERY, SAVE_STORAGE_KEY, SETTINGS_KEY, SHOP, SITES, SITE_VERB_IDS, SPOT_TILES, STACK_IDS, STARTER_SEEDS, STEP_MS, STYLES, TASK_SPOTS, TOOL_FAMILIES, TRACE_SPOTS, TREE_BRANCHES, TREE_NODES, VILLAGERS, VILLAGER_IDS, ZOOM_LEVELS, a11yOf, actWithResult, activityJob, activityNote, activityView, advanceWorld, aroundVillager, arrivalModel, awayTexts, bagLineText, bagOf, baitUsable, bakeStyle, besideHome, besideStation, blit, boothFrontAt, boothNameKey, boothsOf, boughtToday, cameraCentredOn, canFill, canLend, canOwnerHeld, carriedOf, commonSpots, commonUseAt, composeFrame, containerOfKind, countOf, craftCueText, craftOptionRows, craftQuality, createActivity, createAiUi, createAudioEngine, createBakeCache, createCloudSave, createDomUi, createKeyboardInput, createLiveRegion, createMarketUi, createPointerInput, createSaveStore, createSettingsStore, createState, createTextLayer, createTicker, createUi, createWalker, createWebAudioOut, createWindowMode, crewPose, crewStep, cropName, cycleFocus, dateOf, dayIndex, dayPartOf, dayPhaseOf, daysLeft, dealSide, decode, doneFlags, doorstepOf, drawFeedback, drawOverlay, effectiveMode, emptySide, encode, exhibitionOn, familyOf, farmFeedback, farmLookText, featureCount, feedbackFor, festivalOf, fillPoints, findBesidePath, findPath, fishFeedback, fishSpotAt, fishSpotOfWater, fishSpotsIn, folkActivity, folkCheck, folkCrop, folkCrops, folkOf, folkPrice, freePlaces, goodRegions, groundOf, hasInHand, hasTool, headStrip, hintBox, homeOf, homePartWhy, houseOf, houseTier, hudRect, inHint, introKeys, isMarketDay, isOwned, isReservedTile, isWalking, landItems, layoutFor, lightAt, liveToasts, lookText, modeOf, nextHud, nodeCheck, offerById, offersFor, onCrossing, onScreen, openOfferOf, panelModel, phoneFrame, pictureFrame, pieceItems, pieceLive, pieceLook, pieceName, pieceResultText, placeKey, placesAt, plantableSeeds, playerPose, progressFields, project, pushToasts, readErased, readSaveText, reedsCut, renderPicture, retiredSpots, ripeDayText, roleTradeText, routineAt, routineDoing, routineNeeded, sameDestination, sellAllActions, setKeysShown, setPictureSeed, setSetting, siteAt, siteBuilt, sketchesInBag, speedFor, stationsOf, stepCamera, stepZoom, storageModel, storeMessage, t, targetAt, taskArrive, taskCarry, taskDefFor, taskPlaces, taskTarget, taskValid, tendFeedback, thingKind, thingWords, ticketCost, tileActions, tileBubbleModel, tileClasses, tileKey, tileNameOf, tileRank, timeWordOf, toScreen, toWorld, towAt, towLeg, towStep, towTarget, traceAt, traceChanges, traceLookText, traceMoveHint, traceSpots, travelCheck, treeResultText, uiReduce, upgradeItems, verbReasonText, villagerTileAt, villagersAt, walkable, walkerAdvance, walkerCommand, walkerHalt, walkerReplace, walkerTile, wantsOf, waterFeedback, whyBlocked, whyStepBlocked, windowModeSupported, workKey, workModel, workbarModel, zoomIn } = __shared;
// metrics/sampler.js
const MAX_SAMPLES = 20000;
const GAP_MS = 2000;

function createFrameMeter(capacity = MAX_SAMPLES) {
  let buf = null;
  let active = false, last = -1, count = 0, gaps = 0, gapMs = 0, truncated = false, startTs = -1, lastTs = -1;
  return {
    get active() { return active; },
    start() {
      if (!buf) buf = new Float32Array(capacity);
      active = true; last = -1; count = 0; gaps = 0; gapMs = 0; truncated = false; startTs = -1; lastTs = -1;
    },
    frame(ts) {
      if (!active) return;
      lastTs = ts;
      if (last < 0) { last = ts; startTs = ts; return; }
      const dt = ts - last;
      last = ts;
      if (dt > GAP_MS) { gaps++; gapMs += dt; return; } // the time spent paused is kept, so the report can say where the missing seconds went
      if (count < capacity) /** @type {Float32Array} */ (buf)[count++] = dt;
      else truncated = true;
    },
    stop() {
      active = false;
      const samples = buf ? buf.slice(0, count) : new Float32Array(0);
      return { samples, count, gaps, gapMs, truncated, spanMs: startTs < 0 ? 0 : lastTs - startTs };
    },
  };
}

// metrics/stats.js
const NOMINAL_FRAME_MS = 1000 / 60;

const round1 = (x) => Math.round(x * 10) / 10;

function percentile(sorted, p) {
  const n = sorted.length;
  if (n === 0) return null;
  const rank = Math.ceil((Math.min(100, Math.max(0, p)) / 100) * n);
  return sorted[Math.min(n - 1, Math.max(0, rank - 1))];
}

function medianOf(values) {
  const s = Array.from(values).sort((a, b) => a - b);
  const n = s.length;
  if (n === 0) return null;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}

function bestOf(values) {
  let b = null;
  for (const v of values) if (b === null || v < b) b = v;
  return b;
}

function summariseFrames(samples, count, nominalMs = NOMINAL_FRAME_MS) {
  const n = Math.min(count | 0, samples.length);
  if (n <= 0) return null;
  const a = new Float64Array(n);
  let total = 0, over33 = 0, over50 = 0, missed = 0;
  for (let i = 0; i < n; i++) {
    const v = samples[i];
    a[i] = v;
    total += v;
    if (v > 33) over33++;
    if (v > 50) over50++;
    missed += Math.max(0, Math.round(v / nominalMs) - 1);
  }
  a.sort();
  return {
    frames: n,
    sampledSeconds: Math.round(total / 100) / 10,
    avgFps: round1((n * 1000) / total),
    p50Ms: round1(/** @type {number} */ (percentile(a, 50))),
    p95Ms: round1(/** @type {number} */ (percentile(a, 95))),
    p99Ms: round1(/** @type {number} */ (percentile(a, 99))),
    worstMs: round1(a[n - 1]),
    over33Ms: over33,
    over50Ms: over50,
    droppedPct: round1((missed / (n + missed)) * 100),
  };
}

// metrics/device.js
const DEV_MAX_TEXT = 300;
const devText = (v) => (typeof v === 'string' ? v.slice(0, DEV_MAX_TEXT) : null);
const devNum = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const devInt = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null);


function devMedia(matches, q) {
  try { return typeof matches === 'function' ? !!matches(q) : null; } catch { return null; }
}

function collectDevice(env = {}) {
  const m = env.matches;
  const contrast = m ? (devMedia(m, '(prefers-contrast: more)') ? 'more' : devMedia(m, '(prefers-contrast: less)') ? 'less' : 'no-preference') : null;
  const scheme = m ? (devMedia(m, '(prefers-color-scheme: dark)') ? 'dark' : devMedia(m, '(prefers-color-scheme: light)') ? 'light' : 'no-preference') : null;
  return {
    userAgent: devText(env.userAgent),
    platform: devText(env.platform),
    language: devText(env.language),
    screen: { width: devInt(env.screen?.width), height: devInt(env.screen?.height) },
    devicePixelRatio: devNum(env.devicePixelRatio),
    viewport: { width: devInt(env.viewport?.width), height: devInt(env.viewport?.height) },
    hardwareConcurrency: devInt(env.hardwareConcurrency),
    deviceMemoryGb: devNum(env.deviceMemory),
    maxTouchPoints: devInt(env.maxTouchPoints),
    prefersReducedMotion: m ? devMedia(m, '(prefers-reduced-motion: reduce)') : null,
    prefersContrast: contrast,
    prefersColorScheme: scheme,
    online: typeof env.onLine === 'boolean' ? env.onLine : null,
    displayModeStandalone: m ? devMedia(m, '(display-mode: standalone)') : null,
    localStorage: { available: typeof env.storage?.available === 'boolean' ? env.storage.available : null, saveBytesApprox: devInt(env.storage?.saveBytes) },
    documentPictureInPicture: typeof env.pipSupported === 'boolean' ? env.pipSupported : null,
  };
}

// metrics/events.js
const REGIONS = ['mekong', 'halong', 'sapa', 'hue'];
const TEND_KINDS = ['clearWeeds', 'repairBund', 'plantReed', 'cleanShore', 'plantTree', 'repairChannel', 'tendLotus', 'mendGarden'];
const CRAFTS = ['print', 'cloth', 'silk', 'lacquer'];
const PANELS = ['today', 'letters', 'notebook', 'market', 'cook', 'friends', 'travel', 'craft', 'home', 'bag', 'storage', 'tree', 'settings', 'credits'];
const SETTING_CHANGES = [
  'textSize.normal', 'textSize.large', 'highContrast.on', 'highContrast.off', 'lang.en', 'lang.vi',
  'reducedMotion.on', 'reducedMotion.off', 'cbSafe.on', 'cbSafe.off', 'muted.on', 'muted.off', 'catchAssist.on', 'catchAssist.off', 'dayLight.on', 'dayLight.off', 'aiVillagers.on', 'aiVillagers.off',
];
const REJECT_REASONS = ['closed', 'stock', 'coins', 'locked', 'tickets', 'done', 'missing', 'invalid'];
const JOB_VIAS = ['world', 'shortcut'];
const TREE_BRANCH_WORDS = ['land', 'grove', 'water', 'craft', 'home', 'village'];
const TREE_FAMILY_WORDS = ['tool', 'bag', 'other'];
const TRACE_OPS = ['made', 'moved', 'takenDown', 'expired', 'refreshed'];
const TRACE_KIND_WORDS = ['carryWater', 'hangPrints', 'moveBoat', 'gatherReeds', 'rowBoat', 'dryFish', 'hangSilk', 'mendNet', 'spinThread', 'gatherHerbs', 'mendFence', 'sweepCourtyard', 'trimLotus', 'polishTray', 'lightLamp'];
const FARM_OP_WORDS = ['clear', 'work', 'plant', 'water', 'harvest', 'pullWeed', 'plantSapling', 'waterTree', 'pickFruit', 'prune', 'coppice', 'gather', 'branch'];
const FISH_OP_WORDS = ['cast', 'bite', 'catch', 'net'];
const FISH_WHERE_WORDS = ['bank', 'pier', 'pond', 'boat'];
const BAIT_WORDS = ['grain', 'greens'];
const PIECE_OP_WORDS = ['sell', 'hang', 'takeDown', 'exhibit', 'give', 'commission'];
const DISH_OP_WORDS = ['market', 'stall', 'villager', 'villagerFav'];
const AI_OPS = ['asked', 'replied', 'unreadable', 'failed', 'walk', 'wait', 'follow', 'routine', 'forget', 'decide', 'job', 'offer', 'gift', 'propose', 'accept', 'decline', 'pause', 'lend', 'mode'];
const END_REASONS = ['unload', 'hidden', 'off', 'unknown'];

const int = (min, max) => ({ int: [min, max] });
const num = (min, max) => ({ num: [min, max] });
const maybe = (min, max) => ({ int: [min, max], nullable: true });

const KINDS = {
  tend: { f: { kind: TEND_KINDS }, add: { 'tend.{kind}': 1 }, action: true },
  job: { f: { index: [0, 1, 2], via: JOB_VIAS }, add: { 'job.{index}': 1, 'job.via.{via}': 1 }, action: true },
  trade: { f: { op: ['sell', 'buy', 'stallSell'], qty: int(0, 99) }, add: { 'trade.{op}': 1, 'trade.{op}Qty': 'qty' }, action: true },
  craft: { f: { kind: CRAFTS, stage: ['started', 'completed', 'retried'] }, add: { 'craft.{kind}.{stage}': 1 }, action: true },
  home: { f: { op: ['place', 'remove', 'undo', 'move', 'rotate'] }, add: { 'home.{op}': 1 }, action: true },
  cook: { f: { stage: ['started', 'completed'] }, add: { 'cook.{stage}': 1 }, action: true },
  gift: { f: { fav: ['favourite', 'kind'] }, add: { 'gift.{fav}': 1 }, action: true },
  chat: { f: {}, add: { chat: 1 }, action: true },
  travel: { f: { to: REGIONS }, add: { 'travel.{to}': 1 }, action: true },
  letter: { f: {}, add: { 'letter.read': 1 }, action: true },
  walk: { f: { via: ['tap', 'key'] }, add: { 'walk.{via}': 1 }, action: true },
  click: { f: { target: ['item', 'station', 'villager', 'task'] }, add: { 'click.{target}': 1 }, action: true },
  panel: { f: { panel: PANELS, sec: int(0, 86400), short: int(0, 1) }, add: { 'panel.{panel}.opens': 1, 'panel.{panel}.sec': 'sec', 'panel.{panel}.short': 'short' } },
  sit: { f: { sec: int(0, 86400) }, add: { 'sit.n': 1, 'sit.sec': 'sec' } },
  region: { f: { id: REGIONS, sec: int(0, 86400) }, add: { 'region.{id}.visits': 1, 'region.{id}.sec': 'sec' } },
  hint: { f: { op: ['shown', 'dismissed', 'followed'] }, add: { 'hint.{op}': 1 } },
  arrive: { f: { op: ['shown', 'opened', 'left'] }, add: { 'arrive.{op}': 1 } },
  bag: { f: { op: ['full', 'chest', 'doorstep', 'move', 'collect'] }, add: { 'bag.{op}': 1 } },
  tree: { f: { branch: TREE_BRANCH_WORDS, family: TREE_FAMILY_WORDS }, add: { 'tree.unlock': 1, 'tree.unlock.{branch}': 1, 'tree.unlock.{family}': 1 }, action: true },
  treeview: { f: { view: ['map'] }, add: { 'tree.view.{view}': 1 } },
  trace: { f: { op: TRACE_OPS, kind: TRACE_KIND_WORDS }, add: { 'trace.{op}': 1, 'trace.kind.{kind}': 1 } },
  fish: { f: { op: FISH_OP_WORDS, where: FISH_WHERE_WORDS }, add: { 'fish.{op}': 1, 'fish.where.{where}': 1 }, action: true },
  bait: { f: { kind: BAIT_WORDS }, add: { 'bait.{kind}': 1 }, action: true },
  dish: { f: { op: DISH_OP_WORDS, qty: int(1, 99) }, add: { 'dish.{op}': 1, 'dish.qty.{op}': 'qty' }, action: true },
  piece: { f: { op: PIECE_OP_WORDS, q: [0, 1, 2, 3] }, add: { 'piece.{op}': 1, 'piece.q.{q}': 1 }, action: true },
  farm: { f: { op: FARM_OP_WORDS, n: int(1, 3) }, add: { 'farm.{op}': 1, 'farm.{op}.n': 'n' }, action: true },
  ai: { f: { op: AI_OPS }, add: { 'ai.{op}': 1 } },
  friction: { f: { what: ['clickNothing', 'blockedWalk', 'unreachable', 'decorTap'] }, add: { 'friction.{what}': 1 } },
  rejected: { f: { reason: REJECT_REASONS }, add: { 'rejected.{reason}': 1 } },
  setting: { f: { change: SETTING_CHANGES }, add: { 'setting.{change}': 1 } },
  error: { f: { code: ['script', 'promise', 'other'] }, add: { 'error.{code}': 1 } },
  bake: { f: { region: REGIONS, ms: int(0, 60000) }, add: { 'bake.{region}.n': 1, 'bake.{region}.ms': 'ms' }, max: { 'bake.{region}.maxMs': 'ms' } },
  frames: {
    f: { frames: int(1, 1000000), avgFps: num(0, 1000), p95Ms: num(0, 100000), over33: int(0, 1000000), over50: int(0, 1000000) },
    add: {
      'frames.windows': 1, 'frames.n': 'frames', 'frames.over33': 'over33', 'frames.over50': 'over50',
      'frames.fpsXn': (d) => Math.round(d.avgFps * d.frames), 'frames.p95Xn': (d) => Math.round(d.p95Ms * d.frames),
    },
    max: { 'frames.p95Worst': 'p95Ms' },
  },
};

const PROGRESS_FIELDS = {
  day: int(1, 99999), pressure: maybe(0, 100), species: maybe(0, 99), jobs: maybe(0, 3), played: maybe(0, 1), travel: maybe(0, 1),
  unread: maybe(0, 999), region: maybe(0, 3), p0: maybe(0, 100), p1: maybe(0, 100), p2: maybe(0, 100), p3: maybe(0, 100), earned: int(0, 1000000), spent: int(0, 1000000),
};
const KIND_NAMES = [...Object.keys(KINDS), 'progress'];

function cleanValue(spec, v) {
  if (Array.isArray(spec)) return spec.includes(v) ? v : undefined;
  if (v === null && spec.nullable) return null;
  if (typeof v !== 'number' || !Number.isFinite(v)) return undefined;
  if ('int' in spec) {
    if (!Number.isInteger(v)) return undefined;
    return v >= spec.int[0] && v <= spec.int[1] ? v : undefined;
  }
  return v >= spec.num[0] && v <= spec.num[1] ? Math.round(v * 10) / 10 : undefined;
}

function cleanFields(table, data) {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return null;
  const keys = Object.keys(data);
  if (keys.length !== Object.keys(table).length) return null;
  const out = {};
  for (const k of Object.keys(table)) {
    if (!Object.hasOwn(data, k)) return null;
    const v = cleanValue(table[k], data[k]);
    if (v === undefined) return null;
    out[k] = v;
  }
  return out;
}

const fill = (tpl, d) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(d[k]));
const valueOf = (v, d) => (typeof v === 'number' ? v : typeof v === 'string' ? d[v] : v(d));
const CAP = 1e9;

function eventToCounters(kind, data) {
  if (typeof kind !== 'string' || !Object.hasOwn(KINDS, kind)) return null;
  const k = KINDS[kind];
  const d = cleanFields(k.f, data);
  if (!d) return null;
  const add = Object.entries(k.add ?? {}).map(([tpl, v]) => /** @type {[string, number]} */ ([fill(tpl, d), Math.max(0, Math.min(CAP, Math.round(valueOf(v, d))))]));
  const max = Object.entries(k.max ?? {}).map(([tpl, f]) => /** @type {[string, number]} */ ([fill(tpl, d), Math.max(0, Math.min(CAP, Math.round(d[f])))]));
  return { add, max, action: !!k.action };
}

function counterNames() {
  const add = new Set(), max = new Set();
  for (const k of Object.values(KINDS)) {
    const combos = Object.entries(k.f).reduce((acc, [name, spec]) => {
      const vals = Array.isArray(spec) ? spec : [0];
      return acc.flatMap((c) => vals.map((v) => ({ ...c, [name]: v })));
    }, [{}]);
    for (const c of combos) {
      for (const tpl of Object.keys(k.add ?? {})) add.add(fill(tpl, c));
      for (const tpl of Object.keys(k.max ?? {})) max.add(fill(tpl, c));
    }
  }
  return { add, max };
}

// metrics/report.js
const REPORT_VERSION = 1;
const REPORT_KIND = 'langque-device-report';
const PRIVACY_NOTE = 'No identifiers: no user id, no IP address, no name and no save contents. Produced and kept on this device; nothing is sent anywhere.';
const REPORT_MAX_TEXT = 300;

const BAKE = { runsMs: ['n'], bestMs: 'n', medianMs: 'n' };
const FRAMES = { frames: 'n', sampledSeconds: 'n', avgFps: 'n', p50Ms: 'n', p95Ms: 'n', p99Ms: 'n', worstMs: 'n', over33Ms: 'n', over50Ms: 'n', droppedPct: 'n', gaps: 'n', gapSeconds: 'n', sampledSecondsShort: 'b', truncated: 'b' };
const REPORT_SHAPE = {
  reportVersion: 'n',
  kind: 's',
  build: { id: 's', version: 's' },
  date: 's',
  privacy: 's',
  run: { requestedSampleSeconds: 'n', elapsedSeconds: 'n', completed: 'b', canceled: 'b', bakeRunsPerRegion: 'n' },
  firstPaintMs: 'n',
  bakeMs: { '*': BAKE },
  frames: FRAMES,
  device: {
    userAgent: 's', platform: 's', language: 's',
    screen: { width: 'n', height: 'n' }, devicePixelRatio: 'n', viewport: { width: 'n', height: 'n' },
    hardwareConcurrency: 'n', deviceMemoryGb: 'n', maxTouchPoints: 'n',
    prefersReducedMotion: 'b', prefersContrast: { enum: ['more', 'less', 'no-preference'] }, prefersColorScheme: { enum: ['dark', 'light', 'no-preference'] }, online: 'b', displayModeStandalone: 'b',
    localStorage: { available: 'b', saveBytesApprox: 'n' }, documentPictureInPicture: 'b',
  },
  game: {
    milestone: 's', schemaVersion: 'n', region: { enum: REGIONS }, day: 'n', language: { enum: ['en', 'vi'] }, textSize: { enum: ['normal', 'large'] },
    accessibility: { reducedMotion: 'b', highContrast: 'b', colourBlindSafe: 'b', compactStatusBox: 'b' },
  },
};

function pickShape(value, shape) {
  if (shape !== null && typeof shape === 'object' && !Array.isArray(shape) && Array.isArray(shape.enum)) return shape.enum.includes(value) ? value : null;
  if (shape === 'n') return typeof value === 'number' && Number.isFinite(value) ? value : null;
  if (shape === 's') return typeof value === 'string' ? value.slice(0, REPORT_MAX_TEXT) : null;
  if (shape === 'b') return typeof value === 'boolean' ? value : null;
  if (Array.isArray(shape)) return Array.isArray(value) ? value.slice(0, 64).map((v) => pickShape(v, shape[0])) : [];
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null;
  if (Object.hasOwn(shape, '*')) {
    const out = {};
    for (const k of Object.keys(value)) if (REGIONS.includes(k)) out[k] = pickShape(value[k], shape['*']); // region ids only
    return out;
  }
  const out = {};
  for (const k of Object.keys(shape)) out[k] = pickShape(value[k], shape[k]);
  return out;
}

function bakeSummary(runsMs) {
  const r = runsMs.map(round1);
  return { runsMs: r, bestMs: bestOf(r), medianMs: medianOf(r) };
}

function coarseDate(epochMs) {
  return new Date(epochMs).toISOString().slice(0, 10);
}

function assembleReport(p) {
  const bakeMs = {};
  for (const [id, runs] of Object.entries(p.bakeRuns ?? {})) {
    const nums = Array.isArray(runs) ? runs.filter((x) => typeof x === 'number' && Number.isFinite(x)) : [];
    if (nums.length) bakeMs[id] = bakeSummary(nums);
  }
  return pickShape({
    reportVersion: REPORT_VERSION, kind: REPORT_KIND, build: p.build, date: coarseDate(p.epochMs), privacy: PRIVACY_NOTE,
    run: p.run, firstPaintMs: p.firstPaintMs, bakeMs, frames: p.frames, device: p.device, game: p.game,
  }, REPORT_SHAPE);
}

const safeName = (s) => String(s ?? '').replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 40) || 'unknown';
const reportFilename = (report) => `${REPORT_KIND}-${safeName(report.build?.id)}-${safeName(report.date)}.txt`;

const reportJson = (report) => JSON.stringify(report, null, 2);

const dash = (x, unit = '') => (x === null || x === undefined ? 'n/a' : x + unit);
function reportLines(r) {
  const L = [];
  L.push(`Build ${dash(r.build?.id)} (${dash(r.game?.milestone)}), ${dash(r.date)}, schema ${dash(r.game?.schemaVersion)}`);
  L.push(`Game: ${dash(r.game?.region)}, day ${dash(r.game?.day)}, language ${dash(r.game?.language)}, text ${dash(r.game?.textSize)}`);
  const a = r.game?.accessibility ?? {};
  L.push(`Accessibility: reduced motion ${dash(a.reducedMotion)}, high contrast ${dash(a.highContrast)}, colour-blind ${dash(a.colourBlindSafe)}, compact status ${dash(a.compactStatusBox)}`);
  L.push(`First paint: ${dash(r.firstPaintMs, ' ms')}`);
  for (const [id, b] of Object.entries(r.bakeMs ?? {})) L.push(`Bake ${id}: best ${dash(b.bestMs, ' ms')}, median ${dash(b.medianMs, ' ms')} (runs ${b.runsMs.join(', ')})`);
  const f = r.frames;
  if (f) {
    L.push(`Frames: ${f.frames} in ${dash(f.sampledSeconds, ' s')}, average ${dash(f.avgFps)} fps`);
    if (r.run) L.push(`Run: ${dash(r.run.requestedSampleSeconds, ' s')} requested, ${dash(r.run.elapsedSeconds, ' s')} elapsed, ${dash(f.sampledSeconds, ' s')} sampled, ${dash(f.gapSeconds, ' s')} paused in ${dash(f.gaps)} gap(s)`);
    if (f.sampledSecondsShort === true) L.push('Short sample: less time was sampled than requested (the tab was hidden or the device paused). Repeat the run.');
    L.push(`Frame time: p50 ${dash(f.p50Ms)}, p95 ${dash(f.p95Ms)}, p99 ${dash(f.p99Ms)}, worst ${dash(f.worstMs)} ms`);
    L.push(`Slow frames: ${dash(f.over33Ms)} over 33 ms, ${dash(f.over50Ms)} over 50 ms, dropped ${dash(f.droppedPct, ' %')}`);
  } else L.push('Frames: not sampled');
  const d = r.device ?? {};
  L.push(`Device: ${dash(d.platform)}, ${dash(d.screen?.width)}x${dash(d.screen?.height)} at ${dash(d.devicePixelRatio)}x, viewport ${dash(d.viewport?.width)}x${dash(d.viewport?.height)}`);
  L.push(`CPU threads ${dash(d.hardwareConcurrency)}, memory ${dash(d.deviceMemoryGb, ' GB')}, touch points ${dash(d.maxTouchPoints)}, online ${dash(d.online)}, standalone ${dash(d.displayModeStandalone)}`);
  L.push(`Preferences: reduced motion ${dash(d.prefersReducedMotion)}, contrast ${dash(d.prefersContrast)}, colour scheme ${dash(d.prefersColorScheme)}`);
  L.push(`Storage: available ${dash(d.localStorage?.available)}, save about ${dash(d.localStorage?.saveBytesApprox, ' bytes')}; Picture-in-Picture ${dash(d.documentPictureInPicture)}`);
  L.push(`Browser: ${dash(d.userAgent)}`);
  if (r.run && !r.run.completed) L.push(r.run.canceled ? 'Run canceled: partial results.' : 'Run incomplete.');
  L.push(PRIVACY_NOTE);
  return L;
}

// metrics/runner.js
const BAKE_RUNS = 3;
const SAMPLE_QUICK_S = 15;
const SAMPLE_FULL_S = 120;
const SAMPLE_MIN_S = 1;
const SAMPLE_MAX_S = 600;
const PROGRESS_STEP_MS = 250;
const SHORT_SAMPLE_SHARE = 0.9;

function clampSeconds(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return SAMPLE_FULL_S;
  return Math.min(SAMPLE_MAX_S, Math.max(SAMPLE_MIN_S, Math.round(n)));
}


const runDeviceReport = async (ports, seconds) => {
  const secs = clampSeconds(seconds);
  const canceled = () => !!(ports.isCanceled && ports.isCanceled());
  const progress = ports.onProgress ?? (() => {});
  const bakeRuns = {};
  const total = ports.regions.length * BAKE_RUNS;
  let done = 0;
  progress({ stage: 'bake', done, total });
  bake: for (const id of ports.regions) {
    bakeRuns[id] = [];
    for (let k = 0; k < BAKE_RUNS; k++) {
      if (canceled()) break bake;
      await ports.wait(20); // let the game draw a frame between bakes
      const t0 = ports.now();
      ports.bakeRegion(id); // a fresh bake straight from the style, never the bake cache
      bakeRuns[id].push(ports.now() - t0);
      progress({ stage: 'bake', done: ++done, total });
    }
  }
  let frames = null, elapsedSeconds = null;
  if (!canceled()) {
    ports.meter.start();
    const t0 = ports.now();
    const totalMs = secs * 1000;
    progress({ stage: 'sample', done: 0, total: secs, elapsedMs: 0, totalMs });
    while (!canceled() && ports.now() - t0 < totalMs) {
      await ports.wait(PROGRESS_STEP_MS);
      const e = Math.min(totalMs, ports.now() - t0);
      progress({ stage: 'sample', done: Math.floor(e / 1000), total: secs, elapsedMs: e, totalMs });
    }
    elapsedSeconds = Math.round((ports.now() - t0) / 100) / 10; // wall-clock length of the run, hidden time included
    const m = ports.meter.stop();
    const s = summariseFrames(m.samples, m.count);
    if (s) frames = { ...s, gaps: m.gaps, gapSeconds: Math.round((m.gapMs ?? 0) / 100) / 10, sampledSecondsShort: s.sampledSeconds < secs * SHORT_SAMPLE_SHARE, truncated: m.truncated };
  } else if (ports.meter.stop) ports.meter.stop();
  const wasCanceled = canceled();
  const report = assembleReport({
    build: ports.build, epochMs: ports.epochMs(),
    run: { requestedSampleSeconds: secs, elapsedSeconds, completed: !wasCanceled, canceled: wasCanceled, bakeRunsPerRegion: BAKE_RUNS },
    firstPaintMs: ports.firstPaintMs(), bakeRuns, frames, device: collectDevice(ports.deviceEnv()), game: ports.game(),
  });
  progress({ stage: wasCanceled ? 'canceled' : 'done', done: 1, total: 1 });
  return { report, canceled: wasCanceled };
};

function createReportSession(ports, onChange = () => {}) {
  let cancelFlag = false;
  const s = {
    status: 'idle',
report: null,
progress: null,
    start(seconds) {
      if (s.status === 'running') return Promise.resolve(null);
      cancelFlag = false;
      s.status = 'running'; s.report = null; s.progress = { stage: 'bake', done: 0, total: 1 };
      onChange(s);
      return runDeviceReport({ ...ports, isCanceled: () => cancelFlag, onProgress: (p) => { s.progress = p; onChange(s); } }, seconds).then(
        (r) => { s.report = r.report; s.status = r.canceled ? 'canceled' : 'done'; onChange(s); return r; },
        () => { s.status = 'failed'; onChange(s); return null; },
      );
    },
    cancel() { if (s.status === 'running') cancelFlag = true; },
  };
  return s;
}

// metrics/telemetry.js
const TELEMETRY_KEY = 'langque.telemetry';
const STORE_VERSION = 3;
const READABLE_VERSIONS = [1, 2, 3];
const MAX_RUN = 9999;
const MAX_BYTES = 100000;
const MAX_DAYS = 45;
const MAX_SESSIONS = 25;
const MAX_GAME_DAYS = 120;
const WINDOW_MS = 15000;
const MIN_WINDOW_FRAMES = 30;
const SESSION_GAP_MS = 5 * 60 * 1000;
const MAX_STEP_MS = 60000;
const SHORT_PANEL_MS = 2000;
const MAX_VALUE = 1e9;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const KNOWN = counterNames();

const newDay = () => ({ sessions: 0, sec: 0, c: {}, m: {} });
const GAUGES = ['pressure', 'species', 'jobs', 'played', 'travel', 'unread', 'region', 'p0', 'p1', 'p2', 'p3'];
const newGameDay = () => ({ ...Object.fromEntries(GAUGES.map((f) => [f, null])), earned: 0, spent: 0 });
const hi = (a, b) => (a === null ? b : b === null ? a : Math.max(a, b));
const emptyStore = () => ({ v: STORE_VERSION, seq: 0, run: 1, runDay: 0, life: { sec: 0, firstActionSec: null, firstSpeciesSec: null, baseSpecies: null }, days: {}, sessions: [], gameDays: {} });

const gameDayKey = (run, day) => `${run}:${day}`;
const GAME_DAY_RE = /^(\d{1,4}):(\d{1,5})$/;
function parseGameDayKey(k, legacy) {
  if (legacy) { const day = Number(k); return /^\d{1,5}$/.test(k) && day >= 1 && day <= 99999 ? [1, day] : null; }
  const m = GAME_DAY_RE.exec(k);
  if (!m) return null;
  const run = Number(m[1]), day = Number(m[2]);
  return run >= 1 && run <= MAX_RUN && day >= 1 && day <= 99999 ? [run, day] : null;
}
const byRunDay = (a, b) => a[0] - b[0] || a[1] - b[1];
function gameDayList(store) {
  const out = [];
  for (const k of Object.keys(store.gameDays)) { const p = parseGameDayKey(k, false); if (p) out.push({ run: p[0], day: p[1], g: store.gameDays[k] }); }
  return out.sort((a, b) => a.run - b.run || a.day - b.day);
}

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const nat = (x, max = MAX_VALUE) => (Number.isInteger(x) && x >= 0 && x <= max ? x : 0);
const natOrNull = (x) => (Number.isInteger(x) && x >= 0 && x <= MAX_VALUE ? x : null);

function cleanCounters(raw, names) {
  const out = {};
  if (!isObj(raw)) return out;
  for (const k of Object.keys(raw)) if (names.has(k) && Number.isInteger(raw[k]) && raw[k] >= 0 && raw[k] <= MAX_VALUE) out[k] = raw[k];
  return out;
}

function normalizeStore(raw) {
  if (!isObj(raw) || !READABLE_VERSIONS.includes(raw.v)) return null;
  const legacy = raw.v === 1;
  const s = emptyStore();
  s.seq = nat(raw.seq);
  s.run = legacy ? 1 : Math.max(1, nat(raw.run, MAX_RUN));
  s.runDay = legacy ? 0 : nat(raw.runDay, 99999);
  if (isObj(raw.life)) s.life = { sec: nat(raw.life.sec), firstActionSec: natOrNull(raw.life.firstActionSec), firstSpeciesSec: natOrNull(raw.life.firstSpeciesSec), baseSpecies: natOrNull(raw.life.baseSpecies) };
  if (isObj(raw.days)) {
    for (const d of Object.keys(raw.days).filter((k) => DATE_RE.test(k)).sort().slice(-MAX_DAYS)) {
      const b = raw.days[d];
      if (isObj(b)) s.days[d] = { sessions: nat(b.sessions), sec: nat(b.sec), c: cleanCounters(b.c, KNOWN.add), m: cleanCounters(b.m, KNOWN.max) };
    }
  }
  if (Array.isArray(raw.sessions)) {
    for (const b of raw.sessions.slice(-MAX_SESSIONS)) {
      if (!isObj(b) || !Number.isInteger(b.n) || b.n < 1 || b.n > MAX_VALUE || typeof b.date !== 'string' || !DATE_RE.test(b.date)) continue;
      s.sessions.push({
        n: b.n, date: b.date, sec: nat(b.sec), end: END_REASONS.includes(b.end) ? b.end : null, day: nat(b.day, 99999),
        run: legacy ? 1 : Math.max(1, nat(b.run, MAX_RUN)), region: REGIONS.includes(b.region) ? b.region : '', firstActionSec: natOrNull(b.firstActionSec),
        c: cleanCounters(b.c, KNOWN.add), m: cleanCounters(b.m, KNOWN.max),
      });
    }
  }
  if (isObj(raw.gameDays)) {
    const found = [];
    for (const k of Object.keys(raw.gameDays)) {
      const key = parseGameDayKey(k, legacy);
      const g = raw.gameDays[k];
      if (!key || !isObj(g)) continue;
      const out = newGameDay();
      for (const f of Object.keys(out)) out[f] = GAUGES.includes(f) ? (Number.isInteger(g[f]) && g[f] >= 0 && g[f] <= 99999 ? g[f] : null) : nat(g[f], 1000000000);
      found.push([key, out]);
    }
    found.sort((a, b) => byRunDay(a[0], b[0]));
    for (const [key, out] of found.slice(Math.max(0, found.length - MAX_GAME_DAYS))) s.gameDays[gameDayKey(key[0], key[1])] = out;
    for (const [key] of found) if (key[0] > s.run) s.run = key[0]; // a stored day of a later run than the counter says: the counter catches up
  }
  return s;
}

function fitToCap(store, maxBytes = MAX_BYTES) {
  const dates = Object.keys(store.days).sort();
  for (const d of dates.slice(0, Math.max(0, dates.length - MAX_DAYS))) delete store.days[d];
  if (store.sessions.length > MAX_SESSIONS) store.sessions.splice(0, store.sessions.length - MAX_SESSIONS);
  let text = JSON.stringify(store);
  while (text.length > maxBytes) {
    const days = Object.keys(store.days).sort();
    if (days.length > 1) delete store.days[days[0]];
    else if (store.sessions.length > 1) store.sessions.shift();
    else {
      const gd = gameDayList(store);
      if (gd.length > 1) delete store.gameDays[gameDayKey(gd[0].run, gd[0].day)]; else break;
    }
    text = JSON.stringify(store);
  }
  return text;
}

const sumKeys = (c, test) => Object.entries(c).reduce((a, [k, v]) => (test(k) ? a + v : a), 0);
const isAction = (k) => /^(tend|job|home|gift|travel|walk|click)\./.test(k) || /^dish\.(market|stall|villager|villagerFav)$/.test(k) || k === 'chat' || k === 'letter.read' || k === 'cook.started' || k === 'cook.completed' || /^trade\.(sell|buy|stallSell)$/.test(k) || /^craft\.\w+\.completed$/.test(k);

function totalsOf(c) {
  return {
    actions: sumKeys(c, isAction),
    screens: sumKeys(c, (k) => /^panel\.\w+\.opens$/.test(k)),
    errors: sumKeys(c, (k) => k.startsWith('error.')),
    frames: c['frames.n'] ?? 0,
    fpsAvg: c['frames.n'] ? Math.round(((c['frames.fpsXn'] ?? 0) / c['frames.n']) * 10) / 10 : null,
    p95Mean: c['frames.n'] ? Math.round(((c['frames.p95Xn'] ?? 0) / c['frames.n']) * 10) / 10 : null,
    over33: c['frames.over33'] ?? 0,
  };
}

function allCounters(store) {
  const c = {};
  for (const d of Object.values(store.days)) for (const [k, v] of Object.entries(d.c)) c[k] = Math.min(MAX_VALUE, (c[k] ?? 0) + v);
  return c;
}


function createTelemetry(ports) {
  const { storage, epochMs, mono } = ports;
  const meter = ports.meter ?? createFrameMeter();
  let on = false, paused = false, dirty = false, storageOk = true;
  let store = null;
  let session = null;
  let lastAcct = 0, carryMs = 0, winStart = -1, pausedAt = 0;
  let curMode = null, modeAt = 0, curRegion = null, regionAt = 0;
  let resumeTo = { m: null, r: null };

  function readStored() {
    let raw = null;
    try { raw = storage.getItem(TELEMETRY_KEY); } catch { storageOk = false; return null; }
    if (raw == null) return null;
    try { return normalizeStore(JSON.parse(raw)); } catch { return null; }
  }
  function peek() {
    if (on && store) return store;
    const s = readStored();
    if (!s) return emptyStore();
    return s;
  }
  function persist() {
    if (!on || !store) return;
    const text = fitToCap(store);
    try { storage.setItem(TELEMETRY_KEY, text); storageOk = true; } catch { storageOk = false; }
    dirty = false;
  }
  const dayBucket = () => {
    const date = coarseDate(epochMs());
    return (store.days[date] ??= newDay());
  };
  function account() {
    const now = mono();
    const d = Math.max(0, Math.min(MAX_STEP_MS, now - lastAcct));
    lastAcct = now;
    carryMs += d;
    const whole = Math.floor(carryMs / 1000);
    if (whole <= 0) return;
    carryMs -= whole * 1000;
    session.sec = Math.min(MAX_VALUE, session.sec + whole);
    dayBucket().sec = Math.min(MAX_VALUE, dayBucket().sec + whole);
    store.life.sec = Math.min(MAX_VALUE, store.life.sec + whole);
    dirty = true;
  }
  function apply(r) {
    for (const b of [session, dayBucket()]) {
      for (const [k, v] of r.add) b.c[k] = Math.min(MAX_VALUE, (b.c[k] ?? 0) + v);
      for (const [k, v] of r.max) b.m[k] = Math.max(b.m[k] ?? 0, v);
    }
    dirty = true;
  }
  function startSession() {
    store.seq = Math.min(MAX_VALUE, store.seq + 1);
    session = { n: store.seq, run: store.run, date: coarseDate(epochMs()), sec: 0, end: null, day: 0, region: '', firstActionSec: null, c: {}, m: {} };
    store.sessions.push(session);
    if (store.sessions.length > MAX_SESSIONS) store.sessions.splice(0, store.sessions.length - MAX_SESSIONS);
    dayBucket().sessions += 1;
    paused = false; lastAcct = mono(); carryMs = 0; winStart = -1;
    curMode = null; curRegion = null;
    meter.start();
    persist();
  }

  const secOf = (ms) => Math.max(0, Math.min(86400, Math.round(ms / 1000)));
  function closeMode(now) {
    if (curMode === null) return;
    const ms = now - modeAt;
    const key = curMode;
    curMode = null;
    if (key === 'sit') record('sit', { sec: secOf(ms) });
    else record('panel', { panel: key, sec: secOf(ms), short: ms < SHORT_PANEL_MS ? 1 : 0 });
  }
  function closeRegion(now) {
    if (curRegion === null) return;
    const id = curRegion;
    curRegion = null;
    record('region', { id, sec: secOf(now - regionAt) });
  }
  function flushWindow(restart) {
    const r = meter.stop();
    const s = summariseFrames(r.samples, r.count);
    if (s && s.frames >= MIN_WINDOW_FRAMES) record('frames', { frames: s.frames, avgFps: Math.min(1000, s.avgFps), p95Ms: s.p95Ms, over33: s.over33Ms, over50: s.over50Ms });
    winStart = -1;
    if (restart) meter.start();
  }

  function record(kind, data) {
    if (!on || !session || paused) return false;
    if (kind === 'progress') return progress(data);
    const r = eventToCounters(kind, data);
    if (!r) return false;
    if (r.action && (session.firstActionSec === null || store.life.firstActionSec === null)) {
      account();
      if (session.firstActionSec === null) session.firstActionSec = session.sec;
      if (store.life.firstActionSec === null) store.life.firstActionSec = store.life.sec;
    }
    apply(r);
    return true;
  }
  function progress(data) {
    const d = cleanFields(PROGRESS_FIELDS, data);
    if (!d) return false;
    const g = (store.gameDays[gameDayKey(store.run, d.day)] ??= newGameDay());
    for (const f of ['pressure', 'unread', 'region', 'p0', 'p1', 'p2', 'p3']) if (d[f] !== null) g[f] = d[f];
    for (const f of ['species', 'jobs', 'played', 'travel']) g[f] = hi(g[f], d[f]);
    g.earned = Math.min(MAX_VALUE, g.earned + d.earned); g.spent = Math.min(MAX_VALUE, g.spent + d.spent);
    store.runDay = Math.max(store.runDay, d.day);
    session.run = store.run;
    session.day = Math.max(session.day, d.day);
    const gd = gameDayList(store);
    for (const k of gd.slice(0, Math.max(0, gd.length - MAX_GAME_DAYS))) delete store.gameDays[gameDayKey(k.run, k.day)];
    const life = store.life;
    if (d.species === null) { /* unknown: nothing to learn */ } else if (life.baseSpecies === null) life.baseSpecies = d.species;
    else if (d.species > life.baseSpecies && life.firstSpeciesSec === null) { account(); life.firstSpeciesSec = life.sec; }
    dirty = true;
    return true;
  }

  function pause(reason) {
    if (!on || !session || paused) return;
    account();
    const now = mono();
    resumeTo = { m: curMode, r: curRegion };
    closeMode(now); closeRegion(now);
    flushWindow(false);
    session.end = END_REASONS.includes(reason) ? reason : 'unknown';
    paused = true; pausedAt = epochMs();
    persist();
  }
  function resume() {
    if (!on || !paused) return;
    if (epochMs() - pausedAt > SESSION_GAP_MS) startSession();
    else { session.end = null; paused = false; lastAcct = mono(); carryMs = 0; meter.start(); winStart = -1; }
    const now = mono();
    curMode = resumeTo.m; modeAt = now;
    curRegion = resumeTo.r; regionAt = now;
    if (resumeTo.r) session.region = resumeTo.r;
  }

  return {
    get enabled() { return on; },
    get paused() { return paused; },
    setEnabled(v) {
      if (!!v === on) return;
      if (v) {
        store = readStored() ?? emptyStore();
        for (const s of store.sessions) if (s.end === null) s.end = 'unknown'; // a session of an earlier visit that never said goodbye
        on = true;
        startSession();
      } else {
        pause('off');
        persist();
        on = false; store = null; session = null; paused = false;
        meter.stop();
      }
    },
    record,
    noteSave(info) {
      if (!on || !store || !info) return false;
      const day = Number.isInteger(info.day) ? info.day : 0;
      const other = info.fresh ? store.runDay > 0 : day >= 1 && day < store.runDay;
      if (!other) return false;
      store.run = Math.min(MAX_RUN, store.run + 1);
      store.runDay = 0;
      if (session) session.run = store.run;
      if (store.life.firstSpeciesSec === null) store.life.baseSpecies = null; // the species count starts again with the new game
      dirty = true;
      persist();
      return true;
    },
    mode(m) {
      if (!on || paused) return;
      const key = PANELS.includes(m) || m === 'sit' ? m : null;
      if (key === curMode) return;
      const now = mono();
      closeMode(now);
      curMode = key; modeAt = now;
    },
    region(id) {
      if (!on || paused || !session || !REGIONS.includes(id)) return; // only the four known regions, never any other text
      if (id === curRegion) return;
      const now = mono();
      closeRegion(now);
      curRegion = id; regionAt = now;
      session.region = id;
      dirty = true;
    },
    frame(ts) {
      if (!on || paused) return;
      meter.frame(ts);
      if (winStart < 0) winStart = ts;
      else if (ts - winStart >= WINDOW_MS) { flushWindow(true); account(); if (dirty) persist(); }
    },
    pause,
    resume,
    clear() {
      try { if (storage.removeItem) storage.removeItem(TELEMETRY_KEY); else storage.setItem(TELEMETRY_KEY, ''); } catch { /* nothing more to do */ }
      if (!on) return;
      const m = curMode, r = curRegion;
      meter.stop();
      store = emptyStore();
      startSession();
      const now = mono();
      curMode = m; modeAt = now; curRegion = r; regionAt = now;
      if (r) session.region = r;
      persist();
    },
    flush() { if (on && dirty) { account(); persist(); } },
    snapshot() {
      if (on && session) { account(); }
      return JSON.parse(JSON.stringify(peek()));
    },
    summary() {
      const s = peek();
      const c = allCounters(s);
      const dates = Object.keys(s.days).sort();
      const text = JSON.stringify(s);
      return { on, empty: s.seq === 0 && dates.length === 0, sessions: s.seq, runs: s.run, activeSec: s.life.sec, days: dates.length, from: dates[0] ?? null, to: dates[dates.length - 1] ?? null, ...totalsOf(c), bytes: text.length, capBytes: MAX_BYTES, storageOk };
    },
  };
}

// metrics/export.js
const TELEMETRY_VERSION = 3;
const TELEMETRY_KIND = 'langque-telemetry';
const TELEMETRY_PRIVACY = 'Counts and timings only, kept on this device and sent nowhere by the game. No identifiers: no user id, no IP address, no name, no free text, no save contents. Sessions are numbered 1, 2, 3 and nothing else.';
const EXPORT_NAMES = counterNames();

const counters = (raw, names) => Object.fromEntries(Object.keys(raw).filter((k) => names.has(k)).sort().map((k) => [k, raw[k]]));

function buildExport(store, p) {
  store = normalizeStore(store) ?? emptyStore();
  const dates = Object.keys(store.days).sort();
  const c = allCounters(store);
  const tot = totalsOf(c);
  return {
    reportVersion: TELEMETRY_VERSION,
    kind: TELEMETRY_KIND,
    build: pickShape(p.build, REPORT_SHAPE.build),
    date: coarseDate(p.epochMs),
    dateRange: { from: dates[0] ?? null, to: dates[dates.length - 1] ?? null },
    consent: !!p.consent,
    privacy: TELEMETRY_PRIVACY,
    totals: {
      sessions: store.seq, runs: store.run, activeSeconds: store.life.sec, firstActionSeconds: store.life.firstActionSec, firstSpeciesReturnSeconds: store.life.firstSpeciesSec,
      actions: tot.actions, screensOpened: tot.screens, errors: tot.errors, frames: tot.frames, avgFps: tot.fpsAvg, meanP95FrameMs: tot.p95Mean, slowFramesOver33Ms: tot.over33,
    },
    days: dates.map((d) => ({ date: d, sessions: store.days[d].sessions, seconds: store.days[d].sec, counters: counters(store.days[d].c, EXPORT_NAMES.add), maxima: counters(store.days[d].m, EXPORT_NAMES.max) })),
    sessions: store.sessions.map((s) => ({
      session: s.n, run: s.run, date: s.date, seconds: s.sec, endReason: s.end, gameDayReached: s.day, lastRegion: s.region || null, firstActionSeconds: s.firstActionSec,
      counters: counters(s.c, EXPORT_NAMES.add), maxima: counters(s.m, EXPORT_NAMES.max),
    })),
    gameDays: gameDayList(store).map(({ run, day, g }) => ({ run, gameDay: day, ...g })),
    device: pickShape(p.device, REPORT_SHAPE.device),
  };
}

const telemetryFilename = (x) => `${TELEMETRY_KIND}-${safeName(x.build?.id)}-${safeName(x.date)}.txt`;
const telemetryJson = (x) => JSON.stringify(x, null, 2);

// metrics/buildinfo.js
const BUILD_ID = "0.0.0-bc7bf1687c";
const BUILD_VERSION = "0.0.0";
const BUILD_MILESTONE = "M4";

// ai/prompt.js
const SAY_MAX = 600;
const PLAN_MAX = 300;
const MESSAGE_MAX = 300;
const REPLY_LIMIT = 20000;
const AI_MOVES = ['none', 'walk', 'wait', 'follow', 'routine'];
const AI_ACTIONS = [...AI_MOVES, ...FOLK_JOBS, 'gift', 'offer', 'accept', 'decline', 'lend', 'borrow', 'return', 'recall'];

const quote = (s) => JSON.stringify(String(s)).replace(/\u2028|\u2029/g, ' ');
const times = (e) => (e.n > 1 ? ` (${e.n} times)` : '');
const memoryLine = (e) => (e.who === 'did' ? `- day ${e.d}, you did: ${quote(e.text)}${times(e)}` : e.who === 'saw' ? `- day ${e.d}, you saw: ${quote(e.text)}${times(e)}` : `- day ${e.d}, ${e.who === 'me' ? 'you' : 'the player'} said ${quote(e.text)}`);

function buildPrompt(f) {
  return [
    `You are ${f.name}, a villager in a game set in a small village (${f.region}, Vietnam). The player is a person who lives there too.`,
    '',
    'Facts now:',
    `- Day ${f.day}, ${f.partOfDay}. Season and weather: ${f.season}.`,
    `- You are ${f.you}. You are doing: ${f.doing}.`,
    `- The player is ${f.player}.`,
    `- Near you: ${f.nearby.length ? f.nearby.join('; ') : 'nothing in particular'}.`,
    `- The player's screen is set to ${f.lang}.`,
    `- Your plan: ${f.plan ? quote(f.plan) : 'none'}`,
    'Your log of earlier days (oldest first):',
    ...(f.memory.length ? f.memory.map(memoryLine) : ['- nothing']),
    '',
    ...(f.message === null ? [`Why you are asked now: ${f.event}`] : [`The player's message: ${quote(f.message)}`]),
    '',
    ...(f.trade ? [...f.trade.facts, ''] : []),
    f.trade ? 'What you can do: say something (or "" to say nothing when nobody spoke to you), then at most one of these actions:' : 'What you can do: say something, then at most one of these actions:',
    '- none',
    `- walk, with "to" one of: ${f.places.map((p) => `${p.id} (${p.label})`).join(', ')}`,
    '- wait (stay where you are for a while)',
    '- follow (walk with the player until told otherwise)',
    '- routine (go back to your usual day)',
    ...(f.trade ? [...f.trade.can, ...(f.trade.cannot.length ? ['Not possible now:', ...f.trade.cannot] : [])] : []),
    f.trade ? 'You cannot do anything else. Nothing of the player\'s changes unless the player presses Accept on an offer. The player\'s coins and bag are not shown to you.'
      : 'You cannot do anything else. You cannot touch, give, take or change the player\'s coins, bag, fields, home or anything anyone owns; you have no bag or coins of your own here.',
    '',
    'Reply with one JSON object and nothing else:',
    f.trade ? '{"say": "<your words>", "action": "<one action name>", "to": "<place id for walk; player or a villager id for gift and offer>", "crop": "<for plant>", "item": "<item id for sell and buy>", "qty": <whole number>, "give": {"coins": <n>, "items": {"<item id>": <n>}}, "want": {"coins": <n>, "items": {}}, "offer": <offer number for accept and decline>, "thing": "<for lend and borrow: hoe, can, line or an item id>", "loan": <loan number for return and recall>, "plan": "<your plan in your own words, up to 300 characters>"}'
      : '{"say": "<the words you say to the player>", "action": "none|walk|wait|follow|routine", "to": "<place id, only for walk>", "plan": "<your plan in your own words, up to 300 characters>"}',
  ].join('\n');
}

function* braceSpans(text) {
  let depth = 0, start = -1, inString = false, escaped = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') inString = false;
    } else if (c === '"' && depth > 0) inString = true;
    else if (c === '{') { if (depth++ === 0) start = i; }
    else if (c === '}' && depth > 0 && --depth === 0) yield text.slice(start, i + 1);
  }
}

function tradeArgs(o, action, people) {
  if (action === 'plant') return o.crop === undefined || o.crop === null || o.crop === '' ? {} : CROP_IDS.includes(o.crop) ? { crop: o.crop } : null;
  if (action === 'sell' || action === 'buy') {
    const qty = o.qty === undefined ? 1 : o.qty;
    return STACK_IDS.includes(o.item) && Number.isInteger(qty) && qty > 0 && qty <= 9999 ? { item: o.item, qty } : null;
  }
  if (action === 'gift' || action === 'offer') {
    const to = o.to === undefined ? 'player' : o.to;
    const give = dealSide(o.give ?? (action === 'gift' ? { coins: o.coins, items: o.items ?? (o.item === undefined ? undefined : { [o.item]: o.qty ?? 1 }) } : {}));
    const want = action === 'gift' ? { coins: 0, items: {} } : dealSide(o.want ?? {});
    return (to === 'player' || people.includes(to)) && give && want && !(emptySide(give) && emptySide(want)) ? { to, give, want } : null;
  }
  if (action === 'lend' || action === 'borrow') {
    const to = o.to === undefined ? 'player' : o.to;
    const qty = o.qty === undefined ? 1 : o.qty;
    return (to === 'player' || people.includes(to)) && thingKind(o.thing) && Number.isInteger(qty) && qty > 0 && qty <= 9999 ? { to, thing: o.thing, qty } : null;
  }
  if (action === 'return' || action === 'recall') return Number.isInteger(o.loan) && o.loan > 0 ? { loan: o.loan } : null;
  if (action === 'accept' || action === 'decline') return Number.isInteger(o.offer) && o.offer > 0 ? { offer: o.offer } : null;
  return {};
}

function parseReply(raw, placeIds, { actions = AI_MOVES, people = [], quiet = false } = {}) {
  if (typeof raw !== 'string' || raw.length > REPLY_LIMIT) return { ok: false };
  for (const span of braceSpans(raw)) {
    let o;
    try { o = JSON.parse(span); } catch { continue; }
    if (typeof o.say !== 'string' && !(quiet && o.say === undefined)) continue;
    const say = (o.say ?? '').trim().slice(0, SAY_MAX);
    if (!say && !(quiet && typeof o.action === 'string' && actions.includes(o.action))) continue;
    let action = o.action === undefined ? 'none' : o.action, to = null, note = null, args = null;
    if (!actions.includes(action)) { action = 'none'; note = 'ai.badaction'; }
    if (action === 'walk') {
      if (placeIds.includes(o.to)) to = o.to;
      else { action = 'none'; note = 'ai.badaction'; }
    } else if (!AI_MOVES.includes(action)) {
      args = tradeArgs(o, action, people);
      if (!args) { action = 'none'; note = 'ai.badaction'; }
    }
    return { ok: true, say, action, to, plan: typeof o.plan === 'string' ? o.plan.slice(0, PLAN_MAX) : null, note, ...(args ? { args } : {}) };
  }
  return { ok: false };
}

// ai/talk.js
const CAP_STEP = 30;
const TIMEOUT_MS = 120000;
const GONE = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
const BACKOFF_MS = 60000;
const BACKOFF_MAX_MS = 600000;
const MIN_GAP_MS = 45000;
const SAMPLE_OPTIONS = Object.freeze({ model: 'claude-haiku-5-5', modelTier: 'default', cache: false });

function createTalk({ sample, memory, facts, day, now, setTimer, clearTimer, onReply, onProblem, onChange }) {
  let on = false, used = 0, cap = CAP_STEP, blockedUntil = 0, backoff = 0, lastCall = 0, paused = false;
  let busy = null;
  let generation = 0, revoked = () => {};
  const waitMs = () => Math.max(0, blockedUntil - now());

  function call(key, message, event) {
    const f = facts(key, { message, event });
    const prompt = buildPrompt({ ...f, plan: memory.get(key).plan, memory: memory.get(key).log, message, event });
    if (message !== null) memory.add(key, { d: day(), who: 'player', text: message });
    const ac = new AbortController();
    let why = '', fail = (_e) => {};
    const stopped = new Promise((_r, reject) => { fail = reject; });
    const stop = (reason) => { why = reason; ac.abort(); fail(new Error(reason)); };
    const timer = setTimer(() => stop('ai.timeout'), TIMEOUT_MS);
    const mine = generation;
    const auto = message === null;
    busy = { key, auto, stop };
    lastCall = now();
    used++;
    let answer;
    try { answer = /** @type {any} */ (sample)(prompt, { ...SAMPLE_OPTIONS, signal: ac.signal }); } catch (e) { answer = Promise.reject(e); }
    Promise.race([answer, stopped]).then((r) => {
      if (mine !== generation) return;
      busy = null;
      clearTimer(timer);
      backoff = 0;
      const reply = parseReply(r && r.text, f.places.map((p) => p.id), { ...f.rules, quiet: auto });
      if (!reply.ok) { onProblem(key, { key: 'ai.unreadable' }); onChange(); return; }
      if (reply.say) memory.add(key, { d: day(), who: 'me', text: reply.say });
      if (reply.plan !== null) memory.setPlan(key, reply.plan);
      onReply(key, reply, { auto });
      onChange();
    }).catch((e) => {
      if (mine !== generation) return;
      busy = null;
      clearTimer(timer);
      const code = e && typeof e === 'object' ? e.code : null;
      if (why) onProblem(key, { key: why });
      else if (GONE.includes(code)) { on = false; revoked(); onProblem(key, { key: 'ai.notgranted' }); }
      else if (code === 'rate_limited') {
        backoff = backoff ? Math.min(BACKOFF_MAX_MS, backoff * 2) : BACKOFF_MS;
        blockedUntil = now() + backoff;
        onProblem(key, { key: 'ai.ratelimited', vars: { s: Math.ceil(backoff / 1000) } });
      } else onProblem(key, { key: 'ai.failed' });
      onChange();
    });
    onChange();
  }
  function drop() {
    generation++;
    if (busy) { const b = busy; busy = null; b.stop('ai.cancelled'); }
    onChange();
  }

  return {
    setOn(value) { if (on === !!value) return; on = !!value && !!sample; if (on) lastCall = now(); else drop(); onChange(); },
    send(key, text) {
      const message = String(text ?? '').trim().slice(0, MESSAGE_MAX);
      if (!on || !message || (busy && !busy.auto)) return false;
      if (used >= cap) { onProblem(key, { key: 'ai.capped' }); return false; }
      if (waitMs() > 0) { onProblem(key, { key: 'ai.ratelimited', vars: { s: Math.ceil(waitMs() / 1000) } }); return false; }
      if (busy) drop();
      call(key, message, null);
      return true;
    },
    ready: () => on && !paused && !busy && used < cap && waitMs() <= 0 && now() - lastCall >= MIN_GAP_MS,
    decide(key, event) {
      if (!this.ready()) return false;
      call(key, null, event);
      return true;
    },
    setPaused(value) { paused = !!value; if (paused && busy?.auto) drop(); else onChange(); },
    cancel() { if (busy) busy.stop('ai.cancelled'); },
    drop,
    did(key, text) { memory.add(key, { d: day(), who: 'did', text }); },
    forget(key) { drop(); memory.forget(key); onChange(); },
    raiseCap() { cap += CAP_STEP; onChange(); },
    memoryOf: (key) => memory.get(key),
    status: () => ({ on, busy: busy ? busy.key : null, auto: !!busy?.auto, used, cap, waitMs: waitMs(), paused }),
    onRevoked(fn) { revoked = fn; },
  };
}

// ai/memory.js
const AI_MEMORY_KEY = 'langque.ai';
const LOG_MAX = 40;
const TEXT_MAX = 300;
const WHO_MAX = 32;
const WHO = ['player', 'me', 'did', 'saw'];

const cleanEntry = (e) => (e && WHO.includes(e.who) && typeof e.text === 'string' && Number.isInteger(e.d)
  ? { d: e.d, who: e.who, text: e.text.slice(0, TEXT_MAX), ...(typeof e.k === 'string' ? { k: e.k.slice(0, 40), v: e.v && typeof e.v === 'object' ? e.v : {} } : {}), ...(Number.isInteger(e.n) && e.n > 1 ? { n: e.n } : {}) } : null);
function append(log, entry) {
  const i = entry.k ? log.findIndex((e) => e.d === entry.d && e.who === entry.who && e.k === entry.k && e.text === entry.text) : -1;
  const next = i < 0 ? [...log, entry] : [...log.slice(0, i), ...log.slice(i + 1), { ...entry, n: (log[i].n ?? 1) + 1 }];
  while (next.length > LOG_MAX) {
    let drop = next.findIndex((e) => e.who === 'saw');
    if (drop < 0) drop = next.findIndex((e) => e.who === 'did');
    next.splice(drop < 0 ? 0 : drop, 1);
  }
  return next;
}
function cleanOne(v) {
  const log = v && Array.isArray(v.log) ? v.log.map(cleanEntry).filter(Boolean).slice(-LOG_MAX) : [];
  return { plan: v && typeof v.plan === 'string' ? v.plan.slice(0, TEXT_MAX) : '', log };
}

function createAiMemory(storage) {
  let who = new Map();
  const read = () => { try {
    const raw = JSON.parse(storage.getItem(AI_MEMORY_KEY) ?? 'null');
    if (raw && raw.v === 1 && raw.who && typeof raw.who === 'object') who = new Map(Object.entries(raw.who).slice(0, WHO_MAX).map(([k, v]) => [k, cleanOne(v)]));
  } catch { /* damaged or unavailable: start empty */ } };
  read();
  const write = () => {
    try {
      if (who.size) storage.setItem(AI_MEMORY_KEY, JSON.stringify({ v: 1, who: Object.fromEntries(who) }));
      else storage.removeItem(AI_MEMORY_KEY);
    } catch { /* full or unavailable: kept for this visit only */ }
  };
  const get = (key) => { const v = who.get(key); return v ? { plan: v.plan, log: v.log.map((e) => ({ ...e })) } : { plan: '', log: [] }; };
  const put = (key, v) => { who.set(key, cleanOne(v)); while (who.size > WHO_MAX) who.delete(who.keys().next().value); write(); };
  return {
    reload: read,
    get,
    add(key, entry) { const v = get(key); put(key, { plan: v.plan, log: append(v.log, entry) }); },
    addAll(list) {
      for (const { key, entry } of list) { const v = get(key); who.set(key, cleanOne({ plan: v.plan, log: append(v.log, entry) })); }
      if (list.length) write();
    },
    repair(word) {
      let changed = false;
      for (const v of who.values()) for (const e of v.log) if (e.k && /\{\w+\}/.test(e.text)) { e.text = word(e).slice(0, TEXT_MAX); changed = true; }
      if (changed) write();
    },
    setPlan(key, plan) { put(key, { ...get(key), plan }); },
    forget(key) { if (key === undefined) who.clear(); else who.delete(key); write(); },
  };
}

// ai/chronicle.js
const SEE_WITHIN = 4;
const SEEN_WHAT = {
  tend: 'tend', clear: 'farm', work: 'farm', plant: 'farm', water: 'farm', harvest: 'farm', pullWeed: 'farm', plantSapling: 'farm', waterTree: 'farm', pickFruit: 'farm', cutReeds: 'farm', prune: 'farm', coppice: 'farm',
  gatherBranches: 'gather', gatherBranch: 'gather', cast: 'fish', pull: 'fish', castNet: 'fish', rackHang: 'fish', rackTake: 'fish', pondHarvest: 'fish', fill: 'fill',
  sell: 'sell', stallSell: 'sell', sellDish: 'sell', stallSellDish: 'sell', cook: 'cook', craftDone: 'craft', completeJob: 'job',
};
const regionOfVillager = (id) => Object.keys(VILLAGERS).find((r) => VILLAGERS[r].some((v) => v.id === id));
const nameWords = (who, tr) => (who === 'player' ? tr('log.player') : tr('villager.' + who).split(',')[0]);
const logThing = (thing, tr) => {
  if (typeof thing !== 'string') return '';
  if (thing.startsWith('piece:')) return tr('log.piece');
  for (const k of ['item.', 'dish.', 'log.tool.']) if (tr(k + thing) !== k + thing) return tr(k + thing);
  return thing;
};
const sideNames = (side, tr) => {
  const parts = Object.entries(side?.items ?? {}).filter(([, n]) => n > 0).map(([i, n]) => `${n} ${logThing(i, tr)}`);
  if (side?.coins > 0) parts.push(tr('log.coins', { n: side.coins }));
  return parts.length ? parts.join(', ') : tr('log.nothing');
};
function logText(entry, tr) {
  const v = entry.v ?? {};
  if (!entry.k) return entry.text;
  return tr(entry.k, {
    got: sideNames(v.got, tr), gave: sideNames(v.gave, tr), want: sideNames(v.want, tr), who: v.who ? nameWords(v.who, tr) : '',
    thing: v.thing ? logThing(v.thing, tr) : '', qty: v.qty ?? 1, what: v.what ? tr('log.what.' + v.what) : '',
  });
}

function jobEntry(job, was, now) {
  const got = { coins: Math.max(0, now.coins - was.coins), items: {} };
  const gave = { coins: Math.max(0, was.coins - now.coins), items: {} };
  for (const i of new Set([...Object.keys(was.bag), ...Object.keys(now.bag)])) {
    const d = (now.bag[i] ?? 0) - (was.bag[i] ?? 0);
    if (d > 0) got.items[i] = d; else if (d < 0) gave.items[i] = -d;
  }
  const moved = got.coins || gave.coins || Object.keys(got.items).length || Object.keys(gave.items).length;
  const plotChanged = JSON.stringify(was.plots) !== JSON.stringify(now.plots);
  const done = job.kind === 'water' ? plotChanged : job.kind === 'fill' ? now.can.fill > was.can.fill : job.kind === 'fish' ? now.cast.n !== was.cast.n || now.cast.day !== was.cast.day : moved || plotChanged;
  return done ? { k: 'log.job.' + job.kind, v: { got, gave } } : { k: 'log.job.fail', v: { what: job.kind } };
}

function chronicle(before, after, action, result, near = [], tr = (k) => k) {
  const out = [];
  const day = dayIndex(after) + 1;
  const note = (id, who, k, v = {}) => {
    const region = regionOfVillager(id);
    if (!region) return; // 'player'
    const entry = { d: day, who, k, v, text: '' };
    entry.text = logText(entry, tr);
    out.push({ key: region + '/' + id, entry });
  };
  if (before === after && !(action && result && result.ok)) return out;
  if (before.folk !== after.folk && action?.type !== 'folkStop') {
    for (const was of before.folk.list) {
      const now = after.folk.list.find((x) => x.id === was.id);
      if (!was.job || !now || (now.job && now.job.until === was.job.until && now.job.kind === was.job.kind)) continue;
      const e = jobEntry(was.job, was, now);
      note(was.id, 'did', e.k, e.v);
    }
  }
  if (before.folk !== after.folk && dayIndex(before) !== dayIndex(after)) {
    for (const was of before.folk.list) {
      const now = after.folk.list.find((x) => x.id === was.id);
      if (!now || regionOfVillager(was.id) === after.player.region || (now.bag === was.bag && now.coins === was.coins)) continue;
      const e = jobEntry({ kind: 'work' }, was, now);
      if (e.k === 'log.job.work') note(was.id, 'did', 'log.dayAway', e.v);
    }
  }
  if (before.gear.loans !== after.gear.loans) {
    const parties = (l, k) => { for (const id of [l.owner, l.holder]) note(id, 'did', k + (id === l.owner ? '.owner' : '.holder'), { who: id === l.owner ? l.holder : l.owner, thing: l.thing, qty: l.qty }); };
    for (const l of after.gear.loans) if (!before.gear.loans.some((x) => x.id === l.id)) parties(l, 'log.lent');
    for (const l of before.gear.loans) if (!after.gear.loans.some((x) => x.id === l.id)) parties(l, 'log.back');
  }
  if (!action || !result || result.ok === false) {
    if (!action) for (const o of before.folk.offers) if (o.state === 'asked' && o.by === 'villager' && o.to !== 'player' && !after.folk.offers.some((x) => x.id === o.id)) settled(o, after.gear.loans !== before.gear.loans || changed(o.villager));
    return out;
  }
  function changed(id) { const f = (s) => JSON.stringify(s.folk.list.find((x) => x.id === id)?.bag) + s.folk.list.find((x) => x.id === id)?.coins; return f(before) !== f(after); }
  function settled(o, done) {
    if (!done) { note(o.villager, 'did', 'log.declined', { who: o.to }); note(o.to, 'did', 'log.declined', { who: o.villager }); return; }
    if (o.loan) return;
    note(o.villager, 'did', 'log.traded', { who: o.to, gave: o.give, got: o.want });
    note(o.to, 'did', 'log.traded', { who: o.villager, gave: o.want, got: o.give });
  }
  const offer = (id) => before.folk.offers.find((o) => o.id === id);
  switch (action.type) {
    case 'roleTrade': note(action.villager, 'did', 'log.traded', { who: 'player', gave: result.give, got: result.want }); break;
    case 'talk': note(action.id, 'saw', 'log.talked'); break;
    case 'gift': note(action.id, 'saw', 'log.gift', { thing: action.dish }); break;
    case 'sellDishToVillager': note(action.villager, 'saw', 'log.bought', { thing: action.dish }); break;
    case 'givePiece': note(action.villager ?? action.id, 'saw', 'log.gift', { thing: 'piece:' }); break;
    case 'folkGift': {
      note(action.to, 'did', 'log.received', { who: action.from, got: action.side });
      note(action.from, 'did', 'log.gave', { who: action.to, gave: action.side });
      break;
    }
    case 'folkPropose': {
      if (action.by === 'player') note(action.villager, 'saw', 'log.proposed', { got: action.give, want: action.want });
      else { note(action.villager, 'did', action.loan ? 'log.askedLoan' : 'log.offered', { who: action.to ?? 'player', gave: action.give, want: action.want }); }
      if (result.answer === 'no') note(action.villager, 'did', 'log.declined', { who: 'player' });
      break;
    }
    case 'folkAnswer': { const o = offer(action.id); if (o && (!action.accept || result.done)) settled(o, action.accept === true); else if (o && action.accept) note(o.villager, 'did', 'log.agreed', { who: o.to }); break; }
    case 'offerAccept': { const o = offer(action.id); if (o) settled(o, true); break; }
    case 'offerDecline': { const o = offer(action.id); if (o) note(o.villager, 'saw', 'log.playerDeclined'); break; }
    default: break;
  }
  const what = SEEN_WHAT[action.type];
  if (what && before !== after) for (const id of near) note(id, 'saw', 'log.saw', { what });
  return out;
}

// ai/errand.js
const HOLD_MS = 1500; // the words come first, then the feet
const WAIT_MS = 90000;
const LINGER_MS = 30000;
const AI_BOX = { dx: 22, up: 84, down: 14 };

const manhattan = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const LAND = new Map();
function aiLandTiles(regionId) {
  if (!LAND.has(regionId)) {
    const m = LAND_MAPS[regionId];
    LAND.set(regionId, m ? [...Object.values(m.patches).flatMap((p) => p.tiles), ...m.orchard, ...m.weeds, ...m.twigs] : []);
  }
  return LAND.get(regionId);
}
const isLandTile = (regionId, x, y) => aiLandTiles(regionId).some(([a, b]) => a === x && b === y);
const others = (ctx, id) => ctx.places.filter((p) => !(p.kind === 'villager' && p.id === id));

function errandWorld(ctx, id, errandIds) {
  const occupied = new Set(ctx.places.filter((p) => p.kind === 'villager' && p.id !== id && !errandIds.has(p.id)).map((p) => p.gy * GRID + p.gx));
  return { ...ctx.world, occupied };
}

function protectedPoints(ctx, id) {
  const out = [];
  const add = (/** @type {number[]} */ [gx, gy], /** @type {boolean} */ ground) => { const [x, y] = project(gx, gy, ctx.world.h[gy * GRID + gx]); out.push([x, y, ground ? Infinity : tileRank(gx, gy)]); };
  for (const p of others(ctx, id)) add([p.gx, p.gy], false);
  for (const t of SPOT_TILES) add(t, false);
  for (const t of Object.values(TASK_SPOTS[ctx.regionId] ?? {})) add(t, true);
  for (const t of Object.values(SITES[ctx.regionId] ?? {})) add(t, true);
  for (const t of Object.values(TRACE_SPOTS[ctx.regionId] ?? {}).flat()) add(t, true);
  for (const t of aiLandTiles(ctx.regionId)) add(t, true);
  for (const f of FISH_SPOTS[ctx.regionId] ?? []) if (!f.phases || f.phases.includes(ctx.phase ?? 0)) { add(f.at, true); add(f.water, true); }
  return out;
}

function takesNoTap(ctx, tile, points) {
  const [cx, cy] = project(tile[0], tile[1], ctx.world.h[tile[1] * GRID + tile[0]]);
  const rank = tileRank(tile[0], tile[1]);
  return points.every(([x, y, r]) => [y, y - 18].every((py) => !(Math.abs(x - cx) <= AI_BOX.dx && py >= cy - AI_BOX.up && py <= cy + AI_BOX.down && (r === Infinity || rank > r))));
}

function standCheck(ctx, id, tile, world, points) {
  const [x, y] = tile;
  if (!walkable(world, x, y) || isReservedTile(ctx.regionId, x, y) || isLandTile(ctx.regionId, x, y) || same(tile, ctx.player)) return false;
  if (others(ctx, id).some((p) => p.gx === x && p.gy === y)) return false;
  return takesNoTap(ctx, tile, points) && findBesidePath(world, ctx.player, tile) !== null;
}
const standOk = (ctx, id, tile, errandIds = new Set([id])) => standCheck(ctx, id, tile, errandWorld(ctx, id, errandIds), protectedPoints(ctx, id));

function placeTargets(ctx, id) {
  const region = ctx.regionId;
  const out = stationsOf(region).map((s) => ({ id: s.kind === 'craft' ? 'workshop' : s.kind, key: s.kind === 'craft' ? 'place.craft.' + s.craft : 'place.' + s.kind, tiles: [[s.gx, s.gy]] }));
  out.push({ id: 'plaza', key: 'ai.place.plaza', tiles: [[8, 8], [9, 9]] });
  for (const b of boothsOf(region)) if (b.id === 'market') out.push({ id: 'market', key: boothNameKey(region, b.id), tiles: [b.front] }); // selling and buying is done at the market hall
  if (LAND_MAPS[region]) {
    out.push({ id: 'fields', key: 'ai.place.fields', tiles: Object.values(LAND_MAPS[region].patches).flatMap((p) => p.tiles) });
    out.push({ id: 'orchard', key: 'ai.place.orchard', tiles: LAND_MAPS[region].orchard });
  }
  out.push({ id: 'trees', key: 'ai.place.trees', tiles: commonSpots(region).map((s) => s.stand) });
  out.push({ id: 'water', key: 'ai.place.water', tiles: (FISH_SPOTS[region] ?? []).filter((f) => !f.phases || f.phases.includes(ctx.phase ?? 0)).map((f) => f.at) });
  const groups = new Map();
  for (const [spot, tile] of Object.entries(TASK_SPOTS[region] ?? {})) {
    const group = spot.replace(/\d+$/, '');
    if (!groups.has(group)) groups.set(group, { id: group === 'field' ? 'paddy' : group, key: 'spot.' + spot, tiles: [] });
    groups.get(group).tiles.push(tile);
  }
  out.push(...groups.values());
  for (const p of ctx.places) if (p.kind === 'villager' && p.id !== id) out.push({ id: p.id, key: 'villager.' + p.id, tiles: [[p.gx, p.gy]] });
  out.push({ id: 'player', key: 'ai.place.player', tiles: [ctx.player] });
  return out;
}

function createErrands() {
  const list = new Map();
  const ids = () => new Set(list.keys());
  const homeOf = (ctx, id) => { const v = villagersAt(ctx.regionId, ctx.tick ?? 0, [ctx.player]).find((p) => p.id === id); return v ? [v.gx, v.gy] : null; };
  function entry(ctx, id) {
    let e = list.get(id);
    if (e && e.region === ctx.regionId) return e;
    const p = ctx.places.find((q) => q.kind === 'villager' && q.id === id);
    if (!p) return null;
    e = { region: ctx.regionId, kind: 'wait', w: createWalker([p.gx, p.gy]), hold: 0, left: 0, to: null };
    return e;
  }
  const goTile = (e, world, tile) => { const r = walkerCommand(e.w, world, { type: 'goTo', target: { type: 'tile', gx: tile[0], gy: tile[1] } }); e.w = r.w; return !r.cue; };
  function goNear(ctx, id, e, goals) {
    const world = errandWorld(ctx, id, ids().add(id));
    const points = protectedPoints(ctx, id);
    const from = walkerTile(e.w);
    const all = [];
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      let near = Infinity;
      for (const g of goals) near = Math.min(near, manhattan([x, y], g));
      all.push({ tile: [x, y], score: near * 100 + manhattan([x, y], from) });
    }
    all.sort((a, b) => a.score - b.score);
    for (const { tile } of all) {
      if (!standCheck(ctx, id, tile, world, points)) continue;
      if (same(tile, from)) return true;
      if (findPath(world, from, tile) && goTile(e, world, tile)) return true;
    }
    return false;
  }
  function start(ctx, id, kind, patch) {
    const e = entry(ctx, id);
    if (!e) return null;
    Object.assign(e, { kind, hold: 0, left: 0, to: null, stay: false }, patch);
    e.w = { ...e.w, path: [], then: null, queued: null };
    return e;
  }
  const idleOrOk = (ctx, id, index, tile) => !same(tile, ctx.player) && ([0, 1].some((part) => same(tile, villagerTileAt(ctx.regionId, index, part))) || standOk(ctx, id, tile, ids()));

  return {
    walk(ctx, id, to, hold = 0) {
      const target = placeTargets(ctx, id).find((t) => t.id === to);
      if (!target) return false;
      const e = start(ctx, id, 'walk', { to, hold });
      if (!e || !goNear(ctx, id, e, target.tiles)) return false;
      list.set(id, e);
      return true;
    },
    post(ctx, id, to) {
      if (!this.walk(ctx, id, to)) return false;
      list.get(id).stay = true;
      return true;
    },
    wait(ctx, id) { const e = start(ctx, id, 'wait', { left: WAIT_MS }); if (e) list.set(id, e); return !!e; },
    follow(ctx, id, hold = 0) { const e = start(ctx, id, 'follow', { hold, to: 'player' }); if (e) list.set(id, e); return !!e; },
    routine(ctx, id, hold = 0) { if (!list.has(id)) return false; return !!start(ctx, id, 'return', { hold }); },
    advance(ctx, dtMs, instant, held = null) {
      const events = [];
      for (const [id, e] of [...list]) {
        if (e.region !== ctx.regionId) { list.delete(id); continue; }
        if (id === held) continue;
        if (e.hold > 0) { e.hold -= dtMs; continue; }
        const world = errandWorld(ctx, id, ids());
        e.w = walkerAdvance(e.w, world, dtMs, instant).w;
        if (isWalking(e.w) && !(e.kind === 'follow' && e.w.dest && manhattan(e.w.dest, ctx.player) > 4)) continue;
        const at = walkerTile(e.w);
        const index = ctx.places.find((p) => p.kind === 'villager' && p.id === id)?.index ?? 0;
        if (e.kind === 'walk' && e.stay) e.kind = 'stay';
        else if (e.kind === 'walk') { e.kind = 'linger'; e.left = LINGER_MS; events.push({ type: 'arrived', id, to: e.to }); }
        else if (e.kind === 'stay') { if (!idleOrOk(ctx, id, index, at)) goNear(ctx, id, e, [at]); }
        else if (e.kind === 'wait' || e.kind === 'linger') {
          e.left -= dtMs;
          if (e.left <= 0) { events.push({ type: 'waited', id, of: e.kind }); e.kind = 'return'; }
          else if (!idleOrOk(ctx, id, index, at)) goNear(ctx, id, e, [at]); // the player is on the spot, or something there is wanted: step aside
        } else if (e.kind === 'follow') {
          const where = ctx.player.join(); // look for a new place only when the player has moved: where no near tile is free, that search would run every frame
          if ((manhattan(at, ctx.player) > 3 && e.sought !== where) || same(at, ctx.player)) { e.sought = where; goNear(ctx, id, e, [ctx.player]); }
        } else {
          const home = homeOf(ctx, id);
          if (!home || same(at, home) || !goTile(e, world, home)) list.delete(id);
        }
      }
      return events;
    },
    doing: (id) => list.get(id)?.kind ?? null,
    targetOf: (id) => list.get(id)?.to ?? null,
    tileOf: (id) => (list.has(id) ? walkerTile(list.get(id).w) : null),
    walkerOf: (id) => list.get(id)?.w ?? null,
    ids: () => [...list.keys()],
    drop: (id) => { list.delete(id); },
    clear: () => list.clear(),
  };
}
const blockersFor = (ctx, errands) => ctx.places.filter((p) => p.kind === 'villager' && errands.doing(p.id) === null).map((p) => p.id);

// ai/situation.js
const steps = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const PARTS = ['morning', 'midday', 'evening'];
const targetWords = (target, tr) => tr(target.key).split(',')[0].replace(/\s+(số\s+)?\d+$/, '');

function situation(ctx, id, v) {
  const { tr, tile } = v;
  const targets = placeTargets(ctx, id);
  const spots = targets.filter((t) => t.id !== 'player' && !t.key.startsWith('villager.'));
  const where = (at) => {
    let best = null, d = Infinity;
    for (const t of spots) for (const s of t.tiles) if (steps(at, s) < d) { d = steps(at, s); best = t; }
    return best ? `near ${targetWords(best, tr)} (${d} steps)` : 'in the village';
  };
  const nearby = targets.filter((t) => t.id !== 'player' && t.tiles.some((s) => steps(tile, s) <= 4)).map((t) => (t.key.startsWith('villager.') ? tr(t.key) : targetWords(t, tr)));
  return {
    name: tr('villager.' + id), region: tr('region.' + ctx.regionId), day: v.day, partOfDay: PARTS[v.part] ?? PARTS[0],
    season: tr(`phase.${ctx.regionId}.${ctx.phase}`), lang: v.lang, you: where(tile), doing: v.doing,
    player: `${where(ctx.player)}, ${steps(tile, ctx.player)} steps from you`, nearby: [...new Set(nearby)],
    places: targets.map((t) => ({ id: t.id, label: t.id === 'player' ? 'the player' : targetWords(t, tr) })),
  };
}

// ai/trade.js
function sideWords(side, tr) {
  const parts = Object.entries(side.items).map(([i, n]) => `${n} ${i} (${tr('item.' + i) === 'item.' + i ? tr('dish.' + i) : tr('item.' + i)})`);
  if (side.coins) parts.push(`${side.coins} coins`);
  return parts.length ? parts.join(', ') : 'nothing';
}
const nameOf = (id, tr) => tr('villager.' + id).split(',')[0];
const loanWords = (l) => (l.qty > 1 ? `${l.qty} ${l.thing}` : l.thing);
function offerWords(o, me, tr) {
  if (o.loan) {
    const who = (w) => (w === 'player' ? 'the player' : w === me ? 'you' : nameOf(w, tr));
    return `- offer ${o.id}: ${who(o.loan.from)} would lend ${who(o.loan.to)} ${loanWords(o.loan)}; ${o.state === 'asked' && (o.by === 'player' ? o.villager === me : o.to === me) ? 'it waits for your accept or decline' : 'no answer yet'}.`;
  }
  if (o.by === 'player') return o.state === 'asked' ? `- offer ${o.id}: the player asks you to give ${sideWords(o.give, tr)} and will give you ${sideWords(o.want, tr)}. It waits for your accept or decline.` : `- offer ${o.id}: you agreed to the player's deal (you give ${sideWords(o.give, tr)}, you get ${sideWords(o.want, tr)}); the player has yet to confirm.`;
  if (o.villager === me) return `- offer ${o.id}: you offered ${o.to === 'player' ? 'the player' : nameOf(o.to, tr)} ${sideWords(o.give, tr)} for ${sideWords(o.want, tr)}; no answer yet.`;
  return `- offer ${o.id}: ${nameOf(o.villager, tr)} offers you ${sideWords(o.give, tr)} for ${sideWords(o.want, tr)}. It waits for your accept or decline.`;
}
const offersOf = (state, id) => state.folk.offers.filter((o) => o.villager === id || o.to === id);
const asks = (state, id) => state.folk.offers.some((o) => o.state === 'asked' && (o.by === 'player' ? o.villager === id : o.to === id));

const neighbours = (state, id) => VILLAGERS[state.player.region].map((v) => v.id).filter((v) => v !== id);

function roleFacts(state, id, tr) {
  const r = routineAt(id, state.world.tick);
  return [
    `Your role in the village: ${tr('role.' + ROLES[id].role)}. Today is a ${r.kind} day. At this hour you would usually be: ${tr('role.doing.' + r.doing)}.`,
    `Your usual day: the garden at sunrise, your work by day (the market on market day, rest on the rest day), the plaza in the evening, rest at night.`,
    `- This season you want: ${wantsOf(state, id).join(', ')}.`,
  ];
}

function tradeFacts(state, id, tr) {
  const v = folkOf(state, id);
  if (!v) return null;
  const day = dayIndex(state);
  const market = isMarketDay(day);
  const bag = sideWords({ coins: 0, items: v.bag }, tr);
  const garden = v.plots.map((p, i) => {
    if (!p) return `plot ${i + 1} empty`;
    const c = folkCrop(state, p);
    return `plot ${i + 1} ${p.crop}, ${c.ripe ? 'ripe' : `${c.daysLeft} days to go`}${p.wet ? ', watered' : ''}`;
  }).join('; ');
  const prices = Object.keys(v.bag).filter((i) => folkPrice(state, i) > 0).map((i) => `${i} ${folkPrice(state, i)}`);
  const shop = market ? `The shop is open today and charges: ${Object.entries(SHOP).filter(([i]) => goodRegions(i).includes(state.player.region)).map(([i, d]) => `${i} ${d.buy} coins${d.per > 1 ? ` for ${d.per}` : ''}`).join(', ')}.` : `The shop is closed today; it opens on market day, in ${(6 - (day % 7) + 7) % 7} days.`;
  const offers = offersOf(state, id);
  const facts = [
    ...roleFacts(state, id, tr),
    'Your own things:',
    `- You have ${v.coins} coins. In your bag: ${bag}. Your bag has no limit.`,
    `- Your garden: ${garden}. In season to plant: ${folkCrops(state).map((c) => `${c} (seed ${CROPS[c].seed})`).join(', ') || 'nothing'}.`,
    `- In hand: ${['hoe', 'can', 'line'].filter((f) => hasInHand(state, id, f)).join(', ') || 'no tools'}. ${canOwnerHeld(state, id) ? `The can holds ${canFill(state, id)} of ${CAN_FILLS} waterings.` : ''}`,
    ...state.gear.loans.filter((l) => l.owner === id || l.holder === id).map((l) => (l.holder === id ? `- loan ${l.id}: you have ${loanWords(l)} borrowed from ${l.owner === 'player' ? 'the player' : nameOf(l.owner, tr)}.` : `- loan ${l.id}: you lent ${loanWords(l)} to ${l.holder === 'player' ? 'the player' : nameOf(l.holder, tr)}.`)),
    `- The market pays you today${market ? ' (market day, full price)' : ' (not market day, half price)'}: ${prices.length ? prices.join(', ') : 'nothing you carry has a price'}.`,
    `- ${shop}`,
    `- Other villagers here: ${neighbours(state, id).map((n) => `${n} (${nameOf(n, tr)})`).join(', ')}.`,
    offers.length ? 'Offers pending:' : 'Offers pending: none.',
    ...offers.map((o) => offerWords(o, id, tr)),
  ];
  const can = [];
  const cannot = [];
  const what = {
    plant: 'plant, with "crop": sow one seed in an empty plot', water: 'water: water one plot', harvest: 'harvest: gather one ripe plot', fish: 'fish: cast your line once',
    fill: 'fill: fill your watering can at the well',
    pick: 'pick: pick the fruit of one common tree (they belong to no one)', trim: 'trim: prune one common tree (1 wood)', sow: 'sow: plant a sapling of yours as a common tree',
    work: 'work: do a piece of the work of your role (it adds to what you can trade)',
    wood: 'wood: pick up one fallen branch (1 wood)', reeds: 'reeds: cut 1 reed', sell: 'sell, with "item" and "qty": sell from your bag at the market', buy: 'buy, with "item" and "qty" (packets): buy at the shop',
  };
  for (const kind of FOLK_JOBS) {
    const item = kind === 'sell' ? Object.keys(v.bag).find((i) => folkPrice(state, i) > 0) : kind === 'buy' ? Object.keys(SHOP).find((i) => goodRegions(i).includes(state.player.region) && SHOP[i].buy <= v.coins) ?? 'sapling' : undefined;
    const why = kind === 'sell' && !item ? 'nothing in your bag has a price' : folkCheck(state, v, { kind, item, qty: 1 });
    if (why) cannot.push(`- ${kind}: ${why}`); else can.push(`- ${what[kind]}`);
  }
  can.push('- gift, with "to" and "give": give coins or items of yours (the player has to accept it)');
  can.push('- offer, with "to", "give" (what you hand over) and "want" (what you get): propose a sale, a purchase or an exchange');
  can.push('- lend or borrow, with "to" and "thing": lend a tool or item of yours, or ask to borrow one (it stays the owner\'s)');
  if (state.gear.loans.some((l) => l.holder === id)) can.push('- return, with "loan": give a borrowed thing back');
  if (state.gear.loans.some((l) => l.owner === id)) can.push('- recall, with "loan": take your lent thing back');
  if (asks(state, id)) can.push('- accept or decline, with "offer": answer an offer that waits for you');
  return { facts, can, cannot };
}
const tradeRules = (state, id) => ({ actions: AI_ACTIONS, people: neighbours(state, id) });

function tradeAction(id, reply) {
  const { action, args } = reply;
  if (FOLK_JOBS.includes(action)) return { type: 'folkStart', villager: id, job: { kind: action, ...args } };
  if (action === 'gift') return args.to === 'player' ? { type: 'folkPropose', villager: id, to: 'player', by: 'villager', give: args.give, want: args.want } : { type: 'folkGift', from: id, to: args.to, side: args.give };
  if (action === 'offer') return emptySide(args.want) && args.to !== 'player' ? { type: 'folkGift', from: id, to: args.to, side: args.give } : { type: 'folkPropose', villager: id, to: args.to, by: 'villager', give: args.give, want: args.want };
  if (action === 'lend') {
    const terms = { from: id, thing: args.thing, qty: args.qty };
    return args.to === 'player' ? { type: 'folkPropose', villager: id, to: 'player', by: 'villager', loan: terms } : { type: 'folkLend', from: id, to: args.to, thing: args.thing, qty: args.qty };
  }
  if (action === 'borrow') return { type: 'folkPropose', villager: id, to: args.to, by: 'villager', loan: { from: args.to, thing: args.thing, qty: args.qty } };
  if (action === 'return' || action === 'recall') return { type: 'loanEnd', id: args.loan, villager: id };
  if (action === 'accept' || action === 'decline') return { type: 'folkAnswer', villager: id, id: args.offer, accept: action === 'accept' };
  return null;
}

// ai/agenda.js
function createAgenda() {
  const asked = new Map();
  const rest = new Map();
  let turn = 0;
  return {
    next(ids, tick, free, urgent) {
      const open = ids.filter((id) => free(id) && (urgent(id) || !(rest.get(id) > tick)));
      open.sort((a, b) => Number(urgent(b)) - Number(urgent(a)) || (asked.get(a) ?? 0) - (asked.get(b) ?? 0));
      return open[0] ?? null;
    },
    asked(id) { asked.set(id, ++turn); rest.delete(id); },
    rest(id, until) { rest.set(id, until); },
  };
}

// ai/rounds.js
function createRounds() {
  const sent = new Map(); // id -> { key, ok, place }: where each was last sent
  return {
    step(errands, ctx, state) {
      for (const { id } of VILLAGERS[ctx.regionId]) {
        if (effectiveMode(state, id) !== 'auto') { sent.delete(id); continue; }
        const job = folkOf(state, id)?.job; // picking, pruning and planting are done among the common trees
        const place = job && ['pick', 'trim', 'sow'].includes(job.kind) ? 'trees' : routineAt(id, state.world.tick).place;
        const key = `${ctx.regionId}:${place}`, was = sent.get(id);
        if (was && was.key === key && (!place || !was.ok || errands.doing(id) !== null)) continue;
        let ok = true;
        if (place) ok = errands.post(ctx, id, place);
        else if (was?.place) errands.routine(ctx, id);
        sent.set(id, { key, ok, place });
      }
    },
    pose(errands, state, id) {
      if (effectiveMode(state, id) !== 'auto') return null;
      const r = routineAt(id, state.world.tick), doing = errands.doing(id);
      return (r.place ? doing === 'stay' : doing === null && r.slot === 'night') ? r.act : null;
    },
  };
}

// main.js
setKeysShown(!window.matchMedia?.('(pointer: coarse)').matches);
const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('game'));
canvas.width = FRAME_W;
canvas.height = FRAME_H;
canvas.tabIndex = 0;
const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
const textLayer = createTextLayer(document, canvas); // the words of each frame, at the screen's own resolution

let storage = null;
try { storage = window.localStorage; } catch { storage = null; }
const noStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const store = createSaveStore(storage ?? noStorage);
const settingsStore = createSettingsStore(storage ?? noStorage);
const storedAtBoot = (() => { try { return storage?.getItem(SAVE_STORAGE_KEY) ?? null; } catch { return null; } })();
const loadedSave = store.load();
const freshGame = !loadedSave && store.unreadable === null; // no save yet: a new game starts (the telemetry run counter counts it). A save that cannot be read is not that (amendment 74)
let state = actWithResult(loadedSave ?? createState(1), { type: 'wildEnsure' }).state; // a start or a load lays the region's first wild fallen branches when it has none yet (sim/wild.js)
let choosing = freshGame;
let restarted = false; // a new game was started from Settings in this visit (FR-49)
let oldErasedHere = false; // a new game was started on another device and the old one removed here: still to be said
const boot = { raw: storedAtBoot, fresh: freshGame };
let settings = settingsStore.load();
let lookingOnline = choosing && settings.onlineSave && !!(/** @type {any} */ (window).claude);
let ui = createUi({ introSeen: settings.introSeen, choose: choosing });

const tendState = { idx: 0 };

const errands = createErrands();
const aiMemory = createAiMemory(storage ?? noStorage);
aiMemory.repair((e) => logText(e, (k, v) => t('en', k, v))); // entries stored before 2026-12-23 kept their blanks unfilled
let aiCalls = null;
let speech = null;
const aiStatus = new Map();
const agenda = createAgenda();
let marketResult = null, capSaid = false;

let walker = createWalker();
let world = null, worldKey = '', worldRegion = '';
let camera = { x: 0, y: 0 }, camSnap = true;
let walkCue = null; // { gx, gy, born }: where a click could not go, shown for a moment
let places = [], walkWorld = null, occKey = '';
let focusKey = null; // keyboard focus on a place (I or Tab to cycle, Enter to go)
let focusPeek = false; // zoomed in, the camera looks at a place just chosen with I or Tab when it is out of view, until the villager is sent anywhere
let lastBlockedSay = -1e9;
let lastWalkMs = performance.now();
let hoverKey = '';
let moving = null;
const CUE_MS = 700;
const bakes = createBakeCache(bakeStyle);
const ticker = createTicker({ nowMs: () => performance.now() });
const keyboard = createKeyboardInput(window, (e) => villageKey(e));
const pointer = createPointerInput(window, canvas);
const live = createLiveRegion(document);
const audio = createAudioEngine({ out: createWebAudioOut(window) });
const SPEED_LABELS = { 500: '0.5x', 1000: '1x', 2000: '2x' };
const TEXT = { mekong: [20, 18, 16], halong: [38, 46, 48], sapa: [240, 236, 225], hue: [250, 224, 130] };

let saidAt = -1e9;
const say = (text) => { saidAt = performance.now(); live.say(text); };
function sayHomePart(prev) {
  const kind = ui.home.part !== prev.part && ui.home.part ? ui.home.part : ui.home.sel !== prev.sel && ui.home.sel !== null ? houseOf(state).items.find((i) => i.id === ui.home.sel)?.kind : null;
  if (kind) say(t(settings.lang, 'part.' + kind) + '. ' + homePartWhy(settings.lang, state, kind));
}
const nowMs = () => performance.now();

let toasts = [];
let pulse = null;
let lastSfx = '';
let hintSaid = false;
function feedback(entries) {
  if (!entries.length) return;
  toasts = pushToasts(toasts, entries, nowMs());
  for (const e of entries) {
    say(e.text);
    lastSfx = audio.sfx(e.kind, { volume: settings.volume, muted: settings.muted }) ?? lastSfx;
  }
}
function dismissHint(how = 'dismissed') {
  if (settings.tendHintSeen) return;
  settings = setSetting(settings, 'tendHintSeen', true);
  settingsStore.save(settings);
  tel.record('hint', { op: how });
}
const hintShown = () => ui.mode === 'play' && !settings.tendHintSeen;
function onTend(kind) {
  const spot = tendKinds().indexOf(kind);
  if (spot >= 0 && !retiredSpots(state.player.region).includes(spot)) pulse = { spot, born: nowMs() };
  dismissHint('followed');
  feedback([tendFeedback(kind, settings.lang)]);
}
function setMode(mode) { queue.push({ type: 'mode', mode }); }
const queue = [];
const shellEl = document.getElementById('shell');
const stageEl = /** @type {HTMLElement} */ (document.getElementById('stage'));
let rafWin = window, rafHandle = 0;
const schedule = () => { rafHandle = rafWin.requestAnimationFrame(frame); };
function retarget(w) { try { rafWin.cancelAnimationFrame(rafHandle); } catch { /* that window is gone */ } rafWin = w; schedule(); }
const windowMode = createWindowMode(window, {
  canvas,
  movables: () => dom.movables(),
  onWindow: (w, open) => {
    if (open) {
      dom.setHost(w.document);
      keyboard.attach(w); pointer.attach(w);
      w.addEventListener('keydown', unlockAudio, { capture: true }); w.addEventListener('pointerdown', unlockAudio, { capture: true });
      w.addEventListener('resize', resize);
      dom.render(settings.lang, settings);
      resize();
      retarget(w);
    } else {
      keyboard.detach(w); pointer.detach(w);
      try { w.removeEventListener('resize', resize); w.removeEventListener('keydown', unlockAudio, { capture: true }); w.removeEventListener('pointerdown', unlockAudio, { capture: true }); } catch { /* gone */ }
      dom.setHost(null);
      dom.render(settings.lang, settings);
      resize();
      retarget(window);
    }
  },
  onChange: (open) => { dom.setWindowOpen(open, settings.lang); say(t(settings.lang, open ? 'ann.window' : 'ann.window.closed')); if (!open) canvas.focus({ preventScroll: true }); },
});
let layout = layoutFor(window.innerWidth, window.innerHeight);
const SPEED_CYCLE = [500, 1000, 2000];
function changeSetting(key, value) {
  const before = settings;
  settings = setSetting(settings, key, value);
  if (settings === before) return;
  settingsStore.save(settings);
  if (key === 'lang') say(t(settings.lang, 'ann.lang'));
  if (key === 'hud') dom.setStatusOpen(value === 'full'); // a phone shows one line unless the whole box is asked for
  if (key === 'aiVillagers') aiApply();
  if (key === 'onlineSave') void cloud?.setOn(settings.onlineSave);
  if (key === 'telemetry' && !settings.telemetry) void cloud?.drop('telemetry');
  dom.render(settings.lang, settings);
  if (key === 'telemetry') telConsent(settings.telemetry);
  else { noteSetting(key); refreshTelView(); } // the export text box follows what was just counted
}
const dom = createDomUi(document, {
  onQuick: (ev) => queue.push(ev),
  onHint: () => dismissHint(),
  onHud: () => queue.push({ type: 'cycleHud' }),
  onHere: () => queue.push({ type: 'here' }),
  onVillage: (region) => beginGame(/** @type {any} */ (region)),
  onCode: { exportCode: () => encode(state), check: (code) => checkCode(code), load: (code) => loadCode(code) },
  onNewGame: () => newGame(),
  onLetter: () => queue.push({ type: 'key', key: 'Enter' }),
  onArrive: (ev) => queue.push(ev),
  onStore: (ev) => queue.push(ev),
  windowSupported: windowModeSupported(window),
  onWindow: () => { void windowMode.toggle(); },
  onPanel: (action) => queue.push({ type: 'panel', action }),
  onWork: (action) => queue.push(action.type === 'craftKeep' ? { type: 'key', key: 'Enter' } : action.type === 'craftBack' ? { type: 'key', key: 'Escape' } : { type: 'work', action }),
  onSetting: changeSetting,
  onMode: setMode,
  onTelemetry: {
    copy: () => { void copyTelemetry(); },
    selected: (ok) => sayExportSelected(ok),
    download: () => saveTelemetryFile(),
    remove: () => { tel.clear(); void cloud?.drop('telemetry'); say(t(settings.lang, 'tel.ann.deleted')); refreshTelView({ notice: 'tel.ann.deleted' }); },
  },
  onReport: {
    run: (seconds) => { void reportSession.start(seconds); setMode('play'); }, // the game stays playable while frames are sampled
    cancel: () => reportSession.cancel(),
    copy: () => { void copyReport(); },
    selected: (ok) => sayExportSelected(ok),
    download: () => saveReportFile(),
  },
});
if (store.unreadable !== null) dom.setSaveProblem(store.unreadable); // nothing is written over it (save/save.js)
dom.render(settings.lang, settings);
if (choosing) dom.setStart({ waiting: lookingOnline });
const meter = createFrameMeter();
let reportSeen = 'idle', reportSampling = false, reportFocusPending = '';
const storageFacts = () => {
  let raw = null, available = false;
  try { raw = storage ? storage.getItem(SAVE_STORAGE_KEY) : null; available = !!storage; } catch { available = false; }
  return { available, saveBytes: raw ? raw.length : 0 }; // only the size, never the contents
};
const deviceEnv = () => {
  const n = /** @type {any} */ (navigator);
  return {
    userAgent: n.userAgent, platform: n.platform, language: n.language, hardwareConcurrency: n.hardwareConcurrency, deviceMemory: n.deviceMemory, maxTouchPoints: n.maxTouchPoints, onLine: n.onLine,
    screen: { width: window.screen.width, height: window.screen.height }, devicePixelRatio: window.devicePixelRatio, viewport: { width: window.innerWidth, height: window.innerHeight },
    matches: (q) => window.matchMedia(q).matches, pipSupported: windowModeSupported(window), storage: storageFacts(),
  };
};
const gameFacts = () => ({
  milestone: BUILD_MILESTONE, schemaVersion: state.schema, region: state.player.region, day: dayIndex(state) + 1, language: settings.lang, textSize: settings.textSize,
  accessibility: { reducedMotion: settings.reducedMotion, highContrast: settings.highContrast, colourBlindSafe: settings.cbSafe, compactStatusBox: settings.hudCompact },
});
function onReportChange(rs) {
  const lang = settings.lang;
  const rep = rs.report;
  dom.setReport({ status: rs.status, progress: rs.progress, lines: rep ? reportLines(rep) : [], json: rep ? reportJson(rep) : '', copyFailed: false, notice: '' });
  if (rs.status === 'running' && reportSeen !== 'running') { reportSampling = false; say(t(lang, 'report.ann.start')); }
  if (rs.status === 'running' && rs.progress && rs.progress.stage === 'sample' && !reportSampling) { reportSampling = true; say(t(lang, 'report.ann.sample', { total: rs.progress.total })); }
  if (rs.status !== 'running' && reportSeen === 'running') {
    if (rep) void cloud?.report(reportJson(rep));
    const done = t(lang, rs.status === 'done' ? 'report.ann.done' : rs.status === 'canceled' ? 'report.ann.canceled' : 'report.ann.failed');
    if (rep) { reportFocusPending = done; setMode('settings'); } else say(done);
  }
  reportSeen = rs.status;
}
const reportSession = createReportSession({
  regions: Object.keys(STYLES), bakeRegion: (id) => bakeStyle(id, bakeParamsFor(id)), meter,
  now: () => performance.now(), wait: (ms) => new Promise((r) => setTimeout(r, ms)), epochMs: () => Date.now(),
  firstPaintMs: () => { const v = canvas.dataset.firstPaintMs; return v ? Number(v) : null; },
  deviceEnv, build: { id: BUILD_ID, version: BUILD_VERSION }, game: gameFacts,
}, onReportChange);
async function copyReport() {
  if (!reportSession.report) return;
  const ok = await dom.copyExport('report', reportJson(reportSession.report));
  dom.setReport(ok ? { copyFailed: false, notice: 'report.copied' } : { copyFailed: true, notice: '' });
  say(t(settings.lang, ok ? 'report.copied' : 'report.copyfail'));
}
function sayExportSelected(ok) { if (ok) say(t(settings.lang, 'export.selected')); }
function saveTextFile(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function saveReportFile() {
  if (!reportSession.report) return;
  saveTextFile(reportFilename(reportSession.report), reportJson(reportSession.report));
  dom.setReport({ copyFailed: false, notice: 'report.saved' });
  say(t(settings.lang, 'report.saved'));
}

const tel = createTelemetry({ storage: storage ?? noStorage, epochMs: () => Date.now(), mono: () => performance.now() });
let telNoted = false, telDirty = false, telDay = -1, telCoins = 0, telCraftOpen = '', telCraftAbandoned = '', telUndo = false, telRegion = '';
const telBaked = new Set();
function telSync() { tel.noteSave({ fresh: freshGame && !telNoted, day: dayIndex(state) + 1 }); telNoted = true; tel.mode(ui.mode); telRegion = state.player.region; tel.region(state.player.region); telCoins = state.economy.coins; telDay = -1; telDirty = true; }
function telConsent(on) {
  tel.setEnabled(on);
  if (on) telSync();
  say(t(settings.lang, on ? 'tel.ann.on' : 'tel.ann.off'));
  refreshTelView();
}
function telMode(prevMode) {
  tel.mode(ui.mode);
  if (prevMode === 'craft' && telCraftOpen) { telCraftAbandoned = telCraftOpen; telCraftOpen = ''; }
  if (ui.mode === 'craft' && ui.craft) {
    const kind = ui.craft.kind;
    tel.record('craft', { kind, stage: 'started' });
    if (telCraftAbandoned === kind) tel.record('craft', { kind, stage: 'retried' });
    telCraftOpen = kind;
  }
}
const telReject = (reason) => tel.record('rejected', { reason });
function rejectReason(a, before) {
  switch (a.type) {
    case 'sell': case 'buy': return !isMarketDay(dayIndex(before)) ? 'closed' : a.type === 'sell' ? 'stock' : goodRegions(a.item).includes(before.player.region) ? 'coins' : 'locked';
    case 'stallSell': case 'stallSellDish': return 'stock';
    case 'sellDish': return isMarketDay(dayIndex(before)) ? 'stock' : 'closed';
    case 'sellDishToVillager': return boughtToday(before, a.villager) ? 'done' : 'stock';
    case 'cook': return 'missing';
    case 'travel': { const c = travelCheck(before, a.regionId); return c.ok ? 'invalid' : c.reason === 'locked' || c.reason === 'tickets' ? c.reason : 'invalid'; }
    case 'unlockNode': { const r = nodeCheck(before, a.id)?.reason; return r === 'coins' ? 'coins' : r === 'materials' || r === 'pending' ? 'missing' : r === 'prereq' || r === 'milestone' || r === 'soon' || r === 'region' ? 'locked' : 'invalid'; }
    case 'completeJob': case 'talk': return 'done';
    case 'gift': return countOf(before, a.dish) < 1 ? 'stock' : 'done';
    default: return 'invalid';
  }
}
const HOME_OPS = { homePlace: 'place', homeRemove: 'remove', homeMove: 'move', homeRotate: 'rotate', homeRestore: 'undo' };
function telAct(a, before, after) {
  const ok = after !== before;
  telDirty = telDirty || ok;
  switch (a.type) {
    case 'tend': if (ok) tel.record('tend', { kind: a.kind }); else telReject('invalid'); break;
    case 'completeJob': if (ok) tel.record('job', { index: a.index, via: a.via === 'world' ? 'world' : 'shortcut' }); else telReject('done'); break;
    case 'sell': case 'stallSell': case 'buy':
      if (ok) tel.record('trade', { op: a.type, qty: Number.isInteger(a.qty) ? Math.max(0, Math.min(99, a.qty)) : 0 }); else telReject(rejectReason(a, before));
      break;
    case 'sellDish': case 'stallSellDish': // counters only: where a dish was sold (the market, the honesty stall, a neighbour, a favourite) and how many; never which dish, which neighbour or the price
      if (ok) tel.record('dish', { op: a.type === 'sellDish' ? 'market' : 'stall', qty: Number.isInteger(a.qty) ? Math.max(1, Math.min(99, a.qty)) : 1 }); else telReject(rejectReason(a, before));
      break;
    case 'sellDishToVillager':
      if (ok) tel.record('dish', { op: VILLAGERS[before.player.region].find((v) => v.id === a.villager)?.fav === a.dish ? 'villagerFav' : 'villager', qty: 1 }); else telReject(rejectReason(a, before));
      break;
    case 'craftDone': if (ok) { tel.record('craft', { kind: a.kind, stage: 'completed' }); telCraftOpen = ''; telCraftAbandoned = ''; } break;
    case 'cook': if (ok) tel.record('cook', { stage: 'completed' }); else telReject('missing'); break;
    case 'talk': if (ok) tel.record('chat', {}); else telReject('done'); break;
    case 'gift': if (ok) tel.record('gift', { fav: VILLAGERS[before.player.region].find((v) => v.id === a.id)?.fav === a.dish ? 'favourite' : 'kind' }); else telReject(rejectReason(a, before)); break;
    case 'readLetter': if (ok) tel.record('letter', {}); break;
    case 'unlockNode': if (ok && Object.hasOwn(NODE_BY_ID, a.id)) tel.record('tree', { branch: NODE_BY_ID[a.id].branch, family: familyOf(NODE_BY_ID[a.id]) }); else if (!ok) telReject(rejectReason(a, before)); break; // counters only: the branch and the kind of node, never which node
    case 'travel': if (ok) tel.record('travel', { to: a.regionId }); else telReject(rejectReason(a, before)); break;
    case 'homePlace': case 'homeRemove': case 'homeMove': case 'homeRotate': case 'homeRestore':
      if (ok) tel.record('home', { op: telUndo ? 'undo' : HOME_OPS[a.type] }); else telReject('invalid');
      break;
    default: break;
  }
}
function doAct(a) {
  const before = state;
  const r = actWithResult(state, a);
  state = r.state;
  noteVillagers(before, a, r.result);
  lastActResult = r.result;
  if (state !== before) activityNote(activity, a, nowMs(), walkerTile(walker), state.player.region); // what the villager is seen doing (view only)
  if (r.result && (r.result.reason === 'toChest' || r.result.reason === 'toDoorstep')) feedback([{ kind: 'bag', text: t(settings.lang, r.result.reason === 'toChest' ? 'ann.toChest' : 'ann.toDoorstep') }]); // a reward or craft that did not fit the bag: say where it went
  if (tel.enabled) { telAct(a, before, state); telBag(a, r.result); telTraces(a, before, state); telFarm(r.result); telFish(r.result); telPiece(r.result); }
  return r.result;
}
function onPiece(a, before) {
  const r = lastActResult;
  const text = pieceResultText(settings.lang, a, before, r);
  if (!text) return;
  feedback([{ kind: r && r.ok ? (r.pieceOp === 'sell' || r.pieceOp === 'commission' ? 'bought' : 'look') : 'blocked', text }]);
  if (ui.store) ui = { ...ui, store: { ...ui.store, msg: { kind: 'text', text } } };
}
function onDishSale(a, before) {
  const r = lastActResult;
  if (r && r.ok) return;
  const name = t(settings.lang, 'villager.' + a.villager).split(',')[0];
  const text = !r ? t(settings.lang, 'sell.said.dish') : r.reason === 'full' ? t(settings.lang, 'sell.said.full', { name }) : t(settings.lang, 'sell.said.none');
  void before;
  feedback([{ kind: 'look', text }]);
}
function onCraftKept(a, before) {
  const r = lastActResult;
  if (!r || !r.ok) return;
  const painted = a.sketch ? state.pieces.list.find((p) => p.id === a.sketch && p.kind === a.kind) : null; // a painting from a sketch keeps the sketch's record
  const piece = painted ?? [...state.pieces.list].reverse().find((p) => p.kind === a.kind) ?? null;
  if (piece && (painted || piece.id > before.ids.next - 1)) feedback([{ kind: 'look', text: t(settings.lang, 'craft.kept', { piece: pieceName(settings.lang, piece), look: pieceLook(settings.lang, piece) }) }]);
}
function telPiece(res) {
  if (res && res.ok && ['sell', 'hang', 'takeDown', 'exhibit', 'give', 'commission'].includes(res.pieceOp)) tel.record('piece', { op: res.pieceOp, q: res.q >= 0 && res.q <= 3 ? res.q : 0 });
}
function telFish(res) {
  if (res && res.ok && ['cast', 'catch', 'net'].includes(res.op)) tel.record('fish', { op: res.op, where: ['bank', 'pier', 'pond', 'boat'].includes(res.where) ? res.where : 'bank' });
  if (res && res.ok && res.op === 'catch' && BAIT_KINDS.includes(res.bait)) tel.record('bait', { kind: res.bait }); // the kind of bait that was used up, nothing else
}
function telFarm(res) {
  if (res && res.ok && typeof res.op === 'string' && FARM_OP_WORDS.includes(res.op)) tel.record('farm', { op: res.op, n: Math.max(1, Math.min(3, Number.isInteger(res.n) ? res.n : 1)) });
}
function telTraces(a, before, after) {
  if (before.traces === after.traces) return;
  for (const c of traceChanges(before.traces.list, after.traces.list)) {
    const op = c.op === 'gone' ? (a.type === 'traceTakeDown' ? 'takenDown' : null) : c.op;
    if (op) tel.record('trace', { op, kind: c.kind });
  }
}
function noteFades(pre, post) {
  const gone = traceChanges(pre.traces.list, post.traces.list).filter((c) => c.op === 'gone');
  if (tel.enabled) for (const c of gone) tel.record('trace', { op: 'expired', kind: c.kind });
  const here = [...new Set(gone.filter((c) => c.region === post.player.region).map((c) => c.kind))].slice(0, 3);
  if (here.length) feedback(here.map((k) => ({ kind: 'look', text: t(settings.lang, 'trace.fade.' + k) })));
}
let lastActResult = null;
function telBag(a, result) {
  if (!result) return;
  if (result.reason === 'toChest') tel.record('bag', { op: 'chest' });
  else if (result.reason === 'toDoorstep') tel.record('bag', { op: 'doorstep' });
  else if (result.reason === 'bagFull' || result.reason === 'destinationFull') tel.record('bag', { op: 'full' });
  if (result.ok && (a.type === 'storeMove' || a.type === 'storeMoveAll' || a.type === 'storeUndo')) tel.record('bag', { op: 'move' });
  else if (result.ok && a.type === 'collectDoorstep') tel.record('bag', { op: 'collect' });
}
function noteSetting(key) {
  if (!tel.enabled) return;
  const v = settings[key];
  tel.record('setting', { change: `${key}.${typeof v === 'boolean' ? (v ? 'on' : 'off') : v}` });
}
function telProgress() {
  const p = progressFields(state, telCoins);
  telCoins = p.coins;
  tel.record('progress', p.fields);
  telDay = p.fields.day ?? 0; telDirty = false;
}
const telSummaryLines = () => {
  const lang = settings.lang, s = tel.summary();
  const lines = [];
  if (s.empty) lines.push(t(lang, 'tel.sum.none'));
  else {
    lines.push(t(lang, 'tel.sum.visits', { n: s.sessions, m: Math.round(s.activeSec / 60), d: s.days, from: s.from ?? '-', to: s.to ?? '-' }));
    lines.push(t(lang, 'tel.sum.runs', { n: s.runs }), t(lang, 'tel.sum.actions', { n: s.actions }), t(lang, 'tel.sum.screens', { n: s.screens }));
    if (s.frames > 0) lines.push(t(lang, 'tel.sum.perf', { fps: Math.round(s.fpsAvg ?? 0), slow: s.over33 }));
    lines.push(t(lang, 'tel.sum.errors', { n: s.errors }), t(lang, 'tel.sum.size', { kb: Math.max(1, Math.round(s.bytes / 1000)), cap: Math.round(s.capBytes / 1000) }));
    if (!s.storageOk) lines.push(t(lang, 'tel.sum.nostorage'));
  }
  return { lines, hasData: !s.empty };
};
function refreshTelView(extra = {}) {
  const v = telSummaryLines();
  dom.setTelemetry({ on: tel.enabled, lines: v.lines, hasData: v.hasData, copyFailed: false, json: v.hasData ? telExportText() : '', ...extra });
}
const telExportText = () => telemetryJson(telExport());
const telExport = () => buildExport(tel.snapshot(), { build: { id: BUILD_ID, version: BUILD_VERSION }, epochMs: Date.now(), consent: tel.enabled, device: collectDevice(deviceEnv()) });
async function copyTelemetry() {
  const text = telExportText(); // taken now: the copy must start inside the tap
  const ok = await dom.copyExport('tel', text);
  refreshTelView({ json: text, copyFailed: !ok, notice: ok ? 'tel.ann.copied' : '' });
  say(t(settings.lang, ok ? 'tel.ann.copied' : 'tel.ann.copyfail'));
}
function saveTelemetryFile() {
  const x = telExport();
  saveTextFile(telemetryFilename(x), telemetryJson(x));
  refreshTelView({ notice: 'tel.ann.saved' });
  say(t(settings.lang, 'tel.ann.saved'));
}
window.addEventListener('pagehide', () => tel.pause('unload'));
window.addEventListener('pageshow', (e) => { if (e.persisted) tel.resume(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && !windowMode.open) tel.pause('hidden'); else tel.resume(); }); // a floating window keeps the visit going
window.addEventListener('error', () => { tel.record('error', { code: 'script' }); });
window.addEventListener('unhandledrejection', () => { tel.record('error', { code: 'promise' }); });
if (settings.telemetry) { tel.setEnabled(true); telSync(); }
refreshTelView();

let cloud = null;
const gameSummary = (raw) => { const s = readSaveText(raw); return { day: s ? dayIndex(s) + 1 : 1, coins: s ? s.economy.coins : 0 }; };
function adoptSave(raw) {
  const s = readSaveText(raw);
  if (!s) return;
  choosing = false;
  dom.setStart(null);
  state = actWithResult(s, { type: 'wildEnsure' }).state;
  store.save(state);
  ui = createUi({ introSeen: true });
  toasts = []; arrival = null; pendingTile = null; moving = null; hoeSel = null; baitSel = null; fishFloat = null; fillOnArrive = null; towed = null; crew = null; focusKey = null;
  resetView();
  dom.show(ui.mode);
}
function resetView() {
  toasts = []; pulse = null; arrival = null; pendingTile = null; moving = null; hoeSel = null; baitSel = null; fishFloat = null; fishLinger = null; fillOnArrive = null; towed = null; crew = null; focusKey = null;
  errands.clear(); aiCalls?.drop(); speech = null; marketResult = null; aiStatus.clear(); followUps.clear(); logOpen = null; capSaid = false; walkCue = null;
  worldKey = ''; worldRegion = ''; walker = createWalker(); camSnap = true;
  telCoins = state.economy.coins; telRegion = state.player.region; telDay = -1;
}
function startOver(/** @type {'here' | 'elsewhere'} */ why) {
  store.erase();
  for (const key of [CLOUD_BACKUP_KEY, CLOUD_META_KEY]) { try { storage?.removeItem(key); } catch { /* it cannot be read either */ } }
  if (aiCalls) aiCalls.forget(undefined); else aiMemory.forget();
  settings = setSetting(setSetting(settings, 'introSeen', false), 'tendHintSeen', false); // the first letter and hint are part of a new game
  settingsStore.save(settings);
  state = actWithResult(createState(1), { type: 'wildEnsure' }).state;
  choosing = true; lookingOnline = false; restarted = true;
  boot.raw = null; boot.fresh = true;
  ui = createUi({ introSeen: false, choose: true });
  queue.length = 0;
  resetView();
  dom.show(ui.mode);
  dom.render(settings.lang, settings);
  dom.setStart({ waiting: false });
  void cloud?.savePrefs();
  if (why === 'elsewhere') oldErasedHere = true; // said once the village is on screen again
}
async function newGame() {
  if (store.unreadable !== null) return { ok: false, reason: 'locked' };
  await cloudReady;
  if (cloud) return cloud.erase();
  if (/** @type {any} */ (window).claude) return { ok: false, reason: 'offline' }; // in claude.ai, but its database did not come: an online copy may be there
  store.setEra(Math.max(Date.now(), store.era() + 1));
  startOver('here');
  return { ok: true };
}
window.addEventListener('storage', (e) => {
  if (e.key !== ERASED_KEY || !storage || readErased(storage).era <= store.era()) return;
  choosing = true;
  window.location.reload();
});
const CODE_REASONS = { 'old-format': 'code.bad.old', prefix: 'code.bad.prefix', checksum: 'code.bad.damaged', encoding: 'code.bad.damaged', 'too-long': 'code.bad.long', newer: 'code.bad.newer' };
function checkCode(code) {
  if (store.unreadable !== null) return { ok: false, message: 'code.bad.locked' }; // the stored save cannot be read: nothing is written over it
  const r = decode(code);
  if (!r.ok) return { ok: false, message: CODE_REASONS[r.reason] ?? 'code.bad' };
  if (r.resets.length) return { ok: false, message: 'code.bad' }; // a part of it cannot be read: a game with holes never replaces a whole one
  return { ok: true, here: gameSummary(JSON.stringify(state)), there: gameSummary(JSON.stringify(r.state)) };
}
function beginGame(region = /** @type {string | null} */ (null)) {
  if (!choosing) return;
  choosing = false;
  if (region) state = actWithResult(createState(1, region), { type: 'wildEnsure' }).state;
  store.save(state);
  ui = createUi({ introSeen: settings.introSeen });
  if (restarted && tel.enabled) tel.noteSave({ fresh: true, day: 1 });
  restarted = false;
  worldKey = ''; worldRegion = ''; walker = createWalker(); camSnap = true;
  telRegion = state.player.region; tel.region(state.player.region);
  dom.setStart(null);
  dom.show(ui.mode);
  canvas.focus({ preventScroll: true });
  void cloud?.flush();
}
function loadCode(code) {
  const r = decode(code);
  if (!r.ok || store.unreadable !== null) return;
  const raw = JSON.stringify(r.state);
  const done = () => { feedback([{ kind: 'look', text: t(settings.lang, 'code.loaded') }]); canvas.focus({ preventScroll: true }); };
  const here = () => {
    try { storage?.setItem(CLOUD_BACKUP_KEY, JSON.stringify(state)); } catch { /* no room: the player was asked and said yes */ }
    adoptSave(raw);
    done();
  };
  if (cloud) void cloud.replace(raw).then((ok) => { if (ok) done(); else here(); });
  else here();
}
function cloudRestored(name) {
  if (name === 'villagers') aiMemory.reload();
  if (name !== 'prefs') return;
  settings = settingsStore.load();
  if (settings.introSeen && ui.mode === 'intro' && !choosing) { ui = createUi({ introSeen: true }); dom.show(ui.mode); }
  dom.render(settings.lang, settings);
  aiApply();
  if (settings.telemetry) { telNoted = true; tel.setEnabled(false); tel.setEnabled(true); telSync(); refreshTelView(); }
  cloud?.setOn(settings.onlineSave);
}
function lookedOnline(sure) {
  if (!lookingOnline) return;
  lookingOnline = false;
  if (!choosing) return;
  if (sure || store.era() > 0) dom.setStart({ waiting: false }); else beginGame(); // after a restart the villages are still the player's to choose
}
async function startCloud() {
  if (store.unreadable !== null) return; // a save this build cannot read is left alone, here and online
  let db = null;
  const late = new Promise((done) => window.setTimeout(done, 10000, null)); // a host that never answers is one without a database
  try {
    const asked = /** @type {any} */ (window).claude?.use?.('db') ?? null;
    db = await Promise.race([asked, late]);
  } catch { db = null; }
  if (!db || cloud) { lookedOnline(true); return; }
  cloud = createCloudSave({
    db, storage: storage ?? noStorage, now: () => Date.now(), delay: (ms) => new Promise((done) => window.setTimeout(done, ms)),
    current: () => ({ raw: JSON.stringify(state), tick: state.world.tick }), boot,
    era: store.era, voided: store.voided, setEra: (era, voided) => store.setEra(era, voided), dropped: startOver,
    read: readSaveText, adopt: adoptSave, ask: (here, there, erased) => dom.askGames(gameSummary(here), there === null ? null : gameSummary(there), erased),
    held: () => choosing,
    sides: [
      { name: 'telemetry', key: TELEMETRY_KEY, max: 150000, allowed: () => settings.telemetry },
      { name: 'villagers', key: AI_MEMORY_KEY, max: 100000, allowed: () => true },
      { name: 'prefs', key: SETTINGS_KEY, max: 4000, allowed: () => true },
    ],
    restored: cloudRestored, status: (status) => dom.setOnline({ status }), backup: (backup) => dom.setOnline({ backup }), on: settings.onlineSave,
  });
  dom.setOnlineHandlers({ swap: () => { void cloud?.swap(); }, choose: (which) => { void cloud?.choose(which); } });
  dom.render(settings.lang, settings);
  void cloud.start().then(() => lookedOnline(!!cloud?.settled()));
}
window.addEventListener('pagehide', () => { void cloud?.flush(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) void cloud?.flush(); else void cloud?.resume(); });
const cloudReady = startCloud();

function unlockAudio() { audio.unlock(); }
window.addEventListener('keydown', unlockAudio, { capture: true });
window.addEventListener('pointerdown', unlockAudio, { capture: true });

function resize() {
  const aw = windowMode.window ?? window; // the page, or the floating window while Window Mode is open
  const ad = aw.document, floating = aw !== window;
  const root = ad.documentElement;
  const cs = aw.getComputedStyle(shellEl);
  const px = (k) => parseFloat(cs[k]) || 0; // the safe-area insets are the shell's padding
  const before = layout;
  layout = layoutFor(aw.innerWidth - px('paddingLeft') - px('paddingRight'), aw.innerHeight - px('paddingTop') - px('paddingBottom'), floating);
  root.setAttribute('data-layout', layout.kind);
  dom.setPhone(!!layout.phone);
  if (layout.kind !== 'landscape' && !floating && !layout.phone) dom.closeMenu();
  root.style.setProperty('--menu-max', layout.menuMax ? layout.menuMax + 'px' : 'none');
  if (layout.phone) { // the village takes all the room above the bottom bar, and the frame takes its shape
    stageEl.style.width = canvas.style.width = canvas.style.height = '';
    layout = layoutFor(stageEl.clientWidth, stageEl.clientHeight);
    if (!layout.phone) layout = { ...layout, phone: true, ...phoneFrame(stageEl.clientWidth, stageEl.clientHeight) }; // the room above the bar can be shaped like a wide screen
  } else {
    canvas.style.width = layout.w + 'px';
    canvas.style.height = layout.h + 'px';
    stageEl.style.width = layout.w + 'px';
  }
  const fw = layout.fw ?? FRAME_W, fh = layout.fh ?? FRAME_H;
  if (canvas.width !== fw || canvas.height !== fh) { canvas.width = fw; canvas.height = fh; }
  if (!!before.phone !== !!layout.phone || before.fw !== layout.fw || before.fh !== layout.fh) camSnap = true;
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);
if ('ResizeObserver' in window) new ResizeObserver(() => { if (layout.phone && !windowMode.open) resize(); }).observe(stageEl); // a larger text size or another language changes the bar's height
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
resize();

const tendKinds = () => Object.keys(CONTENT[state.player.region].tend);

function sceneParams(regionId = state.player.region) {
  const date = dateOf(state);
  const reg = state.regions[regionId];
  const specs = CONTENT[regionId].species;
  const returned = specs.filter((x) => reg.species[x.id].returned).map((x) => x.id);
  const features = Object.fromEntries(CONTENT[regionId].features.map((f) => [f, featureCount(reg, regionId, f)]));
  const restoration = Math.floor((returned.length * 1000) / specs.length);
  return { regionId, date, reg, specs, returned, features, restoration, cut: reedsCut(state, regionId) };
}
function syncWorld() {
  const p = sceneParams();
  const key = `${p.regionId}|${state.world.seed}|${p.date.phase}|${p.restoration}|${p.returned.join(',')}|${JSON.stringify(p.features)}|${p.cut.join(';')}`;
  if (key === worldKey) return p;
  worldKey = key;
  world = STYLES[p.regionId].world({ seed: state.world.seed, phase: p.date.phase, restoration: p.restoration, features: p.features, returned: p.returned, cut: p.cut });
  walker = walkerReplace(p.regionId === worldRegion ? walker : createWalker(), world);
  if (p.regionId !== worldRegion && worldRegion) { errands.clear(); aiCalls?.drop(); speech = null; }
  if (p.regionId !== worldRegion) camSnap = true;
  worldRegion = p.regionId;
  walkCue = null;
  return p;
}
syncWorld();
function bakeParamsFor(regionId) {
  const p = sceneParams(regionId);
  return { styleId: regionId, seed: state.world.seed, phase: p.date.phase, restoration: p.restoration, features: p.features, returned: p.returned, cut: p.cut, a11y: a11yOf(settings), house: houseTier(state) };
}

const avoidTiles = () => [walkerTile(walker), ...(walker.path.length ? [walker.path[walker.path.length - 1]] : [])];
const todaysOffers = () => offersFor(state.world.seed, state.player.region, dayIndex(state), state.regions[state.player.region]);
function syncTask() {
  const ok = taskValid(ui.task, state.player.region, dayIndex(state), todaysOffers());
  if (ok !== ui.task) { ui = { ...ui, task: ok }; if (focusKey && focusKey.startsWith('target:')) focusKey = null; }
}
const taskLine = (task, lang) => t(lang, `task.${task.kind}.${task.step}`);
function movePlaces() {
  const tr = moving ? state.traces.list.find((x) => x.id === moving.id && x.region === state.player.region) : null;
  return tr ? freePlaces(state, tr).map((p) => ({ kind: 'candidate', id: p.at, gx: p.tile[0], gy: p.tile[1] })) : [];
}
function refreshPlaces() {
  const offers = todaysOffers();
  const task = taskValid(ui.task, state.player.region, dayIndex(state), offers);
  places = [...placesAt(state.player.region, state.world.tick, avoidTiles()).map((p) => (p.kind === 'villager' && openOfferOf(offers, p.id, task) ? { ...p, offer: true } : p)).map(onErrand), ...taskPlaces(task), ...movePlaces()];
  const occ = places.filter((p) => p.kind === 'villager' && !p.errand).map((p) => p.gy * GRID + p.gx); // a villager on an errand is never in the way
  const key = worldKey + '|' + occ.join(',') + '|' + retiredSpots(state.player.region).join();
  if (key !== occKey) { occKey = key; walkWorld = { ...world, occupied: new Set(occ), retired: retiredSpots(state.player.region) }; }
}
refreshPlaces();
function onErrand(p) {
  const w = p.kind === 'villager' ? errands.walkerOf(p.id) : null;
  if (!w) return p;
  const [gx, gy] = walkerTile(w);
  const { fx, fy, dir, walking } = playerPose(w, world, false);
  return { ...p, gx, gy, fx, fy, errand: true, walking, wdir: dir };
}

function noteVillagers(before, action, result) {
  const res = result ?? (before === state ? { ok: false } : { ok: true });
  let near = [];
  if (action && places) {
    const [x, y] = walkerTile(walker);
    near = places.filter((p) => p.kind === 'villager' && Math.max(Math.abs(p.gx - x), Math.abs(p.gy - y)) <= SEE_WITHIN).map((p) => p.id);
  }
  aiMemory.addAll(chronicle(before, state, action, res, near, trEn));
}
let logOpen = null;
function folkLogView(id, lang) {
  const log = aiMemory.get(aiKey(id)).log, name = villagerName(id, lang), open = logOpen === id;
  const line = (e) => { const who = e.who === 'player' ? `${t(lang, 'ai.you')}: ${e.text.replace(/ \(offer \d+\)/, '')}` : e.who === 'me' ? `${name}: ${e.text}` : logText(e, (k, v) => t(lang, k, v)); return t(lang, 'ai.log.line', { d: e.d, text: e.n > 1 ? t(lang, 'ai.log.times', { text: who, n: e.n }) : who }); };
  return {
    button: log.length || open ? t(lang, open ? 'ai.log.hide' : 'ai.log.show', { name, n: log.length }) : '',
    forget: log.length ? t(lang, 'ai.log.forget', { name }) : '',
    lines: !open ? [] : log.length ? log.map(line) : [t(lang, 'ai.log.empty')],
  };
}
const aiOn = () => !!aiCalls && aiCalls.status().on;
const aiKey = (id) => state.player.region + '/' + id;
const trEn = (key, vars) => t('en', key, vars);
const errandCtx = () => ({ regionId: state.player.region, phase: dateOf(state).phase, tick: state.world.tick, world: { ...world, retired: retiredSpots(state.player.region) }, places, player: walkerTile(walker) });
const villagerName = (id, lang) => t(lang, 'villager.' + id).split(',')[0];
const placeWords = (to, lang, id) => { const tg = placeTargets(errandCtx(), id).find((x) => x.id === to); return tg ? targetWords(tg, (k) => t(lang, k)) : ''; };
const doingText = (id, lang) => { const job = aiCalls && folkOf(state, id)?.job; if (job) return t(lang, 'ai.doing.job', { what: t(lang, 'ai.job.' + job.kind) }); const kind = errands.doing(id); return behaves(id) === 'auto' ? routineDoing(state, lang, id) : kind ? t(lang, 'ai.doing.' + kind, { place: placeWords(errands.targetOf(id), lang, id) }) : ''; };
function aiFacts(key) {
  const id = key.split('/')[1];
  const p = placeByKey('villager:' + id);
  return { ...situation(errandCtx(), id, { day: dayIndex(state) + 1, part: dayPartOf(state.world.tick), lang: settings.lang === 'vi' ? 'Vietnamese' : 'English', doing: errands.doing(id) || folkOf(state, id)?.job || behaves(id) === 'auto' ? doingText(id, 'en') : 'your usual day', tile: p ? [p.gx, p.gy] : walkerTile(walker), tr: trEn }), trade: tradeFacts(state, id, trEn), rules: tradeRules(state, id) };
}
function doFolk(action) {
  const before = state;
  const r = actWithResult(state, action);
  if (r.state !== state) { state = r.state; store.save(state); }
  noteVillagers(before, action, r.result);
  return r.result;
}
const JOB_PLACE = { fill: 'water', plant: 'fields', water: 'fields', harvest: 'fields', fish: 'water', reeds: 'water', wood: 'orchard', sell: 'market', buy: 'market' };
function aiAct(key, id, r, ctxE) {
  const action = tradeAction(id, r);
  if (!action) return;
  const offer = action.type === 'folkAnswer' ? offerById(state, action.id) : null;
  const res = doFolk(action.type === 'folkStart' ? { ...action, job: { ...action.job, asked: true } } : action);
  const name = villagerName(id, settings.lang);
  if (!res.ok) { aiCalls?.did(key, `tried to ${r.action}, but could not: ${res.reason}`); agenda.rest(id, state.world.tick + 100); return; }
  if (action.type === 'folkStart') {
    errands.walk(ctxE, id, JOB_PLACE[action.job.kind], r.say ? HOLD_MS : 0);
    tel.record('ai', { op: 'job' });
  } else if (action.type === 'folkPropose') {
    const o = offerById(state, res.id);
    const other = o.to === 'player' ? 'the player' : villagerName(o.to, 'en');
    tel.record('ai', { op: 'offer' });
    if (o.to === 'player') feedback([{ kind: 'look', text: t(settings.lang, 'ai.offer.new', { name }) }]);
  } else if (action.type === 'folkLend') {
    tel.record('ai', { op: 'lend' });
  } else if (action.type === 'loanEnd') {
    const l = res.loan;
    if (l.owner === 'player' || l.holder === 'player') feedback([{ kind: 'look', text: t(settings.lang, 'ai.loan.back', { name, thing: thingWords(settings.lang, l) }) }]);
    tel.record('ai', { op: 'lend' });
  } else if (action.type === 'folkGift') {
    tel.record('ai', { op: 'gift' });
  } else {
    tel.record('ai', { op: action.accept ? 'accept' : 'decline' });
    if (offer && offer.by === 'player') { marketResult = { id, key: action.accept ? 'ai.said.yes' : 'ai.said.no' }; feedback([{ kind: 'look', text: t(settings.lang, marketResult.key, { name }) }]); }
  }
}
function aiReply(key, r, { auto }) {
  const [region, id] = key.split('/');
  if (region !== state.player.region) return;
  aiStatus.delete(key);
  if (r.say) {
    speech = { id, text: r.say, left: 8000 + r.say.length * 60 };
    say(t(settings.lang, 'ai.says', { name: villagerName(id, settings.lang), text: r.say }));
  }
  tel.record('ai', { op: 'replied' });
  let did = '';
  const ctxE = errandCtx(), hold = r.say ? HOLD_MS : 0;
  if (['walk', 'follow', 'wait', 'routine'].includes(r.action)) doFolk({ type: 'folkStop', villager: id }); // they chose something else than the work they had
  if (r.action === 'walk') {
    if (errands.walk(ctxE, id, r.to, hold)) did = 'walk to ' + placeWords(r.to, 'en', id);
    else aiStatus.set(key, { key: 'ai.noway' });
  } else if (r.action === 'follow') { if (errands.follow(ctxE, id, hold)) did = 'follow the player'; }
  else if (r.action === 'wait') { if (errands.wait(ctxE, id)) did = 'wait'; }
  else if (r.action === 'routine') { if (errands.routine(ctxE, id, hold)) did = 'go back to the usual day'; }
  else aiAct(key, id, r, ctxE);
  if (did) { aiCalls?.did(key, did); tel.record('ai', { op: r.action }); }
  if (auto && ['none', 'wait', 'routine'].includes(r.action)) agenda.rest(id, state.world.tick + 200); // they chose to take it easy
  if (r.note) aiStatus.set(key, { key: r.note });
}
function aiProblem(key, p) {
  aiStatus.set(key, p);
  if (p.key === 'ai.unreadable') tel.record('ai', { op: 'unreadable' });
  else if (p.key !== 'ai.capped' && p.key !== 'ai.cancelled') tel.record('ai', { op: 'failed' });
  const text = t(settings.lang, p.key, p.vars);
  if (ui.mode === 'aitalk') say(text); else feedback([{ kind: 'blocked', text }]);
}
function aiRevoked() {
  settings = setSetting(settings, 'aiVillagers', false);
  settingsStore.save(settings);
  errands.clear(); speech = null;
  if (ui.mode === 'aitalk') handle({ type: 'mode', mode: 'play' }); // at once, so that what is said next (why) is not talked over by "back in the village"
}
function aiApply() {
  aiCalls?.setOn(settings.aiVillagers);
  if (!aiOn()) { errands.clear(); speech = null; aiStatus.clear(); }
}
const behaves = (id) => { const m = modeOf(state, id); return (m === 'request' || m === 'free') && !aiOn() ? 'auto' : m; };
function folkControls(id, lang) {
  const chosen = id === '*' ? (VILLAGER_IDS.every((v) => modeOf(state, v) === modeOf(state, VILLAGER_IDS[0])) ? modeOf(state, VILLAGER_IDS[0]) : null) : modeOf(state, id);
  const next = chosen === null ? 'static' : FOLK_MODES[(FOLK_MODES.indexOf(chosen) + 1) % FOLK_MODES.length];
  const word = (m) => t(lang, 'ai.mode.' + m);
  if (id === '*') return { talk: null, short: '', next, mode: t(lang, 'ai.mode.all', { next: word(next) }) };
  const now = behaves(id), name = villagerName(id, lang);
  const mode = t(lang, 'ai.mode.button', { mode: now === chosen ? word(chosen) : t(lang, 'ai.mode.fallback', { mode: word(chosen) }), next: word(next) });
  return { bubble: aiOn() || Object.keys(state.folk.modes).length > 0, brief: t(lang, 'ai.mode.brief', { mode: word(chosen) }), talk: now === 'static' ? null : t(lang, now === 'auto' ? 'ai.trade' : 'ai.write', { name }), short: t(lang, now === 'auto' ? 'ai.trade.short' : 'ai.write.short'), next, mode };
}
function chooseMode(id, mode) {
  const res = doFolk({ type: 'folkMode', villager: id, mode });
  if (!res.ok) return;
  if (id === '*') errands.clear(); else errands.routine(errandCtx(), id);
  aiCalls?.drop();
  syncFolkAi();
  tel.record('ai', { op: 'mode' });
  const word = t(settings.lang, 'ai.mode.' + mode);
  const text = id === '*' ? t(settings.lang, 'ai.mode.everyone', { mode: word }) : t(settings.lang, 'ai.mode.set', { name: villagerName(id, settings.lang), mode: word });
  feedback([{ kind: 'look', text: (mode === 'request' || mode === 'free') && !aiOn() ? t(settings.lang, 'ai.mode.fallback', { mode: text }) : text }]);
}
function syncFolkAi() {
  if (!routineNeeded(state)) return;
  if (ui.mode !== 'intro' && VILLAGERS[state.player.region].some((v) => !folkOf(state, v.id))) doFolk({ type: 'folkEnsure' }); // on arrival: the villagers here have things to trade
  if (state.folk.ai !== aiOn()) doFolk({ type: 'folkAi', on: aiOn() });
}
const followUps = new Set();
function finishJobs() {
  for (const v of state.folk.list) {
    if (!v.job || state.world.tick < v.job.until || !VILLAGERS[state.player.region].some((x) => x.id === v.id)) continue;
    if (!v.job.asked && behaves(v.id) !== 'free') continue; // the routine's own jobs finish in the sim
    if (v.job.asked && behaves(v.id) === 'request') followUps.add(v.id);
    const res = doFolk({ type: 'folkFinish', villager: v.id });
  }
}
function villagerCans() {
  if (ui.mode === 'intro') return [];
  return places.filter((p) => p.kind === 'villager' && behaves(p.id) !== 'static' && folkOf(state, p.id) && hasInHand(state, p.id, 'can')).map((p) => ({ kind: 'can', gx: p.gx, gy: p.gy, dx: -16, dy: 2 }));
}
const talkingWith = (id) => (arrival?.kind === 'villager' && arrival.id === id) || (ui.mode === 'friends' && ui.panel?.sel === id) || (ui.mode === 'aitalk' && ui.ai === id);
function marketStep() {
  syncFolkAi();
  if (!aiCalls || !aiOn() || ui.mode === 'intro') return;
  finishJobs();
  const here = VILLAGERS[state.player.region].map((v) => v.id);
  const ids = here.filter((id) => folkOf(state, id) && (behaves(id) === 'free' || (behaves(id) === 'request' && followUps.has(id))));
  const s = aiCalls.status();
  if (s.used >= s.cap) {
    if (!capSaid && !s.busy && ids.length) { capSaid = true; for (const id of errands.ids()) errands.routine(errandCtx(), id); feedback([{ kind: 'blocked', text: t(settings.lang, 'ai.capped.routine') }]); }
    return;
  }
  capSaid = false;
  if ((rafWin.document ?? document).visibilityState !== 'visible' || ui.mode === 'aitalk' || ui.mode === 'settings' || !aiCalls.ready()) return;
  const id = agenda.next(ids, state.world.tick, (v) => !folkOf(state, v).job && !['walk', 'wait', 'follow'].includes(errands.doing(v)), (v) => asks(state, v) || followUps.has(v));
  if (id && aiCalls.decide(aiKey(id), followUps.has(id) ? 'What the player asked for is done.' : asks(state, id) ? 'An offer is waiting for your answer.' : 'You have nothing going on; you are free to choose what to do.')) { followUps.delete(id); agenda.asked(id); tel.record('ai', { op: 'decide' }); }
}
const itemName = (id, lang) => t(lang, (Object.hasOwn(DISH_PRICE, id) ? 'dish.' : 'item.') + id);
const dealWords = (side, lang) => [...Object.entries(side.items).map(([i, n]) => `${n} ${itemName(i, lang)}`), ...(side.coins ? [t(lang, 'ai.ncoins', { n: side.coins })] : [])].join(', ') || t(lang, 'ai.nothing');
function offerView(o, lang) {
  const vars = { name: villagerName(o.villager, lang), give: dealWords(o.give, lang), want: dealWords(o.want, lang) };
  if (o.loan) {
    const l = { kind: thingKind(o.loan.thing), thing: o.loan.thing, qty: o.loan.qty };
    const lv = { name: vars.name, thing: thingWords(lang, l) };
    const k = o.loan.from === 'player' ? 'ai.offer.borrow' : o.by === 'player' ? (o.state === 'asked' ? 'ai.offer.lendwait' : 'ai.offer.lendyes') : 'ai.offer.lend';
    return { id: o.id, text: t(lang, k, lv), canAccept: o.state === 'open', mine: o.by === 'player' };
  }
  const key = o.by === 'player' ? (o.state === 'asked' ? 'ai.offer.waiting' : 'ai.offer.agreed') : emptySide(o.want) ? 'ai.offer.gift' : emptySide(o.give) ? 'ai.offer.asks' : 'ai.offer.trade';
  return { id: o.id, text: t(lang, key, vars), canAccept: o.state === 'open', mine: o.by === 'player' };
}
const playerOffers = (lang, villager = null) => state.folk.offers.filter((o) => o.to === 'player' && VILLAGERS[state.player.region].some((v) => v.id === o.villager) && (!villager || o.villager === villager)).map((o) => offerView(o, lang));
function answerOffer(id, accept) {
  const o = offerById(state, id);
  const res = doFolk({ type: accept ? 'offerAccept' : 'offerDecline', id });
  const who = o ? o.villager : ui.ai, name = who ? villagerName(who, settings.lang) : '';
  let text;
  if (res.ok) {
    text = t(settings.lang, accept ? 'ai.done.accept' : 'ai.done.decline', { name });
    if (res.placed) text += ' ' + t(settings.lang, res.placed === 'toDoorstep' ? 'ai.done.doorstep' : 'ai.done.chest');
    tel.record('ai', { op: accept ? 'accept' : 'decline' });
  } else text = t(settings.lang, 'ai.fail.' + (['theyLack', 'youLack'].includes(res.reason) ? res.reason : 'gone'), { name });
  if (!res.ok && res.reason === 'youLack' && o) { const away = awayTexts(state, settings.lang, Object.keys(o.want.items)); if (away) text += ' ' + away; }
  marketResult = who ? { id: who, text } : null;
  feedback([{ kind: res.ok ? (accept ? 'bought' : 'look') : 'blocked', text }]);
}
function giveTo(side) {
  const id = ui.ai;
  if (!id || behaves(id) === 'static') return;
  const d = dealSide(side), name = villagerName(id, settings.lang);
  let text;
  if (!d || emptySide(d)) text = t(settings.lang, 'ai.fail.nothing');
  else if (!doFolk({ type: 'folkGift', from: 'player', to: id, side: d }).ok) text = t(settings.lang, 'ai.fail.youLack');
  else { text = t(settings.lang, 'ai.done.gift', { name }); tel.record('ai', { op: 'gift' }); }
  marketResult = { id, text };
  say(text);
}
function proposeTo(give, want) {
  const id = ui.ai;
  if (!id || behaves(id) === 'static') return;
  const g = dealSide(give), w = dealSide(want);
  let text = '';
  if (!g || !w || (emptySide(g) && emptySide(w))) text = t(settings.lang, 'ai.fail.nothing');
  else {
    const res = doFolk({ type: 'folkPropose', villager: id, to: 'player', by: 'player', give: g, want: w });
    if (!res.ok) text = t(settings.lang, 'ai.fail.youLack');
    else {
      tel.record('ai', { op: 'propose' });
      refreshPlaces();
      if (res.answer) text = t(settings.lang, res.answer === 'yes' ? 'ai.said.yes' : 'ai.said.no', { name: villagerName(id, settings.lang) }); // an automatic villager answers at once
      else if (aiCalls?.send(aiKey(id), `I propose a deal (offer ${res.id}): you give me ${sideWords(g, trEn)} and I give you ${sideWords(w, trEn)}.`)) { tel.record('ai', { op: 'asked' }); agenda.asked(id); }
    }
  }
  marketResult = text ? { id, text } : null;
  if (text) say(text);
}
function lendTo(thing) {
  const id = ui.ai;
  if (!id || behaves(id) === 'static' || !thing) return;
  const name = villagerName(id, settings.lang);
  const res = doFolk({ type: 'lend', to: id, thing });
  const text = res.ok ? t(settings.lang, 'ai.done.lend', { name, thing: thingWords(settings.lang, res.loan) }) : t(settings.lang, res.reason === 'hasOne' ? 'ai.fail.hasOne' : 'ai.fail.youLack', { name });
  if (res.ok) { tel.record('ai', { op: 'lend' }); }
  marketResult = { id, text };
  say(text);
}
function borrowFrom(thing) {
  const id = ui.ai;
  if (!id || behaves(id) === 'static' || !thing) return;
  const res = doFolk({ type: 'folkPropose', villager: id, to: 'player', by: 'player', give: {}, want: {}, loan: { from: id, thing } });
  if (!res.ok) { marketResult = { id, text: t(settings.lang, 'ai.fail.theyLack', { name: villagerName(id, settings.lang) }) }; say(marketResult.text); return; }
  marketResult = res.answer ? { id, text: t(settings.lang, res.answer === 'yes' ? 'ai.said.yes' : 'ai.said.no', { name: villagerName(id, settings.lang) }) } : null;
  if (marketResult) say(marketResult.text);
  tel.record('ai', { op: 'propose' });
  refreshPlaces();
  if (!res.answer && aiCalls?.send(aiKey(id), `May I borrow your ${thing}? (offer ${res.id})`)) { tel.record('ai', { op: 'asked' }); agenda.asked(id); }
}
const marketUi = createMarketUi(document, {
  onLend: (thing) => lendTo(thing),
  onBorrow: (thing) => borrowFrom(thing),
  onEnd: (id) => onGear({ type: 'loanEnd', id }),
  onAccept: (id) => answerOffer(id, true),
  onDecline: (id) => answerOffer(id, false),
  onGive: (side) => giveTo(side),
  onPropose: (give, want) => proposeTo(give, want),
  onPause: () => {
    if (!aiCalls) return;
    const paused = !aiCalls.status().paused;
    aiCalls.setPaused(paused);
    tel.record('ai', { op: 'pause' });
    say(t(settings.lang, paused ? 'ai.paused' : 'ai.resumed'));
  },
});
function marketSection(id, lang) {
  const v = folkOf(state, id);
  if (!v) return null;
  const name = villagerName(id, lang);
  const plots = v.plots.map((p) => (p ? t(lang, folkCrop(state, p).ripe ? 'ai.plot.ripe' : 'ai.plot.growing', { crop: itemName(CROPS[p.crop].item, lang) }) : t(lang, 'ai.plot.empty'))).join('; ');
  const want = Object.keys(v.bag).map((i) => ({ id: i, label: `${itemName(i, lang)} (${v.bag[i]})` }));
  const give = STACK_IDS.filter((i) => countOf(state, i) > 0).map((i) => ({ id: i, label: t(lang, 'ai.have', { item: itemName(i, lang), n: countOf(state, i) }) }));
  const result = marketResult && marketResult.id === id ? marketResult.text ?? t(lang, marketResult.key, { name }) : '';
  const thing = (th, qty) => thingWords(lang, { kind: thingKind(th), thing: th, qty, piece: state.pieces.list.find((p) => `piece:${p.id}` === th) });
  const lendable = [
    ...TOOL_FAMILIES.filter((f) => canLend(state, 'player', f)).map((f) => ({ id: f, label: thing(f, 1) })),
    ...STACK_IDS.filter((i) => canLend(state, 'player', i)).map((i) => ({ id: i, label: thing(i, 1) })),
    ...state.pieces.list.filter((p) => canLend(state, 'player', `piece:${p.id}`)).map((p) => ({ id: `piece:${p.id}`, label: thing(`piece:${p.id}`, 1) })),
  ];
  const borrowable = [...TOOL_FAMILIES, ...STACK_IDS].filter((th) => canLend(state, id, th)).map((th) => ({ id: th, label: thing(th, 1) }));
  const loans = state.gear.loans.filter((l) => [l.owner, l.holder].includes(id) && [l.owner, l.holder].includes('player')).map((l) => ({ id: l.id, label: t(lang, l.owner === 'player' ? 'gear.takeBack' : 'gear.giveBack', { thing: thingWords(lang, l), name }) }));
  return { lang, id, name, lendable, borrowable, loans, can: t(lang, 'ai.theircan', { n: canFill(state, id) }), purse: t(lang, 'ai.purse', { name, coins: v.coins, bag: dealWords({ coins: 0, items: v.bag }, lang) }), garden: t(lang, 'ai.garden', { plots }), offers: playerOffers(lang, id), give, want, result };
}
function aiForget(key) {
  if (!aiCalls) aiMemory.forget(key); else aiCalls.forget(key);
  if (key === undefined) { errands.clear(); speech = null; aiStatus.clear(); } else { errands.drop(key.split('/')[1]); aiStatus.delete(key); speech = null; }
  tel.record('ai', { op: 'forget' });
  say(t(settings.lang, 'ai.forgot'));
}
const aiUi = createAiUi(document, {
  onToggle: (value) => { changeSetting('aiVillagers', value); say(t(settings.lang, settings.aiVillagers ? 'ai.ann.on' : 'ai.ann.off')); },
  onRaise: () => aiCalls?.raiseCap(),
  onForgetAll: () => aiForget(undefined),
  onSend: (text) => {
    if (!aiCalls || ui.mode !== 'aitalk' || !ui.ai) return;
    refreshPlaces();
    if (aiCalls.send(aiKey(ui.ai), text)) { aiUi.clearInput(); aiStatus.delete(aiKey(ui.ai)); tel.record('ai', { op: 'asked' }); }
  },
  onCancel: () => aiCalls?.cancel(),
  onForget: () => { if (ui.ai) aiForget(aiKey(ui.ai)); },
  onRoutine: () => { if (ui.ai) errands.routine(errandCtx(), ui.ai); },
  onClose: () => setMode('play'),
  onDismiss: () => { speech = null; canvas.focus({ preventScroll: true }); },
});
aiUi.dialog.insertBefore(marketUi.section, aiUi.dialog.lastChild);
dom.mount({ section: aiUi.section, dialog: aiUi.dialog, overlay: aiUi.overlay, box: marketUi.box });
async function aiBoot() {
  let sample = null;
  try { sample = await /** @type {any} */ (window).claude?.use?.('sample') ?? null; } catch { sample = null; }
  if (typeof sample !== 'function') return;
  aiCalls = createTalk({
    sample, memory: aiMemory, facts: (key) => aiFacts(key), day: () => dayIndex(state) + 1, now: () => performance.now(),
    setTimer: (fn, ms) => window.setTimeout(fn, ms), clearTimer: (h) => window.clearTimeout(h),
    onReply: aiReply, onProblem: aiProblem, onChange: () => {},
  });
  aiCalls.onRevoked(aiRevoked);
  aiApply();
}
void aiBoot();
function aiEvents(events) {
  for (const e of events) {
    if (!aiCalls) return;
    if (e.type === 'arrived' && !folkOf(state, e.id)?.job) aiCalls.did(aiKey(e.id), 'arrived at ' + placeWords(e.to, 'en', e.id));
  }
}
function syncAi(lang, dt) {
  marketStep();
  const s = aiCalls ? aiCalls.status() : { on: false, busy: null, used: 0, cap: 30, waitMs: 0, paused: false, auto: false };
  if (ui.mode === 'settings') aiUi.setSettings({ lang, available: !!aiCalls, on: s.on, used: s.used, cap: s.cap });
  const id = ui.mode === 'aitalk' && ui.ai && VILLAGERS[state.player.region].some((v) => v.id === ui.ai) && behaves(ui.ai) !== 'static' ? ui.ai : null;
  const trade = !!id && behaves(id) === 'auto';
  if (id) {
    const key = aiKey(id), mem = aiCalls?.memoryOf(key) ?? { plan: '', log: [] }, st = aiStatus.get(key);
    const status = s.busy === key ? t(lang, 'ai.thinking') : s.busy && !s.auto ? t(lang, 'ai.busy') : s.used >= s.cap ? t(lang, 'ai.capped') : st ? t(lang, st.key, st.vars) : '';
    aiUi.setDialog({ lang, id, name: villagerName(id, lang), log: mem.log.map((e) => ({ who: e.who, text: e.k ? logText(e, (k, v) => t(lang, k, v)) : e.text.replace(/ \(offer \d+\)/, '') })), doing: doingText(id, lang), status, busy: !!s.busy && !s.auto, used: s.used, cap: s.cap, canRoutine: ['linger', 'wait', 'follow', 'walk'].includes(errands.doing(id)), canForget: mem.log.length > 0 || !!mem.plan, trade });
  } else aiUi.setDialog(null);
  marketUi.setSection(id ? marketSection(id, lang) : null);
  const offers = ui.mode === 'play' && routineNeeded(state) ? playerOffers(lang) : [];
  marketUi.setBox(ui.mode === 'play' && (offers.length || s.on) && routineNeeded(state) ? { lang, offers, count: s.on ? t(lang, 'ai.count.short', { n: s.used, cap: s.cap }) : '', paused: s.paused, ai: s.on } : null);
  const shown = speech && s.on && ui.mode === 'play';
  if (shown) { speech.left -= Math.min(dt, 100); if (speech.left <= 0) speech = null; }
  aiUi.setSpeech(shown && speech ? { lang, name: villagerName(speech.id, lang), text: speech.text } : null);
}
const placeName = (p, lang) => (p.kind === 'candidate' ? t(lang, 'trace.spot') : p.kind === 'target' ? t(lang, 'spot.' + p.id) : p.kind === 'villager' ? t(lang, 'villager.' + p.id) : p.kind === 'craft' ? t(lang, 'place.craft.' + p.craft) : p.kind === 'booth' ? t(lang, boothNameKey(state.player.region, p.id)) : p.kind === 'landmark' ? t(lang, 'place.landmark.' + p.id) : t(lang, 'place.' + p.kind));
const placeByKey = (key) => places.find((p) => placeKey(p) === key) ?? null;
function setFocus(key) {
  const before = focusKey;
  focusKey = key;
  const p = key ? placeByKey(key) : null;
  if (p) say(t(settings.lang, p.kind === 'candidate' ? 'trace.focus' : p.kind === 'target' ? 'ann.focus.target' : p.offer ? 'ann.focus.offer' : 'ann.focus', { name: placeName(p, settings.lang) }));
  else if (before) say(t(settings.lang, 'ann.focus.clear'));
  else say(t(settings.lang, 'ann.focus.none'));
}
function villageKey(e) {
  const k = String(e.key);
  const tab = k === 'Tab', pick = k.toLowerCase() === 'i';
  if ((!tab && !pick) || ui.mode !== 'play') return false;
  const od = e.target && e.target.ownerDocument;
  if (e.target !== canvas && !(od && (e.target === od.body || e.target === od.documentElement))) return false;
  const dir = e.shiftKey ? -1 : 1;
  const pool = moving ? places.filter((p) => p.kind === 'candidate') : places; // while a trace is being moved, I and Tab cycle only the free spots it can go to
  let next = cycleFocus(pool, focusKey, dir, walkerTile(walker));
  if (next === null && tab) { if (focusKey !== null) setFocus(null); return false; }
  if (next === null) next = cycleFocus(pool, null, dir, walkerTile(walker)); // I wraps round
  setFocus(next);
  focusPeek = next !== null;
  return true;
}

function blockedCue(gx, gy, why = null) {
  const now = nowMs();
  walkCue = { gx, gy, born: now };
  if (now - lastBlockedSay > 1500) { lastBlockedSay = now; feedback([{ kind: 'blocked', text: t(settings.lang, why ? 'walk.blocked.' + why : 'walk.blocked') }]); }
}
let arrival = null; // kind 'tile' is the tile bubble (a free tile the villager walked to), the others a neighbour or station
let pendingTile = null;
const arrivalKey = (a) => (a.kind === 'tile' ? tileKey(a.gx, a.gy) : placeKey(a));
function clearArrival(op = null) {
  if (!arrival) return;
  if (op && arrival.kind !== 'tile' && arrival.kind !== 'landmark') tel.record('arrive', { op }); // the tile bubble shows after every tap on open ground: not counted, so the neighbour and station numbers stay readable
  arrival = null;
}
function showArrival(done) {
  arrival = { kind: done.kind, id: done.id, gx: done.gx, gy: done.gy };
  const m = currentArrival();
  if (done.kind !== 'landmark') tel.record('arrive', { op: 'shown' }); // looking at a landmark is not counted
  if (m) say(m.say);
}
function currentArrival() {
  if (!arrival) return null;
  if (arrival.kind === 'tile') return tileBubble(arrival.gx, arrival.gy);
  return bubbleAt(arrival);
}
function hereNow() {
  const first = (m) => m.buttons.find((b) => !b.disabled) ?? m.buttons[0];
  const shown = arrival ? currentArrival() : null;
  if (shown) return { button: first(shown), name: shown.name };
  if (ui.mode === 'play' && !isWalking(walker)) {
    const [x, y] = walkerTile(walker);
    const far = (p) => Math.max(Math.abs(p.gx - x), Math.abs(p.gy - y));
    const near = places.filter((p) => ['villager', 'craft', 'kitchen', 'home', 'booth', 'landmark'].includes(p.kind) && far(p) <= 1).sort((a, b) => far(a) - far(b))[0];
    const m = near ? bubbleAt(near) : tileBubble(x, y);
    if (m) return near && near.kind === 'landmark' ? { place: near, button: { text: t(settings.lang, 'arrive.open'), label: m.name } , name: m.name } : { button: first(m), name: m.name };
  }
  return null;
}
function hereModel() {
  const h = hereNow();
  if (!h) return { text: t(settings.lang, 'here.none'), label: t(settings.lang, 'here.none'), disabled: true };
  return { text: h.button.text, label: h.button.label.includes(h.name) ? h.button.label : `${h.button.label}: ${h.name}`, disabled: !!h.button.disabled };
}
function bubbleAt(a) {
  const p = placeByKey(arrivalKey(a));
  if (!p) return null;
  const offers = todaysOffers();
  return arrivalModel(a, { lang: settings.lang, name: placeName(p, settings.lang), offers, task: taskValid(ui.task, state.player.region, dayIndex(state), offers), doorstep: doorstepHolds(), pieces: bagPieceCount(), dishes: bagDishCount(), folk: p.kind === 'villager' ? folkControls(p.id, settings.lang) : null, rack: !!containerOfKind(state, 'rack'), sketches: sketchesInBag(state).length, pictures: state.pieces.list.filter((x) => x.kind === 'sketch' || x.from).length, gallery: !!containerOfKind(state, 'gallery'), board: isOwned(state, 'VI5'), wall: state.pieces.list.length > 0 });
}
function bagPieceCount() { const b = bagOf(state); return state.pieces.list.filter((p) => p.at === b.id).length; }
function bagDishCount() { return DISH_IDS.reduce((n, d) => n + carriedOf(state, d), 0); }
function doorstepHolds() { const d = doorstepOf(state); return !!d && (d.stacks.length > 0 || state.pieces.list.some((p) => p.at === d.id)); }
let hoeSel = null;
const hoeOpts = () => (hoeSel === 'one' ? { line: false } : { line: true, dir: hoeSel === null ? walker.dir : hoeSel });
function hoeLine(gx, gy) {
  const lang = settings.lang;
  const what = hoeSel === 'one' ? t(lang, 'farm.row.oneword') : t(lang, 'farm.dir.' + (hoeSel === null ? walker.dir : hoeSel));
  return { text: hoeSel === 'one' ? t(lang, 'farm.row.one') : t(lang, 'farm.row.dir', { dir: what }), label: t(lang, 'farm.row.label', { what }), say: t(lang, 'farm.row.said', { what }), event: { type: 'tileLine', gx, gy } };
}
let baitSel = null;
function baitLine(gx, gy) {
  const lang = settings.lang;
  const what = baitSel ? t(lang, 'bait.kind.' + baitSel, { n: countOf(state, BAIT_ITEM[baitSel]) }) : t(lang, 'bait.none');
  return { text: t(lang, 'bait.line', { what }), label: t(lang, 'bait.label', { what }), say: t(lang, 'bait.said', { what }), event: { type: 'tileLine', kind: 'bait', gx, gy } };
}
const cycleBait = () => { baitSel = baitSel === null ? 'grain' : baitSel === 'grain' ? 'greens' : null; };
function cycleHoe() {
  const f = walker.dir;
  const seq = [f, (f + 1) % 4, (f + 2) % 4, (f + 3) % 4, 'one'];
  const i = hoeSel === null ? 0 : hoeSel === 'one' ? 4 : seq.indexOf(hoeSel);
  const n = seq[(i + 1) % 5];
  hoeSel = n === f ? null : n;
}
function tileBubble(gx, gy) {
  const tile = { gx, gy };
  const lang = settings.lang;
  const actions = tileActions(state, tile, {}).map((x) => (x.reason === 'emptyCan' ? { ...x, enabled: true } : x)); // an empty can is still choosable: choosing it walks to water (amendment 65)
  const cls = tileClasses(state, tile)[0];
  const tr = cls === 'trace' ? traceAt(state, state.player.region, gx, gy) : null; // what a job left here: the bubble names it
  const a = arrival && arrival.kind === 'tile' && arrival.gx === gx && arrival.gy === gy ? arrival : null;
  let picker = null;
  if (a && a.picker === 'seed') {
    const seeds = plantableSeeds(state, state.player.region, groundOf(state.player.region, gx, gy));
    if (seeds.length > 1) picker = { kind: 'seed', seeds: seeds.map((x) => ({ crop: x.crop, name: cropName(lang, x.crop), have: x.have })), sel: Math.min(a.sel ?? 0, seeds.length - 1) };
  } else if (a && a.picker === 'coppice') picker = { kind: 'coppice' };
  const row = !picker && hasTool(state, 'hoe', 2) && actions.some((x) => (x.id === 'clear' || x.id === 'work') && x.enabled) ? hoeLine(gx, gy) : !picker && isOwned(state, 'WA4') && actions.some((x) => x.id === 'fish') ? baitLine(gx, gy) : null;
  const name = tr ? t(lang, 'trace.name.' + tr.kind) : tileNameOf(state, tile, cls, lang);
  const fishNow = fishFloat && fishFloat.gx === gx && fishFloat.gy === gy ? (fishFloat.bitten ? 'pull' : 'wait') : null;
  return actions.length ? tileBubbleModel({ lang, tile, cls, actions, name, text: ripeDayText(state, tile, cls, lang), ground: groundOf(state.player.region, gx, gy), ...(picker ? { picker } : {}), ...(row ? { line: row } : {}), ...(fishNow ? { fish: fishNow, fishBoat: !!fishFloat.boat } : {}) }) : null;
}
function showTileBubble(gx, gy) {
  const m = tileBubble(gx, gy);
  if (!m) return;
  clearArrival();
  arrival = { kind: 'tile', id: `${gx},${gy}`, gx, gy };
  say(m.say);
}
function openPicker(kind, gx, gy) {
  const [wx, wy] = walkerTile(walker);
  if (wx !== gx || wy !== gy || isWalking(walker)) return false;
  if (!arrival || arrival.kind !== 'tile' || arrival.gx !== gx || arrival.gy !== gy) arrival = { kind: 'tile', id: `${gx},${gy}`, gx, gy };
  arrival.picker = kind; arrival.sel = 0;
  const m = tileBubble(gx, gy);
  if (m) say(m.say);
  return true;
}
let tileFx = null;
const rounds = createRounds(); // the villagers' walk through their day (ai/rounds.js): never saved
const activity = createActivity(); // the pose of the last thing done (render/activity.js): never saved, never waited for
let fishFloat = null;
const fishWhere = (res) => (res && ['bank', 'pier', 'pond', 'boat'].includes(res.where) ? res.where : 'bank');
function runFishVerb(a, ev) {
  const lang = settings.lang;
  const act = { gx: ev.gx, gy: ev.gy };
  if (a.id === 'castNet') {
    doAct({ type: 'castNet', ...act });
    const res = lastActResult;
    feedback([{ kind: res && res.ok ? 'tend' : 'blocked', text: fishFeedback(lang, 'castNet', res) }]);
    return;
  }
  if (fishFloat && fishFloat.gx === ev.gx && fishFloat.gy === ev.gy) { // a line is already out here (from the bank or the boat: either verb waits and pulls it)
    if (fishFloat.bitten) pullFish(); else say(t(lang, 'fish.waiting'));
    return;
  }
  const boat = a.id === 'fishBoat'; // from the boat (WA9, WA10): the same cast and pull, on calm water, with the boat's own row
  doAct({ type: 'cast', ...act, ...(boat ? { boat: true } : {}) });
  const res = lastActResult;
  if (!res || !res.ok) { feedback([{ kind: 'blocked', text: fishFeedback(lang, 'cast', res) }]); return; }
  const sp = fishSpotAt(state.player.region, dateOf(state).phase, ev.gx, ev.gy);
  if (!sp) return;
  const [fx, fy] = boat ? floatBesideBoat(sp) : sp.water;
  fishFloat = { gx: ev.gx, gy: ev.gy, bx: sp.water[0], by: sp.water[1], wx: fx, wy: fy, castNo: res.castNo, born: nowMs(), waitMs: settings.catchAssist ? ASSIST_WAIT_MS : res.waitMs, bitten: false, region: state.player.region, where: fishWhere(res), bait: baitUsable(state, baitSel), boat };
  feedback([{ kind: 'tend', text: fishFeedback(lang, 'cast', res) }]);
}
function floatBesideBoat(sp) {
  const [wx, wy] = sp.water, dx = wx - sp.at[0], dy = wy - sp.at[1];
  const open = (/** @type {any} */ [x, y]) => x >= 0 && y >= 0 && x < GRID && y < GRID && world.kind[y * GRID + x] === 'water';
  return [[wx + dx, wy + dy], [wx + dy, wy + dx], [wx - dy, wy - dx]].find(open) ?? sp.water;
}
function pullFish() {
  if (!fishFloat) return;
  const f = fishFloat;
  doAct({ type: 'pull', gx: f.gx, gy: f.gy, ...(f.bait ? { bait: f.bait } : {}), ...(f.boat ? { boat: true } : {}) });
  const res = lastActResult;
  if (res && res.ok) { if (f.boat) fishLinger = { gx: f.gx, gy: f.gy, bx: f.bx, by: f.by, wx: f.wx, wy: f.wy, region: f.region, until: nowMs() + CATCH_LINGER_MS }; fishFloat = null; feedback([{ kind: 'tend', text: fishFeedback(settings.lang, 'pull', res) }]); tileFx = { gx: f.wx, gy: f.wy, kind: 'harvest', born: nowMs() }; }
  else { fishFloat = null; feedback([{ kind: 'blocked', text: fishFeedback(settings.lang, 'pull', res) }]); }
}
function fishStep(frameMs, regionId) {
  if (!fishFloat) return;
  const f = fishFloat;
  if (ui.mode !== 'play' || f.region !== regionId || isWalking(walker) || walker.x !== f.gx || walker.y !== f.gy) { fishFloat = null; return; }
  if (!f.bitten && frameMs - f.born >= f.waitMs) {
    f.bitten = true;
    if (tel.enabled) tel.record('fish', { op: 'bite', where: f.where });
    if (settings.catchAssist) { pullFish(); return; }
    feedback([{ kind: 'bite', text: t(settings.lang, 'fish.bite') }]);
  }
}
function fishView(regionId, frameMs) {
  const spots = fishSpotsIn(regionId, dateOf(state).phase).map((f) => ({ gx: f.at[0], gy: f.at[1], water: f.water, net: !!f.net }));
  const fl = fishFloat && fishFloat.region === regionId ? { wx: fishFloat.wx, wy: fishFloat.wy, bitten: fishFloat.bitten, age: Math.max(0, frameMs - fishFloat.born) } : null;
  return { spots: ui.mode === 'intro' ? [] : spots, float: ui.mode === 'intro' ? null : fl };
}
function runSiteVerb(a, ev) {
  const lang = settings.lang;
  clearArrival();
  if (a.id === 'openBooth') { const b = boothFrontAt(state.player.region, ev.gx, ev.gy); if (b) handle({ type: 'interact', kind: 'booth', id: b.id }); return; }
  if (a.id === 'sketch') { handle({ type: 'panel', action: { type: 'openSketch', view: siteAt(state.player.region, ev.gx, ev.gy)?.id === 'bench' ? 'bench' : 'well' } }); return; }
  if (a.id === 'openMarket' || a.id === 'sit') { handle({ type: 'mode', mode: a.id === 'sit' ? 'sit' : 'market' }); return; }
  doAct({ type: a.id === 'hangFish' ? 'rackHang' : a.id === 'takeFish' ? 'rackTake' : 'pondHarvest' });
  const res = lastActResult;
  feedback([{ kind: res && res.ok ? 'tend' : 'blocked', text: waterFeedback(lang, a.id, res) }]);
  if (res && res.ok && a.id === 'pondFish') tileFx = { gx: ev.gx, gy: ev.gy, kind: 'harvest', born: nowMs() };
}
function runGearVerb(id, tile) {
  const lang = settings.lang;
  clearArrival();
  doAct({ type: id === 'fill' ? 'fill' : id === 'putCan' ? 'canDrop' : 'canPick', ...tile });
  if (lastActResult && lastActResult.ok) feedback([{ kind: id === 'fill' ? 'tend' : 'look', text: t(lang, 'gear.did.' + id, { n: CAN_FILLS }) }]);
}
function onGear(action) {
  const lang = settings.lang;
  const [gx, gy] = walkerTile(walker);
  const loan = action.type === 'loanEnd' ? state.gear.loans.find((l) => l.id === action.id) : null;
  doAct(action.type === 'canDrop' ? { type: 'canDrop', gx, gy } : action);
  const res = lastActResult;
  if (!res || !res.ok) return;
  let text = action.type === 'canDrop' ? t(lang, 'gear.dropped') : action.type === 'canRecall' ? t(lang, 'gear.recalled') : t(lang, 'gear.returned', { thing: thingWords(lang, loan) });
  if (res.region) text += ' ' + t(lang, 'gear.returned.house', { region: t(lang, 'region.' + res.region) });
  else if (res.placed) text += ' ' + t(lang, res.placed === 'toDoorstep' ? 'ai.done.doorstep' : 'ai.done.chest');
  store.save(state);
  marketResult = null;
  feedback([{ kind: 'look', text }]);
}
let fillOnArrive = null;
function walkToFill() {
  const from = walkerTile(walker);
  const spots = [...fillPoints(state.player.region)].map((k) => k.split(',').map(Number)).sort((a, b) => Math.abs(a[0] - from[0]) + Math.abs(a[1] - from[1]) - Math.abs(b[0] - from[0]) - Math.abs(b[1] - from[1]));
  for (const [gx, gy] of spots) {
    const r = walkerCommand(walker, walkWorld, { type: 'goTo', target: { type: 'tile', gx, gy } });
    if (r.cue) continue;
    walker = r.w;
    pendingTile = null;
    clearArrival();
    fillOnArrive = { gx, gy, region: state.player.region };
    say(t(settings.lang, 'gear.going'));
    return;
  }
}
function checkFill() {
  if (!fillOnArrive || isWalking(walker)) return;
  const f = fillOnArrive;
  fillOnArrive = null;
  if (f.region === state.player.region && walker.x === f.gx && walker.y === f.gy) runGearVerb('fill', { gx: f.gx, gy: f.gy });
}
function runTileVerb(ev) {
  const tile = { gx: ev.gx, gy: ev.gy };
  const a = Number.isInteger(ev.gx) && Number.isInteger(ev.gy) ? tileActions(state, tile, {}).find((x) => x.id === ev.id) : null;
  if (!a) return;
  const lang = settings.lang;
  if (!a.enabled) { say(verbReasonText(lang, a)); if (a.reason === 'emptyCan') walkToFill(); return; }
  if (GEAR_VERB_IDS.includes(a.id)) { runGearVerb(a.id, tile); return; }
  if (FISH_VERB_IDS.includes(a.id)) { runFishVerb(a, ev); return; }
  if (SITE_VERB_IDS.includes(a.id) || a.id === 'sketch') { runSiteVerb(a, ev); return; } // sketching is the view's too (FR-51)
  if (FARM_VERB_IDS.includes(a.id)) { // the land verbs (phase 2): the sim decides
    let crop = typeof ev.crop === 'string' ? ev.crop : null;
    if (a.id === 'plant' && !crop) { // one seed in season plants at once; several open the seed picker (Today's button, away from the tile, takes the first)
      const seeds = plantableSeeds(state, state.player.region, groundOf(state.player.region, ev.gx, ev.gy));
      if (seeds.length > 1 && openPicker('seed', ev.gx, ev.gy)) return;
      crop = seeds[0] ? seeds[0].crop : null;
    }
    if (a.id === 'coppice' && ev.confirmed !== true && openPicker('coppice', ev.gx, ev.gy)) return; // the tree goes back to a sapling: asked once
    const had = state.land.starters.length;
    const act = { type: a.id, gx: ev.gx, gy: ev.gy, ...(crop ? { crop } : {}), ...((a.id === 'clear' || a.id === 'work') && hasTool(state, 'hoe', 2) ? hoeOpts() : {}) };
    doAct(act);
    clearArrival();
    const res = lastActResult;
    feedback([{ kind: res && res.ok ? 'tend' : 'blocked', text: farmFeedback(lang, a.id, res) }]);
    if (res && res.ok && ['water', 'waterTree', 'harvest', 'pickFruit', 'cutReeds', 'gatherBranch', 'plant', 'plantSapling', 'work', 'clear'].includes(a.id)) tileFx = { gx: ev.gx, gy: ev.gy, kind: a.id === 'water' || a.id === 'waterTree' ? 'water' : a.id === 'harvest' || a.id === 'pickFruit' || a.id === 'cutReeds' || a.id === 'gatherBranch' ? 'harvest' : 'earth', born: nowMs() };
    if (a.id === 'clear' && state.land.starters.length > had) feedback([{ kind: 'bag', text: t(lang, 'farm.starter', { n: STARTER_SEEDS }) }]);
    return;
  }
  const tr = traceAt(state, state.player.region, ev.gx, ev.gy);
  if (a.id === 'look') {
    if (tr) feedback([{ kind: 'look', text: traceLookText(lang, tr.kind, daysLeft(tr, dayIndex(state))) }]);
    else { const c = tileClasses(state, tile); feedback([{ kind: 'look', text: farmLookText(state, tile, c[0], lang) ?? lookText(lang, c[0], c[1] ?? null) }]); }
  } else if (a.id === 'takeDown' && tr) {
    doAct({ type: 'traceTakeDown', id: tr.id });
    clearArrival();
    if (lastActResult && lastActResult.ok) feedback([{ kind: 'look', text: t(lang, 'trace.takenDown', { name: t(lang, 'trace.name.' + tr.kind) }) }]);
  } else if (a.id === 'move' && tr) startMove(tr);
}
function startMove(tr) {
  clearArrival();
  pendingTile = null;
  moving = { id: tr.id };
  refreshPlaces();
  const first = cycleFocus(places.filter((p) => p.kind === 'candidate'), null, 1, walkerTile(walker));
  if (first) setFocusSilently(first);
  say(traceMoveHint(settings.lang, tr.kind));
}
function cancelMove(speak) {
  if (!moving) return;
  moving = null;
  if (focusKey && focusKey.startsWith('candidate:')) focusKey = null;
  refreshPlaces();
  if (speak) say(t(settings.lang, 'trace.move.cancel'));
}
function putTrace(at) {
  const id = moving ? moving.id : -1;
  moving = null;
  if (focusKey && focusKey.startsWith('candidate:')) focusKey = null;
  doAct({ type: 'traceMove', id, to: at });
  refreshPlaces();
  const tr = state.traces.list.find((x) => x.id === id);
  if (lastActResult && lastActResult.ok && tr) feedback([{ kind: 'look', text: t(settings.lang, 'trace.moved', { name: t(settings.lang, 'trace.name.' + tr.kind), until: t(settings.lang, 'trace.until.' + daysLeft(tr, dayIndex(state))) }) }]);
  else say(t(settings.lang, 'trace.move.cancel'));
}
const standsAtHome = () => besideHome(walkerTile(walker), places);
const standsAtStore = (at) => (at === 'rack' ? besideStation(walkerTile(walker), places, 'craft') : at === 'gallery' ? besideStation(walkerTile(walker), places, 'kitchen') : standsAtHome());
const storeAtOf = (ev) => { const at = ev.type === 'panel' ? ev.action && ev.action.at : ev.at; return at === 'rack' || at === 'gallery' ? at : 'home'; };
function arrive(done) {
  if (!done) return;
  if (done.type === 'visit') showArrival(done); // a neighbour who strolled a step or two meanwhile is still the one the bubble names: it follows them (syncArrival)
  else applyPlay({ type: 'tendIndex', index: done.index });
}
function walkToPoint(x, y) {
  focusPeek = false;
  const [wx, wy] = toWorld(camera, x, y); // a frame point is over the village at the camera's offset
  let target = targetAt(wx, wy, world.h, places, retiredSpots(state.player.region));
  if (crew && crew.mode === 'fish' && crew.k >= 1 && Math.abs(wx - crew.x) <= 34 && wy >= crew.y - 40 && wy <= crew.y + 12) target = { type: 'tile', gx: walker.x, gy: walker.y }; // a tap on the villager in the boat: their own tile, for Pull
  if (!target) { tel.record('friction', { what: 'clickNothing' }); return; }
  goToTarget(target);
}
function goToTarget(target) {
  if (moving) { // a trace is being moved: a tap on a marked free spot puts it there, any other tap leaves it where it is and walks as usual
    if (target.type === 'place' && target.kind === 'candidate') { putTrace(target.id); return; }
    cancelMove(false);
  }
  if (target.type === 'tile') { const fw = fishSpotOfWater(state.player.region, dateOf(state).phase, target.gx, target.gy); if (fw) target = { type: 'tile', gx: fw.at[0], gy: fw.at[1] }; } // a tap on the water of a fishing spot walks to where one casts from
  if (target.type === 'tile' && fishFloat && fishFloat.boat && target.gx === fishFloat.wx && target.gy === fishFloat.wy) target = { type: 'tile', gx: fishFloat.gx, gy: fishFloat.gy }; // the float of a cast from the boat
  const onTarget = target.type === 'place' && target.kind === 'target'; // the next stop of an accepted job: walk ONTO it (the step happens on arrival, see checkTask)
  if (onTarget) target = { type: 'tile', gx: target.gx, gy: target.gy };
  if (target.type === 'place') { setFocusSilently(null); target = { ...target, stand: placeByKey(placeKey(target))?.stand }; } // a booth or the landmark is walked to from its front
  { const c = target.type === 'tile' ? commonUseAt(state, state.player.region, target.gx, target.gy) : null; if (c) target = { type: 'tile', gx: c.stand[0], gy: c.stand[1] }; } // a tap on a common tree or a standing reed clump walks to where it is used from
  const again = isWalking(walker) && sameDestination(walker, target); // a second tap on what the villager is already walking to: the same walk, not a new one
  if (!again) clearArrival(arrival && target.type === 'place' && arrival.kind === target.kind && arrival.id === target.id ? null : 'left');
  const from = walkerTile(walker);
  const r = walkerCommand(walker, walkWorld, { type: 'goTo', target });
  walker = r.w;
  const why = r.cue ? whyBlocked(walkWorld, from, target) : null;
  if (tel.enabled && !again) {
    if (target.type === 'place') { if (target.kind !== 'landmark') tel.record('click', { target: target.kind === 'villager' ? 'villager' : 'station' }); }
    else if (onTarget) tel.record('click', { target: 'task' }); // the next stop of a job is not a tending item: counted apart, so clicks on items and tends line up
    else if (target.type === 'spot') tel.record('click', { target: 'item' });
    if (r.cue) tel.record('friction', { what: why === 'water' || why === 'wall' || why === 'house' || why === 'scenery' ? 'decorTap' : 'unreachable' }); // a tap on water or scenery is curiosity, not a lost player
    else if (!r.done) tel.record('walk', { via: 'tap' });
  }
  if (r.cue) { const [gx, gy] = target.type === 'spot' ? SPOT_TILES[target.index] : [target.gx, target.gy]; blockedCue(gx, gy, why); }
  pendingTile = !r.cue && target.type === 'tile' && !onTarget ? { gx: target.gx, gy: target.gy } : null; // a free tile: the tile bubble shows when the villager stands on it
  arrive(r.done);
}
const setFocusSilently = (key) => { focusKey = key; };
function goToFocus() {
  const p = focusKey ? placeByKey(focusKey) : null;
  if (!p) return;
  focusPeek = false;
  if (p.kind === 'candidate') { putTrace(p.id); return; }
  pendingTile = null;
  clearArrival('left');
  const target = p.kind === 'target' ? { type: 'tile', gx: p.gx, gy: p.gy } : { type: 'place', kind: p.kind, id: p.id, gx: p.gx, gy: p.gy, stand: p.stand };
  const from = walkerTile(walker);
  const r = walkerCommand(walker, walkWorld, { type: 'goTo', target });
  walker = r.w;
  if (r.cue) { tel.record('friction', { what: 'unreachable' }); blockedCue(p.gx, p.gy, whyBlocked(walkWorld, from, target)); }
  else if (r.done) arrive(r.done);
  else say(t(settings.lang, 'walk.to', { name: placeName(p, settings.lang) }));
}
function checkTask() {
  if (ui.mode !== 'play' || !ui.task || isWalking(walker)) return;
  const r = taskArrive(ui.task, walker.x, walker.y);
  if (!r.event) return;
  const lang = settings.lang;
  const task = ui.task;
  ui = { ...ui, task: r.task };
  activityJob(activity, task, nowMs(), [walker.x, walker.y]);
  if (r.event === 'done') {
    if (focusKey && focusKey.startsWith('target:')) focusKey = null;
    if (task.work) { doAct({ type: 'tend', kind: task.kind }); onTend(task.kind); } // village work from the notice board
    else doAct({ type: 'completeJob', index: task.index, via: 'world' }); // same action as the shortcut: reward, played day and the toast come from the world
  } else {
    const tg = taskTarget(r.task);
    if (tg) feedback([{ kind: 'tend', text: t(lang, 'task.step', { step: taskLine(r.task, lang), n: tg.step + 1, m: tg.of }) }]);
  }
}
function walkKey(key) {
  focusPeek = false;
  const here = walkerTile(walker);
  pendingTile = null;
  clearArrival('left');
  const r = walkerCommand(walker, walkWorld, { type: 'key', key });
  walker = r.w;
  if (r.cue) tel.record('friction', { what: 'blockedWalk' }); else tel.record('walk', { via: 'key' });
  if (r.cue) { const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][walker.dir]; blockedCue(walker.x + dx, walker.y + dy, whyStepBlocked(walkWorld, here[0], here[1], walker.dir)); }
}

const zoomLevels = () => (layout.phone ? PHONE_ZOOM_LEVELS : ZOOM_LEVELS);
const zoomNow = () => (layout.phone && settings.zoom === 100 ? PHONE_ZOOM_START : zoomIn(settings.zoom, zoomLevels())); // 100 is the untouched default: it is not a phone level
function setZoom(step) {
  const levels = zoomLevels(), now = zoomNow();
  const next = step ? stepZoom(now, step, levels) : levels[(levels.indexOf(now) + 1) % levels.length];
  if (next !== now) { settings = setSetting(settings, 'zoom', next); settingsStore.save(settings); camSnap = true; }
  say(t(settings.lang, 'ann.zoom', { n: zoomWord(next) }));
}
const zoomWord = (zoom) => (settings.lang === 'vi' ? String(zoom / 100).replace('.', ',') : String(zoom / 100));
const zoomModel = () => ({ text: t(settings.lang, 'zoom.button', { n: zoomWord(zoomNow()) }), label: t(settings.lang, 'zoom.label', { n: zoomWord(zoomNow()) }) });

function applyPlay(action) {
  switch (action.type) {
    case 'cycleHud': { // X or the fold button: full, one line, hidden (a small floating window skips the full box)
      let next = nextHud(hudState());
      if (next === 'full' && floatingSmall()) next = nextHud(next);
      settings = setSetting(settings, 'hud', next); settingsStore.save(settings); dom.render(settings.lang, settings);
      dom.setStatusOpen(next === 'full');
      say(t(settings.lang, 'ann.hud.' + next));
      break;
    }
    case 'toggleA11y': { const next = setSetting(settings, action.key, !settings[action.key]); if (next !== settings) { settings = next; settingsStore.save(settings); dom.render(settings.lang, settings); } break; }
    case 'enterRegion': { // travel by ticket once unlocked; the reason is spoken when it cannot happen (FR-14)
      const c = travelCheck(state, action.regionId);
      if (c.ok && ticketCost(action.regionId, homeOf(state)) > 0) { say(t(settings.lang, 'ann.travel.confirm')); setMode('travel'); }
      else if (c.ok) { doAct({ type: 'travel', regionId: action.regionId }); tendState.idx = 0; }
      else if (c.reason === 'locked') say(t(settings.lang, 'ann.travel.locked'));
      else if (c.reason === 'tickets') say(t(settings.lang, 'ann.travel.noticket'));
      break;
    }
    case 'tendNext': { const k = tendKinds(); const kind = k[tendState.idx % k.length]; doAct({ type: 'tend', kind }); tendState.idx++; onTend(kind); break; }
    case 'tendIndex': { const k = tendKinds()[action.index]; if (k) { doAct({ type: 'tend', kind: k }); onTend(k); } break; }
    case 'jobNext': {
      const flags = doneFlags(state.regions[state.player.region], dayIndex(state));
      const i = flags.slice(0, JOBS_PER_DAY).findIndex((f) => !f);
      if (i >= 0) doAct({ type: 'completeJob', index: i });
      break;
    }
    case 'sellAll': for (const a of sellAllActions(state)) doAct(a); break;
    case 'click': walkToPoint(action.x, action.y); break;
    default: doAct(action);
  }
}

function treeSayText(lang, e) {
  const node = e.id && Object.hasOwn(NODE_BY_ID, e.id) ? NODE_BY_ID[e.id] : null;
  return t(lang, e.key, { name: node ? t(lang, 'tree.n.' + node.id) : '', branch: node ? t(lang, 'tree.branch.' + node.branch) : '', n: TREE_NODES.length, b: TREE_BRANCHES.length });
}

function modeAnnouncement(mode) {
  const lang = settings.lang;
  if (mode === 'craft') return t(lang, 'ann.mode.craft', { title: t(lang, 'craft.title.' + ui.craft.kind) });
  if (mode === 'tree' && ui.tree && ui.tree.view === 'map') return t(lang, 'ann.mode.tree.map');
  if (mode === 'friends' && ui.panel.sel) return t(lang, 'ann.visit', { name: t(lang, 'villager.' + ui.panel.sel) });
  return t(lang, 'ann.mode.' + mode);
}

function showTileBubbleHere() {
  const [gx, gy] = walkerTile(walker);
  if (!tileBubble(gx, gy)) { say(t(settings.lang, 'tile.none')); return; }
  showTileBubble(gx, gy);
}

function handle(ev) {
  if (ev.type === 'panel' && ev.action && ev.action.type === 'folkLog') { logOpen = logOpen === ev.action.id ? null : ev.action.id; return; }
  if (ev.type === 'panel' && ev.action && ev.action.type === 'folkForget') { aiForget(aiKey(ev.action.id)); return; }
  if (ev.type === 'panel' && ev.action && ev.action.type === 'folkMode') { chooseMode(ev.action.id, ev.action.mode); return; }
  if (ev.type === 'panel' && ev.action && ev.action.type === 'aiTalk' && behaves(ev.action.id) === 'static') return;
  if (ev.type === 'zoom') { if (ui.mode === 'play' || ui.mode === 'sit') setZoom(ev.step); return; }
  if (ev.type === 'tileVerb') { runTileVerb(ev); return; }
  if (ev.type === 'here') { // the phone bar's first button does what that button of the bubble would
    const h = hereNow();
    if (h && !h.button.disabled) { if (h.place) showArrival(h.place); else handle(h.button.event); }
    return;
  }
  if (ev.type === 'closeArrival') { clearArrival(); canvas.focus(); return; }
  if (ev.type === 'tileBack' || ev.type === 'tileLine') { // the second step of the tile bubble: back to the verbs, or the next way for the broad hoe's row
    if (arrival && arrival.kind === 'tile' && arrival.gx === ev.gx && arrival.gy === ev.gy) {
      if (ev.type === 'tileBack') { arrival.picker = null; arrival.sel = 0; } else if (ev.kind === 'bait') cycleBait(); else cycleHoe();
      const m = tileBubble(ev.gx, ev.gy);
      if (m) say(ev.type === 'tileLine' && m.line ? m.line.say : m.say);
    }
    return;
  }
  if (arrival && arrival.kind === 'tile' && arrival.picker && ui.mode === 'play' && ev.type === 'key') { // the picker: arrows choose, Enter does it (below), Escape goes back
    const k = String(ev.key).toLowerCase();
    if (k === 'escape') { arrival.picker = null; arrival.sel = 0; const m = tileBubble(arrival.gx, arrival.gy); if (m) say(m.say); return; }
    if (arrival.picker === 'seed' && Object.hasOwn(KEY_DIRS, k)) {
      const pickable = plantableSeeds(state, state.player.region, groundOf(state.player.region, arrival.gx, arrival.gy));
      const n = pickable.length;
      arrival.sel = ((arrival.sel ?? 0) + (KEY_DIRS[k] === 1 || KEY_DIRS[k] === 2 ? 1 : n - 1)) % Math.max(1, n);
      const sd = pickable[arrival.sel];
      if (sd) say(`${cropName(settings.lang, sd.crop)} (${sd.have})`);
      return;
    }
  }
  if (moving && ui.mode === 'play' && ev.type === 'key' && ev.key === 'Escape') { cancelMove(true); return; } // leave the trace where it is
  if (ui.mode !== 'intro' && standsAtHome() && ((ev.type === 'key' && ui.mode === 'play' && String(ev.key).toLowerCase() === 'u') || (ev.type === 'mode' && ev.mode === 'bag'))) ev = { type: 'openStorage', tab: 'bag' };
  if ((ev.type === 'openStorage' || (ev.type === 'panel' && ev.action && ev.action.type === 'openStorage')) && !standsAtStore(storeAtOf(ev))) { say(t(settings.lang, 'store.notat' + (storeAtOf(ev) === 'home' ? '' : '.' + storeAtOf(ev)))); return; }
  if (arrival && (ev.type === 'openStorage' || (ev.type === 'panel' && ev.action && ev.action.type === 'openStorage'))) clearArrival('opened');
  if (arrival && arrival.kind === 'tile' && ui.mode === 'play' && ev.type === 'key' && ev.key === 'Enter' && (focusKey === null)) { // the keyboard way: Enter does the first verb of the tile bubble
    const m = /** @type {any} */ (currentArrival()), first = m && ([...m.buttons, ...(m.more ?? [])].find((b) => b.primary && !b.disabled) ?? [...m.buttons, ...(m.more ?? [])].find((b) => !b.disabled));
    if (first) runTileVerb(first.event);
    return;
  }
  if (!arrival && ui.mode === 'play' && ev.type === 'key' && ev.key === ' ' && focusKey === null) { showTileBubbleHere(); return; }
  if (arrival && (ev.type === 'mode' || ev.type === 'interact' || (ev.type === 'panel' && ev.action && (ev.action.type === 'acceptJob' || ev.action.type === 'pickGift' || ev.action.type === 'pickSell' || ev.action.type === 'openPanel' || ev.action.type === 'aiTalk')))) clearArrival('opened'); // the bubble's own buttons
  if (arrival && ui.mode === 'play' && ev.type === 'key' && ev.key === 'Enter' && (focusKey === null || focusKey === arrivalKey(arrival))) { const a = arrival; clearArrival('opened'); handle({ type: 'interact', kind: a.kind, id: a.id }); return; } // the keyboard way in: a deliberate Enter
  if (arrival && ui.mode === 'play' && ev.type === 'key' && ev.key === 'Escape') { clearArrival('left'); setFocusSilently(null); return; }
  if (ev.type === 'click' && !layout.compact && hintShown() && inHint(hintBox(settings.lang, settings.textSize === 'large' ? LARGE_SCALE : 1), ev.x, ev.y)) { dismissHint('dismissed'); return; }
  if (ev.type === 'key' && ui.mode === 'play' && focusKey && ev.key === 'Enter') { goToFocus(); return; }
  if (ev.type === 'key' && ui.mode === 'play' && focusKey && ev.key === 'Escape') { setFocus(null); return; }
  if (ev.type === 'key' && String(ev.key).toLowerCase() === 'q' && (ui.mode === 'play' || ui.mode === 'sit')) { void windowMode.toggle(); return; }
  if (ev.type === 'gear') { onGear(ev.action); return; }
  if (ev.type === 'key' || ev.type === 'click' || ev.type === 'mode' || ev.type === 'panel' || ev.type === 'work' || ev.type === 'interact' || ev.type === 'openStorage' || ev.type === 'store') {
    const prevMode = ui.mode, prevCook = ui.cook, prevCraft = ui.mode === 'craft' ? ui.craft : null;
    const prevHome = ui.home;
    const r = uiReduce(ui, ev, state);
    ui = r.ui;
    if (ui.mode === 'home' && ui.home !== prevHome) sayHomePart(prevHome); // arming a part or selecting a placed one: say what it is and what it is for
    if (prevCraft && ui.mode === 'craft' && ui.craft !== prevCraft) { // a craft tap: say the gentle note after a wrong one, or the new step and what comes next
      const before = craftCueText(prevCraft, settings.lang), after = craftCueText(ui.craft, settings.lang);
      if (after.note && after.key !== before.key) say(after.note);
      else if (after.progress && after.step !== before.step) say(`${after.progress}. ${after.next}`);
    }
    telUndo = prevMode === 'home' && ((ev.type === 'key' && String(ev.key).toLowerCase() === 'z') || (ev.type === 'work' && !!ev.action && ev.action.type === 'homeUndo'));
    for (const a of r.actions) {
      const was = state;
      doAct(a);
      if (a.type === 'sellDishToVillager') onDishSale(a, was);
      if (a.type === 'roleTrade') feedback([{ kind: lastActResult?.ok ? 'bought' : 'blocked', text: roleTradeText(settings.lang, a, lastActResult) }]);
      if (PIECE_ACTION_TYPES.includes(a.type)) onPiece(a, was);
      else if (a.type === 'craftDone') onCraftKept(a, was);
      if (a.type === 'tend') onTend(a.kind);
      else if (a.type === 'unlockNode') feedback([{ kind: lastActResult && lastActResult.ok ? 'bought' : 'blocked', text: treeResultText(settings.lang, lastActResult, was) }]); // what the unlock did, or why it did not, in words
    }
    telUndo = false;
    if (tel.enabled && !prevCook && ui.cook) tel.record('cook', { stage: 'started' });
    let accepted = false, verbAfter = null, goAfter = null;
    for (const e of r.effects) {
      if (e.type === 'introSeen') { settings = setSetting(settings, 'introSeen', true); settingsStore.save(settings); }
      else if (e.type === 'say') say(t(settings.lang, e.key, e.vars));
      else if (e.type === 'craftOpt') { const row = craftOptionRows(settings.lang, state, e.opts).find((r) => r.opt === e.opt); if (row) say(row.text); } // a craft choice (palette, pattern, border, seal) said in words
      else if (e.type === 'treeMap') tel.record('treeview', { view: 'map' }); // the Tree map was shown: one count, never a node
      else if (e.type === 'treeSay') say(treeSayText(settings.lang, e)); // the Tree screen's own words: the view changed, details opened or closed, the end of a branch
      else if (e.type === 'store') say(storeMessage(settings.lang, e.msg)); // what a move did, in words, for the live region (the screen shows the same line)
      else if (e.type === 'goPlace') { const p = places.find((x) => placeKey(x) === e.station); if (p) goAfter = { type: 'goPlace', place: p }; } // Today's walk to the rack's station, the gallery's or a booth; the overview's to the landmark
      else if (e.type === 'goPerson') { const p = places.find((x) => x.kind === 'villager' && x.id === e.id); if (p) goAfter = { type: 'goPlace', place: p }; } // the overview's walk to a neighbour
      else if (e.type === 'goTile') goAfter = e; // Today's "Walk there" for a farm thing: walk once the village is shown again
      else if (e.type === 'tileVerb') verbAfter = e; // a verb button of the Today page: run once the village is shown again
      else if (e.type === 'taskAccepted') accepted = true; // said after the screen change, so the live region ends on the job
    }
    if (ui.mode !== prevMode) {
      if (tel.enabled) telMode(prevMode);
      if (ui.mode === 'settings') refreshTelView();
      dom.show(ui.mode);
      if (ui.mode === 'play') canvas.focus();
      if (prevMode !== 'intro') say(modeAnnouncement(ui.mode));
      if (ui.mode === 'settings' && reportFocusPending) { say(reportFocusPending); reportFocusPending = ''; dom.focusReport(); } // the finish message is spoken after "Settings opened"
    }
    if (verbAfter && ui.mode === 'play') runTileVerb(verbAfter);
    if (goAfter && ui.mode === 'play') goToTarget(goAfter.type === 'goPlace' ? { type: 'place', kind: goAfter.place.kind, id: goAfter.place.id, gx: goAfter.place.gx, gy: goAfter.place.gy } : { type: 'tile', gx: goAfter.gx, gy: goAfter.gy });
    if (accepted && ui.task) feedback([{ kind: 'tend', text: t(settings.lang, 'task.accepted', { job: t(settings.lang, 'job.' + ui.task.kind), step: taskLine(ui.task, settings.lang) }) }]);
    if (ui.mode !== 'play' && prevMode === 'play') { walker = walkerHalt(walker); focusKey = null; pendingTile = null; clearArrival(); } // a panel opens: the walk is abandoned where it is
    if (ev.type === 'click' && prevMode === 'play' && ui.mode === 'play') applyPlay(ev);
    if (ev.type === 'key' && prevMode === 'play' && ui.mode === 'play' && Object.hasOwn(KEY_DIRS, String(ev.key).toLowerCase())) walkKey(ev.key);
  } else if (ui.mode === 'play') applyPlay(ev);
}

const floatingSmall = () => { const w = windowMode.window; return !!w && (w.innerWidth < 560 || w.innerHeight < 380); };
const hudState = () => (settings.hud === 'full' && floatingSmall() ? 'compact' : settings.hud);

const TIME_GAP = '     ';
const timeText = (lang) => t(lang, 'time.' + timeWordOf(state.world.tick));
const hudCoinsLine = (lang, r) => t(lang, 'hud.coins', { n: state.economy.coins }) + '   ' + t(lang, 'hud.pressure', { n: Math.floor(r.pressure / 10) });
const compactHudLine = (lang, date) => t(lang, 'hud.coins', { n: state.economy.coins }) + '   ' + t(lang, 'hud.dayshort', { d: date.dayOfYear }) + TIME_GAP + timeText(lang);
function timeIconOf(lang, date) {
  return { col: [...hudCoinsLine(lang, state.regions[state.player.region])].length + 2, compactCol: [...compactHudLine(lang, date)].length - [...timeText(lang)].length - TIME_GAP.length + 2, kind: dayPhaseOf(state.world.tick) };
}
const TIME_QUIET_MS = 4000;
let timeSeen = null, timeNews = '';
function watchDaytime() {
  const phase = dayPhaseOf(state.world.tick), now = { phase, tick: state.world.tick };
  if (timeSeen && timeSeen.phase !== phase && now.tick > timeSeen.tick && ui.mode === 'play') timeNews = 'ann.time.' + phase;
  timeSeen = now;
  if (timeNews && ui.mode === 'play' && performance.now() - saidAt > TIME_QUIET_MS) { say(t(settings.lang, timeNews)); timeNews = ''; }
}
function hudLines(date, withHelp = true) {
  const lang = settings.lang;
  const r = state.regions[state.player.region];
  const sp = CONTENT[state.player.region].species;
  const back = sp.filter((x) => r.species[x.id].returned).length;
  const jobs = doneFlags(r, dayIndex(state)).slice(0, JOBS_PER_DAY).filter(Boolean).length;
  const toMarket = (6 - (dayIndex(state) % 7) + 7) % 7;
  const fest = festivalOf(state);
  const lines = [
    hudCoinsLine(lang, r) + TIME_GAP + timeText(lang),
    t(lang, 'hud.species', { n: back, m: sp.length }) + '   ' + t(lang, 'hud.jobs', { n: jobs, m: JOBS_PER_DAY }),
    toMarket === 0 ? t(lang, 'hud.market_today') : t(lang, 'hud.market_in', { n: toMarket }),
    bagLineText(state, lang),
  ];
  if (fest) lines.push(t(lang, 'hud.festival', { festival: t(lang, 'festival.' + fest) }));
  const exhibit = exhibitionOn(state);
  if (exhibit) lines.push(t(lang, 'festival.look.' + exhibit)); // the print market or the lantern evening is on (VI7, VI8)
  const task = ui.task, tg = task ? taskTarget(task) : null;
  if (task && tg) lines.push(t(lang, 'task.hud', { job: t(lang, 'job.' + task.kind), n: tg.step + 1, m: tg.of }), taskLine(task, lang));
  if (withHelp && settings.textSize !== 'large') lines.push(t(lang, 'hud.help'), t(lang, 'hud.help2'));
  void date;
  return lines;
}

function syncArrival() {
  const m = ui.mode === 'play' && arrival ? currentArrival() : null;
  if (!m || !arrival) { dom.setArrival(null); return; }
  const k = canvas.clientWidth / canvas.width, z = (camera.zoom ?? 100) / 100;
  const seated = arrival.kind === 'tile' && crew && crew.k >= 0.5; // the bubble of the villager's own tile follows them into the boat
  const [cx, cy] = toScreen(camera, ...(seated ? [crew.x, crew.y] : project(arrival.gx, arrival.gy, world.h[arrival.gy * GRID + arrival.gx])));
  const p = placeByKey(arrivalKey(arrival));
  const up = arrival.kind === 'tile' ? 66 : arrival.kind === 'landmark' ? 130 : p && p.offer ? 92 : p && p.kind === 'villager' ? 64 : 76; // above the sprite (and the job bubble over a giver's head); a tile bubble sits over the villager's own head
  dom.setArrival({ ...m, left: cx * k, top: Math.min(canvas.height, cy - up * z) * k, below: (cy + 18 * z) * k, bound: canvas.clientWidth, floor: canvas.clientHeight, roof: layout.phone ? 48 : 2 });
}

function syncHudTab(view, lang) {
  if (!view) { dom.setHudTab(null); return; }
  const k = canvas.clientWidth / FRAME_W;
  const box = hudRect(view);
  dom.setHudTab({ state: view.hud, text: t(lang, 'hud.toggle.' + view.hud), left: Math.round((box ? box.x + box.w : 12) * k) + (box ? 6 : 0), top: Math.round(12 * k) });
}

let lastWorkKey = '';
function syncCompact(compact, v) {
  const { lang } = v;
  const play = compact && ui.mode === 'play';
  const hs = hudState();
  dom.setHud(play ? [v.subtitle, ...hudLines(v.date, false)] : null, t(lang, 'hud.label'), { state: hs, text: t(lang, 'hud.toggle.' + hs), line: v.compactLine, time: dayPhaseOf(state.world.tick) });
  dom.setPipSpeed(state.world.speed);
  dom.setQuick(play ? { tend: tendKinds().map((k) => t(lang, 'tend.' + k)), job: t(lang, 'quick.job'), sell: t(lang, 'quick.sell'), speed: { label: t(lang, 'quick.speed', { speed: SPEED_LABELS[state.world.speed] }), next: SPEED_CYCLE[(SPEED_CYCLE.indexOf(state.world.speed) + 1) % SPEED_CYCLE.length] }, zoom: zoomModel() } : null);
  dom.setZoomTab(!compact && ui.mode === 'play' ? zoomModel() : null);
  dom.setToasts(compact && ui.mode !== 'intro' ? v.live3.map((x) => x.text) : []);
  dom.setHint(compact && v.showHint ? t(lang, layout.phone ? 'hint.tend.phone' : 'hint.tend') : null);
  if (layout.phone) dom.setHere(hereModel());
  let help = null;
  const view = { ui, state, lang, a11y: a11yOf(settings) };
  const wk = compact ? workKey(view) : '';
  if (wk !== lastWorkKey) { lastWorkKey = wk; dom.setWork(wk ? workModel(view) : null, wk, renderPicture); }
  dom.setWorkbar(compact ? null : workbarModel(view)); // desktop: the buttons under the canvas (Back to the village, Rotate, Remove, Undo)
  if (compact && ui.mode === 'sit') help = { title: t(lang, 'sit.title'), lines: [t(lang, 'sit.help')], back: false };
  dom.setModeHelp(help);
  const letter = compact && ui.mode === 'intro' && ui.intro.step >= 0;
  dom.setLetter(letter ? (ui.intro.step === 0
    ? { label: t(lang, 'title'), paras: [t(lang, 'title'), t(lang, layout.phone ? 'intro.open.phone' : 'intro.open')], button: t(lang, 'intro.btn.open') }
    : { label: t(lang, 'title'), paras: [...introKeys(state.player.region).map((k) => t(lang, k)), t(lang, 'intro.sign')], button: t(lang, 'intro.btn.begin') }) : null);
}

let firstFrameDrawn = false;
function markFirstPaint() {
  requestAnimationFrame(() => {
    performance.mark('langque:first-paint');
    canvas.dataset.firstPaintMs = String(Math.round(performance.getEntriesByName('langque:first-paint').pop()?.startTime ?? performance.now()));
  });
}

function hoverTile() {
  const hv = ui.mode === 'play' && !layout.compact ? pointer.hover() : null;
  const hw = hv ? toWorld(camera, hv.x, hv.y) : null;
  const target = hw ? targetAt(hw[0], hw[1], world.h, places, retiredSpots(state.player.region)) : null;
  const pick = !!target && (target.type === 'spot' || target.type === 'place');
  const standable = !!target && target.type === 'tile' && walkable(walkWorld, target.gx, target.gy);
  const tile = !target ? null : target.type === 'spot' ? { gx: SPOT_TILES[target.index][0], gy: SPOT_TILES[target.index][1] } : target.type === 'place' || standable ? { gx: target.gx, gy: target.gy } : null;
  const cursor = pick ? 'pointer' : standable ? 'default' : target ? 'not-allowed' : 'default';
  const key = tile ? `${tile.gx},${tile.gy}` : '';
  if (key !== hoverKey || cursor !== canvas.style.cursor) { hoverKey = key; canvas.style.cursor = cursor; canvas.dataset.cursor = cursor; }
  return { tile, pick, place: target && target.type === 'place' ? placeByKey(placeKey(target)) : null };
}

function taskSpotsOf(task) {
  const def = task ? taskDefFor(task.region, task.kind) : null;
  if (!def || ui.mode === 'intro') return [];
  const out = [];
  def.steps.forEach((st, i) => {
    if (i > task.step) return;
    const tg = taskTarget({ ...task, step: i });
    if (tg) out.push({ gx: tg.gx, gy: tg.gy, prop: st.prop, state: i === task.step ? 'current' : 'done' });
  });
  return out;
}

function visibleSpots() {
  const ts = taskSpotsOf(ui.task);
  if (ui.mode === 'intro') return ts;
  return [...traceSpots(state).filter((s) => !ts.some((q) => q.gx === s.gx && q.gy === s.gy)), ...ts];
}

let towed = null; // { path, s, leg, region }
let crew = null, fishLinger = null, rowMs = 0, crossing = { key: '', on: false };
const CATCH_LINGER_MS = 1200;
const BOARD_REACH = 220;

function rowFrame(dtMs, snap, pose) {
  const region = state.player.region;
  let leg = ui.mode === 'intro' ? null : towLeg(ui.task);
  const tile = walkerTile(walker);
  if (!leg && towed && towed.region === region && !ui.task && towed.leg.to === towed.path.length - 1 && towed.s < towed.leg.to - 0.01 && crew && crew.mode === 'row' && !isWalking(walker) && tile[0] === towed.leg.b[0] && tile[1] === towed.leg.b[1]) leg = towed.leg; // the job is done at the last stop: row the last of the way in
  if (!leg) { towed = null; return null; }
  const fresh = !towed || towed.path !== leg.path;
  let s = fresh ? leg.from : towed.s;
  const at = towAt(world, leg.path, s);
  const key = `${region}:${leg.from}:${leg.to}:${tile}`;
  if (key !== crossing.key) crossing = { key, on: onCrossing(walkWorld, leg, tile) };
  const near = (crew && crew.mode === 'row') || Math.hypot(at.x - pose.fx, at.y - pose.fy) <= BOARD_REACH;
  const want = crossing.on && near && !fishFloat;
  let moved = 0;
  if (want && ((crew && crew.mode === 'row' && crew.k >= 1) || snap)) { // only a manned boat moves: rowed, never towed
    const seg = /** @type {any} */ (walker.seg), u = seg ? Math.min(1, seg.ms / STEP_MS) : 0;
    const x = seg ? seg.fx + (seg.tx - seg.fx) * u : walker.x, y = seg ? seg.fy + (seg.ty - seg.fy) * u : walker.y;
    const next = towStep(s, towTarget(leg, x, y), leg.from, dtMs, snap);
    moved = next - s;
    s = next;
  }
  towed = { path: leg.path, s, leg, region };
  return { want, s, moved };
}

function crewFrame(dtMs, snap, pose) {
  const region = state.player.region;
  if (crew && crew.region !== region) crew = null;
  const row = rowFrame(dtMs, snap, pose);
  const still = ui.mode === 'play' && !isWalking(walker);
  if (fishLinger && (!still || fishFloat || fishLinger.region !== region || walker.x !== fishLinger.gx || walker.y !== fishLinger.gy || nowMs() >= fishLinger.until)) fishLinger = null;
  const line = fishFloat && fishFloat.boat && fishFloat.region === region && still ? fishFloat : null;
  const fishing = line ?? fishLinger;
  let want = null;
  if (fishing) {
    const [x, y] = project(fishing.bx, fishing.by, world.h[fishing.by * GRID + fishing.bx]);
    const float = project(fishing.wx, fishing.wy, world.h[fishing.wy * GRID + fishing.wx]);
    want = { mode: 'fish', hull: 'skiff', roof: isOwned(state, 'WA10'), x, y, gx: fishing.bx, gy: fishing.by, rank: tileRank(fishing.bx, fishing.by), face: float[0] < x ? -1 : 1, stroke: null, float: line ? float : null };
  } else if (row && row.want) {
    const t0 = towAt(world, towed.path, row.s);
    const ahead = towAt(world, towed.path, Math.min(towed.path.length - 1, Math.floor(row.s) + 1)), behind = towAt(world, towed.path, Math.floor(row.s));
    const heading = (ahead.x - behind.x) * (towed.leg.to >= towed.leg.from ? 1 : -1);
    rowMs = Math.abs(row.moved) > 0.001 ? rowMs + dtMs : 0;
    want = { mode: 'row', hull: region === 'halong' ? 'sampan' : 'delta', roof: false, x: t0.x, y: t0.y, gx: t0.gx, gy: t0.gy, rank: tileRank(t0.gx, t0.gy), face: heading ? Math.sign(heading) : (crew && crew.mode === 'row' ? crew.face : 1), stroke: snap || !rowMs ? null : (rowMs / 800) % 1, float: null };
  }
  if (ui.mode !== 'play' && !row) crew = null; // a screen is open: the line is taken in and the villager is ashore
  else crew = crewStep(crew, want && { ...want, region }, dtMs, snap);
  return crew;
}

function frame(ts) {
  windowMode.check();
  if (meter.active) meter.frame(ts);
  if (tel.enabled) tel.frame(ts);
  const before = state;
  syncWorld(); refreshPlaces();
  for (const ev of [...queue.splice(0), ...keyboard.drain(), ...pointer.drain()]) handle(ev);
  syncTask(); checkTask();
  if (moving && (ui.mode !== 'play' || !state.traces.list.some((x) => x.id === moving.id && x.region === state.player.region))) cancelMove(false); // a screen opened, the region changed, or the trace faded
  refreshPlaces();
  const speed = speedFor(ui, state);
  const n = ticker.poll(speed > 0 ? speed : 1000);
  if (speed > 0 && n > 0) {
    const pre = state;
    for (let left = n; left > 0;) { // in steps no longer than the routine's, so that each piece of work is logged (the result is the same either way)
      const step = Math.min(left, ROUTINE_EVERY - (state.world.tick % ROUTINE_EVERY)), was = state;
      state = advanceWorld(state, step);
      left -= step;
      if (state.folk !== was.folk) noteVillagers(was, null, null);
    }
    if (state.traces !== pre.traces) noteFades(pre, state);
    for (let k = Math.min(n, 4); k > 0; k--) audio.tick(state.player.region, state.world.tick - k + 1, { calm: ui.mode === 'sit', volume: settings.volume, muted: settings.muted });
  }
  void cloud?.step();
  if (oldErasedHere && ui.mode === 'play') { oldErasedHere = false; feedback([{ kind: 'look', text: t(settings.lang, 'new.elsewhere') }]); }
  if (state !== before) {
    store.save(state);
    feedback(feedbackFor(before, state, settings.lang));
  }
  const { regionId, date, reg, specs, returned, features, restoration } = syncWorld();
  refreshPlaces();
  const a11y = a11yOf(settings);
  const frameMs = nowMs();
  const walkDt = frameMs - lastWalkMs;
  lastWalkMs = frameMs;
  if (ui.mode !== 'play') fishFloat = null; // a screen is open: the line is taken in
  if (ui.mode === 'play') { // the villager walks only in free play
    const r = walkerAdvance(walker, walkWorld, walkDt, a11y.reducedMotion);
    walker = r.w;
    arrive(r.done);
    fishStep(frameMs, regionId);
    rounds.step(errands, errandCtx(), state); // the villagers go where their routine has them
    if (errands.ids().length) { // AI errands move only while the village is on screen
      refreshPlaces();
      aiEvents(errands.advance(errandCtx(), Math.min(walkDt, 1000), a11y.reducedMotion, arrival && arrival.kind === 'villager' ? arrival.id : null));
      refreshPlaces();
    }
    checkFill();
    if (pendingTile && !isWalking(walker) && walker.x === pendingTile.gx && walker.y === pendingTile.gy) { const t0 = pendingTile; pendingTile = null; showTileBubble(t0.gx, t0.gy); } // arrived on the tapped free tile
  }
  const bakeStart = performance.now();
  const bakesBefore = bakes.bakes;
  const baked = bakes.get({ styleId: regionId, seed: state.world.seed, phase: date.phase, restoration, features, returned, a11y, house: houseTier(state) });
  if (bakes.bakes !== bakesBefore) {
    const ms = Math.round(performance.now() - bakeStart);
    canvas.dataset.lastBakeMs = String(ms);
    if (tel.enabled && !telBaked.has(regionId)) { telBaked.add(regionId); tel.record('bake', { region: regionId, ms: Math.min(60000, ms) }); }
  }
  if (tel.enabled) {
    if (regionId !== telRegion) { telRegion = regionId; tel.region(regionId); }
    if (telDirty || dayIndex(state) + 1 !== telDay) telProgress();
  }
  const lang = settings.lang;
  const textScale = settings.textSize === 'large' ? LARGE_SCALE : 1;
  const compact = layout.compact;
  const hideHud = compact || ui.mode === 'intro' || ui.mode === 'craft' || ui.mode === 'home' || ui.mode === 'sit' || ui.mode === 'sketch';
  const subtitle = t(lang, 'hud.date', { y: date.year, d: date.dayOfYear, phase: t(lang, `phase.${regionId}.${date.phase}`), speed: SPEED_LABELS[state.world.speed] });
  const compactLine = compactHudLine(lang, date);
  const timeIcon = timeIconOf(lang, date);
  const hudBox = compact || hideHud ? null : hudRect({ hud: hudState(), textScale, compactLine, subtitle, lines: hudLines(date) }); // where the drawn status box is (chips and glyphs keep clear of it)
  const hov = hoverTile();
  const focusPlace = focusKey && ui.mode === 'play' ? placeByKey(focusKey) : null;
  if (arrival) { // the prompt only stays while the villager stands near the place (a neighbour that wandered off, a new region or a screen ends it)
    if (arrival.kind === 'tile') { // the tile bubble stays while the villager stands on its tile
      if (ui.mode !== 'play' || isWalking(walker) || walker.x !== arrival.gx || walker.y !== arrival.gy) clearArrival();
    } else {
      const ap = ui.mode === 'play' ? placeByKey(arrivalKey(arrival)) : null;
      if (!ap || isWalking(walker) || Math.abs(ap.gx - walker.x) + Math.abs(ap.gy - walker.y) > 6) clearArrival(); else { arrival.gx = ap.gx; arrival.gy = ap.gy; }
    }
  }
  const walkingTo = ui.mode === 'play' && walker.then && walker.then.type === 'visit' ? places.find((p) => p.gx === walker.then.gx && p.gy === walker.then.gy) ?? null : null;
  const labelPlace = focusPlace ?? hov.place ?? walkingTo;
  const walkPose = playerPose(walker, world, a11y.reducedMotion);
  const aboard = crewFrame(walkDt, a11y.reducedMotion, walkPose);
  const pose = crewPose(walkPose, aboard);
  const zoom = zoomNow(), shape = layout.phone ? { fw: layout.fw, fh: layout.fh } : {};
  let camTarget = cameraCentredOn(pose.fx, pose.fy - 24, zoom, shape);
  if (focusPeek && focusPlace && (zoom > 100 || layout.phone) && !isWalking(walker)) {
    const [fx, fy] = project(focusPlace.gx, focusPlace.gy, world.h[focusPlace.gy * GRID + focusPlace.gx]);
    if (!onScreen(camTarget, fx, fy - 24, 40)) camTarget = cameraCentredOn(fx, fy - 24, zoom, shape);
  }
  camera = camSnap ? camTarget : stepCamera(camera, camTarget, walkDt, a11y.reducedMotion);
  camSnap = false;
  const act = activityView(activity, { now: frameMs, mode: ui.mode, walking: isWalking(walker), region: regionId, tile: walkerTile(walker), dir: walker.dir, fish: fishFloat, still: a11y.reducedMotion, bench: siteAt(regionId, walker.x, walker.y)?.id === 'bench' && siteBuilt(state, regionId, 'bench'), drawing: ui.mode === 'sketch' && !!ui.panel.view });
  setPictureSeed(state.world.seed);
  pictureFrame();
  const out = composeFrame(baked, {
    act: aboard ? null : act,
    camera, regionId, a11y, tick: state.world.tick, world, player: pose, marker: walker.dest && ui.mode === 'play' ? { gx: walker.dest[0], gy: walker.dest[1] } : null, hover: hov.tile, hoverPick: hov.pick, villagers: places.filter((p) => p.kind === 'villager').map((p) => ({ ...p, talking: talkingWith(p.id), bob: (Math.floor((frameMs + p.index * 370) / 900) % 2) ? -1 : 0, act: folkActivity(folkOf(state, p.id)?.job, p, frameMs, a11y.reducedMotion, rounds.pose(errands, state, p.id)) })), playerTile: walkerTile(walker), ring: focusPlace ? { gx: focusPlace.gx, gy: focusPlace.gy } : null, label: labelPlace ? { place: labelPlace, text: placeName(labelPlace, lang).split(',')[0], strong: labelPlace === focusPlace } : null, cue: walkCue && frameMs - walkCue.born < CUE_MS ? walkCue : null,
    fish: fishView(regionId, frameMs),
    upgrades: ui.mode === 'intro' ? [] : [...upgradeItems(state, regionId), ...villagerCans()],
    land: ui.mode === 'intro' ? [] : landItems(state, world, regionId), fx: tileFx && frameMs - tileFx.born < 700 && !(act && tileFx.gx === walker.x && tileFx.gy === walker.y) /* the pose says it: no marks over the villager */ ? { ...tileFx, age: frameMs - tileFx.born } : null, retiredSpots: retiredSpots(regionId), taskSpots: visibleSpots(), moveSpots: places.filter((p) => p.kind === 'candidate'), carry: taskCarry(ui.task), crew: aboard, rowing: !!towed, tow: towed && !(aboard && aboard.mode === 'row' && aboard.k >= 1) ? towed : null, can: ui.mode !== 'intro' && canOwnerHeld(state, 'player') !== null, pieces: ui.mode === 'intro' ? [] : pieceItems(state, places),
    textColor: TEXT[regionId], textScale, labelScale: layout.phone ? textScale * 1.75 : textScale, sitting: ui.mode === 'sit', festival: festivalOf(state), hideHud, hud: hudState(),
    compactLine, timeIcon,
    title: t(lang, 'title'), lines: hudLines(date),
    subtitle,
    light: settings.dayLight && !a11y.highContrast && ui.mode !== 'intro' ? lightAt(state.world.tick, { stepped: a11y.reducedMotion, soft: a11y.cbSafe }) : null,
  });
  watchDaytime();
  dom.setDaytime(t(lang, 'time.label', { time: timeText(lang) }));
  const panel = panelModel(ui.mode, { state, ui, lang, a11y, folk: (id) => (id === '*' ? folkControls(id, lang) : { ...folkControls(id, lang), log: folkLogView(id, lang) }), around: ui.mode === 'today' ? aroundVillager(state, walkerTile(walker), places) : [], world: walkWorld ?? world, places, tile: walkerTile(walker) });
  if (panel) dom.renderPanel(panel, renderPicture);
  if (ui.mode === 'bag' || ui.mode === 'storage') dom.setStorage(storageModel(state, ui, lang));
  drawOverlay(out, { ui, state, regionId, lang, a11y, textColor: TEXT[regionId], textScale, compact, nowMs: frameMs });
  const labels = !['intro', 'craft', 'home', 'sit', 'sketch'].includes(ui.mode);
  const showHint = hintShown();
  if (showHint && !hintSaid) { hintSaid = true; say(t(lang, layout.phone ? 'hint.tend.phone' : 'hint.tend')); tel.record('hint', { op: 'shown' }); }
  const nowT = nowMs();
  const live3 = liveToasts(toasts, nowT);
  if (ui.mode !== 'intro') drawFeedback(out, { camera, avoid: hudBox, retired: retiredSpots(regionId), regionId, lang, a11y, textColor: TEXT[regionId], textScale, nowMs: nowT, toasts: compact ? [] : toasts, pulse: ui.mode === 'home' || ui.mode === 'craft' ? null : pulse, strip: ui.mode === 'home' ? headStrip(t(lang, 'home.title'), 20) : ui.mode === 'craft' && ui.craft ? headStrip(t(lang, 'craft.title.' + ui.craft.kind), 40) : null, hint: showHint && !compact, labels: labels && !compact });
  syncCompact(compact, { lang, date, subtitle, showHint, live3, regionId, compactLine });
  syncArrival();
  syncAi(lang, walkDt);
  syncHudTab(compact || hideHud ? null : { hud: hudState(), textScale, compactLine, subtitle, lines: hudLines(date) }, lang);
  dom.setUnread(state.people.letters.filter((l) => !l.read).length);
  blit(ctx, out);
  textLayer.sync(out);
  if (!firstFrameDrawn) { firstFrameDrawn = true; markFirstPaint(); }
  const d = canvas.dataset;
  d.tick = String(state.world.tick);
  d.phase = dayPhaseOf(state.world.tick);
  d.day = String(date.dayOfYear);
  d.speed = String(state.world.speed);
  d.region = regionId;
  d.bakes = String(bakes.bakes);
  d.pressure = String(reg.pressure);
  d.coins = String(state.economy.coins);
  d.mode = ui.mode;
  d.start = choosing ? (lookingOnline ? 'wait' : 'choose') : '';
  d.lang = lang;
  d.textScale = settings.textSize === 'large' ? '2' : '1'; // the size asked for: large or normal
  d.home = String(houseOf(state).items.length);
  d.crafts = `${state.progress.stats.made.print},${state.progress.stats.made.cloth},${state.progress.stats.hand}`;
  d.festival = festivalOf(state) ?? '';
  d.travel = state.progress.travel.unlocked ? String(countOf(state, 'ticket')) : 'locked';
  d.crafts2 = `${state.progress.stats.made.silk},${state.progress.stats.made.lacquer}`;
  d.letters = String(state.people.letters.length);
  d.saveResets = store.resets.join(',');
  d.toast = live3.length ? live3[live3.length - 1].text : '';
  d.toasts = String(live3.length);
  d.hud = hideHud ? 'hidden' : hudState();
  d.hudState = hudState();
  d.hint = showHint ? 'on' : 'off';
  d.sfx = lastSfx;
  d.window = windowMode.open ? 'open' : windowMode.supported ? 'closed' : 'unsupported';
  d.audio = audio.started ? 'on' : 'off';
  d.player = `${walker.x},${walker.y}`;
  d.camera = `${camera.x},${camera.y}`;
  d.zoom = String(zoomNow());
  d.walking = isWalking(walker) ? '1' : '0';
  d.act = act ? act.act : '';
  d.arrival = arrival ? arrivalKey(arrival) : '';
  d.focus = focusKey ?? '';
  d.places = places.map((p) => `${placeKey(p)}@${p.gx},${p.gy}`).join(' ');
  d.offers = places.filter((p) => p.offer).map((p) => p.id).join(' ');
  d.task = ui.task ? `${ui.task.kind}:${ui.task.step}` : '';
  d.crew = crew ? `${crew.mode}:${crew.k >= 1 ? 'aboard' : 'hop'}:${crew.gx},${crew.gy}` : '';
  d.traces = state.traces.list.filter((x) => x.region === regionId).map((x) => `${x.kind}:${x.part}@${x.at}:${x.expires}`).join(' ');
  d.moving = moving ? String(moving.id) : '';
  d.walkTo = walker.dest ? `${walker.dest[0]},${walker.dest[1]}` : '';
  d.craftKind = ui.craft ? ui.craft.kind : '';
  d.craftDone = ui.craft ? String(ui.craft.machine.finished) : '';
  d.report = reportSession.status;
  d.ai = aiCalls ? (aiCalls.status().on ? 'on' : 'off') : 'unavailable';
  d.errands = errands.ids().map((id) => `${id}:${errands.doing(id)}`).join(' ');
  canvas.setAttribute('aria-label', t(lang, 'title'));
  schedule();
}
schedule();
});
