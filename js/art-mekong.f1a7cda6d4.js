/*! Làng Quê. Copyright (c) 2026 Ly Thanh Phan. All rights reserved. See index.html and LICENSE. */
LQ.chunk('art-mekong', '0.0.0-bc7bf1687c', function (__shared) {
'use strict';
const { BACKDROP_FLAT, FACE_LIGHT, apPose, apTurn, createIsoStyle, drawBackdrop, fillRect, flattenSky, hash3, noise2, ppArm, ppFacing, ppFigure, ppHead, ppLit, ppLook, ppProfile, ppShade, raBlit, raSprite, speckle, thDecor } = __shared;
// styles/mekong.js
const BASE_mekong = { paper: [242, 232, 210], black: [20, 18, 16], red: [200, 50, 40], yellow: [235, 190, 60], green: [70, 130, 70], indigo: [60, 80, 150], water: [120, 150, 195] };
const paletteFor_mekong = (a) => (a && a.cbSafe ? { ...BASE_mekong, red: [214, 112, 20], green: [30, 110, 150] } : BASE_mekong);
const TILE_mekong = { grass: [104, 156, 84], mud: [190, 154, 98], ground: [232, 196, 96], water: [112, 152, 204], pier: [178, 124, 72] };
const SIDE_mekong = [150, 110, 72];

const scale_mekong = (c, k) => [Math.min(255, (c[0] * k) | 0), Math.min(255, (c[1] * k) | 0), Math.min(255, (c[2] * k) | 0)];
const shadeCache = new WeakMap();
function look_mekong(a11y) {
  const P = paletteFor_mekong(a11y), hc = !!(a11y && a11y.highContrast);
  const edges = new Map(Object.entries(TILE_mekong).map(([k, c]) => [k, scale_mekong(c, 0.82)]));
  return {
    tile: (kind) => TILE_mekong[kind] ?? TILE_mekong.grass,
    side: (kind) => (kind === 'water' ? [90, 126, 176] : SIDE_mekong),
    shade(face, base, a, b, ctx, x, y) {
      let v = shadeCache.get(base);
      if (!v) {
        v = Object.fromEntries(Object.entries(FACE_LIGHT).map(([f, k]) => { const c = scale_mekong(base, k); return [f, [c, scale_mekong(c, 0.93), scale_mekong(c, 1.07), scale_mekong(c, 0.84), scale_mekong(c, 1.2)]]; }));
        shadeCache.set(base, v);
      }
      const t = v[face];
      if (face !== 'top') return t[((b + (a >> 6)) >> 3) % 3 === 0 ? 1 : 0]; // soft strata of earth
      const patch = noise2(511, x >> 1, y, 8), h = hash3(77, x >> 1, y >> 1) & 63;
      let i = patch < 90 ? 1 : patch > 170 ? 2 : 0;
      if (base === TILE_mekong.pier) return t[(((a + 32) >> 3) & 1) ? 3 : i]; // plank lines
      if (base === TILE_mekong.water) return t[(y + (noise2(3, x, y, 16) >> 4)) % 7 === 0 && patch > 120 ? 4 : i];
      if (base === TILE_mekong.grass) { const tuft = hash3(41, x >> 1, (y + (x & 2)) >> 2) & 31; if (tuft === 0) i = 3; else if (tuft === 1) i = 4; } else if (h === 0) i = 3; else if (h === 1) i = 4;
      return t[i];
    },
    outline: { color: hc ? () => P.black : (kind) => edges.get(kind) ?? edges.get('grass'), sides: hc ? P.black : [96, 70, 50] },
    sky(buf, ctx) {
      ctx.land = drawBackdrop('mekong', buf, ctx.a11y); // the river, the palms and the sun (FR-39)
    },
    post(buf, ctx) {
      speckle(buf, ctx.seed + 7, 3, [[226, 214, 190], [204, 192, 168]]);
      if (hc) flattenSky(buf, ctx.depth, BACKDROP_FLAT.mekong);
    },
  };
}

function panel_mekong(b, x, y, w, h, a) {
  const P = paletteFor_mekong(a);
  fillRect(b, x - 2, y - 2, w + 4, h + 4, P.black);
  fillRect(b, x + 3, y + 3, w, h, P.yellow);
  fillRect(b, x, y, w, h, P.paper);
  fillRect(b, x + 3, y + 3, w - 6, 2, P.red);
  return { x: x - 2, y: y - 2, w: w + 4, h: h + 4 };
}

const RIG_MEKONG = 'villager-v2';

function figure_mekong(b, x, y, a11y, id, pose) {
  const s = ppFigure(id, ppFacing(pose ? pose.dir : 1), a11y, 1);
  raBlit(b, s, x, y);
  return { rigId: RIG_MEKONG, x: x + s.ox, y: y + s.oy, w: s.w, h: s.h };
}

const mekong = createIsoStyle({
  id: 'mekong',
  rigId: RIG_MEKONG,
  figure: figure_mekong,
  sprite: thDecor,
  palette: BASE_mekong,
  paletteFor: paletteFor_mekong,
  tokenPairs: [['black', 'yellow'], ['black', 'paper']],
  look: look_mekong,
  panel: panel_mekong,
  crate: (a) => { const P = paletteFor_mekong(a); return { cols: { top: [226, 90, 60].map((v, i) => (a.cbSafe ? [236, 140, 40][i] : v)), left: a.cbSafe ? [190, 104, 24] : [186, 62, 44], right: a.cbSafe ? [150, 80, 16] : [140, 44, 32] }, line: P.black }; },
});

// styles/mk-acts.js
function paTilted(S, o, a) {
  const at = (p) => apTurn(p, o, a);
  const paint = (c) => (typeof c === 'function' ? (x, y) => c(...apTurn([x, y], o, -a)) : c);
  return {
    poly: (pts, c, alpha) => S.poly(pts.map(at), paint(c), alpha),
    ellipse: (cx, cy, rx, ry, c, alpha, turn = 0) => S.ellipse(...at([cx, cy]), rx, ry, paint(c), alpha, turn + a),
    limb: (x0, y0, x1, y1, r0, r1, c, alpha) => S.limb(...at([x0, y0]), ...at([x1, y1]), r0, r1, paint(c), alpha),
    line: (pts, w, c, alpha) => S.line(pts.map(at), w, paint(c), alpha),
    soft: (cx, cy, rx, ry, c, alpha) => S.soft(...at([cx, cy]), rx, ry, c, alpha),
  };
}

function paLeg(S, p, hip, knee, foot, k, shade) {
  const cloth = ppLit(ppShade(p.legs, shade), knee[0], knee[1], 9, 0.3);
  S.limb(hip[0], hip[1], knee[0], knee[1], 3.3 * k, 2.7 * k, cloth);
  S.limb(knee[0], knee[1], foot[0], foot[1] - 2.2, 2.7 * k, 2.1 * k, cloth);
  S.ellipse(foot[0] + 0.6, foot[1] - 0.8, 3.1 * k, 1.9 * k, ppLit(ppShade(p.skin, shade), foot[0], foot[1] - 1.5, 3, 0.3));
  S.line([[foot[0] - 1.1 * k, foot[1] - 1.2], [foot[0] + 2.3 * k, foot[1] - 1.2]], 0.8, [96, 60, 40]);
  if (p.wraps) S.line([[foot[0] - 2.1 * k, foot[1] - 4.8], [foot[0] + 2.1 * k, foot[1] - 4.6]], 2 * k, ppShade(p.wraps, shade)); // leg wraps, as in ppLeg
}

function paTools(S, tools) {
  for (const t of tools) {
    if (t[0] === 'line') S.line(t[1], t[2], t[3]);
    else if (t[0] === 'poly') S.poly(t[1], ppLit(t[2], t[1][0][0], t[1][0][1] + 4, 10, 0.25));
    else S.ellipse(t[1], t[2], t[3], t[4], ppLit(t[5], t[1] - 1, t[2] - 1, t[3] + 2, 0.3));
  }
}

function paFigure(id, act, k, turn, a11y, scale) {
  const hc = !!(a11y && a11y.highContrast), cb = !!(a11y && a11y.cbSafe);
  return raSprite(`pa|${id}|${act}|${k}`, scale, { hc, cb, mirror: turn < 0 }, () => {
    const p = ppLook(id, cb), pose = apPose(act, k), small = p.small ?? 1;
    const size = ([x, y]) => [x * small, y * small];
    const hip = size(pose.hip), lean = pose.lean;
    const shoulder = (dx) => apTurn([hip[0] + dx * small, hip[1] - 12 * small], hip, lean);
    const arm = (S, sh, hand) => ppArm(S, p, sh, [(sh[0] + hand[0]) / 2 - 2, (sh[1] + hand[1]) / 2 + 3], hand);
    const hands = pose.hands.map(size);
    const sized = small === 1 ? pose.tools : pose.tools.map((t) => (t[0] === 'blob' ? ['blob', t[1] * small, t[2] * small, t[3], t[4], t[5]] : [t[0], t[1].map(size), ...t.slice(2)]));
    return {
      box: [-42, -76, 54, 9],
      under: (S) => S.soft(hip[0] * 0.5 + 2, 0.5, 13 * small, 4.8, [34, 30, 26], 0.55),
      body: (S) => {
        const leg = (i, dx, shade) => paLeg(S, p, [hip[0] + dx, hip[1]], size(pose.legs[i][0]), size(pose.legs[i][1]), small, shade);
        leg(0, -0.8, 0.82);
        arm(S, shoulder(-1.5), hands[0]);
        leg(1, 0.8, 1);
        if (pose.behind) paTools(S, sized); // a rod or a hoe swung back passes behind the head
        ppProfile(paTilted(S, hip, lean), p, hip[0], hip[1] - 2.5 * small);
        const head = apTurn([hip[0] + 1 * small, hip[1] - 22.5 * small], hip, lean);
        ppHead(paTilted(S, head, Math.round(lean * 0.4)), p, head[0], head[1], 0, 'side');
        if (!pose.behind) paTools(S, sized);
        arm(S, shoulder(1.5), hands[1]);
        for (const h of hands) S.ellipse(h[0], h[1], 2, 1.9, ppLit(p.skin, h[0], h[1], 3, 0.25));
      },
      over: (S) => { for (const [x, y, r, c] of pose.bits) S.ellipse(x * small, y * small, r + 0.3, r + 0.3, c); },
    };
  });
}
Object.assign(__shared, { mekong, paFigure });
});
