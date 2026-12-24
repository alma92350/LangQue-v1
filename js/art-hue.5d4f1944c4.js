/*! Làng Quê. Copyright (c) 2026 Ly Thanh Phan. All rights reserved. See index.html and LICENSE. */
LQ.chunk('art-hue', '0.0.0-bc7bf1687c', function (__shared) {
'use strict';
const { BACKDROP_FLAT, GRID, SG_EDGES, TH_STALLS, bkPole, bkWake, createIsoStyle, drawBackdrop, fillRect, flattenSky, hash3, ppFacing, ppFigure, ppLit, ppShade, project, raBlit, raTurn, sgAlong, sgAt, sgDab, sgNoise, sgScale, sgTones, speckle, thBoard, thKitchen, thLantern, thPost, thStallAt, tileRank } = __shared;
// styles/hu-ground.js
const UG_TILE = { floor: [170, 112, 86], ground: [192, 170, 142], platform: [156, 58, 48], wall: [150, 104, 84], water: [66, 116, 118], pier: [132, 92, 62], earth: [138, 104, 76], grass: [108, 140, 94] };
const UG_GOLD = [236, 192, 82], UG_GLAZE = [218, 166, 62], UG_STONE = [176, 164, 144], UG_FOAM = [222, 236, 224], UG_DEEP = [46, 80, 90], UG_INK = [26, 10, 12];

function huGround(a11y, p) {
  const hc = !!(a11y && a11y.highContrast), cb = !!(a11y && a11y.cbSafe), phase = p.phase & 3;
  const tiles = cb ? { ...UG_TILE, grass: [96, 132, 150], platform: [170, 92, 34] } : UG_TILE;
  const grass = sgScale(tiles.grass, [1.03, 0.98, 1.02, 0.92][phase]);
  const soft = sgNoise(8), wide = sgNoise(32), ripple = sgNoise(16);
  let last = null, tones = null;
  return {
    tile: (kind) => (kind === 'grass' ? grass : tiles[kind] ?? tiles.floor),
    side: (kind) => (kind === 'water' ? UG_DEEP : kind === 'grass' || kind === 'earth' ? [128, 96, 76] : [142, 100, 82]),
    shade(face, base, a, b, ctx, x, y) {
      if (base !== last) { last = base; tones = sgTones(base); }
      const t = tones[face];
      if (face !== 'top') {
        const row = Math.floor((b * 3 + a) / 96); // soft brick courses
        return t[((b >> 4) + (a >> 6)) % 3 === 0 ? 1 : row % 4 === 0 ? 2 : 0];
      }
      const patch = sgAt(soft, x >> 1, y);
      let i = patch < 86 ? 1 : patch > 176 ? 2 : 0;
      if (base === tiles.floor || base === tiles.ground || base === tiles.platform) {
        const big = base === tiles.ground ? 30 : base === tiles.platform ? 44 : 20, u = x + 2 * y + 4096, v = 2 * y - x + 4096;
        const row = Math.floor(v / big), shift = base === tiles.floor ? (row & 1) * (big >> 1) : 0, col = Math.floor((u + shift) / big), du = (u + shift) - col * big, dv = v - row * big;
        if (du < 2 || dv < 2) return t[base === tiles.platform ? 1 : 3];
        if (du < 4 || dv < 4) return t[2];
        const h = hash3(75, col, row) & 7;
        return t[h === 0 ? 1 : h === 1 ? 2 : patch > 190 ? 2 : 0];
      }
      if (base === tiles.wall) return t[0];
      if (base === tiles.water) {
        const w = y + (sgAt(ripple, x, y) >> 3), far = sgAt(wide, x >> 1, y << 1);
        if (w % 8 === 0 && far > 138) return t[4];
        return t[far < 100 ? 1 : 0];
      }
      if (base === tiles.pier) return t[((x + 2 * y + 4096) % 10) < 2 ? 3 : i];
      const speck = hash3(41, x >> 1, (y + (x & 2)) >> 2) & 31;
      if (speck === 0) i = 3; else if (speck === 1) i = 4;
      return t[i];
    },
    outline: hc ? { color: UG_INK, sides: UG_INK } : undefined,
    detail(buf, ctx) { ugDetails(buf, ctx, tiles, grass, hc); },
  };
}

function ugDetails(buf, ctx, tiles, grass, hc) {
  const { world } = ctx;
  const at = (x, y) => (x < 0 || y < 0 || x >= GRID || y >= GRID ? null : { kind: world.kind[y * GRID + x], h: world.h[y * GRID + x] });
  const glaze = tiles === UG_TILE ? UG_GLAZE : [224, 160, 50], blade = sgScale(grass, 0.7), tip = sgScale(grass, 1.3);
  for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) {
    const i = gy * GRID + gx, kind = world.kind[i], h = world.h[i], rank = tileRank(gx, gy), [cx, cy] = project(gx, gy, h);
    const dab = (x, y, rx, ry, c, a) => sgDab(buf, ctx, rank, x, y, rx, ry, c, a);
    for (const e of SG_EDGES) {
      const nb = at(gx + e.n[0], gy + e.n[1]), drop = nb ? h - nb.h : e.front ? h + 1 : 0, level = nb && nb.kind === kind && nb.h === h;
      if (kind === 'wall' && !level) { // the coping of yellow glazed tiles with round ends, and a brick band below
        sgAlong(cx, cy, e, 3.2, 131, (x, y) => dab(x, y, 3.2, 2.2, sgScale(glaze, 0.7)));
        sgAlong(cx, cy, e, 1.4, 131, (x, y, k) => { dab(x, y, 2.6, 2, glaze); if (k % 3 === 0) { dab(x, y + 1.4, 1.6, 1.6, sgScale(glaze, 1.2)); dab(x, y - 1.6, 1, 2.4, sgScale(glaze, 0.76)); } });
        if (e.front && drop > 0) sgAlong(cx, cy, e, 0, 133, (x, y, k) => { dab(x, y + 4, 2.6, 1.4, sgScale(tiles.wall, 0.62)); if (k % 2 === 0) dab(x, y + 5.6, 1, 1, UG_STONE); });
      }
      if (kind === 'platform' && !level) { sgAlong(cx, cy, e, 2.6, 135, (x, y) => dab(x, y, 1.7, 1.1, UG_GOLD)); if (e.front && drop > 0) sgAlong(cx, cy, e, 0, 137, (x, y, k) => { dab(x, y + 2, 2.2, 1.4, UG_GOLD); if (k % 4 === 2) dab(x, y + 8, 2, 4, [112, 36, 32]); }); }
      if (kind === 'water' && nb && nb.kind !== 'water') sgAlong(cx, cy, e, 3.8, 139, (x, y, k, n) => { dab(x, y, 4.4, 2.6, [40, 76, 82], 0.5); if (n > 0.3) dab(x, y + 1.6, 3.4, 1, UG_FOAM, 0.5); });
      if (kind !== 'water' && kind !== 'wall' && nb && nb.kind === 'water') { // the stone kerb of the pond and the river
        sgAlong(cx, cy, e, 2.2, 141, (x, y, k) => { dab(x, y, 3.6, 2.6, sgScale(UG_STONE, k % 4 < 2 ? 1 : 0.9)); if (k % 4 === 0) dab(x, y, 0.8, 2.4, sgScale(UG_STONE, 0.66)); });
        sgAlong(cx, cy, e, 1, 141, (x, y) => dab(x, y - 0.6, 2.6, 1, sgScale(UG_STONE, 1.16), 0.9));
      }
      if ((kind === 'floor' || kind === 'ground') && nb && nb.kind === 'grass' && drop === 0) sgAlong(cx, cy, e, 1.2, 143, (x, y, k, n) => dab(x, y, 3.4 + n * 2, 2 + n, grass, 0.94));
      if (kind === 'ground' && nb && nb.kind === 'floor') sgAlong(cx, cy, e, 2, 145, (x, y) => dab(x, y, 2.4, 1.6, sgScale(UG_STONE, 0.82)));
    }
    const spot = (k) => { const u = (hash3(k, gx, gy) & 255) / 255 - 0.5, v = (hash3(k + 50, gx, gy) & 255) / 255 - 0.5; return [cx + (u - v) * 26, cy + (u + v) * 13]; };
    if (kind === 'grass') {
      for (let k = 0; k < 2; k++) { const [x, y] = spot(k + 3); for (const d of [-2, 0, 2]) { dab(x + d, y - 1, 0.6, 2.4, blade); dab(x + d * 1.4, y - 3, 0.5, 0.8, tip); } }
      if (hash3(211, gx, gy) % 3 === 0) for (let k = 0; k < 4; k++) { const [x, y] = spot(k + 11); dab(x, y, 1.6, 1.3, k & 1 ? [236, 120, 110] : [250, 226, 150]); }
    }
    if (kind === 'earth') for (let k = 0; k < 3; k++) { const v = -6 + k * 6, dx = v * 0.9; for (let t = -5; t <= 5; t++) dab(cx + t * 3 - dx * 1.6, cy + t * 1.5 + dx * 0.4, 2, 1, sgScale(tiles.earth, 0.76), 0.8); }
    if (kind === 'water' && !hc && hash3(227, gx, gy) % 4 === 0) { const [x, y] = spot(31); dab(x, y, 9, 0.8, UG_FOAM, 0.45); dab(x + 4, y + 3, 5, 0.7, UG_GOLD, 0.4); }
    if ((kind === 'floor' || kind === 'ground') && !hc && hash3(229, gx, gy) % 9 === 0) { const [x, y] = spot(33); dab(x, y, 2.6, 1.2, [120, 140, 82], 0.65); }
  }
}

// styles/hu-things.js
const HU_RED = [164, 50, 40], HU_GOLD = [234, 188, 76], HU_PALE = [254, 228, 140], HU_YELLOW = [222, 168, 60], HU_TILE = [128, 70, 62], HU_GREEN = [64, 122, 90];
const HU_WOOD = [130, 74, 50], HU_DARK = [68, 34, 30], HU_STONE = [180, 168, 148], HU_CREAM = [244, 234, 208], HU_INK = [50, 24, 24], HU_BRICK = [150, 110, 94];
const huRnd = (a, b) => (hash3(a, b, 6133) & 1023) / 1024;
const huAt = (u, v, z = 0) => [(u - v) * 32, (u + v) * 16 - z];
const huShadow = (S, x, y, rx, ry, a = 0.42) => S.soft(x + rx * 0.2, y + ry * 0.2, rx, ry, [50, 24, 24], a);
const huFace = (S, pts, c, k = 44) => S.poly(pts, ppLit(c, pts[0][0] + 12, pts[0][1] - 8, k, 0.2));
function huBox(S, u0, v0, u1, v1, z0, z1, c) {
  huFace(S, [huAt(u0, v1, z0), huAt(u1, v1, z0), huAt(u1, v1, z1), huAt(u0, v1, z1)], c);
  huFace(S, [huAt(u1, v1, z0), huAt(u1, v0, z0), huAt(u1, v0, z1), huAt(u1, v1, z1)], ppShade(c, 0.68));
  S.poly([huAt(u0, v0, z1), huAt(u1, v0, z1), huAt(u1, v1, z1), huAt(u0, v1, z1)], ppShade(c, 1.14));
}
function huTip(S, x, y, d, c = HU_GOLD) { S.limb(x, y, x + d * 5, y - 3, 1.8, 1.2, c); S.limb(x + d * 5, y - 3, x + d * 5.4, y - 9, 1.2, 0.4, HU_PALE); }

function huRoof(S, P, u0, v0, u1, v1, z0, z1, colour, inset = 0.3) {
  const vm = (v0 + v1) / 2, r0 = P(u0 + inset, vm, z1), r1 = P(u1 - inset, vm, z1);
  S.poly([P(u0, v0, z0), P(u1, v0, z0), r1, r0], ppShade(colour, 0.86));
  S.poly([P(u0, v0, z0), r0, P(u0, v1, z0)], ppShade(colour, 0.94));
  S.poly([P(u1, v1, z0), P(u1, v0, z0), r1], ppShade(colour, 0.66));
  const eave = [P(u0, v1, z0), P((u0 + u1) / 2, v1, z0 - 2), P(u1, v1, z0)];
  S.poly([eave[0], r0, r1, eave[2], eave[1]], ppLit(colour, r0[0], r0[1] + 14, 36, 0.24));
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (let i = 1; i < 12; i++) { const t = i / 12; S.line([lerp(eave[0], eave[2], t), lerp(r0, r1, t)], 0.9, ppShade(colour, i & 1 ? 0.66 : 1.18)); }
  S.line(eave, 1.8, ppShade(colour, 0.54));
  for (let i = 0; i <= 10; i++) { const [x, y] = lerp(eave[0], eave[2], i / 10); S.ellipse(x, y + 0.6 + (i > 0 && i < 10 ? 1 : 0), 1.1, 1.1, ppShade(colour, 1.3)); }
  bkPole(S, ...r0, ...r1, 2, ppShade(colour, 0.6));
  S.line([r0, eave[0]], 1.4, ppShade(colour, 0.6)); S.line([r1, eave[2]], 1.4, ppShade(colour, 0.6));
  huTip(S, ...eave[0], -1); huTip(S, ...eave[2], 1); huTip(S, ...r0, -1); huTip(S, ...r1, 1);
}

function huHouse(v, tier) {
  const wall = v ? [236, 214, 160] : [240, 226, 188];
  return {
    box: [-52, -70, 52, 28],
    under: (S) => huShadow(S, 3, 4, 36, 16),
    body: (S) => {
      huBox(S, -0.55, -0.52, 0.55, 0.55, 0, 6, HU_STONE);
      huBox(S, -0.43, -0.4, 0.43, 0.4, 6, 29, wall);
      for (const [a, b] of [[-0.14, 0.14]]) {
        S.poly([huAt(a, 0.41, 6), huAt(b, 0.41, 6), huAt(b, 0.41, 26), huAt(a, 0.41, 26)], HU_WOOD);
        for (let u = a + 0.07; u < b; u += 0.07) S.line([huAt(u, 0.415, 8), huAt(u, 0.415, 25)], 0.6, HU_DARK);
        for (const z of [13, 20]) S.line([huAt(a, 0.415, z), huAt(b, 0.415, z)], 0.6, HU_GOLD);
      }
      for (const [x, y, k] of [[-11, -15, 0.5], [11, -13, -0.5]]) { // the two windows the night light falls on
        const q = (dx, dy) => [x + dx, y + dy + dx * k];
        S.poly([q(-4.2, -5), q(4.2, -5), q(4.2, 5), q(-4.2, 5)], HU_DARK);
        S.poly([q(-3, -3.8), q(3, -3.8), q(3, 3.8), q(-3, 3.8)], [84, 54, 46]);
        for (const d of [-1.2, 1.2]) S.line([q(d, -3.8), q(d, 3.8)], 0.6, HU_GOLD);
        S.line([q(-3, 0), q(3, 0)], 0.6, HU_GOLD);
      }
      for (const [u, w] of [[-0.47, 0.5], [-0.18, 0.5], [0.18, 0.5], [0.48, 0.5], [0.48, 0.12], [0.48, -0.3]]) { bkPole(S, ...huAt(u, w, 5), ...huAt(u, w, 29), 1.8, HU_RED); const [x, y] = huAt(u, w, 6); S.ellipse(x, y, 3, 1.6, HU_STONE); }
      huRoof(S, huAt, -0.66, -0.62, 0.66, 0.66, 30, tier >= 2 ? 48 : 53, tier >= 1 ? HU_YELLOW : v ? [116, 84, 82] : HU_TILE, 0.26);
      if (tier >= 2) { huBox(S, -0.24, -0.2, 0.24, 0.16, 45, 54, HU_RED); huRoof(S, huAt, -0.36, -0.32, 0.36, 0.3, 54, 66, HU_YELLOW, 0.14); }
      for (const u of [-0.12, 0.16]) { const [x, y] = huAt(u, 0.62, 2); S.ellipse(x, y, 4, 1.8, ppShade(HU_STONE, 1.1)); }
    },
  };
}

function huHome(house) {
  return {
    box: [-40, -66, 40, 28],
    under: (S) => huShadow(S, 3, 4, 28, 13),
    body: (S) => {
      huBox(S, -0.38, -0.38, 0.38, 0.38, 0, 4, HU_STONE);
      huBox(S, -0.32, -0.32, 0.32, 0.32, 4, 28, [232, 190, 108]);
      S.poly([huAt(-0.2, 0.33, 4), huAt(0.06, 0.33, 4), huAt(0.06, 0.33, 23), huAt(-0.2, 0.33, 23)], HU_RED);
      S.line([huAt(-0.07, 0.335, 4), huAt(-0.07, 0.335, 23)], 0.7, HU_DARK);
      for (const u of [-0.1, -0.04]) { const [x, y] = huAt(u, 0.335, 13); S.ellipse(x, y, 0.9, 0.9, HU_GOLD); }
      const [wx, wy] = huAt(0.33, -0.02, 17);
      S.ellipse(wx, wy, 5, 6, HU_DARK); S.ellipse(wx, wy, 3.6, 4.6, [92, 62, 52]); S.line([[wx, wy - 4.6], [wx, wy + 4.6]], 0.7, HU_GOLD); S.line([[wx - 3.6, wy], [wx + 3.6, wy]], 0.7, HU_GOLD);
      huRoof(S, huAt, -0.52, -0.5, 0.52, 0.52, 27, 49, HU_TILE, 0.2);
      if (house >= 1) { bkPole(S, ...huAt(-0.32, 0.01, 50), ...huAt(0.32, 0.01, 50), 1.6, HU_GOLD); S.ellipse(...huAt(0, 0, 55), 3, 3, HU_PALE); }
      thLantern(S, 10, -6);
      if (house >= 2) {
        S.poly([[-24, 8], [-4, 18], [8, 12], [-12, 2]], ppShade(HU_BRICK, 1.2));
        for (const [x, y] of [[-23, 8], [-3, 18]]) bkPole(S, x, y, x, y - 20, 1.2, HU_RED);
        S.poly([[-27, -12], [-3, 0], [0, -6], [-22, -17]], ppLit(HU_YELLOW, -16, -10, 20, 0.3));
        S.line([[-27, -12], [-3, 0]], 1.4, ppShade(HU_YELLOW, 0.6));
      }
    },
  };
}

function huFrangipani() {
  const bark = [146, 124, 112];
  return {
    box: [-34, -62, 34, 12],
    under: (S) => huShadow(S, 2, 1, 20, 9, 0.46),
    body: (S) => {
      S.limb(0, 1, -1, -16, 4, 3, ppLit(bark, -2, -8, 6, 0.4));
      for (const [x, y] of [[-15, -30], [14, -31], [-3, -38]]) S.limb(-1, -15, x, y, 2.8, 1.6, bark);
      for (const [x, y, r] of [[-17, -34, 11], [15, -35, 11], [-4, -44, 13], [8, -48, 9], [-12, -47, 8]]) {
        S.ellipse(x, y, r, r * 0.74, [52, 100, 70]);
        for (let i = 0; i < 9; i++) { const a = Math.floor((i * 64) / 9 + huRnd(x + i, 3) * 6), [c, s] = raTurn(a); S.ellipse(x + c * r * 0.6, y + s * r * 0.45, 4.4, 1.7, i > 4 ? [104, 156, 90] : [70, 124, 80], 1, a); }
      }
      for (const [x, y] of [[-20, -36], [-10, -48], [1, -42], [11, -50], [19, -35], [-3, -52], [13, -40]]) {
        for (let i = 0; i < 5; i++) { const [c, s] = raTurn(i * 13); S.ellipse(x + c * 1.8, y + s * 1.6, 1.6, 1.3, [252, 246, 232], 1, i * 13); }
        S.ellipse(x, y, 1, 1, [248, 196, 60]);
      }
    },
  };
}

function huAreca() {
  return {
    box: [-34, -80, 34, 10],
    under: (S) => huShadow(S, 2, 1, 14, 6),
    body: (S) => {
      S.limb(0, 1, 2, -54, 2.8, 1.9, ppLit([158, 140, 116], -1, -30, 5, 0.4));
      for (let y = -6; y > -50; y -= 6) S.line([[-2.2 - y * 0.0, y], [2.8 - y * 0.02, y - 0.6]], 0.6, [104, 90, 74]);
      S.limb(2, -52, 2.4, -61, 2.6, 2, [112, 150, 76]);
      for (const [dx, dy, k] of [[-28, 4, 0], [-22, -10, 1], [28, 2, 2], [20, -12, 3], [-6, -18, 4], [9, -17, 5]]) {
        const tip = [2 + dx, -58 + dy + 6], mid = [2 + dx * 0.5, -64 + dy * 0.7 - 4];
        S.line([[2, -60], mid, tip], 1.3, [70, 112, 62]);
        for (let i = 1; i < 8; i++) { const t = i / 8, x = (1 - t) * (1 - t) * 2 + 2 * t * (1 - t) * mid[0] + t * t * tip[0], y = (1 - t) * (1 - t) * -60 + 2 * t * (1 - t) * mid[1] + t * t * tip[1]; for (const s of [-1, 1]) S.limb(x, y, x + dx * 0.08 + s * 2.4, y + 6 * (1 - t) + 2 + s, 1.1, 0.3, k & 1 ? [96, 148, 78] : [68, 120, 68]); }
      }
      for (const [x, y] of [[-1, -51], [4, -50], [1, -48]]) S.ellipse(x, y, 2, 2.6, [232, 150, 54]);
    },
  };
}

function huBush(v) {
  return {
    box: [-18, -34, 18, 10],
    under: (S) => huShadow(S, 1, 1, 14, 6),
    body: (S) => {
      S.poly([[-9, -9], [9, -9], [6, 3], [-6, 3]], ppLit([226, 232, 232], -3, -6, 12, 0.3));
      S.line([[-8.4, -6], [8.4, -6]], 1.6, [70, 104, 160]); S.line([[-6.6, 0], [6.6, 0]], 1, [70, 104, 160]); S.ellipse(0, -3, 2, 2, [70, 104, 160]);
      S.ellipse(0, -9, 9.6, 2.6, [120, 90, 70]);
      for (const [x, y, r] of [[-7, -15, 7], [7, -15, 7], [0, -22, 8.4], [0, -13, 7.4]]) { S.ellipse(x, y, r, r * 0.82, ppLit([66, 120, 78], x - 2, y - 2, r, 0.35)); for (let i = 0; i < 6; i++) S.ellipse(x - r * 0.6 + i * r * 0.24, y - (i % 3) * 2.4 + 1, 1.7, 1.1, [112, 160, 96], 1, i * 9); }
      for (const [x, y] of [[-8, -17], [3, -27], [9, -14], [-1, -18], [-4, -24]]) { S.ellipse(x, y, 2, 1.8, v ? [250, 206, 84] : [230, 92, 110]); S.ellipse(x, y, 0.7, 0.7, HU_CREAM); }
    },
  };
}

function huLotus(v) {
  return {
    box: [-26, -26, 26, 14],
    under: (S) => {
      for (const [x, y, r] of [[-10, -1, 11], [10, 3, 9], [2, -7, 7]]) {
        S.ellipse(x + 1, y + 1.6, r, r * 0.48, [30, 62, 66], 0.6);
        S.ellipse(x, y, r, r * 0.48, ppLit([84, 142, 92], x - 3, y - 2, r, 0.35));
        S.line([[x, y], [x + r * 0.86, y - r * 0.2]], 0.7, [150, 190, 120]); S.line([[x, y], [x - r * 0.6, y + r * 0.26]], 0.6, [150, 190, 120]); S.line([[x, y], [x - r * 0.2, y - r * 0.42]], 0.6, [150, 190, 120]);
      }
    },
    body: (S) => {
      const [fx, fy] = v ? [4, -2] : [-4, 0];
      S.line([[fx, fy], [fx + 1, fy - 9]], 1, [80, 128, 70]);
      for (const [a, len] of [[34, 7], [62, 7], [40, 8.6], [56, 8.6], [48, 10]]) { const [c, s] = raTurn(a), x = fx + 1 + c * len * 0.5, y = fy - 9 + s * len * 0.5; S.ellipse(x, y, len * 0.52, 2.4, ppLit([242, 152, 180], x, y - 2, len, 0.3), 1, a); }
      S.ellipse(fx + 1, fy - 10, 2, 1.6, [240, 200, 80]);
      S.line([[fx - 10, fy + 2], [fx - 11, fy - 8]], 0.9, [80, 128, 70]); S.ellipse(fx - 11, fy - 10, 2.2, 3.4, [226, 110, 150]);
    },
    line: 0.55,
  };
}

function huLampPost() {
  return {
    box: [-16, -36, 16, 10],
    under: (S) => huShadow(S, 1, 1, 10, 5),
    body: (S) => {
      huBox(S, -0.1, -0.1, 0.1, 0.1, 0, 4, HU_STONE);
      bkPole(S, 0, 0, 0, -10, 1.8, HU_RED);
      S.ellipse(0, -18, 7, 8, ppLit([214, 70, 50], -2, -20, 9, 0.35));
      for (const x of [-4, 0, 4]) S.line([[x * 0.6, -25.6], [x, -18], [x * 0.6, -10.6]], 0.6, HU_GOLD);
      for (const y of [-26, -10]) S.line([[-4.6, y], [4.6, y]], 2.4, HU_GOLD);
      S.poly([[-7, -27], [0, -33], [7, -27]], HU_DARK); S.ellipse(0, -33.4, 1.4, 1.4, HU_GOLD);
    },
  };
}

function huDragonBoat() {
  return {
    box: [-48, -46, 50, 20],
    under: (S) => bkWake(S, 0, 0, 0.82),
    body: (S) => {
      S.limb(-30, -8, -40, -20, 4, 1.6, HU_GOLD); S.limb(-40, -20, -36, -27, 1.6, 0.5, HU_PALE);
      for (const x of [-18, 12]) bkPole(S, x, -9, x, -22, 0.9, HU_RED);
      S.poly([[-24, -20], [-19, -27], [13, -28], [19, -21]], ppLit(HU_YELLOW, -8, -26, 22, 0.3));
      S.line([[-24, -20], [19, -21]], 1.8, HU_RED); S.line([[-19, -27], [13, -28]], 1.2, HU_GOLD);
      bkPole(S, 0, -10, 0, -30, 0.7, HU_DARK);
      S.ellipse(0, -27, 2.6, 3.2, ppLit([236, 120, 60], -1, -28, 4, 0.3));
      S.poly([[-34, -11], [-22, -9], [20, -9], [32, -12], [26, 0], [12, 5], [-12, 5], [-28, 0]], (x, y) => ppShade(HU_RED, 1.18 - (y + 10) / 40));
      S.line([[-34, -11], [-22, -9], [20, -9], [32, -12]], 2.2, HU_GOLD);
      for (let x = -22; x <= 16; x += 7) S.line([[x, -3], [x + 3.5, 0.4], [x + 7, -3]], 0.9, HU_GOLD);
      S.limb(29, -9, 37, -20, 4.4, 3.2, ppLit(HU_GOLD, 30, -18, 8, 0.3));
      S.ellipse(40, -22, 6, 4.6, ppLit(HU_GOLD, 38, -24, 7, 0.3)); S.limb(43, -21, 47, -19, 2.4, 1.6, HU_GOLD);
      S.line([[41, -19], [47, -16.6]], 1.4, HU_RED);
      for (const [x, y] of [[36, -26], [33, -23], [31, -18]]) S.limb(x, y, x - 5, y - 4, 1.4, 0.3, HU_GREEN);
      S.ellipse(41, -23.6, 1.6, 1.6, HU_CREAM); S.ellipse(41.5, -23.6, 0.8, 0.8, HU_INK);
      S.limb(39, -26, 37, -32, 0.9, 0.3, HU_PALE);
    },
  };
}

function huSwifts() {
  const bird = (S, x, y, k) => {
    const dark = [44, 48, 70];
    S.poly([[x - 2, y], [x - 12 * k, y - 8], [x - 6 * k, y + 1]], dark); S.poly([[x + 1, y - 1], [x + 9, y - 12 * k], [x + 6, y + 1]], ppShade(dark, 1.3));
    S.ellipse(x, y, 5, 3.4, ppLit(dark, x - 1, y - 2, 5, 0.4), 1, -5); S.ellipse(x + 1, y + 1.4, 3, 1.6, HU_CREAM, 1, -5);
    S.ellipse(x + 4.4, y - 2.4, 2.8, 2.6, dark); S.ellipse(x + 3.6, y - 1.2, 1.4, 1, [180, 82, 56]);
    S.poly([[x + 6.6, y - 3], [x + 9.6, y - 1.8], [x + 6.6, y - 1.4]], HU_GOLD); S.ellipse(x + 5, y - 3, 0.6, 0.6, HU_CREAM);
    S.poly([[x - 4, y + 1], [x - 12, y + 3], [x - 8, y + 4], [x - 11, y + 7], [x - 3, y + 3]], dark);
  };
  return {
    box: [-28, -60, 30, 10],
    under: (S) => huShadow(S, 1, 1, 10, 5),
    body: (S) => { bkPole(S, -4, 1, -3, -28, 1.6, [180, 150, 90]); bkPole(S, -12, -28, 8, -29, 1.2, [180, 150, 90]); bird(S, 0, -33, 0.55); bird(S, 12, -48, 1); },
  };
}

function huStallRoof(S, P, colour) {
  huRoof(S, P, -0.36, -0.4, 0.44, 0.44, 38, 51, HU_YELLOW, 0.18);
  S.line([P(-0.34, 0.44, 35), P(0.42, 0.44, 35)], 3.6, colour); S.line([P(-0.34, 0.44, 35.6), P(0.42, 0.44, 35.6)], 0.7, HU_PALE);
}

function huStation() {
  const P = thStallAt;
  return {
    box: [-46, -68, 48, 28],
    under: (S) => huShadow(S, 2, 4, 36, 14),
    body: (S) => {
      for (let i = 0; i < 9; i++) bkPole(S, ...P(-0.64 + i * 0.16, -0.38, 1), ...P(-0.64 + i * 0.16, 0.06, 1), 1, HU_DARK);
      for (const v of [-0.3, -0.02]) S.line([P(-0.68, v, 3), P(0.68, v, 3)], 1.3, [128, 124, 136]);
      const face = (pts, c) => S.poly(pts, ppLit(c, pts[0][0] + 10, pts[0][1] - 10, 36, 0.24));
      face([P(-0.42, -0.06, 6), P(0.34, -0.06, 6), P(0.34, -0.06, 28), P(-0.42, -0.06, 28)], [52, 108, 96]);
      face([P(0.34, -0.06, 6), P(0.34, -0.3, 6), P(0.34, -0.3, 28), P(0.34, -0.06, 28)], [36, 76, 68]);
      for (let u = -0.37; u < 0.26; u += 0.17) S.poly([P(u, -0.05, 15), P(u + 0.12, -0.05, 15), P(u + 0.12, -0.05, 24), P(u, -0.05, 24)], [222, 226, 204]);
      S.line([P(-0.42, -0.05, 11), P(0.34, -0.05, 11)], 1.6, HU_GOLD);
      face([P(-0.47, -0.34, 28), P(0.39, -0.34, 28), P(0.39, -0.02, 32), P(-0.47, -0.02, 32)], HU_RED);
      for (const u of [-0.3, 0.22]) { const [x, y] = P(u, -0.05, 5); S.ellipse(x, y, 3.2, 3.2, HU_INK); S.ellipse(x, y, 1.2, 1.2, HU_STONE); }
      S.poly([P(-0.6, 0.16, 5), P(0.58, 0.16, 5), P(0.58, 0.52, 5), P(-0.6, 0.52, 5)], [196, 178, 154]);
      face([P(-0.6, 0.52, 5), P(0.58, 0.52, 5), P(0.58, 0.52, 0), P(-0.6, 0.52, 0)], HU_BRICK);
      for (let u = -0.42; u < 0.55; u += 0.17) S.line([P(u, 0.16, 5), P(u, 0.52, 5)], 0.5, [156, 138, 118]);
      const [x, y] = P(0.46, 0.36, 5);
      bkPole(S, x, y, x, y - 34, 1.6, HU_DARK);
      S.ellipse(x, y - 39, 7, 7, HU_GOLD); S.ellipse(x, y - 39, 5.2, 5.2, HU_CREAM); S.line([[x, y - 43], [x, y - 39], [x + 3, y - 39]], 0.9, HU_INK);
      thLantern(S, -14, -20);
    },
  };
}

function huLacquerRack() {
  const at = (t, z) => [-24 + 32 * t, -10 + 16 * t - z];
  return {
    box: [-36, -62, 38, 20],
    under: (S) => huShadow(S, 3, 3, 28, 12),
    body: (S) => {
      for (const t of [0, 1]) bkPole(S, ...at(t, 0), ...at(t, 48), 1.8, HU_WOOD);
      for (const z of [18, 32, 46]) { S.poly([at(-0.06, z), at(1.06, z), at(1.06, z - 3), at(-0.06, z - 3)], ppLit(HU_WOOD, -10, -z, 24, 0.25)); }
      for (const [t, z, kind] of [[0.18, 18, 0], [0.5, 18, 1], [0.82, 18, 0], [0.3, 32, 1], [0.7, 32, 0]]) {
        const [x, y] = at(t, z), c = kind ? [42, 26, 30] : [178, 40, 38];
        S.poly([[x - 5.4, y - 6], [x + 5.4, y - 6], [x + 3.2, y], [x - 3.2, y]], ppLit(c, x - 2, y - 5, 7, 0.45));
        S.ellipse(x, y - 6.2, 5.4, 1.8, HU_GOLD); S.ellipse(x, y - 6.2, 4, 1.1, ppShade(c, 0.7)); S.line([[x - 3, y - 4.4], [x - 2, y - 2]], 0.8, [255, 220, 200], 0.7);
      }
      for (const x of [2, 24]) bkPole(S, x, 9, x, 1, 1.4, HU_DARK);
      S.poly([[-1, 1], [14, -7], [29, 0], [14, 8]], ppLit(HU_WOOD, 10, -3, 18, 0.25));
      S.poly([[4, 0], [14, -5], [24, 0], [14, 5]], [46, 20, 24]);
      S.line([[4, 0], [14, -5], [24, 0], [14, 5], [4, 0]], 1, HU_GOLD);
      S.ellipse(13, -0.6, 3.6, 2, HU_GOLD); S.ellipse(13, -0.6, 1.4, 0.8, HU_RED);
      S.limb(20, -1, 29, -10, 0.9, 0.6, HU_PALE); S.ellipse(19.6, -0.4, 1.4, 1.8, HU_GOLD, 1, 6);
    },
  };
}

function huGate() {
  const P = huAt, BASE = [182, 162, 138], BRICK = [156, 112, 92], GREEN = [62, 124, 96], DARK = [52, 28, 26];
  const panelV = (S, v, u0, u1, z0, z1, c, arch = 0) => S.poly([P(u0, v, z0), P(u1, v, z0), P(u1, v, z1), P((u0 + u1) / 2, v, z1 + arch), P(u0, v, z1)], c);
  return {
    box: [-124, -174, 66, 34],
    under: (S) => S.soft(-36, -4, 104, 30, [50, 24, 24], 0.45),
    body: (S) => {
      huBox(S, -3.4, -1.2, 0.4, 0.2, 0, 36, BASE);
      for (let z = 6; z < 36; z += 6) { S.line([P(-3.4, 0.2, z), P(0.4, 0.2, z)], 0.6, ppShade(BASE, 0.76)); S.line([P(0.4, 0.2, z), P(0.4, -1.2, z)], 0.6, ppShade(BASE, 0.5)); for (let u = -3.3 + (z % 12 ? 0.14 : 0); u < 0.4; u += 0.28) S.line([P(u, 0.2, z), P(u, 0.2, z - 6)], 0.5, ppShade(BASE, 0.8)); }
      huBox(S, -3.44, -1.24, 0.44, 0.24, 36, 41, BRICK);
      for (let u = -3.36; u < 0.4; u += 0.2) S.line([P(u, 0.25, 37), P(u, 0.25, 40)], 1.2, HU_STONE);
      for (const [u0, u1, z, arch] of [[-1.72, -1.28, 22, 6], [-2.36, -2.08, 17, 5], [-0.92, -0.64, 17, 5], [-3.14, -2.9, 14, 4], [-0.16, 0.08, 14, 4]]) {
        panelV(S, 0.205, u0 - 0.05, u1 + 0.05, 0, z + 1.6, HU_STONE, arch + 1); panelV(S, 0.21, u0, u1, 0, z, DARK, arch);
        S.line([P((u0 + u1) / 2, 0.215, 0), P((u0 + u1) / 2, 0.215, z + arch - 2)], 0.6, HU_GOLD, 0.7);
      }
      huBox(S, -3.1, -0.95, 0.1, -0.05, 41, 56, [104, 38, 34]);
      for (let u = -3.04; u <= 0.1; u += 0.26) panelV(S, -0.045, u + 0.04, u + 0.18, 42, 53, [196, 122, 62]);
      for (let u = -3.08; u <= 0.12; u += 0.39) bkPole(S, ...P(u, 0.04, 41), ...P(u, 0.04, 56), 1.7, HU_RED);
      huRoof(S, P, -3.3, -1.14, -2.3, 0.14, 55, 69, GREEN, 0.3);
      huRoof(S, P, -0.7, -1.14, 0.3, 0.14, 55, 69, GREEN, 0.3);
      huRoof(S, P, -2.45, -1.16, -0.55, 0.16, 56, 71, HU_YELLOW, 0.3);
      huBox(S, -2.1, -0.85, -0.9, -0.15, 66, 80, HU_RED);
      for (const u of [-1.9, -1.6, -1.3]) { panelV(S, -0.145, u, u + 0.12, 67, 77, HU_GOLD); S.line([P(u + 0.06, -0.14, 67), P(u + 0.06, -0.14, 77)], 0.6, DARK); }
      huRoof(S, P, -2.36, -1.08, -0.64, 0.08, 80, 100, HU_YELLOW, 0.36);
      const [sx, sy] = P(-1.5, -0.5, 102);
      S.ellipse(sx, sy, 4, 4, ppLit(HU_GOLD, sx - 1, sy - 1, 5, 0.4)); for (const d of [-1, 1]) huTip(S, sx + d * 4, sy + 1, d);
      for (const u of [-3.3, 0.3]) { const [x, y] = P(u, -1.1, 41); bkPole(S, x, y, x, y - 34, 0.9, DARK); S.poly([[x + 0.6, y - 34], [x + 15, y - 30], [x + 0.6, y - 24]], HU_RED); S.ellipse(x + 5, y - 29.4, 2, 2, HU_PALE); }
    },
  };
}

function huDecor(d, house = 0) {
  const v = (d.gx * 7 + d.gy * 13) & 1;
  switch (d.kind) {
    case 'house': return { key: `hu|house|${v}|${house}`, make: () => huHouse(v, house) };
    case 'tree': return (d.gx + d.gy) % 5 === 1 || d.gy === 10 ? { key: 'hu|frangipani', make: () => huFrangipani() } : { key: 'hu|areca', make: () => huAreca() };
    case 'bush': return { key: `hu|bush|${v}`, make: () => huBush(v) };
    case 'lotus': return { key: `hu|lotus|${v}`, make: () => huLotus(v) };
    case 'lantern': return { key: 'hu|lamp', make: () => huLampPost() };
    case 'boat': return { key: 'hu|dragon', make: () => huDragonBoat() };
    case 'crane': return { key: 'hu|swift', make: () => huSwifts() };
    case 'landmark': return { key: 'hu|gate', make: () => huGate() };
    case 'booth': {
      const id = d.variant;
      return { key: `hu|booth|${id}`, make: () => (id === 'rail' ? huStation() : id === 'post' ? thPost() : id === 'board' ? thBoard() : TH_STALLS[id](huStallRoof)) };
    }
    case 'station':
      if (d.station === 'home') return { key: `hu|home|${house}`, make: () => huHome(house) };
      if (d.station === 'kitchen') return { key: 'th|kitchen', make: () => thKitchen() };
      return { key: 'hu|lacquer', make: () => huLacquerRack() };
    default: return null;
  }
}

// styles/hue.js
const PAL_hue = { ground: [30, 8, 12], groundLow: [22, 6, 10], gold: [224, 182, 70], goldHi: [250, 224, 130], eggshell: [236, 224, 196], red: [120, 20, 24] };
const paletteFor_hue = (_a) => PAL_hue;
function figure_hue(b, x, y, a11y, id, pose) {
  const s = ppFigure(id, ppFacing(pose ? pose.dir : 1), a11y, 1);
  raBlit(b, s, x, y);
  return { rigId: 'villager-v2', x: x + s.ox, y: y + s.oy, w: s.w, h: s.h };
}

function look_hue(a11y, p) {
  const ground = huGround(a11y, p);
  return {
    ...ground,
    sky(buf, ctx) {
      ctx.land = drawBackdrop('hue', buf, ctx.a11y); // the gold day sky, the Perfume River, Ngu Binh and the citadel (FR-39, FR-40)
    },
    post(buf, ctx) {
      ground.detail(buf, ctx);
      speckle(buf, ctx.seed + 4, 1, [PAL_hue.eggshell], 0, 0, buf.width, buf.height);
      if (ctx.a11y.highContrast) flattenSky(buf, ctx.depth, BACKDROP_FLAT.hue);
    },
  };
}

function panel_hue(b, x, y, w, h, a) {
  const t = a.highContrast ? 3 : 2;
  fillRect(b, x, y, w, h, PAL_hue.gold);
  fillRect(b, x + t, y + t, w - 2 * t, h - 2 * t, [24, 6, 10]);
  fillRect(b, x + t + 3, y + t + 3, w - 2 * t - 6, 1, PAL_hue.goldHi);
  return { x, y, w, h };
}

const hue = createIsoStyle({
  id: 'hue',
  rigId: 'villager-v2',
  figure: figure_hue,
  sprite: huDecor,
  palette: PAL_hue,
  paletteFor: paletteFor_hue,
  tokenPairs: [['gold', 'ground']],
  look: look_hue,
  panel: panel_hue,
  crate: () => ({ cols: { top: [74, 18, 24], left: [52, 12, 18], right: [36, 8, 12] }, line: PAL_hue.gold, plate: [46, 14, 18] }), // a lacquer tray under the box, so the gold reads on the pale paving
});

// styles/hu-props.js
const UJ_WOOD = [130, 76, 50], UJ_DARK = [68, 34, 30], UJ_GOLD = [234, 188, 76], UJ_RED = [172, 48, 42], UJ_CREAM = [244, 234, 208], UJ_INK = [50, 24, 24], UJ_STONE = [180, 168, 148], UJ_STRAW = [208, 172, 100];
const ujShadow = (S, rx, ry) => S.soft(2, 2, rx, ry, [50, 24, 24], 0.4);
const ujStar = (S, x, y) => { for (const [a, b] of [[[x - 5, y], [x + 5, y]], [[x, y - 6], [x, y + 6]]]) { S.line([a, b], 2.6, UJ_INK); S.line([a, b], 1, [255, 250, 230]); } };
const ujLeaf = (S, x, y, a, c, r = 3.6) => { S.ellipse(x, y, r, r * 0.46, c, 1, a); const [co, si] = raTurn(a); S.line([[x - co * r, y - si * r], [x + co * r, y + si * r]], 0.5, ppShade(c, 0.66)); };

function ujStand(tool) {
  return {
    box: [-24, -54, 24, 14],
    under: (S) => ujShadow(S, 18, 7),
    body: (S) => {
      for (const x of [-12, 12]) bkPole(S, x, x * 0.3, x, x * 0.3 - 24, 1.7, UJ_WOOD);
      bkPole(S, -15, -26, 15, -17, 1.5, UJ_WOOD);
      bkPole(S, -12, -8, 12, -1, 1.2, UJ_DARK);
      for (const x of [-4, 4]) S.ellipse(x, -23 + x * 0.3, 1.3, 1.3, UJ_GOLD);
      if (tool) tool(S);
    },
  };
}
const ujBroom = (S) => {
  bkPole(S, 6, -44, -3, -8, 1.1, UJ_STRAW);
  for (let i = -3; i <= 3; i++) S.limb(-3 + i * 0.4, -9, -5 + i * 3, 5 - Math.abs(i), 1, 0.4, i & 1 ? UJ_STRAW : [176, 138, 74]);
  S.line([[-7, -6], [0, -5]], 2, UJ_RED);
};
const ujShears = (S) => {
  for (const d of [-1, 1]) { S.limb(d * 6, -32, -d * 3, -8, 1.6, 0.5, [200, 206, 212]); S.ellipse(d * 7, -36, 3.4, 4, UJ_RED); S.ellipse(d * 7, -36, 1.4, 2, UJ_CREAM); }
  S.ellipse(1.6, -22, 1.3, 1.3, UJ_GOLD);
};
const ujTapers = (S) => {
  for (const [x, h] of [[-7, 20], [0, 26], [7, 18]]) { bkPole(S, x, -6, x, -6 - h, 1.6, UJ_CREAM); S.ellipse(x, -10 - h, 2, 3.6, [252, 164, 48]); S.ellipse(x, -9 - h, 0.9, 1.8, [255, 238, 160]); }
};

function ujLeaves(swept) {
  const leaf = [[206, 140, 54], [168, 108, 46], [220, 178, 70]];
  return {
    box: [-30, -22, 30, 16],
    under: (S) => { if (swept) for (const r of [13, 19, 25]) { const pts = []; for (let i = 2; i <= 30; i += 4) { const [c, s] = raTurn(i); pts.push([c * r - 4, s * r * 0.5]); } S.line(pts, 0.8, [255, 236, 206], 0.7); } },
    body: (S) => {
      if (swept) {
        S.poly([[0, 3], [4, -5], [10, -9], [17, -4], [20, 3], [12, 6]], ppLit([176, 116, 48], 7, -5, 12, 0.3));
        for (let i = 0; i < 11; i++) ujLeaf(S, 3 + (i % 5) * 3.6, 2 - (i % 3) * 3.4, i * 11, leaf[i % 3], 3);
        return;
      }
      for (let i = 0; i < 13; i++) ujLeaf(S, ((i * 17) % 43) - 21, ((i * 11) % 19) - 9, i * 13, leaf[i % 3]);
    },
    line: 0.55,
  };
}

function ujLotusPlant(trimmed) {
  return {
    box: [-28, -40, 28, 14],
    under: (S) => { S.ellipse(0, 2, 22, 10, [52, 96, 100], 0.85); S.line([[-14, 6], [-5, 8], [4, 7]], 0.9, [220, 236, 224]); },
    body: (S) => {
      if (!trimmed) {
        for (const [x, y] of [[-13, -10], [2, -18], [13, -8]]) { S.line([[x * 0.3, 2], [x * 0.7, y], [x, y + 6]], 1.1, [130, 120, 60]); S.ellipse(x, y + 8, 6, 3.2, ppLit([184, 156, 66], x - 2, y + 6, 7, 0.4), 1, x > 0 ? 8 : -8); S.ellipse(x + 1, y + 9, 1.6, 1.2, [118, 84, 46]); }
        return;
      }
      for (const [x, y, r] of [[-12, -10, 9], [12, -8, 8]]) { S.line([[x * 0.4, 2], [x, y]], 1.2, [80, 128, 70]); S.ellipse(x, y, r, r * 0.44, ppLit([84, 146, 90], x - 3, y - 2, r, 0.35)); S.ellipse(x, y - 0.4, 2, 0.9, [150, 190, 120]); }
      S.line([[0, 2], [1, -20]], 1.2, [80, 128, 70]);
      for (const [a, len] of [[34, 9], [62, 9], [40, 11], [56, 11], [48, 13]]) { const [c, s] = raTurn(a), x = 1 + c * len * 0.5, y = -21 + s * len * 0.5; S.ellipse(x, y, len * 0.52, 2.8, ppLit([242, 156, 184], x, y - 2, len, 0.3), 1, a); }
      S.ellipse(1, -22, 2.4, 2, UJ_GOLD);
    },
  };
}

function ujBench(cloth) {
  return {
    box: [-28, -32, 28, 14],
    under: (S) => ujShadow(S, 22, 9),
    body: (S) => {
      for (const [x, y] of [[-16, -2], [0, 7], [16, -2]]) bkPole(S, x, y, x, y - 9, 1.7, UJ_DARK);
      S.poly([[-20, -11], [0, -21], [20, -11], [0, -1]], ppLit(UJ_WOOD, -6, -13, 22, 0.24));
      S.poly([[-20, -11], [0, -1], [0, 2.4], [-20, -7.6]], ppShade(UJ_WOOD, 0.8)); S.poly([[0, -1], [20, -11], [20, -7.6], [0, 2.4]], ppShade(UJ_WOOD, 0.62));
      if (!cloth) return;
      S.poly([[-9, -14], [-9, -24], [1, -29], [11, -24], [11, -14], [1, -9]], [206, 192, 162]); // a tall stack of folded cloths
      S.poly([[-9, -24], [1, -29], [11, -24], [1, -19]], UJ_CREAM);
      for (const z of [-20.6, -17.2]) S.line([[-9, z], [1, z + 5], [11, z]], 0.9, [168, 154, 126]);
      S.line([[-4, -26.6], [6, -21.6], [6, -11]], 2.6, UJ_RED);
    },
  };
}

function ujTray(shone) {
  return {
    box: [-28, -34, 28, 14],
    under: (S) => ujShadow(S, 20, 8),
    body: (S) => {
      for (const x of [-9, 9]) bkPole(S, x, 2, x * 0.6, -8, 1.7, UJ_DARK);
      S.ellipse(0, -10, 21, 11, ppShade(UJ_DARK, 0.8)); S.ellipse(0, -12, 21, 11, shone ? UJ_GOLD : [122, 92, 82]);
      S.ellipse(0, -12, 17.6, 9, shone ? ppLit([178, 34, 36], -7, -16, 20, 0.5) : [104, 66, 66]);
      if (!shone) { for (const [x, y] of [[-8, -13], [5, -10], [2, -16]]) S.ellipse(x, y, 4, 2, [146, 122, 112], 0.8, 6); return; }
      S.poly([[-8, -12], [-1, -13], [3, -17], [4, -13], [9, -11], [2, -9]], UJ_GOLD); S.line([[-12, -16], [-5, -19.4]], 1.4, [255, 236, 220], 0.8);
    },
    over: (S) => { if (shone) ujStar(S, 13, -24); },
  };
}

function ujLantern(lit) {
  return {
    box: [-24, -52, 24, 12],
    under: (S) => { ujShadow(S, 14, 6); if (lit) S.soft(0, -26, 22, 20, [255, 206, 110], 0.55); },
    body: (S) => {
      S.poly([[-9, 3], [9, 3], [6, -4], [-6, -4]], ppLit(UJ_STONE, -3, -2, 9, 0.3));
      bkPole(S, 0, -3, 0, -18, 3, UJ_STONE);
      S.poly([[-10, -18], [10, -18], [8, -22], [-8, -22]], UJ_STONE);
      S.poly([[-8, -22], [8, -22], [8, -34], [-8, -34]], ppLit(UJ_STONE, -3, -30, 12, 0.28));
      S.poly([[-5, -24], [5, -24], [5, -32], [-5, -32]], lit ? [255, 214, 100] : [66, 48, 46]);
      if (lit) S.ellipse(0, -27, 2.2, 3.4, [255, 250, 210]); else S.line([[-5, -28], [5, -28]], 0.9, UJ_STONE);
      S.poly([[-14, -34], [0, -43], [14, -34], [10, -32], [-10, -32]], ppLit([150, 138, 124], -4, -38, 14, 0.34));
      S.ellipse(0, -44.4, 2.4, 2.6, UJ_STONE);
    },
  };
}

function huJobProp(prop, state) {
  const done = state === 'done', now = state === 'current';
  if (prop === 'broomstand') return [`uj|broom|${now}`, () => ujStand(now ? ujBroom : null)];
  if (prop === 'shearstand') return [`uj|shears|${now}`, () => ujStand(now ? ujShears : null)];
  if (prop === 'taperstand') return [`uj|taper|${now}`, () => ujStand(now ? ujTapers : null)];
  if (prop === 'bench') return [`uj|bench|${now}`, () => ujBench(now)];
  if (prop === 'leaves') return [`uj|leaves|${done}`, () => ujLeaves(done)];
  if (prop === 'lotusplant') return [`uj|lotus|${done}`, () => ujLotusPlant(done)];
  if (prop === 'tray') return [`uj|tray|${done}`, () => ujTray(done)];
  return prop === 'lantern' ? [`uj|lantern|${done}`, () => ujLantern(done)] : null;
}

function huCrop(look, stage, ripe, sway, o) {
  const green = o.cb ? [52, 112, 150] : [70, 128, 76];
  return {
    box: [-32, -48, 32, 18],
    under: (S) => {
      if (!ripe) return;
      const d = [[0, -13.5], [27, 0], [0, 13.5], [-27, 0], [0, -13.5]];
      S.poly(d, [255, 240, 170], 0.3); S.line(d, 3, UJ_INK); S.line(d, 1.3, [255, 252, 236]);
      if (o.hc) { const e = d.map(([x, y]) => [x * 0.8, y * 0.8]); S.line(e, 3, UJ_INK); S.line(e, 1.3, [255, 252, 236]); }
    },
    body: (S) => {
      if (look === 'lotus') {
        const pads = stage === 0 ? [[0, -4, 4]] : stage === 1 ? [[-7, -6, 6], [7, -5, 6]] : [[-10, -7, 8.4], [10, -6, 8.4], [0, -11, 7]];
        for (const [x, y, r] of pads) { S.line([[x * 0.4, 0], [x, y]], 0.9, green); S.ellipse(x, y, r, r * 0.46, ppLit(green, x - 3, y - 2, r, 0.4)); S.ellipse(x, y - 0.3, r * 0.2, r * 0.12, ppShade(green, 1.5)); }
        if (stage >= 2) {
          S.line([[0, 0], [sway, -24]], 1.1, green);
          if (ripe) for (const [a, len] of [[34, 9], [62, 9], [40, 11], [56, 11], [48, 13]]) { const [c, s] = raTurn(a), x = sway + c * len * 0.5, y = -25 + s * len * 0.5; S.ellipse(x, y, len * 0.52, 2.8, ppLit([242, 156, 184], x, y - 2, len, 0.3), 1, a); }
          else S.ellipse(sway, -26, 3, 4.4, ppLit([228, 120, 156], sway - 1, -28, 5, 0.3));
          if (ripe) S.ellipse(sway, -26, 2.6, 2, UJ_GOLD);
        }
        return;
      }
      if (stage === 0) { for (const [x, y] of [[-9, 1], [0, -3], [9, 2]]) { S.ellipse(x, y, 2.6, 1.6, [112, 78, 52]); S.ellipse(x, y - 1, 1.4, 1, [228, 200, 130]); } return; }
      const r = stage === 1 ? 5.4 : 8.4;
      for (const [x, y] of stage === 1 ? [[-9, 1], [8, -1]] : [[-13, 0], [0, -5], [12, 2]]) {
        S.ellipse(x, y - r * 0.6, r, r * 0.82, ppShade(green, 0.74));
        S.ellipse(x - 1.4, y - r * 0.8, r * 0.76, r * 0.56, green);
        for (let i = 0; i < 9; i++) S.ellipse(x - r * 0.7 + i * r * 0.17 + (i === 4 ? sway : 0), y - r * 0.6 - (i % 3) * r * 0.3, 2, 1, ppShade(green, i < 5 ? 1.5 : 1.16), 1, i * 9);
        if (ripe) for (const [dx, dy] of [[-3.6, -r * 1.3], [1, -r * 1.55], [4.4, -r * 1.1]]) { S.ellipse(x + dx + sway, y + dy, 1.3, 2.6, [196, 226, 120], 1, -6); S.ellipse(x + dx + 1.6 + sway, y + dy + 0.6, 1.1, 2.2, [222, 240, 150], 1, 8); }
      }
    },
    over: (S) => { if (ripe) ujStar(S, 0, -41); },
    line: 0.6,
  };
}

function huPotBed(soil) {
  return {
    box: [-22, -14, 22, 16],
    under: (S) => ujShadow(S, 17, 8),
    body: (S) => {
      S.poly([[-15, -3], [15, -3], [11, 7], [5, 10], [-5, 10], [-11, 7]], ppLit([150, 100, 72], -6, 0, 18, 0.35));
      S.ellipse(0, -3, 16, 7.4, ppLit([190, 134, 94], -6, -6, 18, 0.3));
      S.ellipse(0, -3, 12.4, 5.4, soil === 'cleared' ? [78, 54, 42] : [70, 118, 132]);
      S.line([[-13, 2], [0, 5.4], [13, 2]], 1.1, UJ_GOLD);
      if (soil !== 'cleared') S.line([[-7, -4], [-1, -5]], 0.8, [196, 226, 226]);
      if (soil === 'fallow') S.ellipse(3, -2, 5, 2.4, [130, 134, 78]);
    },
    line: 0.6,
  };
}
Object.assign(__shared, { huCrop, huJobProp, huPotBed, hue });
});
