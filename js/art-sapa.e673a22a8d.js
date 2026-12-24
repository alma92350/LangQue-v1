/*! Làng Quê. Copyright (c) 2026 Ly Thanh Phan. All rights reserved. See index.html and LICENSE. */
LQ.chunk('art-sapa', '0.0.0-bc7bf1687c', function (__shared) {
'use strict';
const { GRID, SG_EDGES, TH_BOOTHS, bkPole, createIsoStyle, drawBackdrop, fillRect, hash3, mpWell, ppFacing, ppFigure, ppLit, ppShade, project, raBlit, raTurn, sgAlong, sgAt, sgDab, sgNoise, sgScale, sgTones, thKitchen, tileRank } = __shared;
// styles/sp-ground.js
const SG_TILE = { forest: [58, 100, 80], grass: [100, 140, 96], ground: [104, 112, 136], water: [62, 118, 160], pier: [152, 116, 86] };
const SG_PADDY = [[112, 158, 184], [118, 164, 86], [204, 166, 70], [142, 122, 96]]; // water-filling, young rice, golden harvest, resting
const SG_EARTH = [116, 96, 82], SG_STONE = [140, 138, 134], SG_BUND = [126, 134, 86], SG_FOAM = [222, 240, 244], SG_INK = [16, 24, 60];
const SG_LOG = [178, 138, 98], SG_LOG_DARK = [92, 68, 54];

function sgColours(cb) {
  if (!cb) return { tile: SG_TILE, paddy: SG_PADDY, bund: SG_BUND };
  return { tile: { ...SG_TILE, forest: [52, 88, 104], grass: [92, 128, 142] }, paddy: [SG_PADDY[0], [70, 122, 160], [224, 172, 60], SG_PADDY[3]], bund: [112, 124, 134] };
}

function spGround(a11y, p) {
  const hc = !!(a11y && a11y.highContrast), cb = !!(a11y && a11y.cbSafe), C = sgColours(cb), phase = p.phase & 3, paddy = C.paddy[phase];
  const soft = sgNoise(8), wide = sgNoise(32), ripple = sgNoise(16);
  let last = null, tones = null; // the shades of the tile being painted (its pixels come one after another)
  return {
    tile: (kind) => (kind === 'paddy' ? paddy : C.tile[kind] ?? C.tile.grass),
    side: (kind) => (kind === 'water' ? [86, 130, 164] : kind === 'pier' ? [52, 84, 110] : SG_EARTH), // a plank bridge spans water, not earth
    shade(face, base, a, b, ctx, x, y) {
      if (base !== last) { last = base; tones = sgTones(base); }
      const t = tones[face];
      if (face !== 'top') return t[((b + (a >> 5)) >> 3) % 3 === 0 ? 1 : 0]; // soft strata
      const patch = sgAt(soft, x >> 1, y);
      let i = patch < 90 ? 1 : patch > 172 ? 2 : 0;
      if (base === paddy) {
        const d = y * 2 + x + (sgAt(wide, x, y) >> 4); // rows run one way across a whole terrace
        const row = ((d % 14) + 14) % 14;
        if (phase === 0) return t[(y + (sgAt(ripple, x, y) >> 4)) % 9 === 0 && patch > 118 ? 4 : (row < 2 && (x & 7) < 2 ? 3 : i)]; // still water: glints and seedlings
        if (phase === 3) return t[row < 3 && (hash3(9, x >> 2, d / 14) & 3) === 0 ? 4 : row > 9 ? 1 : i];
        const head = (hash3(13, x >> 1, y >> 1) & 7) === 0;
        return t[row < 4 ? 3 : row < 9 ? (head ? 4 : 2) : (head ? 2 : i)];
      }
      if (base === C.tile.ground) { // flagstones laid along the two ground axes
        const u = x + 2 * y, v = 2 * y - x + 4096, row = Math.floor(v / 26), shift = (hash3(5, row, 0) & 15) * 2;
        const col = Math.floor((u + shift) / 30);
        const du = (u + shift) - col * 30, dv = v - row * 26;
        if (du < 3 || dv < 3) return t[3];
        if (du < 6 || dv < 6) return t[2];
        return t[(hash3(21, col, row) & 3) === 0 ? 1 : 0];
      }
      if (base === C.tile.pier) return t[(((a + 32) >> 3) & 1) ? 3 : i]; // planks
      if (base === C.tile.water) return t[(y + (sgAt(ripple, x, y) >> 4)) % 7 === 0 && patch > 116 ? 4 : i];
      const tuft = hash3(41, x >> 1, (y + (x & 2)) >> 2) & (base === C.tile.forest ? 15 : 31);
      if (tuft === 0) i = 3; else if (tuft === 1) i = 4;
      return t[i];
    },
    outline: hc ? { color: SG_INK, sides: SG_INK } : undefined,
    post(buf, ctx) { sgDetails(buf, ctx, C, phase, hc); },
  };
}

function sgDetails(buf, ctx, C, phase, hc) {
  const { world } = ctx;
  const at = (x, y) => (x < 0 || y < 0 || x >= GRID || y >= GRID ? null : { kind: world.kind[y * GRID + x], h: world.h[y * GRID + x] });
  const bundLit = sgScale(C.bund, 1.28), bundDark = sgScale(C.bund, 0.62), grass = C.tile.grass, blade = sgScale(grass, 0.7), tip = sgScale(grass, 1.34);
  for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) {
    const i = gy * GRID + gx, kind = world.kind[i], h = world.h[i], rank = tileRank(gx, gy), [cx, cy] = project(gx, gy, h);
    const dab = (x, y, rx, ry, c, a) => sgDab(buf, ctx, rank, x, y, rx, ry, c, a);
    for (const e of SG_EDGES) {
      const nb = at(gx + e.n[0], gy + e.n[1]), drop = nb ? h - nb.h : e.front ? h + 1 : 0, level = nb && nb.kind === kind && nb.h === h;
      if (kind === 'paddy' && !level) { // the rounded dyke that holds a terrace
        sgAlong(cx, cy, e, 4.4, 57, (x, y) => dab(x, y, 2.6, 1.9, bundDark, 0.75));
        sgAlong(cx, cy, e, 1.8, 57, (x, y) => dab(x, y, 3.4, 2.4, C.bund));
        sgAlong(cx, cy, e, 0.9, 57, (x, y, k, n) => { if (k & 1 || n > 0.2) dab(x, y - 0.6, 1.8, 1, bundLit, 0.85); });
      }
      if (kind === 'water' && nb && nb.kind !== 'water' && nb.kind !== 'pier' && nb.kind !== 'paddy') { // a soft grassy bank with a pebble here and there
        sgAlong(cx, cy, e, 4.6, 61, (x, y) => dab(x, y, 4, 2.6, SG_FOAM, 0.32));
        sgAlong(cx, cy, e, 1.6, 61, (x, y, k, n) => { dab(x, y, 4.2, 2.8, n > 0 ? grass : sgScale(grass, 0.9)); if (k % 6 === 3) dab(x, y + 0.6, 2.2, 1.5, SG_STONE); });
      }
      if (kind === 'water' && nb && nb.kind === 'water' && drop > 0 && e.front) { // a little fall from step to step
        sgAlong(cx, cy, e, 1.2, 71, (x, y, k, n) => {
          dab(x, y, 3, 1.6, SG_FOAM, 0.55);
          if (hash3(73, Math.round(x), Math.round(y)) % 3 === 0) for (let q = 2, end = drop * (7 + (hash3(74, k, Math.round(x)) % 9)); q < end; q += 2) dab(x + n * 3, y + q, 0.8, 1.6, SG_FOAM, 0.34);
          if (k % 3 === 0) dab(x + n * 3, y + drop * 16 - 1, 3.4, 1.4, SG_FOAM, 0.5);
        });
      }
      if (kind === 'pier' && nb && nb.kind === 'water') { // the bridge: an edge log, and a low handrail on posts over the water
        sgAlong(cx, cy, e, 1, 101, (x, y) => { dab(x, y + 1, 2.4, 2, SG_LOG_DARK); dab(x, y, 2, 1.3, SG_LOG); });
        sgAlong(cx, cy, e, 3.5, 103, (x, y, k) => {
          if (k % 6 === 3) for (let q = 0; q <= 8; q++) dab(x, y - q, 1.2, 1, q < 8 ? SG_LOG_DARK : SG_LOG);
          dab(x, y - 7, 1.4, 0.9, SG_LOG);
        });
      }
      if (e.front && drop > 0 && kind !== 'water' && kind !== 'pier') { // the face of a bank: courses of stones and grass hanging over the lip
        const deep = drop * 16;
        for (let q = 7, r = 0; q < deep; q += 7, r++) sgAlong(cx, cy, e, 0, 83 + r, (x, y, k, n) => {
          if ((k + r) % 3) return;
          const c = sgScale(SG_STONE, (e.n[0] ? 0.6 : 0.82) + n * 0.1);
          dab(x, y + q + n * 2, 4.4, 2.8, sgScale(c, 0.62), 0.9);
          dab(x - 0.6, y + q + n * 2 - 0.8, 3.4, 1.9, c, 0.95);
        });
        const lip = kind === 'paddy' ? C.bund : sgScale(world.kind[i] === 'ground' ? C.tile.ground : grass, 1.04);
        sgAlong(cx, cy, e, 0, 89, (x, y, k, n) => { dab(x, y + 0.6, 2.8, 2.2, lip); if (kind !== 'ground' && (k % 4 === 1 || n > 0.45)) dab(x, y + 3.6 + n * 2, 1.2, 3, sgScale(lip, 0.86)); });
      }
      if (kind === 'ground' && nb && (nb.kind === 'grass' || nb.kind === 'forest') && drop === 0) sgAlong(cx, cy, e, 1, 97, (x, y, k, n) => dab(x, y, 3.6 + n * 2, 2.2 + n, grass, 0.94)); // grass creeping onto the flags
    }
    const spot = (k) => { const u = (hash3(k, gx, gy) & 255) / 255 - 0.5, v = (hash3(k + 50, gx, gy) & 255) / 255 - 0.5; return [cx + (u - v) * 26, cy + (u + v) * 13]; };
    if (kind === 'grass' || kind === 'forest') {
      for (let k = 0; k < 2; k++) { const [x, y] = spot(k + 3); for (const d of [-2, 0, 2]) { dab(x + d, y - 1, 0.6, 2.4, blade); dab(x + d * 1.4, y - 3, 0.5, 0.8, tip); } }
      const flower = hash3(211, gx, gy) % 5;
      if (flower < 2 && kind === 'grass') for (let k = 0; k < 4; k++) { const [x, y] = spot(k + 11), c = [[240, 240, 250], [182, 140, 210], [240, 206, 110]][(flower + gx) % 3]; dab(x, y, 1.6, 1.3, c); dab(x, y, 0.6, 0.5, [232, 188, 84]); }
      if (hash3(223, gx, gy) % 4 === 0) { const [x, y] = spot(29); dab(x + 1, y + 1, 3.6, 2, [34, 50, 52], 0.4); dab(x, y, 3, 1.8, SG_STONE); dab(x - 0.8, y - 0.6, 1.4, 0.8, sgScale(SG_STONE, 1.24)); }
    }
    if (kind === 'paddy' && (phase === 1 || phase === 2)) for (let k = 0; k < 4; k++) { // clumps of rice; the ripe ones carry heavy heads
      const [x, y] = spot(k + 17), leaf = phase === 2 ? sgScale(C.paddy[2], 0.74) : sgScale(C.paddy[1], 0.82);
      dab(x, y + 1, 4, 1.6, sgScale(C.paddy[phase], 0.66), 0.7);
      for (const d of [-2.4, 0, 2.4]) { dab(x + d * 0.6, y - 2.4, 0.6, 2.8, leaf); if (phase === 2) dab(x + d * 1.3, y - 4.4, 1.1, 1.6, [244, 214, 110]); else dab(x + d, y - 5, 0.6, 1.2, sgScale(C.paddy[1], 1.3)); }
    }
    if (kind === 'paddy' && phase === 0 && !hc) { const [x, y] = spot(41); dab(x, y, 9, 1.6, [206, 228, 238], 0.35); }
    if (kind === 'water' && hash3(227, gx, gy) % 3 === 0) { const [x, y] = spot(31); dab(x, y, 7, 0.8, SG_FOAM, 0.6); dab(x + 3, y + 3, 5, 0.7, SG_FOAM, 0.45); }
  }
}

// styles/sp-things.js
const SP_PLANK = [146, 112, 86], SP_BEAM = [92, 68, 58], SP_SHINGLE = [112, 100, 108], SP_STONE = [164, 168, 170], SP_IND = [42, 52, 108], SP_RED = [180, 58, 70];
const SP_CREAM = [240, 234, 216], SP_YELLOW = [230, 186, 80], SP_BARK = [96, 72, 62], SP_NEEDLE = [48, 106, 86], SP_LEAF = [86, 134, 92], SP_INK = [44, 36, 46];
const spRnd = (a, b) => (hash3(a, b, 4211) & 1023) / 1024;
const spAt = (u, v, z = 0) => [(u - v) * 32, (u + v) * 16 - z];
const spShadow = (S, x, y, rx, ry, a = 0.45) => S.soft(x + rx * 0.2, y + ry * 0.2, rx, ry, [22, 28, 44], a);
const spWall = (S, u0, v0, u1, v1, z0, z1, c) => S.poly([spAt(u0, v0, z0), spAt(u1, v1, z0), spAt(u1, v1, z1), spAt(u0, v0, z1)], ppLit(c, (spAt(u0, v0)[0] + spAt(u1, v1)[0]) / 2, -(z0 + z1) / 2, 44, 0.18));
function spBox(S, u0, v0, u1, v1, z0, z1, c) {
  spWall(S, u0, v1, u1, v1, z0, z1, c);
  spWall(S, u1, v1, u1, v0, z0, z1, ppShade(c, 0.68));
  S.poly([spAt(u0, v0, z1), spAt(u1, v0, z1), spAt(u1, v1, z1), spAt(u0, v1, z1)], ppShade(c, 1.14));
}

function spFir(v) {
  const h = v ? 68 : 58;
  return {
    box: [-28, -h - 8, 28, 11],
    under: (S) => spShadow(S, 2, 1, 17, 8, 0.5),
    body: (S) => {
      S.limb(0, 0, 0, -18, 2.8, 2, ppLit(SP_BARK, -1, -8, 6, 0.4));
      const tiers = 5;
      for (let i = 0; i < tiers; i++) {
        const t = i / tiers, y = -12 - t * (h - 22), half = 19 - t * 12 - (v ? 1 : 0), top = y - 17 + t * 3;
        const c = ppShade(v ? [42, 94, 90] : SP_NEEDLE, 0.92 + i * 0.07);
        const edge = [[0, top]];
        for (let k = 0; k <= 6; k++) { const x = half - (k * half) / 3, drop = k & 1 ? -2.6 : 1.6 + spRnd(i * 9 + k, v) * 1.6; edge.push([x, y + drop - Math.abs(x) * 0.06]); }
        S.poly(edge, ppShade(c, 0.78));
        S.poly([[0, top], [-half, y + 1], [-half * 0.55, y - 1.6], [-half * 0.3, y + 1.4], [-1, y - 4]], ppShade(c, 1.2));
        S.line([[-half * 0.62, y - 3.4], [-1.4, top + 4]], 0.7, ppShade(c, 1.5), 0.6);
      }
      S.limb(0, -h + 2, 0, -h - 5, 1.6, 0.3, ppShade(SP_NEEDLE, 1.2));
    },
  };
}

function spBroad(blossom) {
  return {
    box: [-32, -64, 32, 12],
    under: (S) => spShadow(S, 2, 1, 21, 9, 0.48),
    body: (S) => {
      S.limb(0, -1, -2, -22, 3.8, 2.4, ppLit(SP_BARK, -2, -10, 6, 0.4));
      for (const [x, y] of [[-13, -34], [10, -33], [1, -40]]) S.limb(-2, -20, x, y, 2, 0.9, SP_BARK);
      const base = blossom ? [176, 118, 140] : SP_LEAF, tip = blossom ? [244, 206, 216] : [142, 178, 112];
      [[-12, -33, 11], [11, -33, 11], [0, -29, 9], [-6, -45, 12], [9, -44, 10], [1, -53, 10]].forEach(([x, y, r], k) => {
        S.ellipse(x, y, r, r * 0.82, ppShade(base, 0.72));
        S.ellipse(x - r * 0.18, y - r * 0.18, r * 0.78, r * 0.6, ppShade(base, 0.96));
        for (let i = 0; i < 16; i++) {
          const [c, s] = raTurn(Math.floor(spRnd(k * 31 + i, 3) * 64)), d = Math.sqrt(spRnd(k + i * 7, 5)) * r * 0.9;
          const px = x + c * d, py = y + s * d * 0.8, lit = px - x + (py - y) < -r * 0.3;
          S.ellipse(px, py, 2.2, 1.5, lit ? tip : ppShade(base, 1.14), 1, i * 5);
        }
      });
    },
  };
}

function spBush(v) {
  return {
    box: [-20, -24, 20, 9],
    under: (S) => spShadow(S, 1, 1, 14, 6),
    body: (S) => {
      for (const [x, y, r] of [[-7, -5, 7], [7, -5, 7], [0, -10, 8.4], [0, -3, 7]]) { S.ellipse(x, y, r, r * 0.8, ppLit([66, 118, 94], x - 2, y - 2, r, 0.35)); for (let i = 0; i < 7; i++) S.ellipse(x + spRnd(i, x + 9) * r * 1.4 - r * 0.7, y + spRnd(i, y + 31) * r - r * 0.6, 1.5, 1, [112, 162, 124]); }
      for (const [x, y] of [[-8, -8], [2, -15], [8, -6], [-1, -6]]) { S.ellipse(x, y, 1.7, 1.7, v ? [236, 236, 250] : [180, 132, 204]); S.ellipse(x, y, 0.6, 0.6, SP_YELLOW); }
    },
  };
}

function spBoulder(v) {
  return {
    box: [-30, -30, 30, 14],
    under: (S) => spShadow(S, 3, 2, 22, 9),
    body: (S) => {
      const rock = (pts, c) => { S.poly(pts, ppShade(c, 0.86)); const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length; S.poly([pts[0], pts[1], pts[2], [cx + 1, cy]], ppShade(c, 1.14)); S.poly([pts[pts.length - 2], pts[pts.length - 1], pts[0], [cx + 1, cy]], ppShade(c, 0.98)); };
      const big = v ? [[-16, -4], [-11, -17], [0, -20], [10, -14], [13, -2], [3, 4], [-10, 3]] : [[-12, -5], [-6, -19], [7, -18], [15, -8], [14, 1], [2, 5], [-10, 2]];
      rock(big, SP_STONE);
      rock([[-20, 3], [-17, -5], [-9, -7], [-5, 0], [-8, 6], [-16, 7]], ppShade(SP_STONE, 0.9));
      rock([[9, 4], [12, -2], [19, -3], [23, 3], [18, 7]], SP_STONE);
      S.poly([[-7, -16], [-2, -19], [6, -17], [3, -13], [1, -15], [-3, -12]], [96, 138, 90]);
      for (const x of [-21, -19, 20, 22, 7]) S.line([[x, 7], [x + (x > 0 ? 2 : -2), -1]], 0.9, [112, 152, 104]);
    },
  };
}

function spCloth(S, x0, y0, x1, y1, drop, band) {
  S.poly([[x0, y0], [x1, y1], [x1, y1 + drop], [x0, y0 + drop]], ppLit(SP_IND, (x0 + x1) / 2, y0 + drop / 2, 16, 0.3));
  for (const [t, c, w] of [[0.62, band, 1.6], [0.82, SP_CREAM, 0.8]]) S.line([[x0, y0 + drop * t], [x1, y1 + drop * t]], w, c);
}

function spShingleRoof(S, u0, v0, u1, v1, z, zr, colour, tiled) {
  const eave = [spAt(u0, v1, z), spAt(u1, v1, z)], ridge = [spAt(u0 + 0.2, (v0 + v1) / 2, zr), spAt(u1 - 0.2, (v0 + v1) / 2, zr)];
  S.poly([spAt(u0, v0, z), spAt(u1, v0, z), ridge[1], ridge[0]], ppShade(colour, 0.82));
  S.poly([spAt(u1, v1, z), spAt(u1, v0, z), ridge[1]], ppShade(colour, 0.66));
  S.poly([...eave, ridge[1], ridge[0]], ppLit(colour, ridge[0][0], ridge[0][1] + 12, 34, 0.26));
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (let r = 0; r < 4; r++) {
    const a = lerp(eave[0], ridge[0], r / 4), b = lerp(eave[1], ridge[1], r / 4), n = 11 - r;
    S.line([a, b], tiled ? 1.1 : 0.8, ppShade(colour, 0.62));
    for (let i = 0; i < n; i++) { const t = (i + (r & 1 ? 0.5 : 0)) / n, p = lerp(a, b, t), q = lerp(lerp(eave[0], ridge[0], (r + 1) / 4), lerp(eave[1], ridge[1], (r + 1) / 4), t); S.line([p, q], tiled ? 0.9 : 0.55, ppShade(colour, tiled ? 1.28 : 0.72)); }
  }
  S.line(eave, 1.6, ppShade(colour, 0.55));
  bkPole(S, ...ridge[0], ...ridge[1], 1.9, SP_BEAM);
}

function spHouse(v, tier) {
  const wall = v ? [156, 128, 104] : [176, 140, 106];
  return {
    box: [-48, -76, 50, 28],
    under: (S) => spShadow(S, 3, 4, 34, 15),
    body: (S) => {
      for (const [u, w] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42], [0.02, 0.42], [0.42, 0.02]]) { const [x, y] = spAt(u, w, 0); S.ellipse(x, y, 3, 1.6, SP_STONE); bkPole(S, x, y, ...spAt(u, w, 14), 1.9, SP_BEAM); }
      spBox(S, -0.56, -0.54, 0.56, 0.56, 12.5, 17, SP_PLANK);
      spWall(S, -0.42, 0.36, 0.4, 0.36, 17, 42, wall);
      spWall(S, 0.4, 0.36, 0.4, -0.42, 17, 42, ppShade(wall, 0.7));
      for (let u = -0.34; u < 0.4; u += 0.11) S.line([spAt(u, 0.36, 17), spAt(u, 0.36, 42)], 0.6, ppShade(wall, 0.7));
      for (let w = 0.26; w > -0.4; w -= 0.11) S.line([spAt(0.4, w, 17), spAt(0.4, w, 42)], 0.6, ppShade(wall, 0.52));
      S.poly([spAt(-0.36, 0.37, 17), spAt(-0.18, 0.37, 17), spAt(-0.18, 0.37, 36), spAt(-0.36, 0.37, 36)], [54, 38, 44]);
      spCloth(S, ...spAt(-0.36, 0.38, 36), ...spAt(-0.18, 0.38, 36), 8, SP_RED);
      for (const [x, y] of [[-11, -20], [11, -18]]) { // the two windows the night light falls on
        const k = x < 0 ? 0.5 : -0.5, q = (dx, dy) => [x + dx, y + dy + dx * k];
        S.poly([q(-4, -5), q(4, -5), q(4, 5), q(-4, 5)], SP_BEAM);
        S.poly([q(-3, -4), q(3, -4), q(3, 4), q(-3, 4)], [52, 44, 60]);
        S.line([q(0, -4), q(0, 4)], 0.7, SP_PLANK); S.line([q(-3, 0), q(3, 0)], 0.7, SP_PLANK);
      }
      spShingleRoof(S, -0.64, -0.6, 0.66, 0.62, 41, 66, tier >= 1 ? [96, 90, 118] : v ? [130, 108, 92] : SP_SHINGLE, tier >= 1);
      S.poly([spAt(0.4, 0.34, 42), spAt(0.4, -0.38, 42), spAt(0.42, 0, 58)], ppShade(wall, 0.6));
      if (tier >= 1) for (const u of [-0.44, 0.46]) { const [x, y] = spAt(u, 0, 68); S.ellipse(x, y, 2.4, 2.4, SP_YELLOW); }
      for (const u of [-0.37, -0.17]) bkPole(S, ...spAt(u, 0.9, 0), ...spAt(u, 0.56, 16), 1.1, SP_PLANK);
      for (let k = 1; k < 5; k++) bkPole(S, ...spAt(-0.37, 0.9 - k * 0.067, k * 3.2), ...spAt(-0.17, 0.9 - k * 0.067, k * 3.2), 0.9, SP_PLANK);
      const [ax, ay] = spAt(0.56, 0.5, 0), [bx, by] = spAt(0.62, -0.2, 0);
      for (const [x, y] of [[ax, ay], [bx, by]]) bkPole(S, x, y, x, y - 28, 1.2, SP_BEAM);
      S.line([[ax, ay - 27], [bx, by - 27]], 0.7, SP_INK);
      [SP_RED, SP_YELLOW, SP_CREAM].forEach((c, i) => { const t = 0.12 + i * 0.29, x = ax + (bx - ax) * t, y = ay + (by - ay) * t - 27; spCloth(S, x, y, x + (bx - ax) * 0.22, y + (by - ay) * 0.22, 15, c); });
      for (let k = 0; k < 4; k++) { const [x, y] = spAt(0.02 + k * 0.1, 0.55, 37); S.ellipse(x, y, 1.5, 3.2, [228, 182, 66], 1, 3); S.line([[x, y - 5], [x, y - 3]], 0.6, SP_BEAM); }
      if (tier >= 2) {
        spBox(S, -0.1, 0.56, 0.46, 0.84, 3, 6, SP_PLANK);
        for (const u of [-0.08, 0.44]) bkPole(S, ...spAt(u, 0.84, 0), ...spAt(u, 0.84, 24), 1.2, SP_BEAM);
        for (let k = 0; k < 4; k++) { const u0 = -0.1 + k * 0.14; S.poly([spAt(u0, 0.5, 29), spAt(u0 + 0.14, 0.5, 29), spAt(u0 + 0.14, 0.86, 23), spAt(u0, 0.86, 23)], k & 1 ? SP_CREAM : SP_RED); }
      }
    },
  };
}

function spLantern(S, x, y) {
  S.line([[x, y - 9], [x, y - 5]], 0.7, SP_INK);
  S.ellipse(x, y, 3.6, 4.4, ppLit([216, 74, 62], x - 1, y - 1, 5, 0.35));
  for (const d of [-4.4, 4.4]) S.line([[x - 2, y + d], [x + 2, y + d]], 1.1, SP_YELLOW);
  S.line([[x, y + 5], [x, y + 8]], 0.7, SP_YELLOW);
}

const spStallAt = (u, v, z = 0) => [(u - v) * 26, (u + v) * 13 - z * 0.86];

function spStall(band, behind, counter) {
  const P = spStallAt;
  return {
    box: [-38, -62, 38, 20],
    under: (S) => spShadow(S, 3, 3, 28, 12),
    body: (S) => {
      for (const u of [-0.37, 0.4]) bkPole(S, ...P(u, -0.38, 0), ...P(u, -0.38, 48), 1.5, SP_BEAM);
      behind(S);
      for (const u of [-0.34, 0.34]) bkPole(S, ...P(u, 0.24, 0), ...P(u, 0.24, 12), 1.9, SP_BEAM);
      S.poly([P(-0.42, 0.34, 12), P(0.42, 0.34, 12), P(0.42, 0.34, 4), P(-0.42, 0.34, 4)], ppLit(SP_IND, -14, 2, 30, 0.3));
      const zig = []; for (let i = 0; i <= 10; i++) zig.push(P(-0.4 + i * 0.08, 0.345, i & 1 ? 10 : 7)); S.line(zig, 1, band);
      S.poly([P(-0.44, 0.08, 13), P(0.44, 0.08, 13), P(0.44, 0.36, 13), P(-0.44, 0.36, 13)], ppShade(SP_PLANK, 1.2));
      S.line([P(-0.44, 0.36, 13), P(0.44, 0.36, 13)], 1.4, SP_PLANK);
      counter(S);
      for (const u of [-0.39, 0.43]) bkPole(S, ...P(u, 0.38, 0), ...P(u, 0.38, 37), 1.4, SP_BEAM);
      S.poly([P(-0.48, -0.46, 52), P(0.48, -0.46, 52), P(0.5, 0.46, 39), P(-0.5, 0.46, 39)], ppLit(SP_SHINGLE, -10, -46, 34, 0.25));
      for (let r = 1; r < 4; r++) { const v = -0.46 + r * 0.23, z = 52 - r * 3.25; S.line([P(-0.49, v, z), P(0.49, v, z)], 0.8, ppShade(SP_SHINGLE, 0.66)); for (let i = 0; i < 8; i++) { const u = -0.45 + i * 0.12 + (r & 1) * 0.06; S.line([P(u, v, z), P(u, v + 0.23, z - 3.25)], 0.5, ppShade(SP_SHINGLE, 0.74)); } }
      S.line([P(-0.48, -0.46, 52), P(0.48, -0.46, 52)], 2.2, SP_BEAM);
      for (let i = 0; i < 6; i++) { // the valance: indigo flags edged in the stall's own thread
        const u0 = -0.5 + i / 6, u1 = u0 + 1 / 6, [ax, ay] = P(u0, 0.46, 39), [bx, by] = P(u1, 0.46, 39), tip = [(ax + bx) / 2, (ay + by) / 2 + 8];
        S.poly([[ax, ay], [bx, by], [bx, by + 3], tip, [ax, ay + 3]], i & 1 ? band : SP_IND);
        S.line([[ax, ay + 3], tip, [bx, by + 3]], 0.7, SP_CREAM);
      }
      spLantern(S, -14, -20);
    },
  };
}

function spSack(S, x, y, c) {
  S.poly([[x - 2, y - 9], [x + 2, y - 9], [x + 5, y - 4], [x + 4, y + 1], [x - 4, y + 1], [x - 5, y - 4]], ppLit(c, x - 2, y - 5, 7, 0.34));
  S.line([[x - 2.4, y - 8.6], [x + 2.4, y - 8.6]], 1.1, SP_RED);
}

const spFarmStall = () => spStall([118, 160, 96], (S) => {
  for (const [u, iron] of [[-0.28, 0], [0.16, 1]]) {
    const [x, y] = spStallAt(u, -0.28, 0);
    bkPole(S, x, y, x + 2, y - 30, 1.1, SP_PLANK);
    if (iron) { for (const d of [-3.6, 0, 3.6]) S.line([[x + 2 + d, y - 36], [x + 2 + d, y - 30]], 1.2, SP_STONE); S.line([[x - 2, y - 30], [x + 6, y - 30]], 1.2, SP_STONE); } else S.poly([[x, y - 32], [x + 11, y - 29], [x + 10, y - 24], [x, y - 28]], ppShade(SP_STONE, 0.94));
  }
}, (S) => {
  for (const [u, c] of [[-0.18, [206, 182, 136]], [0.02, [178, 148, 106]]]) { const [x, y] = spStallAt(u, 0.22, 14); spSack(S, x, y, c); }
  const [x, y] = spStallAt(0.27, 0.22, 14);
  for (const [dx, dy, a] of [[-3, -2, 6], [2, -3, -5], [0, -6, 2]]) { S.ellipse(x + dx, y + dy, 2.2, 4.6, [232, 188, 70], 1, a); S.line([[x + dx - 1, y + dy + 2], [x + dx + 1, y + dy + 6]], 1, [112, 152, 84]); }
});

const spWaterStall = () => spStall([84, 148, 190], (S) => {
  for (const u of [-0.3, -0.18]) { const [x, y] = spStallAt(u, -0.24, 0); S.line([[x, y], [x + 7, y - 40]], 1, SP_YELLOW); S.line([[x + 7, y - 40], [x + 10, y - 24]], 0.5, SP_INK); }
  const [nx, ny] = spStallAt(0.18, -0.3, 30);
  for (let k = 0; k <= 4; k++) { S.line([[nx - 9 + k * 4.5, ny - 9], [nx - 5 + k * 2.5, ny + 8]], 0.45, SP_CREAM); S.line([[nx - 9 + k, ny - 9 + k * 4], [nx + 9 - k, ny - 9 + k * 4]], 0.45, SP_CREAM); }
}, (S) => {
  for (const u of [-0.22, 0.0]) { const [x, y] = spStallAt(u, 0.22, 15); S.ellipse(x, y, 5.2, 2.4, ppLit([172, 190, 204], x, y - 1, 5, 0.34), 1, 4); S.poly([[x + 4, y + 1.4], [x + 9, y - 1.4], [x + 9, y + 5]], [112, 132, 154]); S.ellipse(x - 3, y - 1, 0.8, 0.8, SP_INK); }
  const [x, y] = spStallAt(0.27, 0.22, 13);
  S.poly([[x - 6, y - 8], [x + 6, y - 8], [x + 4.5, y + 1], [x - 4.5, y + 1]], ppLit([200, 162, 96], x - 2, y - 5, 8, 0.34));
  S.ellipse(x, y - 8, 6, 2, [120, 96, 62]);
});

const spHomeStall = () => spStall(SP_RED, (S) => {
  [[-0.24, SP_RED], [-0.08, SP_IND], [0.08, [70, 122, 98]]].forEach(([u, c]) => {
    const [x, y] = spStallAt(/** @type {number} */ (u), -0.24, 14);
    spCloth(S, x - 4, y - 18, x + 4, y - 16, 20, SP_YELLOW);
    S.ellipse(x, y - 17, 4, 2, /** @type {number[]} */ (c), 1, 3);
  });
}, (S) => {
  const [x, y] = spStallAt(-0.18, 0.22, 13);
  [[SP_IND, 0], [SP_RED, -3.4], [[70, 122, 98], -6.8]].forEach(([c, dy]) => { const d = /** @type {number} */ (dy); S.poly([[x - 7, y - 3 + d], [x + 7, y - 2 + d], [x + 6, y + 1.5 + d], [x - 6, y + 0.5 + d]], /** @type {number[]} */ (c)); S.line([[x - 5, y - 1 + d], [x + 5, y + d]], 0.6, SP_CREAM); });
  const [bx, by] = spStallAt(0.2, 0.22, 13); // a woven bag
  S.line([[bx - 4, by - 8], [bx, by - 13], [bx + 4, by - 8]], 0.9, SP_YELLOW);
  S.poly([[bx - 5.6, by - 8], [bx + 5.6, by - 8], [bx + 4.6, by + 1], [bx - 4.6, by + 1]], ppLit(SP_IND, bx - 2, by - 5, 8, 0.3));
  S.line([[bx - 5, by - 4], [bx - 2.5, by - 6], [bx, by - 4], [bx + 2.5, by - 6], [bx + 5, by - 4]], 0.9, SP_RED);
});

function spStation() {
  return {
    box: [-46, -62, 48, 28],
    under: (S) => spShadow(S, 2, 4, 36, 14),
    body: (S) => {
      for (let i = 0; i < 9; i++) bkPole(S, ...spStallAt(-0.64 + i * 0.16, -0.38, 1), ...spStallAt(-0.64 + i * 0.16, 0.06, 1), 1, SP_BEAM);
      for (const v of [-0.3, -0.02]) S.line([spStallAt(-0.68, v, 3), spStallAt(0.68, v, 3)], 1.3, [118, 128, 146]);
      const P = (u, v, z) => spStallAt(u, v, z), face = (pts, c) => S.poly(pts, ppLit(c, pts[0][0] + 10, pts[0][1] - 10, 36, 0.24));
      face([P(-0.42, -0.06, 6), P(0.34, -0.06, 6), P(0.34, -0.06, 28), P(-0.42, -0.06, 28)], SP_RED);
      face([P(0.34, -0.06, 6), P(0.34, -0.3, 6), P(0.34, -0.3, 28), P(0.34, -0.06, 28)], ppShade(SP_RED, 0.7));
      for (let u = -0.37; u < 0.26; u += 0.17) S.poly([P(u, -0.05, 16), P(u + 0.12, -0.05, 16), P(u + 0.12, -0.05, 25), P(u, -0.05, 25)], [176, 204, 222]);
      S.line([P(-0.42, -0.05, 12), P(0.34, -0.05, 12)], 1.6, SP_YELLOW);
      face([P(-0.46, -0.34, 28), P(0.38, -0.34, 28), P(0.38, -0.02, 31), P(-0.46, -0.02, 31)], [222, 214, 196]);
      for (const u of [-0.3, 0.22]) { const [x, y] = P(u, -0.05, 5); S.ellipse(x, y, 3.2, 3.2, SP_INK); S.ellipse(x, y, 1.2, 1.2, SP_STONE); }
      S.poly([P(-0.6, 0.16, 5), P(0.58, 0.16, 5), P(0.58, 0.52, 5), P(-0.6, 0.52, 5)], [186, 184, 182]);
      face([P(-0.6, 0.52, 5), P(0.58, 0.52, 5), P(0.58, 0.52, 0), P(-0.6, 0.52, 0)], [128, 128, 134]);
      for (let u = -0.42; u < 0.55; u += 0.17) S.line([P(u, 0.16, 5), P(u, 0.52, 5)], 0.5, [150, 150, 152]);
      const [x, y] = P(0.46, 0.36, 5);
      bkPole(S, x, y, x, y - 34, 1.6, SP_BEAM);
      S.ellipse(x, y - 39, 7, 7, SP_BEAM); S.ellipse(x, y - 39, 5.2, 5.2, SP_CREAM); S.line([[x, y - 43], [x, y - 39], [x + 3, y - 39]], 0.9, SP_INK);
      spLantern(S, -14, -20);
    },
  };
}

function spFrame() {
  return {
    box: [-36, -58, 36, 18],
    under: (S) => spShadow(S, 3, 3, 28, 12),
    body: (S) => {
      for (const [x, y] of [[-24, -4], [8, 12]]) { bkPole(S, x, y, x, y - 46, 1.9, SP_PLANK); bkPole(S, x - 5, y + 2, x + 5, y - 2, 1.3, SP_BEAM); }
      const at = (t, z) => [-22 + 28 * t, -4 + 14 * t - z];
      S.poly([at(0, 12), at(1, 12), at(1, 40), at(0, 40)], ppLit(SP_IND, -10, -26, 30, 0.3));
      for (const [z, c] of [[36, SP_CREAM], [30, SP_RED], [23, SP_YELLOW]]) { const pts = []; for (let i = 0; i <= 8; i++) pts.push(at(0.08 + i * (z === 23 ? 0.06 : 0.105), /** @type {number} */ (z) + (i & 1 ? 3 : -1))); S.line(pts, 1.2, /** @type {number[]} */ (c)); }
      for (const t of [0.2, 0.45, 0.7]) { const [x, y] = at(t, 17); S.poly([[x, y - 3.4], [x + 3, y], [x, y + 3.4], [x - 3, y]], [88, 152, 130]); S.ellipse(x, y, 1, 1, SP_CREAM); }
      for (const z of [11, 41]) bkPole(S, ...at(-0.08, z), ...at(1.08, z), 1.5, SP_PLANK);
      for (let t = 0.06; t < 1; t += 0.16) { S.line([at(t, 41), at(t + 0.04, 39)], 0.6, SP_CREAM); S.line([at(t, 11), at(t + 0.04, 13)], 0.6, SP_CREAM); }
      for (const x of [13, 23]) bkPole(S, x, 5, x, -3, 1.4, SP_BEAM);
      S.ellipse(18, -4, 8, 3.6, ppShade(SP_PLANK, 1.2));
      S.poly([[-20, 6], [-6, 6], [-8, 15], [-18, 15]], ppLit([196, 158, 94], -15, 8, 10, 0.35));
      for (const [x, c] of [[-17, SP_RED], [-13, SP_YELLOW], [-9, SP_CREAM]]) S.ellipse(/** @type {number} */ (x), 6, 3, 2.8, /** @type {number[]} */ (c));
    },
  };
}

function spCottage(house) {
  const wall = [190, 156, 120];
  return {
    box: [-38, -68, 38, 28],
    under: (S) => spShadow(S, 3, 4, 28, 13),
    body: (S) => {
      spBox(S, -0.37, -0.37, 0.37, 0.37, 0, 4, SP_STONE);
      spWall(S, -0.33, 0.33, 0.33, 0.33, 4, 30, wall);
      spWall(S, 0.33, 0.33, 0.33, -0.33, 4, 30, ppShade(wall, 0.7));
      for (let u = -0.24; u < 0.33; u += 0.1) S.line([spAt(u, 0.33, 4), spAt(u, 0.33, 30)], 0.6, ppShade(wall, 0.72));
      S.poly([spAt(-0.2, 0.34, 4), spAt(0.04, 0.34, 4), spAt(0.04, 0.34, 25), spAt(-0.2, 0.34, 25)], [54, 38, 44]);
      spCloth(S, ...spAt(-0.2, 0.35, 25), ...spAt(0.04, 0.35, 25), 11, SP_RED);
      spShingleRoof(S, -0.54, -0.52, 0.56, 0.54, 29, 52, house >= 1 ? [96, 90, 118] : SP_SHINGLE, house >= 1);
      S.poly([spAt(0.33, 0.3, 30), spAt(0.33, -0.3, 30), spAt(0.35, 0, 46)], ppShade(wall, 0.6));
      if (house >= 1) for (const u of [-0.36, 0.38]) { const [x, y] = spAt(u, 0, 54); S.ellipse(x, y, 2.6, 2.6, SP_YELLOW); }
      bkPole(S, 6, -44, 6, -64, 0.8, SP_BEAM);
      S.poly([[6.6, -64], [19, -60.4], [6.6, -56]], SP_RED);
      spLantern(S, 10, -6);
      if (house >= 2) {
        S.poly([[-24, 8], [-4, 18], [8, 12], [-12, 2]], ppShade(SP_PLANK, 1.2));
        for (const [x, y] of [[-23, 8], [-3, 18]]) bkPole(S, x, y, x, y - 20, 1.1, SP_BEAM);
        for (let k = 0; k < 4; k++) S.poly([[-25 + k * 5.5, -13 + k * 2.75], [-19.5 + k * 5.5, -10.25 + k * 2.75], [-19.5 + k * 5.5, -5 + k * 2.75], [-25 + k * 5.5, -7.75 + k * 2.75]], k & 1 ? SP_CREAM : SP_RED);
      }
    },
  };
}

function spChurch() {
  const stone = [184, 178, 172], trim = [234, 230, 220], slate = [106, 90, 108], dark = [52, 42, 58];
  return {
    box: [-72, -158, 66, 26],
    under: (S) => S.soft(8, -6, 66, 30, [22, 28, 44], 0.45),
    body: (S) => {
      const block = (u0, v0, u1, v1, z0, z1, c) => spBox(S, u0, v0, u1, v1, z0, z1, c);
      const courses = (u0, v, u1, z0, z1, along) => {
        for (let z = z0 + 6, r = 0; z < z1; z += 6, r++) {
          S.line([along(u0, z), along(u1, z)], 0.5, ppShade(stone, 0.7));
          for (let t = (r & 1) * 0.08 + 0.06; t < Math.abs(u1 - u0); t += 0.16) { const u = u0 + (u1 > u0 ? t : -t); S.line([along(u, z), along(u, z - 6)], 0.45, ppShade(stone, 0.74)); }
        }
        void v;
      };
      const arch = (pts, frame) => { S.poly(pts, dark); S.line([pts[0], pts[4], pts[3], pts[2], pts[1]], 1.2, frame); };
      const front = (v, u0, u1, z0, z1, h) => arch([spAt(u0, v, z0), spAt(u1, v, z0), spAt(u1, v, z1), spAt((u0 + u1) / 2, v, z1 + h), spAt(u0, v, z1)], trim);
      const side = (u, v0, v1, z0, z1, h) => arch([spAt(u, v0, z0), spAt(u, v1, z0), spAt(u, v1, z1), spAt(u, (v0 + v1) / 2, z1 + h), spAt(u, v0, z1)], trim);
      block(-1.3, -0.95, 0.0, -0.15, 0, 44, stone);
      courses(-1.3, -0.15, 0.0, 0, 44, (u, z) => spAt(u, -0.15, z));
      for (const u of [-1.14, -0.82, -0.5]) front(-0.15, u, u + 0.14, 12, 30, 8);
      for (const u of [-1.3, -0.96, -0.64, -0.3]) block(u, -0.17, u + 0.06, -0.09, 0, 34, ppShade(stone, 1.06)); // buttresses
      const eave = [spAt(-1.36, -0.08, 44), spAt(0.02, -0.08, 44)], ridge = [spAt(-1.34, -0.55, 78), spAt(0.0, -0.55, 78)];
      S.poly([spAt(-1.36, -1.02, 44), spAt(0.02, -1.02, 44), ridge[1], ridge[0]], ppShade(slate, 0.78));
      S.poly([...eave, ridge[1], ridge[0]], ppLit(slate, ridge[0][0] + 16, ridge[0][1] + 20, 46, 0.3));
      for (let r = 1; r < 6; r++) { const t = r / 6; S.line([[eave[0][0] + (ridge[0][0] - eave[0][0]) * t, eave[0][1] + (ridge[0][1] - eave[0][1]) * t], [eave[1][0] + (ridge[1][0] - eave[1][0]) * t, eave[1][1] + (ridge[1][1] - eave[1][1]) * t]], 0.7, ppShade(slate, 0.72)); }
      S.line(ridge, 2, ppShade(slate, 1.4));
      block(-0.16, -0.86, 0.36, -0.24, 0, 98, stone);
      courses(-0.16, -0.24, 0.36, 0, 98, (u, z) => spAt(u, -0.24, z));
      courses(-0.24, 0.36, -0.86, 0, 98, (v, z) => spAt(0.36, v, z));
      block(-0.2, -0.9, 0.4, -0.2, 58, 63, trim);
      front(-0.2, -0.02, 0.22, 0, 20, 11);
      side(0.36, -0.7, -0.4, 0, 23, 12);
      const [rx, ry] = spAt(0.36, -0.55, 43);
      S.ellipse(rx, ry, 6, 7, trim); S.ellipse(rx, ry, 4, 5, [88, 104, 152]);
      for (const i of [0, 16, 32, 48]) { const [c, s] = raTurn(i); S.line([[rx, ry], [rx + c * 4, ry + s * 5]], 0.6, trim); }
      front(-0.24, 0.0, 0.2, 71, 86, 7); side(0.36, -0.66, -0.44, 71, 86, 7);
      block(-0.2, -0.9, 0.4, -0.2, 98, 103, trim);
      const apex = spAt(0.1, -0.55, 136);
      S.poly([spAt(-0.16, -0.24, 103), spAt(0.36, -0.24, 103), apex], ppLit(slate, apex[0] - 8, apex[1] + 24, 28, 0.3));
      S.poly([spAt(0.36, -0.24, 103), spAt(0.36, -0.86, 103), apex], ppShade(slate, 0.68));
      bkPole(S, apex[0], apex[1], apex[0], apex[1] - 15, 1.1, trim);
      bkPole(S, apex[0] - 5, apex[1] - 10, apex[0] + 5, apex[1] - 10, 0.9, trim);
    },
  };
}

function spHawk() {
  const brown = [112, 82, 66], pale = [232, 222, 202];
  return {
    box: [-24, -56, 26, 10],
    under: (S) => spShadow(S, 1, 1, 12, 5, 0.4),
    body: (S) => {
      bkPole(S, 0, 1, 0, -22, 3, SP_BEAM);
      S.poly([[-4, -28], [-15, -16], [-9, -15], [-1, -23]], ppShade(brown, 0.7));
      S.ellipse(0, -32, 7, 10, ppLit(brown, -3, -35, 10, 0.3), 1, 6);
      S.ellipse(3, -30, 3.6, 7, pale, 1, 5);
      for (const [x, y] of [[2, -33], [4, -30], [2, -27], [4, -25]]) S.line([[x - 1, y], [x + 1.4, y + 0.6]], 0.6, brown);
      S.ellipse(3, -43, 4.6, 4.4, ppLit(brown, 2, -45, 6, 0.3));
      S.limb(1, -47, -3, -52, 1, 0.4, brown);
      S.poly([[6.6, -44], [11.4, -42.4], [8, -40], [6.4, -41]], SP_YELLOW);
      S.ellipse(4.8, -44, 1.3, 1.3, SP_YELLOW); S.ellipse(5, -44, 0.6, 0.7, SP_INK);
      for (const d of [-2, 2]) S.line([[d, -24], [d + 1, -21]], 1, SP_YELLOW);
    },
  };
}

function spDecor(d, house = 0) {
  const v = (d.gx * 7 + d.gy * 13) & 1, tier = house | 0;
  switch (d.kind) {
    case 'tree': {
      if (d.gy < 6 || d.gx === 0) return { key: `sp|fir|${v}`, make: () => spFir(v) }; // the ridge is firs; broad trees stand in the meadow
      const blossom = d.gx === 5;
      return { key: `sp|broad|${blossom}`, make: () => spBroad(blossom) };
    }
    case 'bush': return { key: `sp|bush|${v}`, make: () => spBush(v) };
    case 'boulder': return { key: `sp|boulder|${v}`, make: () => spBoulder(v) };
    case 'house': return { key: `sp|house|${v}|${tier}`, make: () => spHouse(v, tier) };
    case 'crane': return { key: 'sp|hawk', make: () => spHawk() };
    case 'booth': {
      const make = { farm: spFarmStall, water: spWaterStall, home: spHomeStall, rail: spStation }[d.variant] ?? TH_BOOTHS[d.variant];
      return { key: `sp|booth|${d.variant}`, make: () => make() };
    }
    case 'landmark': return { key: 'sp|church', make: () => spChurch() };
    case 'station':
      if (d.station === 'home') return { key: `sp|home|${tier}`, make: () => spCottage(tier) };
      if (d.station === 'kitchen') return { key: 'sp|kitchen', make: () => thKitchen() };
      return { key: 'sp|frame', make: () => spFrame() };
    default: return null;
  }
}

// styles/sapa.js
const PAL_sapa = { indigo: [28, 40, 90], dark: [16, 24, 60], madder: [170, 50, 60], white: [240, 236, 225], rice: [110, 160, 70], gold: [220, 170, 50] };
const paletteFor_sapa = (a) => (a && a.cbSafe ? { ...PAL_sapa, madder: [214, 112, 20], rice: [30, 80, 150] } : PAL_sapa);
const RIG_SAPA = 'villager-v2';

function figure_sapa(b, x, y, a11y, id, pose) {
  const s = ppFigure(id, ppFacing(pose ? pose.dir : 1), a11y, 1);
  raBlit(b, s, x, y);
  return { rigId: RIG_SAPA, x: x + s.ox, y: y + s.oy, w: s.w, h: s.h };
}

function look_sapa(a11y, p) {
  return {
    ...spGround(a11y, p),
    sky(buf, ctx) {
      ctx.land = drawBackdrop('sapa', buf, ctx.a11y); // the day sky, ridges, terraces and cloud (FR-39, FR-40)
    },
  };
}

function panel_sapa(b, x, y, w, h, a) {
  const P = paletteFor_sapa(a);
  fillRect(b, x, y, w, h, P.dark);
  for (let i = 0; i < w; i += 4) { fillRect(b, x + i, y, 2, 2, P.madder); fillRect(b, x + i + 2, y + h - 2, 2, 2, P.white); }
  fillRect(b, x, y, 2, h, P.white); fillRect(b, x + w - 2, y, 2, h, P.white);
  return { x, y, w, h };
}

const sapa = createIsoStyle({
  id: 'sapa',
  rigId: RIG_SAPA,
  figure: figure_sapa,
  sprite: spDecor,
  palette: PAL_sapa,
  paletteFor: paletteFor_sapa,
  tokenPairs: [['white', 'indigo']],
  look: look_sapa,
  panel: panel_sapa,
  crate: (a) => { const P = paletteFor_sapa(a); return { cols: { top: a.cbSafe ? [236, 140, 40] : [200, 70, 80], left: a.cbSafe ? [190, 104, 24] : [164, 52, 62], right: a.cbSafe ? [150, 80, 16] : [124, 38, 48] }, line: P.white }; },
});

// styles/sp-props.js
const SJ_WOOD = [132, 102, 80], SJ_DARK = [84, 62, 54], SJ_BAMBOO = [128, 160, 84], SJ_HEMP = [218, 188, 114], SJ_MADDER = [176, 56, 66], SJ_PALE = [240, 234, 216], SJ_INDIGO = [44, 54, 108];
const sjShadow = (S, rx, ry) => S.soft(2, 2, rx, ry, [24, 30, 44], 0.42);

function sjTerrace(wet) {
  return {
    box: [-34, -24, 34, 18],
    under: (S) => {
      if (!wet) { S.ellipse(0, 1, 22, 10, [164, 134, 100]); for (const [x, y] of [[-12, 1], [1, 4], [8, -3]]) S.line([[x - 4, y - 2], [x, y], [x + 1, y + 3], [x + 5, y + 4]], 0.7, [98, 74, 58]); return; }
      S.ellipse(0, 1, 28, 14, SJ_DARK); S.ellipse(0, 0, 27, 13, [156, 152, 142]); S.ellipse(0, 1.4, 22, 10, [78, 134, 176]);
      for (const [x, y] of [[-14, 3], [4, 6], [6, -3]]) S.line([[x, y], [x + 9, y + 0.4]], 0.9, [214, 236, 248]);
    },
    body: (S) => {
      for (const [x, y] of [[-13, 0], [-4, -4], [7, -3], [13, 2], [-6, 4], [4, 4]]) for (const d of [-2.6, 0, 2.6]) S.line(wet ? [[x, y], [x + d, y - 10 + Math.abs(d)]] : [[x, y], [x + d * 0.6, y - 3.4], [x + d * 1.6, y - 1.6]], 0.9, wet ? [104, 166, 82] : [168, 150, 82]);
    },
    line: 0.55,
  };
}

function sjHemp(taken) {
  return {
    box: [-24, -46, 24, 9],
    under: (S) => sjShadow(S, 15, 6),
    body: (S) => {
      for (const x of [-9, 9]) bkPole(S, x, 0, x * 0.3, -9, 1.2, SJ_WOOD);
      if (taken) { for (let i = 0; i < 5; i++) S.limb(-8 + i * 3, -1, -3 + i * 3, -5, 0.7, 0.4, SJ_HEMP); return; }
      for (let i = 0; i < 13; i++) S.limb(-3 + i * 0.5, -2, -15 + i * 2.5, -36 + Math.abs(i - 6), 0.9, 0.45, i & 1 ? SJ_HEMP : [190, 156, 90]);
      S.line([[-5.4, -14], [5.4, -13]], 2.6, SJ_MADDER);
    },
  };
}

function sjWheel(done) {
  const ring = (S, cx, cy, r, w, c) => { const pts = []; for (let i = 0; i <= 64; i += 4) { const [co, si] = raTurn(i); pts.push([cx + co * r * 0.8, cy + si * r]); } S.line(pts, w, c); };
  return {
    box: [-30, -48, 30, 12],
    under: (S) => sjShadow(S, 22, 8),
    body: (S) => {
      S.poly([[-20, -6], [6, 2], [6, 6], [-20, -2]], ppLit(SJ_WOOD, -8, 0, 16, 0.25));
      for (const [x, y] of [[-18, -3], [4, 4]]) bkPole(S, x, y - 2, x, y + 4, 1.3, SJ_DARK);
      bkPole(S, -8, 0, -8, -20, 1.6, SJ_WOOD);
      ring(S, -8, -22, 15, 2, SJ_DARK); ring(S, -8, -22, 12.6, 0.8, SJ_WOOD);
      for (let i = 0; i < 64; i += 8) { const [c, s] = raTurn(i); S.line([[-8, -22], [-8 + c * 11.6, -22 + s * 14.6]], 0.8, SJ_WOOD); }
      S.ellipse(-8, -22, 2.4, 2.8, SJ_DARK);
      bkPole(S, 8, 3, 9, -14, 1.3, SJ_WOOD);
      S.line([[-4, -35], [11, -15]], 0.6, SJ_PALE);
      if (done) { S.ellipse(12, -15, 4.6, 6.4, ppLit(SJ_PALE, 11, -17, 7, 0.25), 1, 4); for (const d of [-2.4, 0.4, 3]) S.line([[8.4, -15 + d], [15.6, -13.6 + d]], 0.6, [190, 182, 164]); } else S.limb(9, -15, 15, -17, 1, 0.6, SJ_DARK);
    },
  };
}

function sjLine(done) {
  return {
    box: [-32, -50, 32, 12],
    under: (S) => sjShadow(S, 24, 7),
    body: (S) => {
      for (const [x, y] of [[-22, 2], [22, 2]]) bkPole(S, x, y, x, y - 42, 1.6, SJ_WOOD);
      S.line([[-22, -38], [0, -35], [22, -38]], 0.8, SJ_DARK);
      if (!done) return;
      [SJ_PALE, SJ_INDIGO, SJ_MADDER, SJ_PALE].forEach((c, i) => {
        const x = -16 + i * 10.6, y = -36.6 + (i === 1 || i === 2 ? 1.2 : 0);
        for (let k = -2; k <= 2; k++) S.line([[x + k * 0.9, y], [x + k * 1.8, y + 10], [x + k * 1.2, y + 21 - Math.abs(k)]], 1.1, ppShade(c, 1 - Math.abs(k) * 0.07));
        S.line([[x - 3, y + 7], [x + 3, y + 7]], 1.2, [220, 176, 76]);
      });
    },
  };
}

function sjHerbs(cut) {
  const spots = [[-13, 0], [-5, -5], [5, -4], [13, 1], [-2, 3], [6, 6]];
  return {
    box: [-26, -28, 26, 14],
    under: (S) => S.ellipse(0, 1, 21, 10, [92, 80, 64], 0.75),
    body: (S) => {
      for (const [x, y] of spots) {
        if (cut) { for (const d of [-2, 1.6]) S.limb(x + d, y + 1, x + d * 1.4, y - 3.4, 0.9, 0.7, [104, 130, 80]); S.ellipse(x, y + 0.6, 2.6, 1.3, [78, 108, 66]); continue; }
        for (const [a, len] of [[36, 9], [44, 13], [52, 12], [60, 8]]) {
          const [c, s] = raTurn(a), tx = x + c * len * 0.8, ty = y + s * len;
          S.limb(x, y, tx, ty, 0.9, 0.4, [86, 134, 78]);
          S.ellipse((x + tx) / 2, (y + ty) / 2, 2.6, 1.3, [112, 160, 90], 1, a + 8);
          if (len > 9) { S.ellipse(tx, ty, 2.1, 2.3, [168, 116, 190]); S.ellipse(tx - 0.5, ty - 0.6, 0.8, 0.8, [236, 214, 240]); }
        }
      }
    },
    line: 0.55,
  };
}

function sjBamboo(left) {
  return {
    box: [-30, -52, 30, 12],
    under: (S) => sjShadow(S, 20, 7),
    body: (S) => {
      const cane = (x0, y0, x1, y1) => {
        bkPole(S, x0, y0, x1, y1, 2, SJ_BAMBOO);
        for (let t = 0.2; t < 1; t += 0.25) { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; S.line([[x - 2, y], [x + 2, y]], 0.8, ppShade(SJ_BAMBOO, 0.62)); }
      };
      if (left) { cane(-14, 2, 12, -5); for (const x of [-6, 5]) S.ellipse(x, 3, 3, 1.4, ppShade(SJ_BAMBOO, 1.2)); return; }
      [-9, -4.5, 0, 4.5, 9].forEach((x, i) => cane(x, 1 + (i & 1) * 2, x * 1.5, -42 + (i & 1) * 4));
      S.line([[-12, -17], [12, -15]], 3, SJ_MADDER);
    },
  };
}

function sjFence(done) {
  return {
    box: [-30, -36, 30, 14],
    under: (S) => sjShadow(S, 22, 7),
    body: (S) => {
      if (!done) {
        bkPole(S, -17, -4, -22, -24, 2, SJ_DARK); bkPole(S, 0, 3, 1, -12, 2, SJ_DARK); bkPole(S, 17, 8, 24, -14, 2, SJ_DARK);
        bkPole(S, -20, -16, -2, 0, 1.3, SJ_WOOD); S.limb(1, -12, 4, -17, 1.6, 0.3, [186, 150, 112]); bkPole(S, 4, 8, 20, -4, 1.3, SJ_WOOD);
        return;
      }
      for (const x of [-18, 0, 18]) bkPole(S, x, x * 0.4, x, x * 0.4 - 24, 2.1, SJ_WOOD);
      for (const z of [-9, -19]) bkPole(S, -21, -8.4 + z, 21, 8.4 + z, 1.6, SJ_BAMBOO);
      for (const x of [-18, 0, 18]) for (const z of [-9, -19]) { S.line([[x - 2.6, x * 0.4 + z - 2], [x + 2.6, x * 0.4 + z + 2]], 1.3, SJ_MADDER); S.line([[x - 2.6, x * 0.4 + z + 2], [x + 2.6, x * 0.4 + z - 2]], 1.3, SJ_MADDER); }
    },
  };
}

function spJobProp(prop, state, o) {
  const done = state === 'done';
  if (prop === 'stonewell') return state === 'current' ? ['well', () => mpWell()] : null;
  if (prop === 'terrace') return [`sj|terrace|${done}`, () => sjTerrace(done)];
  if (prop === 'hemp') return [`sj|hemp|${done}`, () => sjHemp(done)];
  if (prop === 'wheel') return [`sj|wheel|${done}`, () => sjWheel(done)];
  if (prop === 'threadline') return [`sj|line|${done}`, () => sjLine(done)];
  if (prop === 'herbs') return [`sj|herbs|${done}`, () => sjHerbs(done)];
  if (prop === 'bamboo') return [`sj|bamboo|${done}`, () => sjBamboo(done)];
  return prop === 'fence' ? [`sj|fence|${done}`, () => sjFence(done)] : null;
}
Object.assign(__shared, { sapa, spJobProp });
});
