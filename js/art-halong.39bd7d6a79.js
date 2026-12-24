/*! Làng Quê. Copyright (c) 2026 Ly Thanh Phan. All rights reserved. See index.html and LICENSE. */
LQ.chunk('art-halong', '0.0.0-bc7bf1687c', function (__shared) {
'use strict';
const { GRID, HALONG_SCENERY, SG_EDGES, TH_STALLS, bkHullBack, bkHullFront, bkPole, bkWake, boxBlur, createIsoStyle, fillBelow, fillRect, hash3, ppFacing, ppFigure, ppLit, ppShade, project, raBlit, raTurn, ridge, sgAlong, sgAt, sgDab, sgNoise, sgScale, sgTones, softBlob, thBoard, thKitchen, thLantern, thPost, thStallAt, tileRank, tint, vGradient } = __shared;
// styles/hl-ground.js
const HG_TILE = { water: [112, 156, 160], grass: [136, 164, 122], ground: [202, 202, 186], sand: [220, 206, 168], pier: [172, 140, 104], rock: [122, 136, 132] };
const HG_EARTH = [126, 116, 98], HG_STONE = [150, 158, 150], HG_FOAM = [228, 240, 236], HG_WOOD = [124, 96, 70], HG_DARK = [58, 66, 66], HG_POSTS = [46, 50, 48], HG_DEEP = [62, 104, 112];
const HG_HAZE = [212, 222, 214], HG_ROPE = [206, 184, 138], HG_INK = [20, 28, 30];

function hlGround(a11y, p) {
  const hc = !!(a11y && a11y.highContrast), cb = !!(a11y && a11y.cbSafe), phase = p.phase & 3;
  const tiles = cb ? { ...HG_TILE, grass: [120, 154, 158], water: [106, 146, 176] } : HG_TILE;
  const grass = sgScale(tiles.grass, [1.04, 0.98, 1, 0.92][phase]);
  const soft = sgNoise(8), wide = sgNoise(32), ripple = sgNoise(16);
  let last = null, tones = null;
  const out = [0, 0, 0];
  return {
    tile: (kind) => (kind === 'grass' ? grass : tiles[kind] ?? tiles.ground),
    side: (kind, gx, gy) => (kind === 'water' ? HG_DEEP : kind !== 'pier' ? HG_EARTH : gx === GRID - 1 || gy === GRID - 1 ? HG_POSTS : HG_DARK),
    shade(face, base, a, b, ctx, x, y) {
      if (base !== last) { last = base; tones = sgTones(base); }
      const t = tones[face];
      if (face !== 'top' && base === HG_DEEP) { const k = Math.min(1, b / 232); for (let i = 0; i < 3; i++) out[i] = (t[0][i] + (HG_HAZE[i] - t[0][i]) * k) | 0; return out; } // the sea fades into the mist at the edge of the map
      if (face !== 'top' && base === HG_POSTS) { const k = Math.min(1, Math.max(0, b - 64) / 120); for (let i = 0; i < 3; i++) out[i] = (t[a % 96 < 22 ? 2 : 0][i] + (HG_HAZE[i] - t[0][i]) * k) | 0; return out; } // the walk's posts at the edge of the map go down into the mist
      if (face !== 'top') return t[((b + (a >> 5)) >> 3) % 3 === 0 ? 1 : 0];
      const patch = sgAt(soft, x >> 1, y);
      let i = patch < 88 ? 1 : patch > 174 ? 2 : 0;
      if (base === tiles.water) {
        const w = y + (sgAt(ripple, x, y) >> 3), big = sgAt(wide, x >> 1, y << 1);
        if (w % 9 === 0 && big > 132) return t[4];
        if (w % 9 === 1 && big > 132) return t[2];
        return t[big < 96 ? 1 : 0];
      }
      if (base === tiles.pier) { // planks laid across the walk, each a little different
        const u = x + 2 * y + 4096, k = Math.floor(u / 11);
        if (u % 11 < 2) return t[3];
        return t[(hash3(61, k, (2 * y - x + 4096) >> 6) & 3) === 0 ? 1 : (patch > 170 ? 2 : 0)];
      }
      if (base === tiles.ground) { // large old flagstones
        const u = x + 2 * y + (sgAt(wide, x, y) >> 5), v = 2 * y - x + 4096, row = Math.floor(v / 34), shift = (hash3(65, row, 0) & 15) * 3;
        const col = Math.floor((u + shift) / 40), du = (u + shift) - col * 40, dv = v - row * 34;
        if (du < 2 || dv < 2) return t[1];
        if (du < 5 || dv < 5) return t[2];
        return t[(hash3(67, col, row) & 3) === 0 ? 1 : 0];
      }
      const speck = hash3(41, x >> 1, (y + (x & 2)) >> 2) & 31;
      if (speck === 0) i = 3; else if (speck === 1) i = 4;
      return t[i];
    },
    outline: hc ? { color: HG_INK, sides: HG_INK } : undefined,
    detail(buf, ctx) { hgDetails(buf, ctx, grass, hc); },
  };
}

function hgDetails(buf, ctx, grass, hc) {
  const { world } = ctx;
  const at = (x, y) => (x < 0 || y < 0 || x >= GRID || y >= GRID ? null : { kind: world.kind[y * GRID + x], h: world.h[y * GRID + x] });
  const wet = (nb) => !nb || nb.kind === 'water' || nb.kind === 'rock';
  const blade = sgScale(grass, 0.7), tip = sgScale(grass, 1.3);
  for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) {
    const i = gy * GRID + gx, kind = world.kind[i], rank = tileRank(gx, gy);
    if (kind === 'rock') continue; // the karst is a standing drawing (styles/hl-things.js)
    const h = world.h[i], [cx, cy] = project(gx, gy, h);
    const dab = (x, y, rx, ry, c, a) => sgDab(buf, ctx, rank, x, y, rx, ry, c, a);
    for (const e of SG_EDGES) {
      const nb = at(gx + e.n[0], gy + e.n[1]);
      if (kind === 'water') {
        if (!nb || nb.kind === 'water') continue;
        if (nb.kind === 'rock') { sgAlong(cx, cy, e, 6, 111, (x, y, k, n) => { dab(x, y + 2, 7, 3.4, [78, 112, 112], 0.55); if (k % 3 === 0) dab(x + n * 4, y + 4, 4, 0.8, HG_FOAM, 0.7); }); continue; }
        if (nb.kind !== 'pier') sgAlong(cx, cy, e, 3.4, 113, (x, y, k, n) => { dab(x, y, 4, 2.4, HG_FOAM, 0.34); if (n > 0.35) dab(x, y - 1, 3, 1.4, HG_FOAM, 0.6); });
        continue;
      }
      if (kind === 'pier' && wet(nb)) { // the walkway stands over the sea: an edge beam, posts down into the water, their shadows, and here and there a rope rail
        if (e.front) sgAlong(cx, cy, e, 0.5, 117, (x, y, k) => {
          dab(x, y + 4, 2.4, 3.4, HG_DARK);
          dab(x, y + 1.4, 2.6, 1.6, HG_WOOD);
          if (k % 6 === 2) { for (let q = 4; q <= 15; q += 1) dab(x, y + q, 1.5, 1, q & 4 ? HG_WOOD : sgScale(HG_WOOD, 0.76)); dab(x, y + 16, 3.6, 1.1, HG_FOAM, 0.75); }
        });
        sgAlong(cx, cy, e, 1.6, 119, (x, y) => dab(x, y, 2.2, 1.2, sgScale(HG_TILE.pier, 1.18)));
        if (hash3(121, gx + e.n[0] * 3, gy + e.n[1] * 5) % 3 === 0) sgAlong(cx, cy, e, 2.6, 121, (x, y, k) => {
          if (k % 9 === 0) for (let q = 0; q <= 8; q++) dab(x, y - q, 1.3, 1, q < 8 ? HG_WOOD : HG_ROPE);
          dab(x, y - 7 + Math.abs((k % 9) - 4.5) * -0.4 + 1.6, 1, 0.7, HG_ROPE);
        });
        continue;
      }
      if (kind === 'ground' && nb && nb.kind === 'grass' && nb.h === h) sgAlong(cx, cy, e, 1, 123, (x, y, k, n) => dab(x, y, 3.6 + n * 2, 2.2 + n, grass, 0.94));
      if ((kind === 'grass' || kind === 'sand') && wet(nb)) { // the shore: stones at the foot of the bank and a lip of grass over it
        if (e.front) sgAlong(cx, cy, e, 0, 125, (x, y, k, n) => {
          if (k % 3 === 0) { dab(x, y + 11 + n * 2, 4.6, 3.2, sgScale(HG_STONE, 0.66)); dab(x - 0.6, y + 10 + n * 2, 3.4, 2, HG_STONE); }
          if (k % 3 === 1) dab(x, y + 14.5, 4, 1.2, HG_FOAM, 0.7);
        });
        sgAlong(cx, cy, e, 1, 127, (x, y, k, n) => { const lip = kind === 'sand' ? HG_TILE.sand : grass; dab(x, y + 0.6, 2.8, 2.2, lip); if (kind === 'grass' && e.front && (k % 4 === 1 || n > 0.4)) dab(x, y + 4 + n * 2, 1.2, 3.2, sgScale(lip, 0.82)); });
      }
    }
    const spot = (k) => { const u = (hash3(k, gx, gy) & 255) / 255 - 0.5, v = (hash3(k + 50, gx, gy) & 255) / 255 - 0.5; return [cx + (u - v) * 26, cy + (u + v) * 13]; };
    if (kind === 'grass') {
      for (let k = 0; k < 2; k++) { const [x, y] = spot(k + 3); for (const d of [-2, 0, 2]) { dab(x + d, y - 1, 0.6, 2.4, blade); dab(x + d * 1.4, y - 3, 0.5, 0.8, tip); } }
      if (hash3(211, gx, gy) % 4 === 0) for (let k = 0; k < 3; k++) { const [x, y] = spot(k + 11); dab(x, y, 1.5, 1.2, k === 1 ? [240, 214, 130] : [240, 240, 244]); }
    }
    if (kind === 'sand') for (let k = 0; k < 6; k++) { const [x, y] = spot(k + 21); dab(x + 0.6, y + 0.6, 1.8, 1.2, [150, 136, 106], 0.6); dab(x, y, 1.6, 1.1, k & 1 ? HG_STONE : HG_FOAM); }
    if (kind === 'ground' && !hc && hash3(229, gx, gy) % 6 === 0) { const [x, y] = spot(33); dab(x, y, 3, 1.4, [162, 170, 150], 0.7); dab(x + 3, y + 1, 1.6, 0.9, [150, 164, 132], 0.8); }
    if (kind === 'water' && !hc && hash3(227, gx, gy) % 5 === 0) { const [x, y] = spot(31); dab(x, y, 9, 0.8, HG_FOAM, 0.5); dab(x + 5, y + 3, 6, 0.7, HG_FOAM, 0.35); }
  }
}

// styles/hl-things.js
const HL_STONE = [150, 158, 146], HL_WOOD = [150, 112, 78], HL_DARK = [86, 66, 52], HL_BAMBOO = [196, 162, 100], HL_LEAF = [76, 118, 86], HL_INK = [38, 46, 48];
const HL_MIST = [206, 216, 208], HL_RED = [184, 74, 52], HL_CREAM = [240, 232, 208], HL_TEAL = [78, 132, 140], HL_GOLD = [228, 182, 74], HL_FOAM = [230, 242, 238];
const hlRnd = (a, b) => (hash3(a, b, 5119) & 1023) / 1024;
const hlAt = (u, v, z = 0) => [(u - v) * 32, (u + v) * 16 - z];
const hlShadow = (S, x, y, rx, ry, a = 0.42) => S.soft(x + rx * 0.2, y + ry * 0.2, rx, ry, [28, 44, 48], a);
const hlFace = (S, pts, c, k = 40) => S.poly(pts, ppLit(c, pts[0][0] + 12, pts[0][1] - 8, k, 0.22));
function hlBox(S, u0, v0, u1, v1, z0, z1, c) {
  hlFace(S, [hlAt(u0, v1, z0), hlAt(u1, v1, z0), hlAt(u1, v1, z1), hlAt(u0, v1, z1)], c);
  hlFace(S, [hlAt(u1, v1, z0), hlAt(u1, v0, z0), hlAt(u1, v0, z1), hlAt(u1, v1, z1)], ppShade(c, 0.7));
  S.poly([hlAt(u0, v0, z1), hlAt(u1, v0, z1), hlAt(u1, v1, z1), hlAt(u0, v1, z1)], ppShade(c, 1.16));
}

function hlScrub(S, x, y, r, k, c = HL_LEAF) {
  S.ellipse(x, y, r, r * 0.7, ppShade(c, 0.68));
  S.ellipse(x - r * 0.2, y - r * 0.22, r * 0.75, r * 0.5, ppShade(c, 0.98));
  for (let i = 0; i < 7; i++) {
    const [cs, sn] = raTurn(Math.floor(hlRnd(k + i * 13, 3) * 64)), d = hlRnd(k + i, 7) * r * 0.85;
    S.ellipse(x + cs * d, y + sn * d * 0.65, 1.8, 1.1, ppShade(c, cs + sn < -0.3 ? 1.26 : 1.08), 1, i * 7);
  }
}

function hlPillar(S, x, top, half, seed, far) {
  const fade = (c) => c.map((v, i) => v + (HL_MIST[i] - v) * far * 0.2), j = (i) => hlRnd(seed * 31 + i, 11) - 0.5;
  const left = [[x - half * 0.86, 8], [x - half, -3], [x - half * (0.86 + j(1) * 0.2), -top * 0.24], [x - half * (0.96 + j(2) * 0.24), -top * 0.5], [x - half * (0.74 + j(3) * 0.2), -top * 0.76], [x - half * 0.52, -top + 4 + j(4) * 5], [x - half * 0.18, -top - 2 + j(5) * 4]];
  const right = [[x + half * 0.22, -top - 1 + j(6) * 4], [x + half * 0.6, -top + 6 + j(7) * 5], [x + half * (0.8 + j(8) * 0.2), -top * 0.68], [x + half * (1 + j(9) * 0.2), -top * 0.42], [x + half * (0.82 + j(10) * 0.2), -top * 0.18], [x + half, -2], [x + half * 0.84, 8]];
  const body = [...left, ...right, [x + half * 0.3, 14], [x - half * 0.36, 13]];
  S.poly(body, ppLit(fade(HL_STONE), x - half * 0.3, -top * 0.6, top * 0.9 + 10, 0.3));
  S.poly([[x + half * 0.22, -top + 1], ...right.slice(1), [x + half * 0.3, 14], [x + half * (0.16 + j(12) * 0.2), -top * 0.28], [x + half * (0.36 + j(13) * 0.2), -top * 0.62]], fade(ppShade(HL_STONE, 0.72)));
  S.poly([left[1], left[2], left[3], left[4], left[5], [x - half * 0.4, -top * 0.66], [x - half * 0.62, -top * 0.34], [x - half * 0.56, -1]], fade(ppShade(HL_STONE, 1.14)), 0.85);
  for (let k = 0; k < 6; k++) { // ink-wash streaks down the face
    const sx = x - half * 0.7 + k * half * 0.28 + j(20 + k) * 6, y0 = -top * (0.55 + j(30 + k) * 0.5), y1 = y0 + 8 + top * (0.18 + hlRnd(seed + k, 5) * 0.2);
    S.line([[sx, y0], [sx + j(40 + k) * 4, (y0 + y1) / 2], [sx + j(50 + k) * 5, Math.min(4, y1)]], 1.2 + hlRnd(k, seed) * 1.6, fade(k & 1 ? [92, 104, 100] : [184, 186, 170]), 0.6);
  }
  S.line([[x - half * 0.92, 5], [x - half * 0.3, 10], [x + half * 0.3, 11], [x + half * 0.9, 5]], 3.6, fade([66, 82, 80])); // the notch the tide has cut
  for (const [dx, dy, r] of [[-0.55, -0.62, 6], [0.5, -0.46, 5], [-0.2, -0.3, 3.4], [0.7, -0.16, 4]]) if (hlRnd(seed + Math.round(dx * 10), 9) < 0.75) hlScrub(S, x + dx * half, dy * top, r, seed * 7 + Math.round(dy * 9), fade(HL_LEAF));
  for (const [dx, dy, r] of [[-0.4, 0, 9], [0.36, 2, 8], [-0.02, -3, 10]]) hlScrub(S, x + dx * half, -top + 3 + dy, r * Math.min(1, half / 30), seed * 3 + r, fade(HL_LEAF));
}

function hlKarst(h, v, far) {
  const top = h * 16, half = 30 + (v % 3) * 3;
  return {
    box: [-58, -top - 22, 58, 34],
    under: (S) => {
      S.soft(2, 14, half + 14, 13, [44, 78, 82], 0.5);
      for (const [dx, dy, w] of [[-half - 6, 10, 14], [-6, 19, 18], [half - 8, 13, 16], [-half + 4, 22, 9]]) S.line([[dx, dy], [dx + w / 2, dy + 1], [dx + w, dy]], 1.1, HL_FOAM, 0.7);
    },
    body: (S) => {
      if (h >= 3) hlPillar(S, v & 1 ? half * 0.56 : -half * 0.56, top * (0.5 + (v % 4) * 0.07), half * 0.55, v + 40, far);
      hlPillar(S, 0, top, h >= 3 ? half * 0.82 : half, v + h * 5, far);
      if (h < 3) hlPillar(S, v & 1 ? -half * 0.6 : half * 0.6, top * 0.55, half * 0.42, v + 77, far);
    },
    line: 0.5, ink: [62, 76, 76],
  };
}

function hlTree(v, sea) {
  const d = v & 1 ? -1 : 1;
  return {
    box: [-34, -54, 34, 26],
    under: (S) => { if (sea) { S.soft(0, 9, 32, 13, [40, 74, 80], 0.6); S.line([[-26, 12], [-6, 17], [18, 14]], 1.1, HL_FOAM, 0.8); } else hlShadow(S, 1, 1, 15, 6); },
    body: (S) => {
      if (sea) { hlPillar(S, -9, 9, 14, v + 3, 0); hlPillar(S, 7, 7, 17, v + 8, 0); } // a rock of its own out in the bay
      S.limb(0, 1, -4 * d, -12, 3.2, 2.4, HL_DARK); S.limb(-4 * d, -12, 4 * d, -24, 2.4, 1.6, HL_DARK); S.limb(4 * d, -24, -1 * d, -36, 1.6, 0.9, HL_DARK);
      S.limb(-4 * d, -13, -15 * d, -20, 1.4, 0.6, HL_DARK); S.limb(3 * d, -23, 15 * d, -27, 1.3, 0.6, HL_DARK);
      for (const [x, y, rx, k] of [[-15, -23, 11, 1], [15, -30, 12, 2], [-1, -40, 14, 3]]) {
        S.ellipse(x * d, y, rx, 5.6, ppShade(HL_LEAF, 0.72));
        S.ellipse(x * d - 1.6, y - 1.8, rx * 0.8, 3.8, ppShade(HL_LEAF, 1.02));
        for (let i = 0; i < 9; i++) S.ellipse(x * d - rx * 0.8 + i * rx * 0.2, y - 1 - hlRnd(k * 9 + i, v) * 4.4, 1.9, 1, ppShade(HL_LEAF, i < 5 ? 1.45 : 1.14), 1, i * 5);
      }
    },
  };
}

function hlFloatHouse(v) {
  const wall = v ? [222, 196, 144] : [142, 182, 176], roof = v ? [96, 130, 142] : [176, 86, 62];
  return {
    box: [-48, -52, 50, 34],
    under: (S) => { S.soft(2, 12, 46, 20, [36, 70, 76], 0.55); for (const [x, y, w] of [[-44, 16, 14], [-12, 27, 22], [26, 18, 16]]) S.line([[x, y], [x + w / 2, y + 1.4], [x + w, y]], 1, HL_FOAM, 0.75); },
    body: (S) => {
      for (const [u, w] of [[-0.5, 0.56], [-0.16, 0.56], [0.18, 0.56], [0.56, 0.52], [0.56, 0.18], [0.56, -0.16], [0.56, -0.5]]) { const [x, y] = hlAt(u, w, -2); S.ellipse(x, y, 5.6, 4.4, ppLit([62, 112, 152], x - 2, y - 2, 6, 0.4)); S.line([[x - 4.6, y], [x + 4.6, y]], 0.6, [40, 70, 100]); }
      hlBox(S, -0.62, -0.62, 0.64, 0.64, 1, 5, HL_WOOD);
      for (let u = -0.46; u < 0.6; u += 0.16) S.line([hlAt(u, -0.6, 5), hlAt(u, 0.62, 5)], 0.6, ppShade(HL_WOOD, 0.8));
      hlBox(S, -0.44, -0.42, 0.4, 0.4, 5, 24, wall);
      for (let u = -0.34; u < 0.4; u += 0.11) S.line([hlAt(u, 0.4, 5), hlAt(u, 0.4, 24)], 0.5, ppShade(wall, 0.76));
      for (const [x, y, k] of [[-9, -4, 0.5], [9, -2, -0.5]]) { // the two windows the night light falls on
        const q = (dx, dy) => [x + dx, y + dy + dx * k];
        S.poly([q(-4, -4.6), q(4, -4.6), q(4, 4.6), q(-4, 4.6)], HL_DARK);
        S.poly([q(-3, -3.6), q(3, -3.6), q(3, 3.6), q(-3, 3.6)], [58, 66, 74]);
        S.line([q(0, -3.6), q(0, 3.6)], 0.7, HL_BAMBOO); S.line([q(-3, 0), q(3, 0)], 0.7, HL_BAMBOO);
      }
      S.poly([hlAt(-0.4, 0.41, 5), hlAt(-0.24, 0.41, 5), hlAt(-0.24, 0.41, 20), hlAt(-0.4, 0.41, 20)], [66, 50, 44]);
      const eave = [hlAt(-0.56, 0.54, 23), hlAt(0.54, 0.54, 23)], ridge = [hlAt(-0.44, 0, 40), hlAt(0.42, 0, 40)];
      S.poly([hlAt(-0.56, -0.52, 23), hlAt(0.54, -0.52, 23), ridge[1], ridge[0]], ppShade(roof, 0.84));
      S.poly([eave[1], hlAt(0.54, -0.52, 23), ridge[1]], ppShade(roof, 0.64));
      S.poly([...eave, ridge[1], ridge[0]], ppLit(roof, -12, -34, 32, 0.26));
      for (let i = 1; i < 11; i++) { const t = i / 11; S.line([[eave[0][0] + (eave[1][0] - eave[0][0]) * t, eave[0][1] + (eave[1][1] - eave[0][1]) * t], [ridge[0][0] + (ridge[1][0] - ridge[0][0]) * t, ridge[0][1] + (ridge[1][1] - ridge[0][1]) * t]], 0.7, ppShade(roof, 0.7)); }
      bkPole(S, ...ridge[0], ...ridge[1], 1.6, ppShade(roof, 0.55));
      S.line(eave, 1.3, ppShade(roof, 0.55));
      const [ax, ay] = hlAt(0.6, 0.4, 5), [bx, by] = hlAt(0.6, -0.3, 5);
      for (const [x, y] of [[ax, ay], [bx, by]]) bkPole(S, x, y, x, y - 17, 0.9, HL_BAMBOO);
      S.line([[ax, ay - 16], [bx, by - 16]], 0.6, HL_INK);
      [HL_RED, HL_CREAM, HL_TEAL].forEach((c, i) => { const t = 0.1 + i * 0.3, x = ax + (bx - ax) * t, y = ay + (by - ay) * t - 16; S.poly([[x, y], [x + 6, y - 2.8], [x + 6, y + 5], [x, y + 8]], ppLit(c, x + 2, y + 3, 9, 0.3)); });
      const [px, py] = hlAt(-0.48, 0.52, 5);
      S.poly([[px - 3.4, py - 6], [px + 3.4, py - 6], [px + 2.4, py], [px - 2.4, py]], [176, 104, 72]);
      hlScrub(S, px, py - 8.4, 5, 91);
    },
  };
}

function hlSail(S, x, y, w, h) {
  bkPole(S, x, y, x, y - h - 4, 1.1, HL_DARK);
  const edge = [[x + 1, y - h], [x + w * 0.72, y - h * 0.86], [x + w, y - h * 0.56], [x + w * 0.86, y - h * 0.2], [x + 2, y - 7]];
  S.poly(edge, ppLit([180, 92, 62], x + w * 0.3, y - h * 0.7, h * 0.8, 0.3));
  for (let k = 1; k < 5; k++) { const t = k / 5; S.line([[x + 1.4, y - h + (h - 8) * t * 0.95], [x + w * (0.78 + 0.2 * (1 - Math.abs(t - 0.45))), y - h * 0.86 + h * 0.74 * t]], 0.8, [110, 56, 42]); }
  S.poly([[x, y - h - 4], [x + 9, y - h - 1.6], [x, y - h + 1]], HL_RED);
}

function hlJunk(k = 1, sail = true) {
  return {
    box: [-48, -58, 50, 20],
    under: (S) => bkWake(S, 0, 0, 0.9 * k),
    body: (S) => {
      S.poly([[-38 * k, -13], [-26 * k, -11], [28 * k, -12], [44 * k, -17], [30 * k, -9], [-30 * k, -8]], [94, 66, 48]);
      if (sail) hlSail(S, 6 * k, -8, 24 * k, 40);
      const top = [];
      for (let i = 32; i <= 64; i += 4) { const [c, s] = raTurn(i); top.push([-12 * k + c * 13 * k, -8 + s * 11]); }
      S.poly(top, ppLit(HL_BAMBOO, -16, -16, 16, 0.35));
      for (const d of [-20, -14, -8, -3]) S.line([[d * k, -18 + Math.abs(d + 12) * 0.3], [d * k, -8]], 0.6, ppShade(HL_BAMBOO, 0.62));
      bkPole(S, 0, -8, 0, -31, 0.7, HL_DARK);
      S.ellipse(0, -27, 2.6, 3.2, ppLit([236, 168, 64], -1, -28, 4, 0.3));
      S.poly([[-40 * k, -14], [-28 * k, -6], [2, -3], [30 * k, -7], [44 * k, -18], [34 * k, 0], [16 * k, 7], [-14 * k, 7], [-32 * k, 2]], (x, y) => ppShade([128, 88, 60], 1.16 - (y + 10) / 40));
      for (const d of [1, 4]) S.line([[-33 * k, -4 + d * 0.8], [-12 * k, d], [14 * k, d], [34 * k, -8 + d]], 0.6, [80, 54, 38]);
      S.line([[-40 * k, -14], [-28 * k, -6], [2, -3], [30 * k, -7], [44 * k, -18]], 2.2, [204, 162, 108]);
      S.line([[-38 * k, -10.6], [-27 * k, -3.6], [2, -0.6], [30 * k, -4.6], [41 * k, -14]], 1.3, HL_RED);
    },
  };
}

function hlMarker(v) {
  return {
    box: [-16, -40, 22, 12],
    under: (S) => { S.soft(1, 4, 13, 6, [36, 66, 74], 0.55); S.line([[-13, 6], [-6, 8], [2, 6.6]], 0.9, HL_FOAM, 0.8); },
    body: (S) => {
      S.ellipse(0, 0, 8, 6, ppLit(HL_RED, -3, -3, 9, 0.4)); S.line([[-7.6, 0], [0, 2], [7.6, 0]], 2.2, HL_CREAM);
      bkPole(S, 0, -4, 0, -30, 0.9, HL_DARK);
      S.poly([[1, -30], [15, -26.6], [1, -22]], v ? HL_GOLD : HL_RED);
      S.ellipse(0, -31.4, 1.7, 1.7, HL_GOLD);
    },
  };
}

function hlMatRoof(S, P, colour) {
  const n = 8, row = (v, lift) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return P(-0.48 + 0.96 * t, v, lift); });
  const back = row(-0.42, 49), mid = row(0, 57), front = row(0.46, 40);
  S.poly([...back, ...mid.slice().reverse()], ppShade(HL_BAMBOO, 0.84));
  S.poly([...mid, ...front.slice().reverse()], ppLit(HL_BAMBOO, -14, -48, 34, 0.3));
  for (let i = 0; i <= n; i++) S.line([back[i], mid[i], front[i]], 0.8, ppShade(HL_BAMBOO, 0.66));
  for (const t of [0.34, 0.68]) S.line(mid.map((m, i) => [m[0] + (front[i][0] - m[0]) * t, m[1] + (front[i][1] - m[1]) * t - 2 * raTurn(Math.floor(t * 30))[1]]), 0.7, ppShade(HL_BAMBOO, 0.72));
  S.line(front, 3.4, colour); S.line(front.map(([x, y]) => [x, y - 0.4]), 0.8, HL_CREAM);
  S.line(mid, 2, HL_DARK);
}

function hlFerry() {
  const junk = hlJunk(0.86, true);
  return {
    box: [-46, -60, 48, 26],
    under: (S) => junk.under(S),
    body: (S) => {
      junk.body(S);
      const P = thStallAt;
      S.poly([P(-0.4, 0.3, 5), P(0.36, 0.3, 5), P(0.36, 0.56, 5), P(-0.4, 0.56, 5)], ppShade(HL_WOOD, 1.14));
      for (let u = -0.26; u < 0.36; u += 0.15) S.line([P(u, 0.3, 5), P(u, 0.56, 5)], 0.6, HL_DARK);
      for (const u of [-0.4, 0.38]) { const [x, y] = P(u, 0.56, -3); bkPole(S, x, y, x, y - 20, 2, HL_CREAM); for (const z of [8, 15]) S.line([[x - 2, y - z], [x + 2, y - z]], 2.2, HL_RED); }
      const [rx, ry] = P(0.2, 0.58, 10);
      S.ellipse(rx, ry, 5.6, 5.6, [214, 80, 56]); S.ellipse(rx, ry, 2.4, 2.4, HL_DARK);
      for (let i = 8; i < 64; i += 16) { const [c, s] = raTurn(i); S.ellipse(rx + c * 4, ry + s * 4, 1.4, 1.4, HL_CREAM); }
      thLantern(S, -14, -20);
    },
  };
}

function hlHome(house) {
  const wall = [150, 186, 180], roof = [172, 88, 64];
  return {
    box: [-38, -64, 38, 28],
    under: (S) => hlShadow(S, 3, 4, 28, 13),
    body: (S) => {
      hlBox(S, -0.38, -0.38, 0.38, 0.38, 0, 4, HL_STONE);
      hlBox(S, -0.33, -0.33, 0.33, 0.33, 4, 29, wall);
      S.poly([hlAt(-0.22, 0.34, 4), hlAt(0.03, 0.34, 4), hlAt(0.03, 0.34, 23), hlAt(-0.22, 0.34, 23)], [52, 92, 116]);
      S.line([hlAt(-0.095, 0.345, 4), hlAt(-0.095, 0.345, 23)], 0.7, [34, 60, 82]);
      S.poly([hlAt(0.335, 0.2, 13), hlAt(0.335, -0.14, 13), hlAt(0.335, -0.14, 23), hlAt(0.335, 0.2, 23)], [56, 66, 72]);
      S.line([hlAt(0.34, 0.03, 13), hlAt(0.34, 0.03, 23)], 0.8, HL_BAMBOO);
      const eave = [hlAt(-0.52, 0.52, 27), hlAt(0.52, 0.52, 27)], ridge = [hlAt(-0.34, 0, 49), hlAt(0.34, 0, 49)];
      S.poly([hlAt(-0.52, -0.52, 27), hlAt(0.52, -0.52, 27), ridge[1], ridge[0]], ppShade(roof, 0.84));
      S.poly([eave[1], hlAt(0.52, -0.52, 27), ridge[1]], ppShade(roof, 0.66));
      S.poly([...eave, ridge[1], ridge[0]], ppLit(roof, -12, -38, 30, 0.26));
      for (let r = 1; r < 4; r++) { const t = r / 4; S.line([[eave[0][0] + (ridge[0][0] - eave[0][0]) * t, eave[0][1] + (ridge[0][1] - eave[0][1]) * t], [eave[1][0] + (ridge[1][0] - eave[1][0]) * t, eave[1][1] + (ridge[1][1] - eave[1][1]) * t]], 1, ppShade(roof, 0.68)); }
      bkPole(S, ...ridge[0], ...ridge[1], 2, house >= 1 ? HL_GOLD : [120, 52, 40]);
      if (house >= 1) for (const [x, y] of ridge) S.limb(x, y, x + (x < 0 ? -4 : 4), y - 7, 2, 0.6, HL_GOLD);
      S.line(eave, 1.4, ppShade(roof, 0.56));
      for (let k = 0; k <= 4; k++) { S.line([[-27 + k * 3, -16 + k * 1.5], [-31 + k * 3, 2 + k]], 0.45, HL_CREAM); if (k < 4) S.line([[-28, -12 + k * 4], [-18, -7 + k * 4]], 0.45, HL_CREAM); }
      thLantern(S, 10, -6);
      if (house >= 2) {
        S.poly([[-24, 8], [-4, 18], [8, 12], [-12, 2]], ppShade(HL_WOOD, 1.2));
        for (const [x, y] of [[-23, 8], [-3, 18]]) bkPole(S, x, y, x, y - 20, 1, HL_BAMBOO);
        for (let k = 0; k < 4; k++) S.poly([[-25 + k * 5.5, -13 + k * 2.75], [-19.5 + k * 5.5, -10.25 + k * 2.75], [-19.5 + k * 5.5, -5 + k * 2.75], [-25 + k * 5.5, -7.75 + k * 2.75]], k & 1 ? HL_CREAM : HL_TEAL);
      }
    },
  };
}

function hlSilkFrame() {
  const at = (t, z) => [-24 + 32 * t, -8 + 16 * t - z];
  return {
    box: [-36, -62, 38, 20],
    under: (S) => hlShadow(S, 3, 3, 28, 12),
    body: (S) => {
      for (const t of [0, 1]) { const [x, y] = at(t, 0); bkPole(S, x, y, x, y - 50, 1.9, HL_WOOD); bkPole(S, x - 6, y + 2, x + 6, y - 2, 1.4, HL_DARK); }
      S.poly([at(0.04, 14), at(0.96, 14), at(0.96, 44), at(0.04, 44)], ppLit([238, 232, 208], -12, -36, 34, 0.16));
      S.poly([at(0.08, 22), at(0.2, 34), at(0.28, 28), at(0.4, 40), at(0.5, 25), at(0.5, 22)], [146, 164, 156]);
      S.poly([at(0.34, 21), at(0.46, 31), at(0.54, 26), at(0.62, 22)], [96, 120, 114]);
      for (const [t, z] of [[0.16, 19], [0.42, 17], [0.66, 20]]) S.line([at(t, z), at(t + 0.2, z)], 0.8, [106, 142, 150]);
      S.poly([at(0.66, 25), at(0.74, 33), at(0.78, 25)], HL_RED); S.line([at(0.62, 24), at(0.84, 24)], 1.6, HL_DARK);
      S.ellipse(...at(0.82, 38), 2.6, 2.6, [226, 120, 70]);
      for (const z of [13, 45]) bkPole(S, ...at(-0.08, z), ...at(1.08, z), 1.5, HL_WOOD);
      for (let t = 0.06; t < 1; t += 0.15) { S.line([at(t, 45), at(t + 0.03, 43)], 0.6, HL_INK); S.line([at(t, 13), at(t + 0.03, 15)], 0.6, HL_INK); }
      for (const x of [12, 27]) bkPole(S, x, 10, x, 2, 1.3, HL_DARK);
      S.poly([[8, 1], [21, -6], [32, 0], [19, 7]], ppLit(HL_WOOD, 16, -3, 14, 0.25));
      S.ellipse(15, 0, 4, 2.2, [40, 46, 52]);
      for (const [x, y, c] of [[22, -2, HL_RED], [26, 1, HL_TEAL], [20, 3, HL_GOLD]]) { S.ellipse(/** @type {number} */ (x), /** @type {number} */ (y), 2.6, 1.5, HL_CREAM); S.ellipse(/** @type {number} */ (x), /** @type {number} */ (y) - 0.2, 1.7, 0.9, /** @type {number[]} */ (c)); }
      S.limb(23, -5, 31, -14, 0.8, 0.5, HL_BAMBOO); S.ellipse(22.6, -4.6, 1.2, 1.6, HL_INK, 1, 6);
    },
  };
}

function hlIslet(S, x, y, side) {
  const q = (dx, dy) => [x + dx * side, y + dy];
  const body = [q(-11, 4), q(-17, -12), q(-24, -32), q(-22, -54), q(-14, -68), q(-3, -79), q(10, -83), q(20, -76), q(30, -68), q(22, -64), q(19, -52), q(23, -36), q(16, -18), q(11, 4), q(0, 8)];
  S.poly(body, ppLit([162, 166, 150], x - 8, y - 50, 60, 0.34));
  S.poly(side > 0 ? [q(9, -82), q(20, -76), q(30, -68), q(22, -64), q(19, -52), q(23, -36), q(16, -18), q(11, 4), q(3, 6), q(6, -26), q(12, -48)] : [q(-3, -79), q(-14, -68), q(-22, -54), q(-24, -32), q(-17, -12), q(-11, 4), q(-3, 6), q(-8, -24), q(-10, -50)], [110, 122, 116]);
  for (const [dx, dy, len, w] of [[-13, -48, 26, 2.4], [-4, -60, 34, 1.4], [8, -34, 24, 2], [-17, -30, 14, 1.2], [2, -72, 18, 1.6]]) S.line([q(dx, dy), q(dx + 2, dy + len * 0.5), q(dx + 1, dy + len)], w, dx & 1 ? [96, 106, 100] : [196, 196, 178], 0.7);
  S.line([q(-13, 1), q(0, 5), q(12, 1)], 3.6, [66, 82, 80]);
  for (const [dx, dy, r] of [[-10, -72, 7], [1, -80, 8], [13, -81, 6], [-20, -52, 5], [-20, -28, 3.6], [15, -16, 3.6]]) hlScrub(S, ...q(dx, dy), r, dx * 7 + dy);
}

function hlIslets() {
  return {
    box: [-70, -108, 72, 40],
    under: (S) => { for (const [x, y] of [[-26, -12], [26, -12]]) { S.soft(x, y + 8, 30, 11, [40, 74, 80], 0.6); S.line([[x - 24, y + 9], [x - 6, y + 13], [x + 14, y + 10]], 1.1, HL_FOAM, 0.8); } },
    body: (S) => { hlIslet(S, -26, -12, 1); hlIslet(S, 26, -12, -1); },
    line: 0.55,
  };
}

function hlLangur() {
  const fur = [46, 42, 44], head = [236, 220, 170];
  return {
    box: [-22, -38, 24, 26],
    under: (S) => hlShadow(S, 1, 1, 11, 5),
    body: (S) => {
      S.line([[-6, -3], [-13, 2], [-12, 12], [-6, 18], [-10, 21]], 2.4, fur);
      S.ellipse(0, -8, 7.4, 9, ppLit(fur, -3, -12, 10, 0.5));
      S.limb(-4, -6, -5, 1, 2.4, 1.8, fur); S.limb(4, -6, 8, 0, 2.4, 1.8, fur); S.limb(3, -12, 7, -5, 2, 1.4, fur);
      S.ellipse(2, -20, 6.4, 6.2, head);
      S.poly([[0, -26], [3, -31], [6, -25]], head);
      S.ellipse(3, -19, 3.8, 4, [120, 100, 90]);
      for (const x of [1.4, 4.8]) S.ellipse(x, -20, 0.9, 1.1, [22, 18, 20]);
      S.line([[1.8, -17], [3.2, -16.4], [4.6, -17]], 0.6, [60, 40, 36]);
    },
  };
}

function hlDecor(d, house = 0) {
  const v = (d.gx * 7 + d.gy * 13) & 1;
  switch (d.kind) {
    case 'tree': {
      const sea = HALONG_SCENERY.trees.some(([x, y]) => x === d.gx && y === d.gy);
      return { key: `hl|tree|${v}|${sea}`, make: () => hlTree(v, sea) };
    }
    case 'house': return { key: `hl|house|${v}`, make: () => hlFloatHouse(v) };
    case 'boat': return { key: 'hl|junk', make: () => hlJunk(0.74) };
    case 'buoy': return { key: `hl|buoy|${v}`, make: () => hlMarker(v) };
    case 'duck': return { key: 'hl|langur', make: () => hlLangur() };
    case 'landmark': return { key: 'hl|islets', make: () => hlIslets() };
    case 'booth': {
      const id = d.variant;
      return { key: `hl|booth|${id}`, make: () => (id === 'ferry' ? hlFerry() : id === 'post' ? thPost() : id === 'board' ? thBoard() : TH_STALLS[id](hlMatRoof)) };
    }
    case 'station':
      if (d.station === 'home') return { key: `hl|home|${house}`, make: () => hlHome(house) };
      if (d.station === 'kitchen') return { key: 'th|kitchen', make: () => thKitchen() };
      return { key: 'hl|silk', make: () => hlSilkFrame() };
    default: return null;
  }
}

function hlPeak(h, gx, gy) {
  const v = (gx * 5 + gy * 3) % 4, far = gx + gy < 14 ? 2 : 0; // few shapes and two hazes: each is one more picture to draw in the timed bake
  return { key: `hl|karst|${h}|${v}|${far}`, make: () => hlKarst(h, v, far) };
}

// styles/halong.js
const PAL_halong = { celadon: [176, 198, 186], ink: [38, 46, 48], ochre: [196, 160, 90], vermilion: [196, 54, 40], mist: [226, 232, 226], sea: [178, 192, 186] };
const paletteFor_halong = (a) => (a && a.cbSafe ? { ...PAL_halong, vermilion: [214, 112, 20] } : PAL_halong);
function figure_halong(b, x, y, a11y, id, pose) {
  const s = ppFigure(id, ppFacing(pose ? pose.dir : 1), a11y, 1);
  raBlit(b, s, x, y);
  return { rigId: 'villager-v2', x: x + s.ox, y: y + s.oy, w: s.w, h: s.h };
}

function look_halong(a11y, p) {
  const P = paletteFor_halong(a11y), ground = hlGround(a11y, p);
  return {
    ...ground,
    peak: (kind, h, gx, gy) => (kind === 'rock' ? hlPeak(h, gx, gy) : null),
    sky(buf) {
      vGradient(buf, 0, 300, P.celadon, P.mist);
      fillRect(buf, 0, 300, buf.width, buf.height - 300, P.mist);
      for (const r of [{ base: 250, amp: 90, cell: 140, c: [160, 180, 174], blur: 3 }, { base: 290, amp: 70, cell: 90, c: [140, 160, 156], blur: 2 }]) { fillBelow(buf, ridge(r.blur * 11, buf.width, r.base, r.amp, r.cell), r.c, 330); boxBlur(buf, r.blur, 340); tint(buf, P.mist, 70, 0, 340); }
      softBlob(buf, buf.width - 200, 120, 120, 90, -380, [255, 250, 236]);
    },
    post(buf, ctx) {
      ground.detail(buf, ctx);
      for (let y = 0; y < buf.height; y++) for (let x = (y & 1); x < buf.width; x += 2) { const i = (y * buf.width + x) * 4; buf.data[i] -= 3; buf.data[i + 1] -= 3; buf.data[i + 2] -= 3; } // silk weave
      const sx = buf.width - 56, sy = buf.height - 56; // the seal in the corner of the map
      fillRect(buf, sx, sy, 30, 30, P.vermilion);
      fillRect(buf, sx + 6, sy + 6, 6, 18, P.mist); fillRect(buf, sx + 16, sy + 6, 6, 6, P.mist);
    },
  };
}

function panel_halong(b, x, y, w, h, a) {
  const P = paletteFor_halong(a), t = a.highContrast ? 2 : 1;
  fillRect(b, x, y, w, h, [236, 240, 232]);
  fillRect(b, x, y, w, t, P.ink); fillRect(b, x, y + h - t, w, t, P.ink); fillRect(b, x, y, t, h, P.ink); fillRect(b, x + w - t, y, t, h, P.ink);
  fillRect(b, x + w - 18, y + 6, 10, 10, P.vermilion);
  return { x, y, w, h };
}

const halong = createIsoStyle({
  id: 'halong',
  rigId: 'villager-v2',
  figure: figure_halong,
  sprite: hlDecor,
  palette: PAL_halong,
  paletteFor: paletteFor_halong,
  tokenPairs: [['ink', 'sea'], ['ink', 'mist']],
  look: look_halong,
  panel: panel_halong,
  crate: () => ({ cols: { top: [74, 86, 88], left: [50, 60, 62], right: [34, 42, 44] }, line: [18, 22, 24] }),
});

// styles/hl-props.js
const HJ_WOOD = [150, 112, 78], HJ_DARK = [86, 66, 52], HJ_BAMBOO = [196, 162, 100], HJ_INK = [38, 46, 48], HJ_RED = [188, 70, 50], HJ_CREAM = [240, 232, 208], HJ_TEAL = [84, 140, 142], HJ_SILVER = [208, 220, 222], HJ_GOLD = [228, 182, 74];
const hjShadow = (S, rx, ry) => S.soft(2, 2, rx, ry, [26, 42, 46], 0.42);

function hlSkiff() {
  return {
    box: [-46, -30, 46, 18],
    under: (S) => bkWake(S, 0, 0, 0.82),
    body: (S) => {
      bkHullBack(S, 0, 0, 0.8);
      bkPole(S, -18, -5, 30, -20, 1.2, HJ_BAMBOO);
      S.ellipse(31, -20, 7, 2.6, ppLit([206, 152, 88], 30, -21, 6, 0.3), 1, -5);
      bkHullFront(S, 0, 0, 0.8, false);
    },
  };
}

function hjBuoy(passed) {
  return {
    box: [-20, -50, 24, 12],
    under: (S) => { S.soft(1, 3, 15, 7, [36, 66, 74], 0.55); S.line([[-14, 6], [-6, 8], [3, 6.6]], 0.9, [226, 240, 236], 0.8); },
    body: (S) => {
      S.ellipse(0, 0, 8.4, 6, ppLit(passed ? HJ_TEAL : HJ_RED, -3, -3, 9, 0.4)); S.line([[-8, 0], [0, 2], [8, 0]], 2, HJ_CREAM);
      bkPole(S, 0, -4, 0, -40, 1.1, HJ_DARK);
      if (passed) { for (const [x, y] of [[-6, -34], [0, -39], [6, -34], [0, -29]]) S.ellipse(x, y, 4, 4, HJ_CREAM); S.ellipse(0, -34, 3.4, 3.4, HJ_TEAL); } // a ring of white once passed
      else S.poly([[1, -40], [19, -34], [1, -28]], HJ_RED);
    },
  };
}

function hjFish(S, x, y, a) {
  const [c, n] = raTurn(a);
  S.poly([[x - c * 4, y - n * 4], [x - c * 8 + n * 2.6, y - n * 8 - c * 2.6], [x - c * 8 - n * 2.6, y - n * 8 + c * 2.6]], [130, 156, 168]);
  S.ellipse(x, y, 5.6, 2.6, ppLit(HJ_SILVER, x, y - 1, 5, 0.34), 1, a);
  S.ellipse(x + c * 3.4, y + n * 3.4 - 0.4, 0.8, 0.8, HJ_INK);
}

function hjBasket(taken) {
  return {
    box: [-24, -30, 24, 14],
    under: (S) => hjShadow(S, 20, 9),
    body: (S) => {
      S.ellipse(0, -9, 15, 7, [112, 86, 52]);
      if (!taken) for (const [x, y, a] of [[-6, -11, 4], [5, -12, 30], [1, -8, 62], [-3, -15, 58], [8, -10, 8]]) hjFish(S, x, y, a);
      S.poly([[-15, -9], [-8, -4.6], [0, -2.6], [8, -4.6], [15, -9], [11, 4], [0, 7], [-11, 4]], ppLit(HJ_BAMBOO, -5, -3, 14, 0.36));
      for (let i = -10; i <= 10; i += 5) S.line([[i, -4], [i * 0.8, 5]], 0.7, ppShade(HJ_BAMBOO, 0.62));
      for (const y of [-1, 2.6]) S.line([[-12.6, y - 2], [0, y + 2], [12.6, y - 2]], 0.7, ppShade(HJ_BAMBOO, 0.66));
      S.line([[-15, -9], [-8, -4.6], [0, -2.6], [8, -4.6], [15, -9]], 2, ppShade(HJ_BAMBOO, 1.14));
    },
  };
}

function hjRack(hung) {
  return {
    box: [-28, -52, 28, 14],
    under: (S) => hjShadow(S, 22, 7),
    body: (S) => {
      for (const x of [-18, 18]) { const y = x * 0.3; bkPole(S, x - 6, y + 4, x, y - 40, 1.5, HJ_WOOD); bkPole(S, x + 6, y - 2, x, y - 40, 1.5, HJ_DARK); }
      bkPole(S, -21, -46, 21, -34, 1.6, HJ_BAMBOO);
      if (!hung) { S.line([[-6, -40], [-6, -35]], 0.6, HJ_INK); S.line([[6, -37], [6, -32]], 0.6, HJ_INK); return; }
      for (const x of [-12, -4, 4, 12]) {
        const y = -40 + (x + 0) * 0.29;
        S.line([[x, y], [x, y + 5]], 0.6, HJ_INK);
        hjFish(S, x, y + 12, 48);
      }
    },
  };
}

function hjBolts(taken) {
  return {
    box: [-28, -36, 28, 14],
    under: (S) => hjShadow(S, 22, 9),
    body: (S) => {
      for (const [x, y] of [[-16, -2], [0, 7], [16, -2]]) bkPole(S, x, y, x, y - 8, 1.6, HJ_DARK);
      S.poly([[-20, -10], [0, -20], [20, -10], [0, 0]], ppLit(HJ_WOOD, -6, -12, 22, 0.22));
      S.poly([[-20, -10], [0, 0], [0, 3.4], [-20, -6.6]], ppShade(HJ_WOOD, 0.8)); S.poly([[0, 0], [20, -10], [20, -6.6], [0, 3.4]], ppShade(HJ_WOOD, 0.62));
      if (taken) { S.line([[-8, -9], [-1, -11], [5, -8], [11, -10]], 1.2, HJ_RED); return; }
      for (const [x, y, c] of [[-7, -11, HJ_RED], [4, -15, HJ_GOLD], [7, -8, HJ_TEAL]]) {
        const bx = /** @type {number} */ (x), by = /** @type {number} */ (y), col = /** @type {number[]} */ (c);
        S.limb(bx - 6, by - 3, bx + 6, by + 3, 3.8, 3.8, ppLit(col, bx - 2, by - 3, 7, 0.34));
        S.ellipse(bx + 6, by + 3, 3, 3.6, ppShade(col, 1.3), 1, 56); S.ellipse(bx + 6, by + 3, 1, 1.2, HJ_CREAM);
      }
    },
  };
}

function hjFrame(hung) {
  return {
    box: [-30, -54, 30, 12],
    under: (S) => hjShadow(S, 24, 7),
    body: (S) => {
      for (const x of [-21, 21]) bkPole(S, x, x * 0.25, x, x * 0.25 - 44, 1.6, HJ_BAMBOO);
      bkPole(S, -24, -47, 24, -35, 1.3, HJ_WOOD);
      if (!hung) { for (const x of [-10, 2, 13]) S.line([[x, x * 0.25 - 42], [x + 1, x * 0.25 - 36]], 0.7, HJ_INK); return; }
      S.poly([[-18, -45], [18, -36], [18, -7], [12, -6], [4, -11], [-5, -9], [-11, -14], [-18, -13]], ppLit([240, 236, 216], -8, -34, 26, 0.18));
      S.poly([[-14, -20], [-6, -34], [-2, -28], [3, -32], [9, -17]], [132, 164, 156]);
      S.ellipse(10, -28, 3, 3, HJ_RED);
      for (const [y, c] of [[-41, HJ_RED], [-14, HJ_TEAL]]) S.line([[-18, /** @type {number} */ (y)], [18, /** @type {number} */ (y) + 9]], 1.8, /** @type {number[]} */ (c));
      for (const x of [-14, 0, 14]) S.ellipse(x, x * 0.25 - 40.6, 1.3, 2.2, HJ_DARK);
    },
  };
}

function hjNet(mended) {
  return {
    box: [-30, -46, 30, 14],
    under: (S) => hjShadow(S, 24, 7),
    body: (S) => {
      for (const x of [-21, 21]) bkPole(S, x, x * 0.35, x, x * 0.35 - 34, 1.6, HJ_WOOD);
      const top = (t) => [-21 + 42 * t, -40 + 15 * t + 5 * Math.sqrt(Math.max(0, t * (1 - t))) ];
      const low = (t) => [-21 + 42 * t, -14 + 15 * t + 9 * Math.sqrt(Math.max(0, t * (1 - t)))];
      for (let i = 0; i <= 8; i++) { const t = i / 8; if (!mended && i >= 3 && i <= 5) { S.line([top(t), [top(t)[0] - 2, top(t)[1] + 6]], 0.7, HJ_CREAM); continue; } S.line([top(t), low(t)], 0.7, HJ_CREAM); }
      for (let k = 1; k < 4; k++) {
        const pts = [];
        for (let i = 0; i <= 8; i++) { const t = i / 8, a = top(t), b = low(t); if (!mended && i === 4) { S.line(pts.splice(0), 0.7, HJ_CREAM); continue; } pts.push([a[0] + (b[0] - a[0]) * (k / 4), a[1] + (b[1] - a[1]) * (k / 4)]); }
        S.line(pts, 0.7, HJ_CREAM);
      }
      S.line(Array.from({ length: 9 }, (_, i) => top(i / 8)), 1.6, HJ_DARK);
      if (mended) for (let i = 0; i <= 6; i++) { const [x, y] = low(i / 6); S.ellipse(x, y + 1, 2.4, 2, i & 1 ? HJ_CREAM : HJ_RED); }
      else { S.poly([[-4, -28], [2, -20], [-1, -10], [-7, -18]], [120, 150, 150], 0.6); S.line([[-4, -28], [2, -20], [-1, -10]], 0.8, HJ_CREAM); S.ellipse(10, 6, 2.4, 2, HJ_RED); }
    },
  };
}

function hlJobProp(prop, state) {
  const done = state === 'done';
  if (prop === 'skiff') return state === 'current' ? ['hj|skiff', () => hlSkiff()] : null;
  if (prop === 'buoy') return [`hj|buoy|${done}`, () => hjBuoy(done)];
  if (prop === 'basket') return [`hj|basket|${done}`, () => hjBasket(done)];
  if (prop === 'rack') return [`hj|rack|${done}`, () => hjRack(done)];
  if (prop === 'bolts') return [`hj|bolts|${done}`, () => hjBolts(done)];
  if (prop === 'frame') return [`hj|frame|${done}`, () => hjFrame(done)];
  return prop === 'net' ? [`hj|net|${done}`, () => hjNet(done)] : null;
}

function hlRaftCrop(look, stage, ripe, sway, o) {
  const green = o.cb ? [52, 118, 150] : [62, 128, 98];
  return {
    box: [-32, -40, 32, 18],
    under: (S) => {
      if (!ripe) return;
      const d = [[0, -13.5], [27, 0], [0, 13.5], [-27, 0], [0, -13.5]];
      S.poly(d, [255, 240, 170], 0.3); S.line(d, 3, HJ_INK); S.line(d, 1.3, [255, 252, 236]);
      if (o.hc) { const e = d.map(([x, y]) => [x * 0.8, y * 0.8]); S.line(e, 3, HJ_INK); S.line(e, 1.3, [255, 252, 236]); }
    },
    body: (S) => {
      const n = stage === 0 ? 3 : 5;
      bkPole(S, -19, -10, -19, 0, 1.2, HJ_WOOD); bkPole(S, 19, -10, 19, 0, 1.2, HJ_WOOD);
      bkPole(S, -21, -11 - (look === 'oyster' ? 7 : 0), 21, -11 - (look === 'oyster' ? 7 : 0), look === 'oyster' ? 1.5 : 0.8, HJ_BAMBOO);
      if (look === 'oyster') { bkPole(S, -19, -10, -19, -18, 1.2, HJ_WOOD); bkPole(S, 19, -10, 19, -18, 1.2, HJ_WOOD); }
      for (let i = 0; i < n; i++) {
        const x = -14 + (i * 28) / (n - 1);
        if (look === 'seaweed') {
          if (stage === 0) { S.ellipse(x, -9, 1.6, 2.2, green); continue; }
          const len = stage === 1 ? 8 : stage === 2 ? 13 : 17;
          for (const d of [-2, 1.6]) S.line([[x + d * 0.4, -11], [x + d + sway, -11 + len * 0.4], [x - d * 0.6, -11 + len * 0.72], [x + d * 0.8 + sway, -11 + len - (i & 1) * 2]], 2.2, d < 0 ? green : ppShade(green, 1.34));
        } else {
          const rows = stage === 0 ? 1 : stage === 1 ? 2 : stage === 2 ? 3 : 4;
          S.line([[x, -18], [x, -15 + rows * 4.4]], 0.6, HJ_INK);
          for (let r = 0; r < rows; r++) { const y = -13 + r * 4.4, k = stage === 0 ? 0.6 : 1; S.ellipse(x + (r & 1 ? 1 : -1), y, 4 * k, 2.8 * k, ppLit([184, 178, 164], x - 1, y - 1, 4, 0.4), 1, r & 1 ? 4 : -4); if (ripe) S.ellipse(x - 1, y - 0.8, 1.1, 0.8, [252, 248, 232]); }
        }
      }
    },
    over: (S) => { if (ripe) for (const [a, b] of [[[-6, -33], [6, -33]], [[0, -39], [0, -27]], [[-3.4, -36.4], [3.4, -29.6]], [[-3.4, -29.6], [3.4, -36.4]]]) { S.line([a, b], 3, HJ_INK); S.line([a, b], 1.2, [255, 252, 236]); } },
    line: 0.6,
  };
}

function hlRaftBed(soil) {
  const pts = [[0, -13], [26, 0], [0, 13], [-26, 0]];
  return {
    box: [-32, -18, 32, 18],
    under: (S) => {
      S.poly(pts.map(([x, y]) => [x * 0.92, y * 0.92 + 1]), [58, 104, 110]);
      S.line([[-12, -1], [-3, -3]], 0.8, [150, 196, 194]); S.line([[3, 5], [13, 3]], 0.8, [150, 196, 194]);
    },
    body: (S) => {
      for (let i = 0; i < 4; i++) bkPole(S, ...pts[i], ...pts[(i + 1) % 4], 1.7, HJ_BAMBOO);
      for (const [x, y] of pts) { S.ellipse(x, y + 1.4, 3.8, 3, ppLit([60, 108, 140], x - 1, y, 5, 0.4)); S.line([[x - 2.4, y - 1], [x + 2.4, y - 1]], 1, [222, 204, 160]); }
      if (soil === 'worked') for (const k of [-1, 0, 1]) S.line([[k * 8 - 10, k * 4 + 5], [k * 8 + 10, k * 4 - 5]], 0.7, [214, 196, 152]);
      if (soil === 'fallow') for (const [x, y] of [[-8, 2], [5, -3], [9, 4]]) S.ellipse(x, y, 3, 1.5, [122, 140, 90]);
    },
    line: 0.6,
  };
}
Object.assign(__shared, { halong, hlJobProp, hlRaftBed, hlRaftCrop, hlSkiff });
});
