/*! Làng Quê. Copyright (c) 2026 Ly Thanh Phan. All rights reserved. See index.html and LICENSE. */
LQ.chunk('art-base', '0.0.0-bc7bf1687c', function (__shared) {
'use strict';
const { BOOTH_PIERS, GRID, HALONG_MAP, HALONG_SCENERY, HUE_MAP, HUE_SCENERY, LANDMARKS, MEKONG_MAP, MEKONG_SCENERY, SAPA_MAP, SAPA_SCENERY, SPOT_TILES, TRAVEL_STYLE, WORLD_H, WORLD_W, boothsOf, createBuffer, fillRect, fishTiles, fishWaterTiles, getPx, hashParts, intBelow, laidTiles, landTiles, project, reservedTiles, sandTiles, setPx, stationsOf, stream, tileOrder, tileRank } = __shared;
// styles/raster.js
const RA_SUB = 4; // sub-rows per device row (horizontal coverage is exact)

const RA_CIRCLE = (() => {
  const c = 0.9951847266721969, s = 0.0980171403295606, out = [[1, 0]]; // cos and sin of 2 pi / 64
  for (let i = 1; i < 64; i++) { const [x, y] = out[i - 1]; out.push([x * c - y * s, x * s + y * c]); }
  return out;
})();
const raTurn = (i) => RA_CIRCLE[((Math.round(i) % 64) + 64) % 64];


class RaSurface {
  constructor(w, h, s, ox, oy, mx = 1) {
    this.w = w; this.h = h; this.s = s; this.ox = ox; this.oy = oy; this.mx = mx;
    this.px = new Float32Array(w * h * 4); // premultiplied r, g, b, a (a in 0..1)
  }

  blend(i, c, a) {
    const p = this.px, k = 1 - a;
    p[i] = c[0] * a + p[i] * k; p[i + 1] = c[1] * a + p[i + 1] * k; p[i + 2] = c[2] * a + p[i + 2] * k;
    p[i + 3] = a + p[i + 3] * k;
  }

  poly(pts, paint, alpha = 1) {
    const s = this.s, m = this.mx, n = pts.length, X = new Array(n), Y = new Array(n);
    let y0 = Infinity, y1 = -Infinity, x0 = Infinity, x1 = -Infinity;
    for (let i = 0; i < n; i++) {
      const x = (pts[i][0] * m - this.ox) * s, y = (pts[i][1] - this.oy) * s;
      X[i] = x; Y[i] = y;
      if (y < y0) y0 = y; if (y > y1) y1 = y; if (x < x0) x0 = x; if (x > x1) x1 = x;
    }
    y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(this.h, Math.ceil(y1));
    x0 = Math.max(0, Math.floor(x0)); x1 = Math.min(this.w, Math.ceil(x1));
    if (x1 <= x0 || y1 <= y0) return;
    const cov = new Float32Array(x1 - x0 + 1), fn = typeof paint === 'function' ? paint : null, xs = [];
    for (let y = y0; y < y1; y++) {
      cov.fill(0);
      let lo = x1, hi = x0;
      for (let k = 0; k < RA_SUB; k++) {
        const sy = y + (k + 0.5) / RA_SUB;
        xs.length = 0;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const ay = Y[j], by = Y[i];
          if ((ay <= sy && by > sy) || (by <= sy && ay > sy)) xs.push(X[j] + ((sy - ay) * (X[i] - X[j])) / (by - ay));
        }
        if (xs.length === 2) { if (xs[0] > xs[1]) { const t = xs[0]; xs[0] = xs[1]; xs[1] = t; } } else xs.sort((a, b) => a - b);
        for (let q = 0; q + 1 < xs.length; q += 2) {
          const a = Math.max(x0, xs[q]), b = Math.min(x1, xs[q + 1]);
          if (b <= a) continue;
          const fa = Math.floor(a), fb = Math.floor(b);
          if (fa < lo) lo = fa; if (fb + 1 > hi) hi = fb + 1;
          if (fa === fb) { cov[fa - x0] += (b - a) / RA_SUB; continue; }
          cov[fa - x0] += (fa + 1 - a) / RA_SUB;
          for (let x = fa + 1; x < fb; x++) cov[x - x0] += 1 / RA_SUB;
          if (b > fb) cov[fb - x0] += (b - fb) / RA_SUB;
        }
      }
      for (let x = lo; x < Math.min(hi, x1); x++) {
        const a = Math.min(1, cov[x - x0]) * alpha;
        if (a <= 0.004) continue;
        const c = fn ? fn((this.ox + (x + 0.5) / s) * m, this.oy + (y + 0.5) / s) : paint;
        this.blend((y * this.w + x) * 4, /** @type {number[]} */ (c), a);
      }
    }
  }

  ellipse(cx, cy, rx, ry, paint, alpha = 1, turn = 0) {
    const n = (rx + ry) * this.s > 24 ? 1 : (rx + ry) * this.s > 9 ? 2 : 4;
    const [c, s] = raTurn(turn), pts = [];
    for (let i = 0; i < 64; i += n) {
      const x = RA_CIRCLE[i][0] * rx, y = RA_CIRCLE[i][1] * ry;
      pts.push([cx + x * c - y * s, cy + x * s + y * c]);
    }
    this.poly(pts, paint, alpha);
  }

  limb(x0, y0, x1, y1, r0, r1, paint, alpha = 1) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / len, uy = dy / len, pts = [];
    for (let i = 16; i <= 48; i += 4) { const [c, s] = RA_CIRCLE[i]; pts.push([x0 + (ux * c - uy * s) * r0, y0 + (uy * c + ux * s) * r0]); }
    for (let i = 48; i <= 80; i += 4) { const [c, s] = RA_CIRCLE[i % 64]; pts.push([x1 + (ux * c - uy * s) * r1, y1 + (uy * c + ux * s) * r1]); }
    this.poly(pts, paint, alpha);
  }

  line(pts, w, paint, alpha = 1) {
    for (let i = 0; i + 1 < pts.length; i++) this.limb(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w / 2, w / 2, paint, alpha);
  }

  soft(cx, cy, rx, ry, c, alpha) {
    const s = this.s, m = this.mx, mx = cx * m;
    const x0 = Math.max(0, Math.floor((mx - rx - this.ox) * s)), x1 = Math.min(this.w, Math.ceil((mx + rx - this.ox) * s));
    const y0 = Math.max(0, Math.floor((cy - ry - this.oy) * s)), y1 = Math.min(this.h, Math.ceil((cy + ry - this.oy) * s));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const dx = (this.ox + (x + 0.5) / s - mx) / rx, dy = (this.oy + (y + 0.5) / s - cy) / ry, d = dx * dx + dy * dy;
      if (d < 1) this.blend((y * this.w + x) * 4, c, alpha * (1 - d) * (1 - d));
    }
  }
}

function raInk(under, body, ink, r, strength) {
  const { w, h } = body, p = body.px, q = under.px, reach = Math.ceil(r), offs = [];
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
    const k = Math.min(1, r + 0.5 - Math.sqrt(dx * dx + dy * dy));
    if (k > 0 && (dx || dy)) offs.push([dy * w + dx, dx, dy, k]);
  }
  let bx0 = w, bx1 = -1, by0 = h, by1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3] > 0) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; by1 = y; }
  if (bx1 < 0) return;
  for (let y = Math.max(0, by0 - reach); y <= Math.min(h - 1, by1 + reach); y++) for (let x = Math.max(0, bx0 - reach); x <= Math.min(w - 1, bx1 + reach); x++) {
    const i = (y * w + x) * 4, a = p[i + 3];
    if (strength > 0 && a < 0.999) {
      let near = 0;
      for (const [o, dx, dy, k] of offs) {
        if (x + dx < 0 || y + dy < 0 || x + dx >= w || y + dy >= h) continue;
        const v = p[i + o * 4 + 3] * k;
        if (v > near) { near = v; if (near >= 1) break; }
      }
      if (near > 0) under.blend(i, ink, near * strength);
    }
    if (a > 0) { const n = 1 - a; for (let c = 0; c < 3; c++) q[i + c] = p[i + c] + q[i + c] * n; q[i + 3] = a + q[i + 3] * n; }
  }
}


function raFinish(w, h, ox, oy, data) {
  const span = new Int16Array(h * 2);
  for (let y = 0; y < h; y++) {
    let a = 0, b = w;
    while (a < w && data[y * w + a] >>> 24 === 0) a++;
    while (b > a && data[y * w + b - 1] >>> 24 === 0) b--;
    span[2 * y] = a; span[2 * y + 1] = b;
  }
  return { w, h, ox, oy, data, span };
}

function raRender(def, scale, opts = {}) {
  const [l, t, r, b] = def.box, mx = opts.mirror ? -1 : 1;
  const left = mx > 0 ? l : -r, right = mx > 0 ? r : -l;
  const ox = Math.floor(left * scale) - 2, oy = Math.floor(t * scale) - 2, w = Math.ceil(right * scale) - ox + 2, h = Math.ceil(b * scale) - oy + 2;
  const make = () => new RaSurface(w, h, scale, ox / scale, oy / scale, mx);
  const out = make();
  if (def.under) def.under(out);
  const body = make();
  def.body(body);
  const width = (def.line ?? 0.75) * (opts.hc ? 1.8 : 1);
  raInk(out, body, opts.hc ? [0, 0, 0] : def.ink ?? [58, 36, 28], Math.max(0.7, width * scale), def.line === 0 ? 0 : opts.hc ? 1 : 0.9);
  if (def.over) def.over(out);
  const data = new Uint32Array(w * h), p = out.px;
  for (let i = 0; i < w * h; i++) {
    const a = p[i * 4 + 3];
    if (a <= 0.004) continue;
    const k = 1 / a;
    data[i] = ((Math.min(255, Math.round(a * 255)) << 24) | (Math.min(255, Math.round(p[i * 4 + 2] * k)) << 16) | (Math.min(255, Math.round(p[i * 4 + 1] * k)) << 8) | Math.min(255, Math.round(p[i * 4] * k))) >>> 0;
  }
  return raFinish(w, h, ox, oy, data);
}

const raCache = new Map();
const RA_CACHE_MAX = 600;
function raSprite(key, scale, opts, make) {
  const k = `${key}@${scale}${opts.hc ? 'h' : ''}${opts.mirror ? 'm' : ''}${opts.cb ? 'c' : ''}`;
  let s = raCache.get(k);
  if (s) return s;
  s = raRender(make(), scale, opts);
  raCache.set(k, s);
  if (raCache.size > RA_CACHE_MAX) raCache.delete(raCache.keys().next().value);
  return s;
}

function raOver(dst, i, v) {
  const a = v >>> 24;
  if (a === 255) { dst[i] = v; return; }
  if (a === 0) return;
  const d = dst[i], n = 255 - a;
  const r = ((v & 255) * a + (d & 255) * n + 127) / 255 | 0, g = (((v >>> 8) & 255) * a + ((d >>> 8) & 255) * n + 127) / 255 | 0, b = (((v >>> 16) & 255) * a + ((d >>> 16) & 255) * n + 127) / 255 | 0;
  dst[i] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
}

function raBlit(buf, s, x, y, hide = null) {
  const dst = new Uint32Array(buf.data.buffer, buf.data.byteOffset, buf.width * buf.height), x0 = x + s.ox, y0 = y + s.oy;
  for (let r = Math.max(0, -y0), end = Math.min(s.h, buf.height - y0); r < end; r++) {
    const a = Math.max(s.span[2 * r], -x0), b = Math.min(s.span[2 * r + 1], buf.width - x0);
    let di = (y0 + r) * buf.width + x0 + a, si = r * s.w + a;
    for (let c = a; c < b; c++, di++, si++) {
      const v = s.data[si];
      if (v >>> 24 === 0 || (hide && hide(x0 + c, y0 + r))) continue;
      raOver(dst, di, v);
    }
  }
}

// styles/cache.js
const DEFAULT_A11Y = { reducedMotion: false, highContrast: false, cbSafe: false };
const normalizeA11y = (a = {}) => ({ reducedMotion: !!a.reducedMotion, highContrast: !!a.highContrast, cbSafe: !!a.cbSafe });

function cacheKey({ styleId, seed, phase, restoration, a11y, features, returned, house, cut }) {
  const a = normalizeA11y(a11y);
  return hashParts(styleId, seed | 0, phase | 0, restoration | 0, (a.reducedMotion ? 1 : 0) | (a.highContrast ? 2 : 0) | (a.cbSafe ? 4 : 0), JSON.stringify(features ?? null), (returned ?? []).join(','), ...(house ? ['house', house | 0] : []), ...(cut?.length ? ['cut', cut.join(';')] : [])).toString(16); // the house tier (HO9, HO10) is part of the key (D15) and leaves a plain village's key as it was
}

function createBakeCache(bakeFn, capacity = 8) {
  const entries = new Map();
  const cache = {
    bakes: 0,
    get(params) {
      const key = cacheKey(params);
      if (entries.has(key)) { const v = entries.get(key); entries.delete(key); entries.set(key, v); return v; }
      const buf = bakeFn(params.styleId, params);
      cache.bakes++;
      entries.set(key, buf);
      if (entries.size > capacity) entries.delete(entries.keys().next().value);
      return buf;
    },
  };
  return cache;
}

// styles/draw.js
function fillEllipse(b, cx, cy, rx, ry, c) {
  for (let dy = -ry; dy <= ry; dy++) {
    const w = Math.floor((rx * Math.sqrt(1 - (dy * dy) / (ry * ry + 1e-9)) + 0.5));
    fillRect(b, cx - w, cy + dy, 2 * w + 1, 1, c);
  }
}

function fillTriangle(b, x0, y0, x1, y1, x2, y2, c) {
  const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
  for (let y = minY; y <= maxY; y++) {
    const xs = [];
    for (const [ax, ay, bx, by] of [[x0, y0, x1, y1], [x1, y1, x2, y2], [x2, y2, x0, y0]]) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + Math.floor(((y - ay) * (bx - ax)) / (by - ay)));
    }
    if (xs.length >= 2) fillRect(b, Math.min(...xs), y, Math.abs(xs[0] - xs[1]) + 1, 1, c);
  }
}

function hash3(a, x, y) {
  let h = Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(x | 0, 0x85ebca6b) ^ Math.imul(y | 0, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return h >>> 0;
}

function noise2(seed, x, y, cell) {
  const ix = Math.floor(x / cell), iy = Math.floor(y / cell);
  const fx = Math.floor(((x - ix * cell) * 256) / cell), fy = Math.floor(((y - iy * cell) * 256) / cell);
  const sx = (fx * fx * (768 - 2 * fx)) >> 16, sy = (fy * fy * (768 - 2 * fy)) >> 16;
  const v = (i, j) => hash3(seed, i, j) >>> 24;
  const top = v(ix, iy) + (((v(ix + 1, iy) - v(ix, iy)) * sx) >> 8);
  const bot = v(ix, iy + 1) + (((v(ix + 1, iy + 1) - v(ix, iy + 1)) * sx) >> 8);
  return top + (((bot - top) * sy) >> 8);
}

function ridge(seed, width, base, amp, cell) {
  const ys = new Int32Array(width);
  for (let x = 0; x < width; x++) ys[x] = base - ((noise2(seed, x, 0, cell) * amp) >> 8);
  return ys;
}

function fillBelow(b, ys, c, bottom = b.height) {
  for (let x = 0; x < ys.length && x < b.width; x++) fillRect(b, x, ys[x], 1, bottom - ys[x], c);
}

function vGradient(b, y0, y1, c0, c1) {
  for (let y = y0; y < y1; y++) {
    const t = Math.floor(((y - y0) * 256) / Math.max(1, y1 - y0 - 1));
    fillRect(b, 0, y, b.width, 1, [0, 1, 2].map((i) => c0[i] + (((c1[i] - c0[i]) * t) >> 8)));
  }
}

function tint(b, c, t, y0 = 0, y1 = b.height) {
  const d = b.data;
  for (let i = y0 * b.width * 4; i < y1 * b.width * 4; i += 4) for (let k = 0; k < 3; k++) d[i + k] += ((c[k] - d[i + k]) * t) >> 8;
}

function boxBlur(b, r, rows = b.height) {
  if (r <= 0) return;
  const { width: w, data } = b;
  const h = rows, row = w * 4, n = 2 * r + 1, half = n >> 1;
  const tmp = new Uint8ClampedArray(row * h);
  for (let y = 0; y < h; y++) { // along each row, data to tmp
    const base = y * row;
    let s0 = 0, s1 = 0, s2 = 0;
    for (let i = -r; i <= r; i++) { const a = base + Math.min(w - 1, Math.max(0, i)) * 4; s0 += data[a]; s1 += data[a + 1]; s2 += data[a + 2]; }
    for (let x = 0, o = base; x < w; x++, o += 4) {
      tmp[o] = Math.floor((s0 + half) / n); tmp[o + 1] = Math.floor((s1 + half) / n); tmp[o + 2] = Math.floor((s2 + half) / n);
      const a = base + (x + r + 1 < w ? x + r + 1 : w - 1) * 4, z = base + (x > r ? x - r : 0) * 4;
      s0 += data[a] - data[z]; s1 += data[a + 1] - data[z + 1]; s2 += data[a + 2] - data[z + 2];
    }
  }
  const sum = new Int32Array(row); // down the columns, tmp to data: one running sum for each column and channel
  for (let i = -r; i <= r; i++) { const a = Math.min(h - 1, Math.max(0, i)) * row; for (let k = 0; k < row; k++) sum[k] += tmp[a + k]; }
  for (let y = 0; y < h; y++) {
    const o = y * row, a = (y + r + 1 < h ? y + r + 1 : h - 1) * row, z = (y > r ? y - r : 0) * row;
    for (let k = 0; k < row; k += 4) {
      data[o + k] = Math.floor((sum[k] + half) / n); data[o + k + 1] = Math.floor((sum[k + 1] + half) / n); data[o + k + 2] = Math.floor((sum[k + 2] + half) / n);
      sum[k] += tmp[a + k] - tmp[z + k]; sum[k + 1] += tmp[a + k + 1] - tmp[z + k + 1]; sum[k + 2] += tmp[a + k + 2] - tmp[z + k + 2];
    }
  }
}

function speckle(b, seed, densityPermille, colours, x0 = 0, y0 = 0, w = b.width, h = b.height) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const hv = hash3(seed, x, y);
    if (hv % 1000 < densityPermille) setPx(b, x, y, colours[(hv >>> 12) % colours.length]);
  }
}

function roughen(b, seed, amp, cell) {
  const src = new Uint8ClampedArray(b.data);
  const w = b.width, h = b.height;
  for (let by = 0; by < h; by += 2) for (let bx = 0; bx < w; bx += 2) {
    const dx = ((noise2(seed, bx, by, cell) * (2 * amp + 1)) >> 8) - amp;
    const dy = ((noise2(seed + 1, bx, by, cell) * (2 * amp + 1)) >> 8) - amp;
    for (let y = by; y < by + 2 && y < h; y++) for (let x = bx; x < bx + 2 && x < w; x++) {
      const sx = Math.min(w - 1, Math.max(0, x + dx)), sy = Math.min(h - 1, Math.max(0, y + dy));
      const i = (y * w + x) * 4, j = (sy * w + sx) * 4;
      b.data[i] = src[j]; b.data[i + 1] = src[j + 1]; b.data[i + 2] = src[j + 2];
    }
  }
}

function drawLine(b, x0, y0, x1, y1, c) {
  let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), err = dx + dy;
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  for (;;) {
    setPx(b, x0, y0, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

function fillPolyShaded(b, pts, fn) {
  let minY = Infinity, maxY = -Infinity;
  for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  for (let y = Math.max(0, minY); y <= Math.min(b.height - 1, maxY); y++) {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
      if (ay === by) { if (ay === y) { lo = Math.min(lo, ax, bx); hi = Math.max(hi, ax, bx); } continue; }
      if ((ay <= y && by >= y) || (by <= y && ay >= y)) {
        const x = ax + ((y - ay) * (bx - ax)) / (by - ay);
        lo = Math.min(lo, Math.floor(x)); hi = Math.max(hi, Math.ceil(x));
      }
    }
    for (let x = Math.max(0, lo); x <= Math.min(b.width - 1, hi); x++) {
      const c = fn(x, y), i = (y * b.width + x) * 4;
      b.data[i] = c[0]; b.data[i + 1] = c[1]; b.data[i + 2] = c[2];
    }
  }
}

function softBlob(b, cx, cy, rx, ry, a, tintC = null) {
  for (let y = Math.max(0, cy - ry); y <= Math.min(b.height - 1, cy + ry); y++) for (let x = Math.max(0, cx - rx); x <= Math.min(b.width - 1, cx + rx); x++) {
    const d = ((x - cx) * (x - cx) * 256) / (rx * rx) + ((y - cy) * (y - cy) * 256) / (ry * ry);
    if (d >= 256) continue;
    const f = ((256 - d) * (256 - d)) >> 8; // 0..256, smooth
    const k = (a * f) / 256000;
    const i = (y * b.width + x) * 4;
    for (let c = 0; c < 3; c++) b.data[i + c] = tintC ? b.data[i + c] + (tintC[c] - b.data[i + c]) * Math.max(0, -k) : b.data[i + c] * (1 - k);
  }
}

function isoBox(b, cx, cy, hw, hpx, cols, line = null) {
  const hh = hw >> 1;
  const top = [[cx, cy - hpx - hh], [cx + hw, cy - hpx], [cx, cy - hpx + hh], [cx - hw, cy - hpx]];
  const left = [[cx - hw, cy - hpx], [cx, cy - hpx + hh], [cx, cy + hh], [cx - hw, cy]];
  const right = [[cx, cy - hpx + hh], [cx + hw, cy - hpx], [cx + hw, cy], [cx, cy + hh]];
  const face = (pts, c, vert) => fillPolyShaded(b, pts, (x, y) => { const t = vert ? (y - (cy - hpx - hh)) / (hpx + 2 * hh) : 0; const k = vert ? 1.06 - 0.22 * t : 1; return [c[0] * k, c[1] * k, c[2] * k].map((v) => Math.max(0, Math.min(255, v | 0))); });
  face(left, cols.left, true); face(right, cols.right, true); face(top, cols.top, false);
  if (line) for (const poly of [top, left, right]) for (let i = 0; i < poly.length; i++) drawLine(b, poly[i][0], poly[i][1], poly[(i + 1) % poly.length][0], poly[(i + 1) % poly.length][1], line);
  return { x: cx - hw, y: cy - hpx - hh, w: 2 * hw, h: hpx + 2 * hh };
}

// styles/backdrops.js
const BACKDROP_LAND = new WeakMap();
const backdropLandOf = (buf) => BACKDROP_LAND.get(buf) ?? null;
const keepBackdropLand = (buf, land) => { BACKDROP_LAND.set(buf, land); };

const BACKDROP_FLAT = Object.freeze({ mekong: [240, 232, 210], sapa: [200, 220, 232], hue: [240, 222, 178] });

const bdWords = (b) => new Uint32Array(b.data.buffer, b.data.byteOffset, b.width * b.height); // one opaque little-endian word per pixel, as the lighting writes
const bdWord = (c) => (0xff000000 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
function bdFill(b, y0, y1, c) { bdWords(b).fill(bdWord(c), y0 * b.width, y1 * b.width); }
function bdGradient(b, y1, c0, c1) {
  for (let y = 0; y < y1; y++) { const t = Math.floor((y * 256) / (y1 - 1)); bdFill(b, y, y + 1, [0, 1, 2].map((i) => c0[i] + (((c1[i] - c0[i]) * t) >> 8))); }
}

function bdSpan(b, land, x0, x1, y, c) {
  if (y < 0 || y >= b.height) return;
  const a = Math.max(0, x0), z = Math.min(b.width, x1);
  if (z <= a) return;
  bdWords(b).fill(bdWord(c), y * b.width + a, y * b.width + z);
  land.fill(1, y * b.width + a, y * b.width + z);
}
function bdRect(b, land, x0, y0, x1, y1, c) { for (let y = y0; y < y1; y++) bdSpan(b, land, x0, x1, y, c); }

function bdSoft(b, land, x, y, c, cov) {
  if (x < 0 || y < 0 || x >= b.width || y >= b.height || cov <= 0.02) return;
  const d = b.data, i = (y * b.width + x) * 4, a = Math.min(256, (cov * 256) | 0);
  for (let k = 0; k < 3; k++) d[i + k] += ((c[k] - d[i + k]) * a) >> 8;
  if (cov >= 0.4) land[y * b.width + x] = 1;
}

function bdPoly(b, land, pts, c) {
  let y0 = Infinity, y1 = -Infinity, x0 = Infinity, x1 = -Infinity;
  for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); }
  const left = Math.floor(x0), cov = new Float32Array(Math.ceil(x1) - left + 2);
  for (let y = Math.floor(y0); y < y1; y++) {
    cov.fill(0);
    for (let sub = 0; sub < 4; sub++) {
      const at = y + (sub + 0.5) / 4, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= at && by > at) || (by <= at && ay > at)) xs.push(ax + ((at - ay) * (bx - ax)) / (by - ay) - left);
      }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = xs[i], z = xs[i + 1], fa = Math.floor(a), fz = Math.floor(z);
        if (fa === fz) { cov[fa] += (z - a) / 4; continue; }
        cov[fa] += (fa + 1 - a) / 4;
        for (let x = fa + 1; x < fz; x++) cov[x] += 0.25;
        cov[fz] += (z - fz) / 4;
      }
    }
    for (let x = 0; x < cov.length; x++) {
      if (cov[x] < 0.999) { bdSoft(b, land, left + x, y, c, cov[x]); continue; }
      let z = x + 1; while (z < cov.length && cov[z] >= 0.999) z++;
      bdSpan(b, land, left + x, left + z, y, c);
      x = z - 1;
    }
  }
}

function bdLand(b, land, ys, c, bottom = b.height) {
  const px = bdWords(b), v = bdWord(c), w = b.width;
  let top = bottom;
  for (let x = 0; x < w; x++) top = Math.min(top, Math.max(0, ys[x]));
  for (let y = top; y < bottom; y++) for (let x = 0, i = y * w; x < w; x++, i++) if (y >= ys[x]) { px[i] = v; land[i] = 1; }
  for (let x = 0; x < w; x++) {
    const y = ys[x], l = ys[x > 0 ? x - 1 : x], r = ys[x < w - 1 ? x + 1 : x];
    if (y > bottom) continue;
    const up = Math.min(y - l, y - r), rise = Math.max(y - l, y - r); // how much higher the neighbours stand
    if (rise > 0) bdSoft(b, land, x, y - 1, c, up > 0 ? 0.7 : 0.45);
    if (rise > 1) bdSoft(b, land, x, y - 2, c, 0.18);
  }
}

function bdCrest(width, seed, base, amp, cell, peaks = []) {
  const ys = ridge(seed, width, base, amp, cell);
  for (let x = 0; x < width; x++) {
    let up = 0;
    for (const [at, h, w] of peaks) { const d = (x - at) / w, k = 1 / (1 + d * d); up += h * k * k; }
    ys[x] -= Math.round(up);
  }
  return ys;
}

function bdMist(b, seed, cy, ry, c, a) {
  const d = b.data;
  for (let x = 0; x < b.width; x++) {
    const mid = cy + (((noise2(seed, x, 0, 150) - 128) * ry) >> 8), k = 96 + (noise2(seed + 1, x, 0, 110) * 5) / 8;
    for (let dy = -ry; dy <= ry; dy++) {
      const y = mid + dy;
      if (y < 0 || y >= b.height) continue;
      const t = (a * k * (ry * ry - dy * dy)) / (256 * ry * ry), j = (y * b.width + x) * 4;
      for (let i = 0; i < 3; i++) d[j + i] += ((c[i] - d[j + i]) * t) >> 8;
    }
  }
}

function bdRipples(b, land, from, c, step, gap, len) {
  for (let y = from, k = 0; y < b.height - 3; y += step + k * 2, k++) for (let x = ((k * 131) % gap) - 80; x < b.width; x += gap + (k % 3) * 50) bdRect(b, land, x, y, x + len + (k % 4) * 14, y + 3, c);
}

function bdReflect(b, land, x, wide, y, c, n = 5) {
  for (let i = 0; i < n; i++) { const w = wide - (wide * i) / (n + 1) | 0; bdRect(b, land, x - w, y + 6 + i * 11, x + w, y + 9 + i * 11, c); }
}


function bdPalm(b, land, x, base, h, lean, c) {
  const tx = x + lean, ty = base - h, w = Math.max(3, h >> 5), mx = x + ((lean * 2) / 5 | 0), my = base - ((h * 11) / 20 | 0);
  bdPoly(b, land, [[x - w - 1, base], [mx - w, my], [tx - w, ty], [tx + w, ty], [mx + w, my], [x + w + 1, base]], c);
  for (const [dx, dy] of [[-100, 25], [-80, -30], [-20, -55], [45, -45], [95, -5], [75, 45]]) {
    const L = (h * 42) / 100, ex = tx + Math.round((dx * L) / 100), ey = ty + Math.round((dy * L) / 100 + L / 4);
    const qx = tx + Math.round((dx * L * 55) / 10000), qy = ty + Math.round((dy * L * 75) / 10000) - 3;
    bdPoly(b, land, [[tx, ty], [qx, qy - 6], [ex, ey], [qx, qy + 6]], c);
  }
}

function bdNipa(b, land, x, base, h, c) {
  for (const d of [-90, -55, -20, 15, 50, 85]) {
    const ex = x + ((d * h) / 100 | 0), ey = base - Math.round(h * (1.05 - Math.abs(d) * 0.0045)), mx = x + ((d * h * 45) / 10000 | 0);
    bdPoly(b, land, [[x - 4, base], [mx - 3, base - (h * 7 / 10 | 0)], [ex, ey], [mx + 4, base - (h * 11 / 20 | 0)], [x + 4, base]], c);
  }
}

function bdMekong(b, land, a11y) {
  const W = b.width, H = b.height, HOR = 232;
  bdGradient(b, HOR, [242, 238, 220], [234, 226, 202]);
  bdDisc(b, W - 157, 153, 52, [240, 196, 150]); // the village's sun hangs over the map's top right corner (the camera scrolls past it)
  bdDisc(b, W - 157, 153, 45, a11y.cbSafe ? [226, 140, 40] : [218, 90, 60]);
  for (let y = HOR; y < H; y++) { // the wide, still river, cooler towards the viewer
    const t = ((y - HOR) * 256) / (H - HOR);
    bdSpan(b, land, 0, W, y, [214 - ((32 * t) >> 8), 222 - ((20 * t) >> 8), 208]);
  }
  bdLand(b, land, bdCrest(W, 21, HOR - 8, 16, 28), [194, 206, 180], HOR + 2); // the far cajuput (tram) forest
  const far = [178, 193, 162];
  for (const [x, h, l] of [[88, 52, -8], [250, 50, 8], [292, 66, -7], [372, 40, 6], [868, 46, -5], [912, 62, 8], [1190, 70, -12]]) bdPalm(b, land, x, HOR, h, l, far);
  bdMist(b, 31, HOR, 14, [236, 232, 210], 176);
  const bank = [164, 184, 142], palm = [140, 164, 122], nipa = [130, 156, 114];
  const shore = (x0, x1, y) => bdPoly(b, land, [[x0, y], [x0 + 30, y - 9], [x1 - 40, y - 7], [x1, y], [x1 - 50, y + 4], [x0 + 20, y + 4]], bank);
  shore(-40, 400, 278);
  shore(860, W + 40, 282);
  for (const [x, h, l] of [[48, 100, 16], [216, 72, -10], [272, 112, 18], [330, 84, -14], [952, 108, -18], [1010, 76, 12], [1205, 110, -20]]) bdPalm(b, land, x, x < 600 ? 273 : 277, h, l, palm);
  for (const [x, h] of [[24, 30], [110, 34], [196, 26], [246, 32], [300, 26], [356, 30], [904, 28], [966, 34], [1040, 24], [1190, 34], [1228, 28]]) bdNipa(b, land, x, x < 600 ? 280 : 284, h, nipa);
  bdRipples(b, land, HOR + 12, [234, 238, 226], 16, 250, 50);
  for (const [x, wide] of [[270, 30], [330, 22], [956, 30], [60, 26], [1196, 26]]) bdReflect(b, land, x, wide, x < 600 ? 278 : 282, [170, 188, 154], 4);
}


function bdSapa(b, land) {
  const W = b.width, H = b.height;
  bdGradient(b, 340, [170, 200, 224], [230, 236, 234]);
  const SEA = 395; // from this row down the cloud sea below covers everything, so nothing under it is painted twice
  bdFill(b, 340, SEA, [230, 236, 234]);
  bdLand(b, land, bdCrest(W, 41, 222, 26, 90, [[318, 118, 84], [176, 58, 70], [914, 92, 92], [1100, 66, 100]]), [164, 181, 208], SEA);
  bdMist(b, 43, 204, 18, [236, 240, 240], 190);
  const mid = bdCrest(W, 47, 270, 18, 70, [[60, 62, 100], [262, 68, 74], [420, 34, 70], [856, 46, 66], [990, 62, 80], [1215, 78, 130]]);
  bdLand(b, land, mid, [138, 165, 186], SEA);
  const terrace = [170, 196, 172];
  for (let k = 1; k <= 7; k++) { // terraces: contour lines that follow the slope, fainter downhill
    const t = 234 - k * 21, wob = ridge(50 + k, W, 0, 6, 60);
    for (let x = 0; x < W; x++) {
      const y = Math.round(mid[x] * (1 - k * 0.07) + (270 + k * 15) * (k * 0.07)) + k * 9 + wob[x];
      for (let yy = Math.max(mid[x], y); yy < y + 6 && yy < SEA; yy++) {
        const j = (yy * W + x) * 4;
        for (let i = 0; i < 3; i++) b.data[j + i] += ((terrace[i] - b.data[j + i]) * t) >> 8;
      }
    }
  }
  bdMist(b, 53, 284, 18, [238, 242, 242], 190);
  bdLand(b, land, bdCrest(W, 59, 344, 22, 80, [[0, 60, 150], [250, 26, 90], [1000, 30, 90], [W, 66, 170]]), [120, 150, 148], SEA);
  bdMist(b, 61, 354, 30, [232, 238, 238], 208);
  const d = b.data;
  for (let y = 362; y < H; y++) { // the valley under the village is a sea of cloud; the foot of the ridges fades into its top rows
    const t = Math.min(256, ((y - 362) * 256) / 100) | 0, keep = 256 - (y - 362) * 7, r = 200 + ((22 * t) >> 8), g = 214 + ((16 * t) >> 8);
    if (keep <= 26) { bdFill(b, y, y + 1, [r, g, g]); continue; }
    for (let j = y * W * 4, end = j + W * 4; j < end; j += 4) { d[j] = r + (((d[j] - r) * keep) >> 8); d[j + 1] = g + (((d[j + 1] - g) * keep) >> 8); d[j + 2] = g + (((d[j + 2] - g) * keep) >> 8); }
  }
  land.fill(1, 362 * W);
  for (let y = 430, k = 0; y < H; y += 66, k++) bdMist(b, 67 + k, y, 26, [238, 242, 240], 160);
}


function bdHue(b, land, a11y) {
  const W = b.width, H = b.height, HOR = 254;
  bdGradient(b, HOR, [226, 190, 122], [246, 232, 198]);
  bdLand(b, land, bdCrest(W, 71, HOR - 30, 22, 110, [[470, 14, 90]]), [216, 190, 160], HOR); // the far western hills
  bdPoly(b, land, [[132, HOR], [178, 222], [224, 188], [252, 173], [280, 167], [352, 168], [380, 176], [412, 194], [456, 227], [502, HOR]], [180, 150, 132]);
  for (let x = 232, k = 0; x <= 396; x += 11, k++) bdClump(b, land, x, 170 + (Math.abs(x - 312) >> 4) + (k % 3), 8 + (k % 2) * 2, 6 + (k % 3), [162, 136, 118]);
  bdMist(b, 73, HOR - 3, 14, [244, 228, 196], 176);
  const C = [172, 120, 102], CAP = [200, 154, 128], SHADE = [148, 100, 92];
  bdRect(b, land, 826, HOR - 21, W, HOR, C);
  bdRect(b, land, 826, HOR - 21, W, HOR - 19, CAP);
  for (let x = 826; x < W; x += 20) bdPoly(b, land, [[x, HOR - 21], [x + 1, HOR - 26], [x + 3, HOR - 28], [x + 8, HOR - 28], [x + 10, HOR - 26], [x + 11, HOR - 21]], C);
  for (const [x0, x1, lo, up] of [[872, 968, 18, 38], [888, 952, 38, 52], [903, 937, 52, 64]]) {
    bdPoly(b, land, [[x0, HOR - lo], [x0 + 6, HOR - up], [x1 - 6, HOR - up], [x1, HOR - lo]], C);
    bdPoly(b, land, [[x1 - 16, HOR - lo], [x1 - 14, HOR - up], [x1 - 6, HOR - up], [x1, HOR - lo]], SHADE);
    bdPoly(b, land, [[x0 + 3, HOR - up + 1], [x0 + 5, HOR - up - 3], [x1 - 5, HOR - up - 3], [x1 - 3, HOR - up + 1]], CAP);
  }
  bdPoly(b, land, [[915.5, HOR - 64], [918.5, HOR - 128], [921.5, HOR - 128], [924.5, HOR - 64]], C);
  bdClump(b, land, 920, HOR - 130, 3, 3, CAP);
  const flag = a11y.cbSafe ? [214, 112, 20] : [184, 84, 68], fold = a11y.cbSafe ? [188, 92, 20] : [160, 68, 60];
  bdPoly(b, land, [[921, HOR - 127], [931, HOR - 129], [942, HOR - 124], [953, HOR - 124], [966, HOR - 121], [955, HOR - 114], [944, HOR - 112], [933, HOR - 108], [921, HOR - 106]], flag);
  bdPoly(b, land, [[931, HOR - 129], [942, HOR - 124], [944, HOR - 112], [933, HOR - 108], [936, HOR - 119]], fold);
  for (let x = 836, k = 0; x < W; x += 38, k++) bdClump(b, land, x + ((k * 7) % 11), HOR - 3, 15, 8, [164, 142, 112]);
  for (let y = HOR; y < H; y++) { // the river
    const t = ((y - HOR) * 256) / (H - HOR);
    bdSpan(b, land, 0, W, y, [224 - ((34 * t) >> 8), 204 - ((46 * t) >> 8), 178 - ((28 * t) >> 8)]);
  }
  bdReflect(b, land, 316, 150, HOR, [196, 164, 144], 6);
  bdReflect(b, land, 920, 70, HOR, [194, 154, 134], 6);
  bdRipples(b, land, HOR + 14, [250, 226, 164], 20, 300, 40);
}

function bdClump(b, land, cx, cy, rx, ry, c) {
  for (let dy = -ry; dy <= ry; dy++) {
    const half = rx * Math.sqrt(1 - (dy * dy) / (ry * ry + 1)), w = Math.floor(half);
    bdSpan(b, land, cx - w, cx + w + 1, cy + dy, c);
    for (const x of [cx - w - 1, cx + w + 1]) bdSoft(b, land, x, cy + dy, c, half - w);
  }
}

function bdDisc(b, cx, cy, r, c) {
  for (let y = cy - r - 1; y <= cy + r + 1; y++) for (let x = cx - r - 1; x <= cx + r + 1; x++) {
    const cov = Math.max(0, Math.min(1, r + 0.5 - Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy))));
    if (cov <= 0) continue;
    const j = (y * b.width + x) * 4;
    for (let k = 0; k < 3; k++) b.data[j + k] += ((c[k] - b.data[j + k]) * ((cov * 256) | 0)) >> 8;
  }
}

const BACKDROP_DRAWERS = { mekong: bdMekong, sapa: bdSapa, hue: bdHue };

function drawBackdrop(id, buf, a11y) {
  const land = new Uint8Array(buf.width * buf.height);
  if (a11y.highContrast) bdFill(buf, 0, buf.height, BACKDROP_FLAT[id]);
  else BACKDROP_DRAWERS[id](buf, land, a11y);
  return land;
}

function flattenSky(buf, depth, c) {
  for (let i = 0; i < depth.length; i++) if (depth[i] === 0) { const j = i * 4; buf.data[j] = c[0]; buf.data[j + 1] = c[1]; buf.data[j + 2] = c[2]; }
}

// styles/color.js
const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const luminance = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
function contrastRatio(a, b) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
const mix = (a, b, t) => [0, 1, 2].map((i) => a[i] + (((b[i] - a[i]) * t) >> 8));
const shade = (c, d) => c.map((v) => Math.max(0, Math.min(255, v + d)));

// styles/world.js
const idx = (x, y) => y * GRID + x;

function blank(kind) {
  const decor = [];
  return { size: GRID, h: new Int8Array(GRID * GRID), kind: Array(GRID * GRID).fill(kind), decor };
}
function pick(rng, list, k) {
  const pool = [...list], out = [];
  while (out.length < k && pool.length) out.push(pool.splice(intBelow(rng, pool.length), 1)[0]);
  return out;
}
const around = (w, x, y, test) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < GRID && ny < GRID && test(w.kind[idx(nx, ny)])) return true; } return false; };
const tiles = (w, f) => { const out = []; for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (f(x, y, w.kind[idx(x, y)], w.h[idx(x, y)])) out.push([x, y]); return out; };
const setT = (w, x, y, kind, h) => { w.kind[idx(x, y)] = kind; w.h[idx(x, y)] = h; };

function counts(p, names) {
  const r = (p.restoration ?? 0) / 1000;
  const f = p.features ?? {};
  return Object.fromEntries(names.map(([n, base, span]) => [n, f[n] ?? base + Math.floor(r * span)]));
}
const has = (p, id) => (p.returned ?? []).includes(id);

function genMekong(p, rng) {
  const w = blank('grass');
  const c = counts(p, [['reed', 4, 20]]);
  const flood = p.phase >= 2;
  MEKONG_MAP.forEach((row, y) => [...row].forEach((ch, x) => { // the terrain is drawn by hand (sim/places.js MEKONG_MAP): river, canals, planks, bank, plaza
    if (ch === '~' || ch === 'c') setT(w, x, y, 'water', -1);
    else if (ch === 'f') setT(w, x, y, flood ? 'water' : 'mud', flood ? -1 : 0);
    else if (ch === 'm') setT(w, x, y, 'mud', 0);
    else if (ch === '=') setT(w, x, y, 'pier', 0);
    else if (ch === 'P') setT(w, x, y, 'ground', 0);
  }));
  const beds = MEKONG_SCENERY.reedBeds;
  for (const [x, y] of pick(rng, beds.concat(beds), Math.min(c.reed, beds.length * 2))) if (!p.cut?.includes(`${x},${y}`)) w.decor.push({ gx: x, gy: y, kind: 'reed', n: 5 }); // a cut bed is bare until next season (sim/commons.js)
  for (const [x, y] of MEKONG_SCENERY.houses) w.decor.push({ gx: x, gy: y, kind: 'house' });
  for (const [x, y] of MEKONG_SCENERY.trees) w.decor.push({ gx: x, gy: y, kind: 'tree', n: 1 });
  for (const [x, y] of MEKONG_SCENERY.boats) w.decor.push({ gx: x, gy: y, kind: 'boat' });
  for (const [x, y] of pick(rng, MEKONG_SCENERY.bushArea, 9)) w.decor.push({ gx: x, gy: y, kind: 'bush' });
  const wet = tiles(w, (x, y, k) => k === 'water' && !MEKONG_SCENERY.boats.some(([bx, by]) => bx === x && by === y));
  const ducks = (p.returned ?? []).length;
  for (const [x, y] of pick(rng, wet, Math.min(ducks, 4))) w.decor.push({ gx: x, gy: y, kind: 'duck' });
  if (has(p, 'crane')) w.decor.push({ gx: 4, gy: 2, kind: 'crane' });
  return w;
}

const eachChar = (map, paint) => map.forEach((row, y) => [...row].forEach((ch, x) => paint(ch, x, y)));
const put = (w, list, kind, extra = {}) => { for (const [x, y] of list) w.decor.push({ gx: x, gy: y, kind, ...extra }); };

function genHalong(p, rng) {
  const w = blank('water');
  w.h.fill(-1);
  const c = counts(p, [['tree', 3, 18]]);
  eachChar(HALONG_MAP, (ch, x, y) => {
    if (ch === 'K') setT(w, x, y, 'rock', 3 + intBelow(rng, 3));
    else if (ch === 'k') setT(w, x, y, 'rock', 1 + intBelow(rng, 2));
    else if (ch === 'g') setT(w, x, y, 'grass', 0);
    else if (ch === 'P') setT(w, x, y, 'ground', 0);
    else if (ch === '=') setT(w, x, y, 'pier', 0);
  });
  const rocks = tiles(w, (x, y, k) => k === 'rock');
  const tall = rocks.filter(([x, y]) => HALONG_MAP[y][x] === 'K'); // trees grow on the tall karst at the back only: on the low front rocks they would hide things
  for (const [x, y] of pick(rng, tall, Math.min(c.tree, tall.length))) w.decor.push({ gx: x, gy: y, kind: 'tree', n: 1 });
  put(w, HALONG_SCENERY.houses, 'house', { variant: 'float' });
  put(w, HALONG_SCENERY.boats, 'boat');
  put(w, HALONG_SCENERY.buoys, 'buoy');
  put(w, HALONG_SCENERY.trees, 'tree', { n: 1 });
  if (has(p, 'langur')) w.decor.push({ gx: rocks[0][0], gy: rocks[0][1], kind: 'duck' });
  return w;
}

function genSapa(p, rng) {
  const w = blank('grass');
  const c = counts(p, [['channel', 1, 3], ['forest', 4, 14]]);
  eachChar(SAPA_MAP, (ch, x, y) => {
    if (ch === 'F') setT(w, x, y, 'forest', 3);
    else if (ch === '2' || ch === '1' || ch === '0') setT(w, x, y, 'paddy', +ch);
    else if (ch === 'P') setT(w, x, y, 'ground', 0);
    else if (ch === 'c') setT(w, x, y, 'water', 2);
    else if (ch === 'b') setT(w, x, y, 'water', 1);
    else if (ch === '~') setT(w, x, y, 'water', -1);
    else if (ch === 'H') setT(w, x, y, 'pier', 2);
    else if (ch === '=') setT(w, x, y, 'pier', 0);
  });
  for (const group of SAPA_SCENERY.channels.slice(0, Math.min(c.channel, 4))) for (const [x, y] of group) setT(w, x, y, 'water', w.h[idx(x, y)]);
  const forest = tiles(w, (x, y, k) => k === 'forest' && !(x === 17 && y < 5)); // no trees in front of the church at the corner
  for (const [x, y] of pick(rng, forest, Math.min(c.forest + 6, forest.length))) w.decor.push({ gx: x, gy: y, kind: 'tree', n: 1 });
  put(w, SAPA_SCENERY.houses, 'house');
  put(w, SAPA_SCENERY.trees, 'tree', { n: 1 });
  put(w, SAPA_SCENERY.boulders, 'boulder');
  for (const [x, y] of pick(rng, SAPA_SCENERY.bushArea, 7)) w.decor.push({ gx: x, gy: y, kind: 'bush' });
  if (has(p, 'hawk_eagle')) w.decor.push({ gx: 3, gy: 0, kind: 'crane' });
  return w;
}

function genHue(p, rng) {
  const w = blank('floor');
  const c = counts(p, [['lotus', 2, 8], ['garden', 3, 12]]);
  eachChar(HUE_MAP, (ch, x, y) => {
    if (ch === 'W') setT(w, x, y, 'wall', 2);
    else if (ch === 'L') setT(w, x, y, 'platform', 1);
    else if (ch === '~') setT(w, x, y, 'water', -1);
    else if (ch === '=') setT(w, x, y, 'pier', 0);
    else if (ch === 'P') setT(w, x, y, 'ground', 0);
    else if (ch === 'e') setT(w, x, y, 'earth', 0);
    else if (ch === 'g') setT(w, x, y, 'grass', 0);
  });
  const pond = tiles(w, (x, y, k) => k === 'water' && y < 16);
  for (const [x, y] of pick(rng, pond.concat(pond), Math.min(c.lotus * 2, pond.length * 2))) w.decor.push({ gx: x, gy: y, kind: 'lotus' });
  put(w, HUE_SCENERY.houses, 'house');
  put(w, HUE_SCENERY.lanterns, 'lantern');
  put(w, HUE_SCENERY.trees, 'tree', { n: 1 });
  put(w, HUE_SCENERY.boats, 'boat');
  for (const [x, y] of pick(rng, HUE_SCENERY.bushArea, Math.min(c.garden, HUE_SCENERY.bushArea.length))) w.decor.push({ gx: x, gy: y, kind: 'bush' });
  if (has(p, 'swift')) w.decor.push({ gx: 6, gy: 3, kind: 'crane' });
  return w;
}

const LANDMARK_GROUND = { mekong: ['grass', 0], sapa: ['grass', 2], hue: ['floor', 0] };

const GENERATORS = { mekong: genMekong, halong: genHalong, sapa: genSapa, hue: genHue };

function makeWorld(regionId, p = {}) {
  const params = { seed: 1, phase: 0, restoration: 0, ...p };
  const w = GENERATORS[regionId](params, stream(params.seed, regionId, params.phase, 'world'));
  for (const [x, y] of sandTiles(regionId)) setT(w, x, y, 'sand', 0); // a shingle spit against the pier
  for (const { x, y } of laidTiles(regionId)) setT(w, x, y, 'pier', 0); // a raft bed or a lotus pot floats on the water against a plank pier: a flat floor the villager can stand on (phase 4)
  for (const [x, y] of SPOT_TILES) { setT(w, x, y, 'ground', 0); }
  const mark = LANDMARKS[regionId];
  if (BOOTH_PIERS[regionId]) for (const b of boothsOf(regionId).filter((o) => !o.onSite)) for (const [x, y] of b.id === 'travel' ? [b.front] : [[b.gx, b.gy], b.front]) if (w.kind[idx(x, y)] === 'water') setT(w, x, y, 'pier', 0); // floating stalls
  if (LANDMARK_GROUND[regionId]) for (const [x, y] of mark.tiles) setT(w, x, y, ...LANDMARK_GROUND[regionId]);
  const reserved = [...reservedTiles(regionId), ...mark.tiles, ...landTiles(regionId), ...fishTiles(regionId), ...fishWaterTiles(regionId)]; // fishing: no scenery on a spot or where its float lands (phase 3)
  w.decor = w.decor.filter((d) => !reserved.some(([x, y]) => x === d.gx && y === d.gy));
  for (const s of stationsOf(regionId)) w.decor.push({ gx: s.gx, gy: s.gy, kind: 'station', station: s.kind, variant: s.craft ?? null });
  for (const b of boothsOf(regionId).filter((o) => !o.onSite)) w.decor.push({ gx: b.gx, gy: b.gy, kind: 'booth', variant: b.id === 'travel' ? TRAVEL_STYLE[regionId] : b.id });
  for (const [x, y] of mark.tiles) w.decor.push(x === mark.anchor[0] && y === mark.anchor[1] ? { gx: x, gy: y, kind: 'landmark', variant: regionId, depthRank: tileRank(...mark.tiles[0]) } : { gx: x, gy: y, kind: 'footprint' });
  return w;
}
const worldIndex = idx;

// styles/iso.js
const FRAME_W = 960;
const FRAME_H = 540;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const scaleC = (c, k) => [clamp((c[0] * k) | 0, 0, 255), clamp((c[1] * k) | 0, 0, 255), clamp((c[2] * k) | 0, 0, 255)];

const FACE_LIGHT = { top: 1.0, left: 0.8, right: 0.58 };

const DEPTH = new WeakMap();
const depthMapOf = (buf) => DEPTH.get(buf) ?? null;

function renderWorld(buf, world, look, ctx) {
  const depth = ctx.depth ?? null;
  const px32 = new Uint32Array(buf.data.buffer, buf.data.byteOffset, buf.width * buf.height); // one 32-bit word per pixel: a cheap whole-pixel compare
  const scratch = new Uint32Array(depth ? 65 * 440 : 0); // one tile's columns, as many rows as the tallest bank
  const peakAt = (x, y) => (look.peak && ctx.scenery ? look.peak(world.kind[worldIndex(x, y)], world.h[worldIndex(x, y)], x, y) : null);
  const H = (x, y) => (x < 0 || y < 0 || x >= GRID || y >= GRID ? -3 : peakAt(x, y) ? -1 : world.h[worldIndex(x, y)]);
  const decorAt = new Map();
  for (const d of world.decor) { const k = d.gy * GRID + d.gx; (decorAt.get(k) ?? decorAt.set(k, []).get(k)).push(d); }
  for (const [gx, gy] of tileOrder(GRID)) {
    const i = worldIndex(gx, gy), peak = peakAt(gx, gy), h = peak ? -1 : world.h[i], kind = peak ? 'water' : world.kind[i]; // a peak (Hạ Long karst) is a standing drawing on a tile of water
    const [cx, cy] = project(gx, gy, h);
    const here = decorAt.get(gy * GRID + gx);
    let zx0 = 0, zx1 = 0, zy0 = 0, zy1 = 0;
    if (depth) { // the rows this tile can touch: snapshot them to find out afterwards which pixels it changed
      zx0 = Math.max(0, cx - 32); zx1 = Math.min(buf.width, cx + 33);
      zy0 = Math.max(0, cy - 17); zy1 = Math.min(buf.height, cy + 18 + 16 * Math.max(0, h - H(gx, gy + 1), h - H(gx + 1, gy)));
      for (let y = zy0; y < zy1; y++) scratch.set(px32.subarray(y * buf.width + zx0, y * buf.width + zx1), (y - zy0) * 65);
    }
    const base = look.tile(kind, gx, gy, ctx);
    const sideBase = look.side ? look.side(kind, gx, gy, ctx) : base;
    const dL = h - H(gx, gy + 1), dR = h - H(gx + 1, gy);
    if (dL > 0) {
      const hp = dL * 16;
      fillPolyShaded(buf, [[cx - 32, cy], [cx, cy + 16], [cx, cy + 16 + hp], [cx - 32, cy + hp]], (x, y) => look.shade('left', sideBase, ((x - (cx - 32)) * 256) >> 5, clamp(((y - (cy + (x - (cx - 32)) / 2)) * 256) / hp, 0, 256) | 0, ctx));
    }
    if (dR > 0) {
      const hp = dR * 16;
      fillPolyShaded(buf, [[cx, cy + 16], [cx + 32, cy], [cx + 32, cy + hp], [cx, cy + 16 + hp]], (x, y) => look.shade('right', sideBase, ((x - cx) * 256) >> 5, clamp(((y - (cy + 16 - (x - cx) / 2)) * 256) / hp, 0, 256) | 0, ctx));
    }
    const dA = H(gx - 1, gy) - h, dB = H(gx, gy - 1) - h;
    const strength = (d) => (d >= 3 ? 0.55 : d === 2 ? 0.4 : d === 1 ? 0.2 : 0);
    const sA = strength(dA), sB = strength(dB);
    fillPolyShaded(buf, [[cx, cy - 16], [cx + 32, cy], [cx, cy + 16], [cx - 32, cy]], (x, y) => {
      const dx = x - cx, dy = y - cy;
      let c = look.shade('top', base, dx, dy, ctx, x, y);
      const q1 = (-dx * 16 - dy * 32) / 512, q2 = (dx * 16 - dy * 32) / 512;
      const dark = Math.max(sA * clamp((q1 + 0.4) / 1.4, 0, 1), sB * clamp((q2 + 0.4) / 1.4, 0, 1));
      if (dark > 0) c = scaleC(c, 1 - dark);
      return c;
    });
    if (look.outline) {
      const o = typeof look.outline.color === 'function' ? look.outline.color(kind) : look.outline.color;
      const edge = (a, b2, c = o) => drawLine(buf, a[0], a[1], b2[0], b2[1], c);
      const s = look.outline.sides ?? o; // the upright edges of a bank may have their own colour
      if (look.outline.tops !== false && kind !== 'water') { edge([cx - 32, cy], [cx, cy - 16]); edge([cx, cy - 16], [cx + 32, cy]); }
      if (dL > 0) { edge([cx - 32, cy], [cx - 32, cy + dL * 16], s); edge([cx - 32, cy + dL * 16], [cx, cy + 16 + dL * 16], s); edge([cx, cy + 16], [cx, cy + 16 + dL * 16], s); }
      if (dR > 0) { edge([cx + 32, cy], [cx + 32, cy + dR * 16], s); edge([cx + 32, cy + dR * 16], [cx, cy + 16 + dR * 16], s); }
    }
    if (peak) ctx.scenery.push({ key: peak.key, make: peak.make, x: cx, y: project(gx, gy, 0)[1], rank: tileRank(gx, gy) });
    for (const d of here ?? []) { // the standing things of the village are kept apart and drawn over the ground (standScenery, render/mekong.js)
      const own = ctx.sprite(d, ctx.house);
      if (own) ctx.scenery.push({ key: own.key, make: own.make, x: cx, y: peak ? project(gx, gy, world.h[i])[1] : cy, rank: d.depthRank ?? tileRank(gx, gy) }); // what grows on a peak stands on its summit
    }
    if (depth) {
      const rank = tileRank(gx, gy);
      for (let y = zy0; y < zy1; y++) {
        let a = y * buf.width + zx0, o = (y - zy0) * 65;
        for (let x = zx0; x < zx1; x++, a++, o++) if (px32[a] !== scratch[o]) depth[a] = rank;
      }
    }
  }
}


function standScenery(buf, ctx, a11y) {
  buf.scenery = { ground: { width: buf.width, height: buf.height, data: new Uint8ClampedArray(buf.data) }, depth: ctx.depth.slice(), list: ctx.scenery };
  for (const t of ctx.scenery) {
    const s = raSprite(t.key, 1, { hc: a11y.highContrast, cb: a11y.cbSafe }, t.make);
    raBlit(buf, s, t.x, t.y);
    for (let y = 0; y < s.h; y++) for (let x = s.span[2 * y], wy = t.y + s.oy + y; x < s.span[2 * y + 1]; x++) {
      const wx = t.x + s.ox + x;
      if (wx >= 0 && wy >= 0 && wx < buf.width && wy < buf.height && s.data[y * s.w + x] >>> 24 === 255) ctx.depth[wy * buf.width + wx] = t.rank;
    }
  }
}

const BLACK = [0, 0, 0], WHITE = [255, 255, 255];
const hexOf = (cx, cy, hw, hpx) => { const hh = hw >> 1; return [[cx, cy - hpx - hh], [cx + hw, cy - hpx], [cx + hw, cy], [cx, cy + hh], [cx - hw, cy], [cx - hw, cy - hpx]]; };
function strokeHex(b, pts, r, c) {
  for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (let i = 0; i < pts.length; i++) drawLine(b, pts[i][0] + dx, pts[i][1] + dy, pts[(i + 1) % pts.length][0] + dx, pts[(i + 1) % pts.length][1] + dy, c);
}
function groundAround(b, box) {
  const g = 5, pts = [[-g, 0], [box.w + g, 0], [-g, box.h], [box.w + g, box.h], [box.w / 2, -g], [box.w / 2, box.h + g], [-g, box.h / 2], [box.w + g, box.h / 2]]
    .map(([dx, dy]) => getPx(b, Math.round(box.x + dx), Math.round(box.y + dy)));
  return [0, 1, 2].map((i) => Math.round(pts.reduce((a, p) => a + p[i], 0) / pts.length));
}

function createIsoStyle(def) {
  const interactiveSpots = SPOT_TILES.map(([gx, gy]) => project(gx, gy, 0));
  return {
    id: def.id,
    rigId: def.rigId,
    palette: def.palette,
    paletteFor: def.paletteFor,
    tokenPairs: def.tokenPairs,
    interactiveSpots,
    bake(params = {}) {
      const a11y = normalizeA11y(params.a11y);
      const p = { seed: 1, phase: 0, restoration: 0, house: 0, ...params, a11y };
      const world = makeWorld(def.id, p);
      const look = def.look(a11y, p);
      const ctx = { seed: p.seed, phase: p.phase, a11y, world, house: Math.max(0, Math.min(2, p.house | 0)) }; // house: the tree's house tier (HO9, HO10), part of the bake key (D15)
      const buf = createBuffer(WORLD_W, WORLD_H, [0, 0, 0]); // the whole village map: the frame shows a window of it (core/camera.js)
      ctx.depth = new Uint16Array(WORLD_W * WORLD_H);
      ctx.sprite = def.sprite; ctx.scenery = [];
      look.sky(buf, ctx);
      renderWorld(buf, world, look, ctx);
      look.post(buf, ctx);
      standScenery(buf, ctx, a11y);
      DEPTH.set(buf, ctx.depth);
      if (ctx.land) keepBackdropLand(buf, ctx.land); // a regional backdrop (FR-39): the light treats its land as distant land, not sky
      return buf;
    },
    world: (params = {}) => makeWorld(def.id, { seed: 1, phase: 0, restoration: 0, ...params }),
    drawCharacter(b, x, y, a11y, pose) { return def.figure(b, x, y, normalizeA11y(a11y), 'player', pose); },
    drawVillager(b, x, y, a11y, id, pose) { return def.figure(b, x, y, normalizeA11y(a11y), id, pose); },
    drawPanel(b, x, y, w, h, a11y) {
      softBlob(b, x + (w >> 1) + 4, y + (h >> 1) + 6, (w >> 1) + 10, (h >> 1) + 10, 300);
      return def.panel(b, x, y, w, h, normalizeA11y(a11y));
    },
    drawInteractive(b, x, y, a11y) {
      const a = normalizeA11y(a11y);
      const c = def.crate(a);
      softBlob(b, x + 8, y + 5, 22, 8, 300);
      const cy = y + 7;
      if (a.highContrast) { // a halo in black or white (whichever the ground is not) under a thick edge in the other one: at least 3:1 against any scenery
        const ground = groundAround(b, { x: x - 14, y: cy - 21, w: 28, h: 28 });
        const edge = contrastRatio(BLACK, ground) >= contrastRatio(WHITE, ground) ? BLACK : WHITE;
        const hex = hexOf(x, cy, 14, 14);
        strokeHex(b, hex, 3, edge === BLACK ? WHITE : BLACK);
        const box = isoBox(b, x, cy, 14, 14, c.cols, edge);
        strokeHex(b, hex, 1, edge);
        return { ...box, outline: edge, edge: [x - 14, cy - 7] };
      }
      if (c.plate) fillPolyShaded(b, [[x - 14, cy - 32], [x + 14, cy - 32], [x + 24, cy - 20], [x + 24, cy + 6], [x + 14, cy + 17], [x - 14, cy + 17], [x - 24, cy + 6], [x - 24, cy - 20]], () => c.plate);
      const box = isoBox(b, x, cy, 14, 14, c.cols, c.line);
      return { ...box, outline: c.line, edge: [x - 14, cy - 7] };
    },
  };
}

// styles/act-pose.js
const AP_FRAMES = Object.freeze({ cast: 3, wait: 2, bite: 2, catch: 2, water: 2, pick: 2, gather: 2, hoe: 3, chop: 3, hangfish: 2, light: 2, plant: 2, prune: 2, work: 2, sweep: 2, hang: 2, net: 3, fill: 2, sit: 1, bench: 1, sketch: 2, benchsketch: 2 });
const AP_STILL = Object.freeze({ cast: 2, wait: 0, bite: 0, catch: 0, water: 0, pick: 0, gather: 0, hoe: 2, chop: 2, hangfish: 0, light: 0, plant: 0, prune: 0, work: 0, sweep: 0, hang: 0, net: 2, fill: 0, sit: 0, bench: 0, sketch: 0, benchsketch: 0 });

function apTurn(p, o, a) {
  const [c, s] = raTurn(a), x = p[0] - o[0], y = p[1] - o[1];
  return [o[0] + x * c - y * s, o[1] + x * s + y * c];
}

const AP_WOOD = [150, 106, 66], AP_BAMBOO = [206, 166, 98], AP_IRON = [118, 128, 140], AP_CAN = [156, 190, 200], AP_LINE = [238, 242, 236];
const AP_WATER = [150, 206, 236], AP_EARTH = [150, 108, 72], AP_LEAF = [92, 148, 70], AP_GOLD = [226, 180, 62], AP_STRAW = [214, 190, 126], AP_FISH = [176, 196, 206], AP_NET = [226, 222, 204], AP_CLOTH = [238, 230, 206];

const apStand = (s = 0) => [[[-2 - s * 0.5, -7], [-3.6 - s, 0]], [[2 + s * 0.5, -7], [3.6 + s, 0]]];
const apCrouch = () => [[[5, -10], [-3, 0]], [[9, -10], [5, 0]]];
const apRod = (hand, tip, /** @type {number[] | null} */ bend = null) => ['line', bend ? [[hand[0] - 3, hand[1] + 2], hand, bend, tip] : [[hand[0] - 3, hand[1] + 2], hand, tip], 1.5, AP_BAMBOO];
const apFish = (x, y) => [['blob', x, y, 2.8, 5, AP_FISH], ['poly', [[x, y + 4], [x - 3, y + 8.5], [x + 3, y + 8.5]], AP_FISH], ['blob', x + 0.8, y - 2.4, 0.8, 0.8, [30, 30, 36]]];
function apCan(x, y, tipped) {
  const at = (dx, dy) => apTurn([x + dx, y + dy], [x, y], tipped ? 8 : 0);
  return [
    ['line', [at(2, 4), at(12, -1)], 2.2, AP_CAN],
    ['poly', [at(-5, 1), at(4, 1), at(4.6, 9), at(-5.4, 9)], AP_CAN],
    ['line', [at(-3.6, 1), at(-2.6, -2.6), at(1.6, -2.6), at(2.4, 1)], 1.2, AP_IRON],
    ['blob', ...at(12.4, -1.4), 1.6, 2.4, AP_CAN],
  ];
}
const apSpecks = (pts, r, c) => pts.map(([x, y]) => [x, y, r, c]);

const apSketchHand = (k, dy) => (k ? [9, -23 + dy] : [11, -20 + dy]);
function apBoard(k, dy) {
  const h = apSketchHand(k, dy);
  return [
    ['poly', [[4, -14 + dy], [13, -30 + dy], [17, -28 + dy], [8, -12 + dy]], AP_WOOD],
    ['poly', [[5.4, -15 + dy], [13.2, -28.6 + dy], [15.6, -27.4 + dy], [7.8, -13.8 + dy]], [250, 246, 232]],
    ['line', [[8.6, -18 + dy], [10.6, -22 + dy], [11.8, -20.6 + dy], [13.4, -25 + dy]], 0.6, [96, 90, 84]],
    ['line', [[h[0] - 0.5, h[1] + 1], [h[0] + 3.5, h[1] - 3]], 1.2, AP_GOLD],
    ['blob', h[0] - 0.8, h[1] + 1.4, 0.8, 0.8, [52, 46, 44]],
  ];
}
const AP_POSES = {
  cast: (k) => {
    const hand = [[2, -34], [7, -38], [13, -22]][k], tip = [[-24, -46], [8, -68], [36, -30]][k];
    const lean = [-4, 0, 6][k];
    return { lean, behind: k === 0, legs: apStand(1.5), hands: [[hand[0] - 2, hand[1] + 3], hand], tools: [apRod(hand, tip)], tip };
  },
  wait: (k) => {
    const hand = [10, -21 + k], tip = [31, -46 + k * 2];
    return { lean: 1, legs: apStand(), hands: [[hand[0] - 4, hand[1] + 2], hand], tools: [apRod(hand, tip)], tip };
  },
  bite: (k) => {
    const hand = [6 - k, -25], tip = [33, -36 + k * 3];
    return { lean: -6, hip: [-1, -13], legs: [[[-4, -6], [-7, 0]], [[5, -7], [7, 0]]], hands: [[hand[0] - 3, hand[1] + 3], hand], tools: [apRod(hand, tip, [21, -50 + k])], tip, bits: apSpecks([[27, -54 - k], [31, -51 + k], [23, -57]], 1.1, AP_LINE) };
  },
  catch: (k) => {
    const hand = [7, -32], tip = [17, -63];
    return { lean: -4, legs: apStand(1), hands: [[hand[0] - 2, hand[1] + 4], hand], tools: [apRod(hand, tip), ['line', [tip, [20, -46 + k * 2]], 0.5, AP_LINE], ...apFish(20, -41 + k * 2)], bits: apSpecks([[14, -37], [26, -44], [24, -33 + k * 3]], 1.2, AP_WATER) };
  },
  water: (k) => ({ lean: 6, legs: apStand(1.5), hands: [[5, -20], [13, -23]], tools: apCan(13, -24, true), bits: apSpecks([[26, -18 + k * 3], [28, -12 + k * 3], [25, -9 - k * 2], [30, -5 - k], [27, -2], [23, -14 + k * 2]], 1.5, AP_WATER) }),
  pick: (k) => {
    const hand = k ? [13, -16] : [17, -6];
    return { lean: 8, hip: [-3, -13], legs: [[[-1, -7], [-3, 0]], [[3, -7], [5, 0]]], hands: [[7, -14], hand],
      tools: [['poly', [[2, -16], [12, -16], [10, -9], [4, -9]], AP_STRAW], ['blob', 7, -16.5, 3.4, 1.8, AP_GOLD], ['line', [[18, 0], [19, -6]], 1.2, AP_LEAF], ['blob', hand[0] + 1, hand[1] + 1, 2.6, 2.2, AP_GOLD]] };
  },
  gather: (k) => {
    const hand = k ? [13, -15] : [17, -5];
    return { lean: 8, hip: [-3, -13], legs: [[[-1, -7], [-3, 0]], [[3, -7], [5, 0]]], hands: [[8, -14], hand],
      tools: [['line', [[3, -11], [18, -17]], 1.8, AP_WOOD], ['line', [[11, -14], [15, -19]], 1, AP_WOOD], ['line', [[hand[0] - 5, hand[1] + 2], [hand[0] + 6, hand[1] - 2]], 1.5, AP_WOOD], ['line', [[hand[0] + 1, hand[1]], [hand[0] + 4, hand[1] + 4]], 1.2, AP_LEAF]] };
  },
  hoe: (k) => {
    const hand = [[1, -41], [12, -31], [13, -18]][k], near = [[5, -38], [15, -28], [17, -15]][k], end = [[-17, -48], [31, -36], [27, -2]][k], lean = [-3, 3, 8][k];
    const blade = [[[-17, -48], [-21, -40], [-16, -39], [-13, -47]], [[31, -36], [35, -28], [30, -27], [27, -36]], [[27, -3], [23, 3], [29, 4], [31, -2]]][k];
    return { lean, behind: k === 0, legs: apStand(3), hands: [hand, near], tools: [['line', [[hand[0] - (end[0] - hand[0]) * 0.1, hand[1] - (end[1] - hand[1]) * 0.1], end], 1.8, AP_WOOD], ['poly', blade, AP_IRON]], bits: k === 2 ? apSpecks([[33, -4], [31, -8], [36, 0], [20, -3], [34, -11]], 1.6, AP_EARTH) : [] };
  },
  plant: (k) => {
    const hand = k ? [15, -4] : [13, -8];
    return { lean: 8, hip: [-3, -9], legs: apCrouch(), hands: [[7, -10], hand], tools: [['blob', 7, -10, 3, 2.6, AP_STRAW], ['line', [[18, 0], [18, -4]], 1, AP_LEAF], ['line', [[18, -4], [20.5, -6]], 1, AP_LEAF], ['line', [[18, -3], [15.5, -5]], 1, AP_LEAF]], bits: apSpecks(k ? [[15, -1], [17, 0], [13, 0]] : [[15, -4], [16, -2]], 1, AP_GOLD) };
  },
  prune: (k) => {
    const hand = [13, -39], gap = k ? 1 : 4;
    return { lean: -1, legs: apStand(1.5), hands: [[10, -33], hand], tools: [['line', [[18, -52], [27, -38]], 2, AP_WOOD], ['blob', 19, -52, 4, 3, AP_LEAF], ['blob', 27, -39, 3.4, 2.6, AP_LEAF], ['line', [hand, [22, -43 - gap]], 1.2, AP_IRON], ['line', [hand, [22, -43 + gap]], 1.2, AP_IRON]], bits: apSpecks([[24, -30 + k * 6], [27, -22 + k * 4]], 1.6, AP_LEAF) };
  },
  work: (k) => {
    const a = [11, -20 - k * 3], b = [15, -23 + k * 3];
    return { lean: 3, legs: apStand(1), hands: [a, b], tools: [['poly', [[a[0] - 1, a[1]], [b[0] + 1, b[1]], [b[0], b[1] + 8], [a[0], a[1] + 9]], AP_CLOTH], ['line', [a, b], 0.8, AP_WOOD], ['line', [[b[0], b[1]], [b[0] + 3, b[1] - 4]], 0.8, AP_IRON]] };
  },
  sweep: (k) => {
    const a = [6, -29], b = [13, -21], end = k ? [20, -7] : [27, -7];
    const hx = end[0] + 1;
    return { lean: 5, legs: apStand(2), hands: [a, b], tools: [['line', [[a[0] - 2, a[1] - 3], b, end], 1.6, AP_BAMBOO], ['poly', [[end[0] - 2, end[1] - 1], [hx + 1, end[1] - 1], [hx + 6, 0], [hx - 8, 0]], AP_STRAW]], bits: apSpecks([[hx + 9, -2 - k * 3], [hx + 12, -5 + k], [hx + 8, -7]], 1.1, AP_EARTH) };
  },
  hang: (k) => {
    const a = [6, -48 + k], b = [15, -48 + k];
    return { lean: -1, legs: apStand(), hands: [a, b], tools: [['line', [[-2, -52], [24, -52]], 1, AP_WOOD], ['poly', [[5, -52], [16, -52], [16, -37 + k], [5, -38 + k]], AP_CLOTH], ['line', [[5, -42], [16, -41]], 1.4, [196, 66, 50]]] };
  },
  chop: (k) => {
    const p = AP_POSES.hoe(k), end = p.tools[0][1][1], back = k === 0 ? -1 : 1;
    const axe = ['poly', [[end[0] - 2 * back, end[1] - 2], [end[0] + 3 * back, end[1] - 4], [end[0] + 6 * back, end[1] + 4], [end[0] + 1 * back, end[1] + 3]], AP_IRON];
    return { ...p, tools: [p.tools[0], axe], bits: k === 2 ? apSpecks([[33, -5], [31, -9], [36, -1], [22, -4]], 1.6, AP_WOOD) : [] };
  },
  hangfish: (k) => {
    const a = [6, -48 + k], b = [15, -48 + k];
    return { lean: -1, legs: apStand(), hands: [a, b], tools: [['line', [[-2, -52], [25, -52]], 1.6, AP_BAMBOO], ['line', [[10, -52], [10, -48]], 0.6, AP_WOOD], ['line', [[19, -52], [19, -46 + k]], 0.6, AP_WOOD], ...apFish(10, -43 + k), ...apFish(19, -41 + k)] };
  },
  light: (k) => {
    const a = [9, -35], b = [14, -41];
    return { lean: -2, legs: apStand(), hands: [a, b], tools: [['line', [[a[0] - 2, a[1] + 4], [22, -55]], 1.5, AP_WOOD], ['blob', 22.5, -58 - k, 2.2, 3.6 + k * 0.5, [250, 180, 60]], ['blob', 22.5, -57, 1, 2, [255, 244, 200]]] };
  },
  net: (k) => {
    const hand = [[0, -23], [-6, -31], [14, -33]][k], near = [[6, -20], [2, -33], [17, -29]][k], lean = [2, -5, 7][k];
    let tools;
    if (k === 2) {
      const rim = [[30, -42], [42, -34], [48, -20], [45, -6], [33, -3]];
      tools = [...rim.map((p) => ['line', [near, p], 0.55, AP_NET]), ['line', rim, 0.8, AP_NET], ['line', rim.map(([x, y]) => [(x + near[0]) / 2, (y + near[1]) / 2]), 0.55, AP_NET], ['line', rim.map(([x, y]) => [x * 0.8 + near[0] * 0.2, y * 0.8 + near[1] * 0.2]), 0.55, AP_NET], ...rim.map(([x, y]) => ['blob', x, y, 1.3, 1.3, AP_IRON])];
    } else {
      tools = [['poly', [near, [hand[0] - 7, hand[1] + 11], [hand[0] - 2, hand[1] + 15], [hand[0] + 4, hand[1] + 10]], AP_STRAW], ['line', [near, [hand[0] - 3, hand[1] + 14]], 0.6, AP_WOOD], ['line', [near, [hand[0] + 2, hand[1] + 11]], 0.6, AP_WOOD]];
    }
    return { lean, legs: apStand(3), hands: [hand, near], tools };
  },
  fill: (k) => ({ lean: 9, hip: [-3, -9], legs: apCrouch(), hands: [[7, -11], [16, -11]], tools: apCan(16, -10, false), bits: apSpecks([[27, -1 - k], [9, 0], [30, -4 + k * 2], [12 - k * 2, -3]], 1.2, AP_WATER) }),
  sit: () => ({ lean: -2, hip: [-6, -4], legs: [[[3, -14], [8, 0]], [[6, -15], [12, 0]]], hands: [[6, -13], [9, -14]], tools: [] }),
  sketch: (k) => ({ lean: 2, hip: [-6, -4], legs: [[[3, -14], [8, 0]], [[6, -15], [12, 0]]], hands: [[14, -19], apSketchHand(k, 0)], tools: apBoard(k, 0) }),
  benchsketch: (k) => ({ lean: 2, hip: [-2, -12], legs: [[[7, -12], [7, 0]], [[10, -12], [11, 0]]], hands: [[14, -22], apSketchHand(k, -3)], tools: apBoard(k, -3) }),
  bench: () => ({ lean: -2, hip: [-2, -12], legs: [[[7, -12], [7, 0]], [[10, -12], [11, 0]]], hands: [[3, -15], [6, -14]], tools: [] }),
};

function apPose(act, k) {
  const make = AP_POSES[act] ?? AP_POSES.work, p = /** @type {any} */ (make(k));
  return { hip: [0, -14], bits: [], ...p };
}

function apTip(act, k, turn) {
  const t = apPose(act, k).tip;
  return t ? [t[0] * turn, t[1]] : null;
}
Object.assign(__shared, { AP_FRAMES, AP_STILL, BACKDROP_FLAT, FACE_LIGHT, FRAME_H, FRAME_W, RaSurface, apPose, apTip, apTurn, backdropLandOf, boxBlur, createBakeCache, createIsoStyle, depthMapOf, drawBackdrop, drawLine, fillBelow, fillEllipse, fillPolyShaded, fillTriangle, flattenSky, hash3, noise2, raBlit, raFinish, raOver, raSprite, raTurn, ridge, softBlob, speckle, tint, vGradient });
});
