/*! Làng Quê. Copyright (c) 2026 Ly Thanh Phan. All rights reserved. See index.html and LICENSE. */
LQ.chunk('art-shared', '0.0.0-bc7bf1687c', function (__shared) {
'use strict';
const { FACE_LIGHT, hash3, raBlit, raSprite, raTurn } = __shared;
// styles/sp-people.js
const SPW_GOLD = [232, 188, 84], SPW_PALE = [240, 234, 216], SPW_ROSE = [190, 74, 110], SPW_MADDER = [176, 56, 66], SPW_STRAND = [214, 184, 112], SPW_STEM = [92, 132, 78];

function spZigzag(S, x0, x1, y, c, w = 0.7) {
  const pts = [];
  for (let i = 0, x = x0; x <= x1 + 0.01; i++, x += (x1 - x0) / 8) pts.push([x, y + (i & 1 ? -0.9 : 0.9)]);
  S.line(pts, w, c);
}

function spDress(S, p, x, y, view) {
  const long = p.garb === 'long', hem = y + (long ? 10.5 : 2.4), half = view === 'side' ? 5.4 : long ? 7.8 : 7.4;
  S.line([[x - half, hem - 2.6], [x + half, hem - 2.6]], 1.1, p.trim);
  spZigzag(S, x - half + 0.4, x + half - 0.4, hem - 0.4, SPW_GOLD);
  if (view === 'back') { // the square embroidered collar flap
    S.poly([[x - 4.4, y - 12.2], [x + 4.4, y - 12.2], [x + 4.4, y - 6.4], [x - 4.4, y - 6.4]], p.trim);
    S.poly([[x - 3.2, y - 11.2], [x + 3.2, y - 11.2], [x + 3.2, y - 7.4], [x - 3.2, y - 7.4]], [34, 36, 70]);
    for (const d of [-1.6, 1.6]) S.ellipse(x + d, y - 9.3, 1.1, 1.1, SPW_GOLD);
    return;
  }
  if (view === 'front') {
    S.line([[x - 4.6, y - 11.6], [x, y - 6.4], [x + 4.6, y - 11.6]], 1.5, p.trim);
    S.line([[x - 4.6, y - 10], [x, y - 4.8], [x + 4.6, y - 10]], 0.6, SPW_GOLD);
    if (p.apron) {
      S.poly([[x - 4, y - 3.4], [x + 4, y - 3.4], [x + 5, y + (long ? 9 : 6)], [x - 5, y + (long ? 9 : 6)]], p.apron);
      spZigzag(S, x - 4.2, x + 4.2, y + (long ? 6.4 : 3.6), SPW_PALE);
    }
  }
  S.line([[x - half + 1, y - 3.6], [x + half - 1, y - 3.6]], 1.6, SPW_MADDER); // the woven waist sash
  S.line([[x - half + 1, y - 2.6], [x + half - 1, y - 2.6]], 0.45, SPW_PALE);
}

function spWrap(colour) {
  return (S, hx, hy, r, view) => {
    const top = [];
    for (let i = 32; i <= 64; i += 4) { const [c, s] = raTurn(i); top.push([hx + c * (r + 1.4), hy - 5 + s * 7.4]); }
    S.poly([...top, [hx + r + 1.2, hy - 3], [hx, hy - 4.4], [hx - r - 1.2, hy - 3]], colour);
    [0, 2.6, 5].forEach((k, i) => S.line([[hx - r + k * 0.4, hy - 5.2 - k], [hx, hy - 6.6 - k], [hx + r - k * 0.4, hy - 5.2 - k]], 0.6, i === 1 ? SPW_GOLD : SPW_PALE));
    const d = view === 'side' ? -1 : 1;
    S.limb(hx + d * (r + 0.6), hy - 4.4, hx + d * (r + 2.4), hy + 2.4, 1.4, 0.7, colour);
    S.ellipse(hx + d * (r + 2.4), hy + 3.2, 0.9, 1.2, SPW_GOLD);
  };
}

const SP_PEOPLE = {
  terrace_farmer: { skin: [214, 160, 116], hair: [40, 32, 36], cut: 'short', hat: 'nonla', cloth: [46, 56, 104], trim: SPW_MADDER, legs: [40, 40, 66], garb: 'tunic', face: { brow: 1.2 }, dress: spDress, wraps: [30, 32, 60] },
  weaver: { skin: [232, 184, 146], hair: [40, 32, 36], cut: 'bun', hat: 'wrap', cloth: [40, 44, 90], trim: SPW_ROSE, legs: [46, 44, 74], garb: 'long', face: { lashes: true, lips: true }, dress: spDress, apron: [96, 46, 86], wrap: spWrap(SPW_MADDER), wraps: SPW_ROSE },
  herb_girl: { skin: [236, 188, 146], hair: [58, 38, 32], cut: 'long', hat: 'wrap', cloth: [58, 92, 122], trim: SPW_GOLD, legs: [52, 48, 80], garb: 'long', small: 0.86, face: { big: 1.25, grin: true, round: 1.06 }, dress: spDress, apron: [70, 110, 92], wrap: spWrap([62, 122, 104]), wraps: SPW_PALE },
  village_elder: { skin: [206, 154, 112], hair: [190, 188, 186], cut: 'short', hat: 'wrap', cloth: [50, 42, 68], trim: [128, 132, 176], legs: [38, 36, 50], garb: 'long', face: { wrinkles: true, moustache: [204, 202, 198], brow: 1.4 }, dress: spDress, wrap: spWrap([36, 40, 78]), wraps: [30, 32, 60] },
};

const SP_HELD = {
  hemp(S, n, x, y) {
    if (n >= 2) {
      S.ellipse(x, y + 3, 4.4, 7, SPW_PALE); S.ellipse(x, y + 3, 1.6, 3.6, [196, 190, 172]);
      S.line([[x - 4.4, y], [x + 4.4, y + 1]], 1.6, SPW_MADDER);
      S.line([[x, y - 4], [x + 1.4, y - 8]], 0.7, SPW_PALE);
      return;
    }
    for (let i = 0; i < 6; i++) S.limb(x - 3 + i * 1.2, y + 11, x - 6 + i * 2.6, y - 18 - (i & 1) * 3, 0.8, 0.4, i & 1 ? SPW_STRAND : [188, 154, 88]);
    S.line([[x - 3.6, y], [x + 3.6, y + 0.6]], 2, SPW_MADDER);
  },
  herbs(S, n, x, y) {
    for (let i = 0; i < 3 + Math.min(3, n) * 2; i++) {
      const tx = x - 6 + (i % 5) * 3, ty = y - 8 - (i % 3) * 4;
      S.limb(x, y + 6, tx, ty, 0.8, 0.4, SPW_STEM);
      S.ellipse((x + tx) / 2 + 1.4, (y + 6 + ty) / 2, 2, 1, [112, 158, 92], 1, 8);
      S.ellipse(tx, ty, 1.9, 1.9, i % 3 === 0 ? SPW_PALE : [164, 112, 188]);
      S.ellipse(tx, ty, 0.7, 0.7, SPW_GOLD);
    }
    S.line([[x - 3, y + 2], [x + 3, y + 2.6]], 1.6, SPW_STRAND);
  },
  bamboo(S, n, x, y) {
    for (let i = 0; i < 3; i++) {
      const x0 = x - 7 + i * 2.6, y0 = y + 15, x1 = x + 2 + i * 2.6, y1 = y - 24 + i;
      S.limb(x0, y0, x1, y1, 1.5, 1.3, i === 1 ? [150, 172, 88] : [112, 148, 76]);
      for (const t of [0.25, 0.55, 0.85]) { const px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t; S.line([[px - 1.7, py - 0.3], [px + 1.7, py + 0.3]], 0.8, [70, 92, 56]); }
    }
    S.line([[x - 4, y + 1], [x + 4, y + 2]], 1.6, SPW_STRAND);
  },
};

// styles/hl-people.js
const HLW_PALE = [236, 236, 224], HLW_INK = [38, 46, 50], HLW_OCHRE = [198, 160, 90], HLW_VERMILION = [196, 62, 46], HLW_SILVER = [206, 218, 220], HLW_ROPE = [196, 170, 122];

function hlScarf(colour) {
  return (S, p, x, y, view) => {
    const d = view === 'side' ? 0.7 : 1;
    S.line([[x - 4.6 * d, y - 12], [x, y - 9.6], [x + 4.6 * d, y - 12]], 2.4, colour);
    for (let k = -3; k <= 3; k += 2) S.ellipse(x + k * d, y - 10.6 - Math.abs(k) * 0.45, 0.6, 0.6, HLW_PALE);
    S.limb(x + (view === 'back' ? -2 : 2), y - 10, x + (view === 'back' ? -3 : 3.6), y - 3.6, 1.5, 0.9, colour);
  };
}
function hlFloat(S, p, x, y, view) {
  const c = [228, 128, 44], half = view === 'side' ? 4.6 : 7;
  S.poly([[x - half, y - 10], [x - half * 0.4, y - 12.4], [x + half * 0.4, y - 12.4], [x + half, y - 10], [x + half * 1.05, y - 1], [x - half * 1.05, y - 1]], c);
  if (view === 'front') S.line([[x, y - 11.4], [x, y - 1.2]], 0.7, [120, 62, 30]);
  S.line([[x - half, y - 4.6], [x + half, y - 4.6]], 1.3, HLW_PALE);
}
function hlStained(S, p, x, y, view) {
  if (view !== 'front') { S.line([[x - 6, y - 3], [x + 6, y - 3]], 1, p.trim); return; }
  S.poly([[x - 4.6, y - 6], [x + 4.6, y - 6], [x + 6, y + 9], [x - 6, y + 9]], HLW_PALE);
  S.line([[x - 4.6, y - 6], [x - 3, y - 11.6]], 0.7, p.trim); S.line([[x + 4.6, y - 6], [x + 3, y - 11.6]], 0.7, p.trim);
  S.ellipse(x - 1.6, y + 1.6, 1.9, 1.3, [70, 120, 130], 0.85); S.ellipse(x + 2.4, y - 1.6, 1.2, 1.2, HLW_VERMILION, 0.85); S.ellipse(x + 1, y + 5.4, 1.5, 1, HLW_INK, 0.7);
  S.limb(x + 3.4, y - 6.4, x + 5.6, y - 10.6, 0.5, 0.4, HLW_OCHRE); // a brush in the pocket
}
function hlNetter(S, p, x, y, view) {
  S.line([[x - 7, y - 1], [x + 7, y - 1]], 1.6, HLW_ROPE);
  const d = view === 'back' ? -1 : 1;
  S.ellipse(x + d * 5.4, y + 2.6, 2.6, 2.6, HLW_ROPE); S.ellipse(x + d * 5.4, y + 2.6, 1.2, 1.2, p.cloth);
  S.limb(x - d * 5, y + 3.6, x - d * 3, y - 4, 0.6, 0.4, HLW_PALE);
}
function hlWrap(colour) {
  return (S, hx, hy, r, view) => {
    const top = [];
    for (let i = 32; i <= 64; i += 4) { const [c, s] = raTurn(i); top.push([hx + c * (r + 1.2), hy - 4.6 + s * 6.8]); }
    S.poly([...top, [hx + r, hy - 3.2], [hx, hy - 4.6], [hx - r, hy - 3.2]], colour);
    S.line([[hx - r + 1, hy - 6], [hx, hy - 7.4], [hx + r - 1, hy - 6]], 0.7, HLW_PALE);
    const d = view === 'side' ? -1 : 1;
    S.ellipse(hx + d * (r + 0.8), hy - 4.6, 2, 2, colour);
    S.limb(hx + d * (r + 1), hy - 4, hx + d * (r + 3), hy + 1, 1.2, 0.5, colour);
  };
}

const HL_PEOPLE = {
  net_mender: { skin: [206, 150, 108], hair: [40, 32, 36], cut: 'bun', hat: 'wrap', cloth: [108, 82, 66], trim: [72, 96, 112], legs: [46, 46, 58], garb: 'tunic', face: { lips: true, wrinkles: true }, dress: hlNetter, wrap: hlWrap([72, 108, 128]) },
  silk_painter: { skin: [236, 190, 152], hair: [34, 28, 34], cut: 'long', hat: 'none', cloth: [96, 140, 132], trim: [150, 196, 184], legs: [50, 58, 72], garb: 'long', face: { lashes: true, lips: true }, dress: hlStained },
  boat_child: { skin: [226, 172, 126], hair: [62, 42, 32], cut: 'tufts', hat: 'brim', hatColour: [214, 190, 134], cloth: [62, 100, 150], trim: HLW_VERMILION, legs: [56, 60, 82], garb: 'tunic', small: 0.84, face: { big: 1.3, grin: true, round: 1.08 }, dress: hlFloat },
  lamp_keeper: { skin: [196, 144, 108], hair: [176, 176, 172], cut: 'short', hat: 'cap', hatColour: [56, 74, 84], cloth: [66, 82, 92], trim: HLW_OCHRE, legs: [40, 42, 52], garb: 'vest', face: { beard: true, wrinkles: true, brow: 1.4 }, dress: hlScarf(HLW_VERMILION) },
};

const HL_HELD = {
  skiff(S, n, x, y) {
    S.limb(x - 4, y + 13, x + 5, y - 20, 1.3, 1.1, [190, 148, 96]);
    S.ellipse(x + 7, y - 27, 3.4, 9, [208, 166, 108], 1, 3);
    S.line([[x + 4.6, y - 19], [x + 9, y - 34]], 0.6, [140, 100, 64]);
  },
  fish(S, n, x, y) {
    S.line([[x, y], [x, y + 5 + n * 5]], 0.7, HLW_INK);
    for (let i = 0; i < Math.max(1, Math.min(3, 4 - n)); i++) {
      const fy = y + 6 + i * 6, d = i & 1 ? -1.4 : 1.4;
      S.ellipse(x + d, fy, 2.2, 4.4, HLW_SILVER, 1, i & 1 ? 4 : -4);
      S.poly([[x + d * 1.6, fy + 3.6], [x + d * 1.6 - 2.4, fy + 7], [x + d * 1.6 + 2.4, fy + 7]], [140, 168, 176]);
      S.ellipse(x + d * 0.6, fy - 2.4, 0.6, 0.6, HLW_INK);
    }
  },
  silk(S, n, x, y) {
    S.poly([[x - 5, y - 10], [x + 4, y - 12], [x + 6, y + 9], [x - 3, y + 11]], [240, 236, 216]);
    S.ellipse(x - 0.4, y - 11, 4.8, 1.8, [206, 200, 180], 1, -4);
    for (const [dy, c] of [[-7, HLW_VERMILION], [6, [118, 170, 156]]]) S.line([[x - 4.4, y + dy + 1], [x + 5.2, y + dy - 1]], 1.8, c);
    S.line([[x + 1, y - 3], [x + 2, y + 3]], 0.6, HLW_INK, 0.6);
  },
};

// styles/hu-people.js
const HUW_GOLD = [236, 192, 78], HUW_CREAM = [244, 236, 214], HUW_RED = [170, 42, 44], HUW_INK = [56, 36, 34], HUW_WOOD = [160, 108, 66];

function huTunic(S, p, x, y, view) {
  const hem = y + 11, half = view === 'side' ? 5.4 : 7.8;
  S.line([[x - half, hem - 1], [x + half, hem - 1]], 1, p.trim);
  S.line([[x - 3, y - 12.4], [x, y - 11.4], [x + 3, y - 12.4]], 1.8, p.trim);
  if (view === 'front') {
    S.line([[x, y - 11], [x + 4.4, y - 8.4], [x + 5, y - 2]], 0.6, p.trim);
    for (const [dx, dy] of [[1.6, -10.2], [4.2, -8.4], [4.8, -5]]) S.ellipse(x + dx, y + dy, 0.8, 0.8, HUW_GOLD);
    S.line([[x - 6.6, y - 0.6], [x - 7.4, hem - 1]], 0.5, HUW_INK, 0.6);
  }
}
function huApron(S, p, x, y, view) {
  huTunic(S, p, x, y, view);
  if (view !== 'front') { S.line([[x - 6.4, y - 3], [x + 6.4, y - 3]], 1.2, [108, 74, 52]); return; }
  S.poly([[x - 4.8, y - 4.6], [x + 4.8, y - 4.6], [x + 6.2, y + 9], [x - 6.2, y + 9]], [108, 74, 52]);
  S.line([[x - 4.8, y - 4.6], [x + 4.8, y - 4.6]], 1, HUW_GOLD);
  S.ellipse(x - 2, y + 2, 1.7, 1.2, HUW_RED); S.ellipse(x + 2.4, y + 4.4, 1.2, 0.9, [34, 22, 24]);
}
function huBand(colour) {
  return (S, hx, hy, r, view) => {
    const at = (a) => { const [c, s] = raTurn(a); return [hx + c * (r + 0.6), hy - 4.8 + s * 5.2]; };
    const pts = [];
    for (let i = 34; i <= 62; i += 4) pts.push(at(i));
    S.line(pts, 4, colour);
    S.line(pts.map(([x, y]) => [x, y - 0.9]), 0.7, HUW_GOLD);
    if (view === 'back') S.line([[hx - r, hy - 4], [hx + r, hy - 4]], 3, colour);
  };
}

const HU_PEOPLE = {
  lantern_maker: { skin: [238, 194, 158], hair: [34, 26, 32], cut: 'bun', hat: 'wrap', cloth: [118, 66, 134], trim: HUW_GOLD, legs: [226, 218, 204], garb: 'long', face: { lashes: true, lips: true }, dress: huTunic, wrap: huBand([118, 66, 134]) },
  lacquer_maker: { skin: [210, 156, 114], hair: [168, 166, 166], cut: 'short', hat: 'wrap', cloth: [80, 46, 52], trim: HUW_GOLD, legs: [44, 36, 40], garb: 'long', face: { wrinkles: true, glasses: true, moustache: [186, 182, 178], brow: 1.2 }, dress: huApron, wrap: huBand([52, 34, 40]) },
  garden_keeper: { skin: [222, 170, 124], hair: [222, 220, 214], cut: 'short', hat: 'brim', hatColour: [222, 194, 128], cloth: [62, 122, 100], trim: HUW_CREAM, legs: [60, 52, 50], garb: 'long', face: { wrinkles: true, closed: true, beard: false }, dress: huTunic },
  tea_seller: { skin: [236, 188, 148], hair: [40, 28, 30], cut: 'long', hat: 'nonla', cloth: [146, 108, 176], trim: HUW_CREAM, legs: [240, 232, 220], garb: 'long', face: { lashes: true, lips: true, grin: false }, dress: huTunic },
};

const HU_HELD = {
  broom(S, n, x, y) {
    S.limb(x + 5, y - 30, x - 2, y + 7, 1, 1, HUW_WOOD);
    for (let i = -3; i <= 3; i++) S.limb(x - 2 + i * 0.3, y + 6, x - 3 + i * 2.2, y + 18 - Math.abs(i), 0.9, 0.4, i & 1 ? [214, 178, 100] : [184, 146, 80]);
    S.line([[x - 4.4, y + 8], [x + 0.6, y + 8.6]], 1.6, HUW_RED);
  },
  shears(S, n, x, y) {
    for (const d of [-1, 1]) {
      S.limb(x - d * 3, y + 4, x + d * 3.6, y - 12, 1.1, 0.4, [196, 202, 208]);
      S.ellipse(x - d * 3.6, y + 7, 2.4, 2.8, HUW_RED); S.ellipse(x - d * 3.6, y + 7, 1, 1.3, HUW_CREAM);
    }
    S.ellipse(x, y - 2.6, 1, 1, HUW_GOLD);
  },
  cloth(S, n, x, y) {
    S.poly([[x - 6, y - 4], [x + 5, y - 5], [x + 6, y + 3], [x - 5, y + 4]], HUW_CREAM);
    S.line([[x - 5.6, y], [x + 5.6, y - 1]], 0.7, [184, 168, 140]);
    S.poly([[x - 3, y - 3.6], [x + 1, y - 4], [x + 1.4, y + 3.4], [x - 2.6, y + 3.6]], [202, 70, 66]);
  },
  taper(S, n, x, y) {
    S.limb(x, y + 8, x + 2, y - 20, 1.5, 1.3, HUW_CREAM);
    S.soft(x + 2.4, y - 25, 8, 9, [255, 200, 90], 0.6);
    S.ellipse(x + 2.4, y - 24, 2.4, 4.2, [252, 164, 48]); S.ellipse(x + 2.4, y - 23, 1.1, 2.2, [255, 238, 160]);
  },
};

// styles/mk-people.js
const ppShade = (c, k) => [Math.max(0, Math.min(255, c[0] * k)), Math.max(0, Math.min(255, c[1] * k)), Math.max(0, Math.min(255, c[2] * k))];
const ppLit = (c, cx, cy, r, amount = 0.24) => (x, y) => {
  const t = ((x - cx) * 0.55 + (y - cy) * 0.83) / r;
  return ppShade(c, t < -0.15 ? 1 + amount * 0.55 : t > 0.45 ? 1 - amount : 1 - Math.max(0, t + 0.15) * amount);
};

const PP_INK = [52, 32, 26], PP_LIGHT = [236, 188, 146], PP_TAN = [214, 158, 112];
const PP_BLACK = [44, 34, 38], PP_GREY = [140, 136, 134], PP_WHITE = [232, 230, 222], PP_BROWN = [88, 56, 40];

const PP_PEOPLE = {
  player: { skin: PP_LIGHT, hair: PP_BLACK, cut: 'fringe', hat: 'none', cloth: [196, 66, 50], trim: [246, 232, 200], legs: [62, 74, 122], garb: 'babarn', face: {} },
  ferry_woman: { skin: PP_TAN, hair: PP_BLACK, cut: 'long', hat: 'nonla', cloth: [66, 80, 138], trim: [196, 56, 46], legs: [44, 38, 44], garb: 'sash', face: { lashes: true, lips: true } },
  print_maker: { skin: PP_LIGHT, hair: PP_GREY, cut: 'short', hat: 'cap', hatColour: [156, 116, 76], cloth: [150, 102, 64], trim: [240, 228, 200], legs: [62, 66, 96], garb: 'apron', face: { glasses: true, moustache: PP_GREY, brow: 1.2 } },
  old_fisher: { skin: PP_TAN, hair: PP_WHITE, cut: 'bald', hat: 'none', cloth: [204, 152, 62], trim: [238, 196, 70], legs: [58, 62, 86], garb: 'vest', face: { beard: true, wrinkles: true, closed: true, brow: 1.5 } },
  reed_boy: { skin: PP_LIGHT, hair: PP_BROWN, cut: 'tufts', hat: 'brim', hatColour: [222, 188, 110], cloth: [96, 138, 80], trim: [220, 70, 52], legs: [82, 72, 116], garb: 'tunic', small: 0.84, face: { big: 1.3, grin: true, round: 1.08 } },
  ...SP_PEOPLE,
  ...HL_PEOPLE,
  ...HU_PEOPLE,
};

const PP_HELD = { ...SP_HELD, ...HL_HELD, ...HU_HELD };

function ppLook(id, cbSafe = false) {
  const p = PP_PEOPLE[id] ?? PP_PEOPLE.player;
  if (!cbSafe) return p;
  const swap = (c) => (c[0] > 150 && c[1] < 90 && c[2] < 90 ? [214, 112, 20] : c[1] > c[0] + 30 && c[1] > c[2] + 30 ? [30, 110, 150] : c);
  return { ...p, cloth: swap(p.cloth), trim: swap(p.trim) };
}

const ppChecks = (t, x, y) => (((Math.floor(x / 1.5) + Math.floor(y / 1.5)) & 1) ? [244, 236, 220] : t);
const ppArc = (cx, cy, rx, ry, i0, i1, step = 4) => { const out = []; for (let i = i0; i <= i1; i += step) { const [c, s] = raTurn(i); out.push([cx + c * rx, cy + s * ry]); } return out; };

function ppArm(S, p, sh, el, hand) {
  const sleeve = ppLit(p.cloth, el[0], el[1], 9, 0.3);
  S.limb(sh[0], sh[1], el[0], el[1], 2.7, 2.2, sleeve);
  const wx = el[0] + (hand[0] - el[0]) * 0.3, wy = el[1] + (hand[1] - el[1]) * 0.3;
  S.limb(el[0], el[1], wx, wy, 2.2, 1.9, sleeve);
  S.limb(wx, wy, hand[0], hand[1], 1.6, 1.35, ppLit(p.skin, hand[0], hand[1], 4, 0.25));
  S.ellipse(hand[0], hand[1], 2, 1.9, ppLit(p.skin, hand[0], hand[1], 3, 0.25));
}

function ppTorso(S, p, x, y, view) {
  const c = ppLit(p.cloth, x - 1, y - 6, 13, 0.34), long = p.garb === 'long', front = view === 'front';
  S.limb(x, y - 16, x, y - 11, 2.5, 2.7, ppShade(p.skin, 0.8));
  S.poly([[x - 3.5, y - 12.5], [x + 3.5, y - 12.5], [x + 7, y - 10], [x + 7.2, y - 3], [x + 8.2, y + (long ? 12 : 3)], [x + 2, y + (long ? 13 : 4)], [x - 2, y + (long ? 13 : 4)], [x - 8.2, y + (long ? 12 : 3)], [x - 7.2, y - 3], [x - 7, y - 10]], c);
  const dark = ppShade(p.cloth, 0.62);
  if (front) {
    S.line([[x, y - 11], [x, y + (long ? 11 : 2.5)]], 0.55, dark);
    S.line([[x - 3.6, y - 12], [x, y - 9.4], [x + 3.6, y - 12]], 1.1, p.trim);
    for (let k = 0; k < 3; k++) S.ellipse(x + 1.2, y - 7.6 + k * 3.4, 0.6, 0.6, p.trim);
  } else {
    S.line([[x - 3.6, y - 12], [x, y - 11], [x + 3.6, y - 12]], 1, p.trim);
    S.line([[x, y - 10], [x, y - 3]], 0.45, dark, 0.8);
  }
  if (p.garb === 'apron') {
    if (front) { S.poly([[x - 4.4, y - 5], [x + 4.4, y - 5], [x + 6, y + 8], [x - 6, y + 8]], ppLit(p.trim, x, y, 12, 0.22)); S.line([[x - 4.4, y - 5], [x - 3, y - 11]], 0.8, p.trim); S.line([[x + 4.4, y - 5], [x + 3, y - 11]], 0.8, p.trim); S.line([[x - 2.4, y + 1], [x + 2.4, y + 1], [x + 2, y + 4], [x - 2, y + 4], [x - 2.4, y + 1]], 0.5, ppShade(p.trim, 0.7)); }
    else { S.line([[x - 6.6, y - 2], [x + 6.6, y - 2]], 1.2, p.trim); S.line([[x, y - 2], [x - 2, y + 2]], 0.9, p.trim); S.line([[x, y - 2], [x + 2.4, y + 2.4]], 0.9, p.trim); S.line([[x - 3.6, y - 12], [x + 5, y - 2]], 0.8, p.trim); S.line([[x + 3.6, y - 12], [x - 5, y - 2]], 0.8, p.trim); }
  }
  if (p.garb === 'sash') { S.poly([[x - 7.6, y - 1.5], [x + 7.6, y - 1.5], [x + 7.8, y + 1.5], [x - 7.8, y + 1.5]], p.trim); S.limb(x + (front ? 4 : -4), y + 1, x + (front ? 6 : -6), y + 7, 1.3, 0.8, ppShade(p.trim, 0.85)); }
  if (p.garb === 'vest') {
    if (front) for (const d of [-1, 1]) S.poly([[x + d * 3.6, y - 12], [x + d * 7, y - 10], [x + d * 8, y + 2.6], [x + d * 3, y + 3.4]], ppLit([112, 76, 52], x, y, 12, 0.25));
    else S.poly([[x - 3.6, y - 12], [x + 3.6, y - 12], [x + 7, y - 10], [x + 8, y + 2.6], [x - 8, y + 2.6], [x - 7, y - 10]], ppLit([112, 76, 52], x, y, 12, 0.25));
  }
  if (p.dress) p.dress(S, p, x, y, view);
  if (p.garb === 'babarn') { if (front) for (const d of [-1, 1]) S.line([[x + d * 6, y - 0.5], [x + d * 2.5, y - 0.5], [x + d * 2.5, y + 2.2]], 0.5, dark); else S.line([[x - 6.6, y + 0.6], [x + 6.6, y + 0.6]], 0.5, dark); }
}

function ppProfile(S, p, x, y) {
  const long = p.garb === 'long', c = ppLit(p.cloth, x - 1, y - 6, 12, 0.34);
  S.limb(x + 0.6, y - 16, x + 0.4, y - 11, 2.3, 2.5, ppShade(p.skin, 0.8));
  S.poly([[x - 2.6, y - 12.4], [x + 2.8, y - 12.4], [x + 5, y - 9.6], [x + 5.4, y - 3], [x + 5.8, y + (long ? 12 : 3)], [x, y + (long ? 13 : 4)], [x - 6, y + (long ? 12 : 3)], [x - 5.2, y - 3], [x - 4.8, y - 9.6]], c);
  S.line([[x + 2.8, y - 11.8], [x + 4.4, y - 8]], 0.9, p.trim);
  if (p.garb === 'apron') { S.poly([[x + 2, y - 5], [x + 5.6, y - 4.6], [x + 6.6, y + 8], [x + 3, y + 8]], ppLit(p.trim, x, y, 12, 0.22)); S.line([[x - 5.2, y - 2], [x + 3, y - 2]], 1, p.trim); }
  if (p.garb === 'sash') { S.poly([[x - 5.4, y - 1.5], [x + 5.6, y - 1.5], [x + 5.7, y + 1.5], [x - 5.6, y + 1.5]], p.trim); S.limb(x - 4, y + 1, x - 6.6, y + 7, 1.3, 0.8, ppShade(p.trim, 0.85)); }
  if (p.garb === 'vest') S.poly([[x - 2.6, y - 12], [x - 4.8, y - 9.6], [x - 6, y + 2.6], [x + 1, y + 3.4], [x + 0.6, y - 8]], ppLit([112, 76, 52], x, y, 12, 0.25));
  if (p.dress) p.dress(S, p, x, y, 'side');
}

function ppFace(S, p, hx, hy, look) {
  const f = p.face, big = f.big ?? 1, ex = 3.5, ey = hy + 1.2, turn = look * 1.2;
  S.soft(hx - 4.6 + turn, hy + 4, 2.6, 1.9, [214, 84, 70], 0.55);
  S.soft(hx + 4.6 + turn, hy + 4, 2.6, 1.9, [214, 84, 70], 0.55);
  for (const d of [-1, 1]) {
    const x = hx + d * ex + turn;
    if (f.closed) S.line([[x - 1.6, ey + 0.3], [x - 0.9, ey - 0.3], [x, ey - 0.55], [x + 0.9, ey - 0.3], [x + 1.6, ey + 0.3]], 0.85, PP_INK);
    else {
      S.ellipse(x, ey, 1.15 * big, 1.6 * big, PP_INK);
      S.ellipse(x - 0.35 * big, ey - 0.6 * big, 0.48 * big, 0.55 * big, [255, 252, 240]);
      if (f.lashes) S.line([[x - d * 0.2, ey - 1.6], [x + d * 2, ey - 1.5]], 0.6, PP_INK);
    }
    S.line([[x - 1.6, ey - 3.2 * big + (d < 0 ? 0.2 : -0.2)], [x, ey - 3.6 * big], [x + 1.6, ey - 3.2 * big + (d > 0 ? 0.2 : -0.2)]], (f.brow ?? 0.8) * 0.75, f.moustache || f.beard ? ppShade(p.hair, f.beard ? 0.82 : 0.75) : PP_INK);
  }
  S.ellipse(hx + turn * 1.3, hy + 3.3, 0.95, 0.7, ppShade(p.skin, 0.8));
  if (f.wrinkles) for (const d of [-1, 1]) S.line([[hx + d * 5.6 + turn, ey + 0.4], [hx + d * 6.8 + turn, ey + 1.4]], 0.45, ppShade(p.skin, 0.66));
  const mx = hx + turn, my = hy + 5.7;
  if (f.grin) { S.poly([[mx - 2.2, my - 0.5], [mx + 2.2, my - 0.5], [mx + 1.3, my + 1.3], [mx, my + 1.8], [mx - 1.3, my + 1.3]], [130, 44, 40]); S.line([[mx - 1.6, my - 0.1], [mx + 1.6, my - 0.1]], 0.6, [252, 246, 232]); }
  else S.line([[mx - 1.8, my - 0.2], [mx, my + 0.6], [mx + 1.8, my - 0.2]], f.lips ? 1.05 : 0.8, f.lips ? [166, 54, 52] : [120, 56, 44]);
  if (f.moustache) for (const d of [-1, 1]) S.limb(mx + d * 0.2, my - 1.1, mx + d * 3.4, my + 0.3, 1.1, 0.35, f.moustache);
  if (f.glasses) {
    for (const d of [-1, 1]) S.line(ppArc(hx + d * ex + turn, ey, 2.7, 2.5, 0, 64), 0.6, [70, 52, 40]);
    S.line([[hx - 0.9 + turn, ey - 0.5], [hx + 0.9 + turn, ey - 0.5]], 0.6, [70, 52, 40]);
  }
  if (f.beard) {
    S.poly([[mx - 7, my - 3], [mx - 4.6, my - 0.6], [mx - 2, my - 1.2], [mx, my - 0.5], [mx + 2, my - 1.2], [mx + 4.6, my - 0.6], [mx + 7, my - 3], [mx + 6, my + 1.8], [mx + 3, my + 4.8], [mx + 0.3, my + 6], [mx - 3, my + 4.8], [mx - 6, my + 1.8]], ppLit(p.hair, mx, my + 1, 8, 0.2));
    S.line([[mx - 1.6, my + 0.7], [mx, my + 1.2], [mx + 1.6, my + 0.7]], 0.8, [120, 56, 44]);
  }
}

function ppHat(S, p, hx, hy, r, view) {
  if (p.wrap) p.wrap(S, hx, hy, r, view);
  if (p.hat === 'nonla' || p.hat === 'brim') {
    const low = p.hat === 'brim', top = hy - r - (low ? 3.5 : 7.5), brim = hy - (low ? 4.6 : 3.6), half = low ? 12 : 14;
    const straw = p.hat === 'nonla' ? [232, 208, 150] : p.hatColour;
    if (p.hat === 'nonla' && view !== 'back') for (const d of view === 'side' ? [1] : [-1, 1]) S.line([[hx + d * (r + 0.2), brim + 1], [hx + d * (r - 0.4), hy + 5], [hx + d * 3, hy + 8.6]], 0.6, p.trim);
    S.poly([[hx, top], ...ppArc(hx, brim, half, 1.8, 0, 32)], (x) => ppShade(straw, x < hx - 3 ? 1.08 : x > hx + 4 ? 0.82 : 0.97));
    for (const k of [0.42, 0.68, 0.9]) S.line([[hx - half * k, top + (brim - top) * k], [hx, top + (brim - top) * k + 2 * k], [hx + half * k, top + (brim - top) * k]], 0.45, ppShade(straw, 0.72));
    if (low) S.line([[hx - 6, top + 4], [hx, top + 5.4], [hx + 6, top + 4]], 1.4, p.trim);
  }
  if (p.hat === 'cap') {
    S.poly(ppArc(hx, hy - 4.6, r + 0.6, 6.4, 32, 64), ppLit(p.hatColour, hx, hy - 8, 9, 0.3));
    if (view === 'front') S.poly([[hx - r - 0.6, hy - 5.4], [hx + r + 3.5, hy - 5.4], [hx + r + 2, hy - 3.4], [hx - r, hy - 4]], ppShade(p.hatColour, 0.74));
    else if (view === 'side') S.poly([[hx + 2, hy - 5.6], [hx + r + 6, hy - 4.6], [hx + r + 5, hy - 3], [hx + 2, hy - 4]], ppShade(p.hatColour, 0.74));
    else S.line([[hx - r, hy - 4.4], [hx + r, hy - 4.4]], 1.2, ppShade(p.hatColour, 0.74));
  }
}

function ppHead(S, p, hx, hy, look = 0, view = 'front') {
  const r = 8.6 * (p.face.round ?? 1), hair = ppLit(p.hair, hx, hy - 5, 9, 0.28);
  const tufts = () => { if (p.cut === 'tufts') for (const d of [-1, 1]) S.ellipse(hx + d * (r - 0.5), hy - r + 2.2, 3.2, 3.2, ppLit(p.hair, hx + d * r, hy - r, 4, 0.3)); };
  const bun = (bx) => { if (p.cut === 'bun') S.ellipse(bx, hy - r + 0.5, 4.4, 4.1, ppLit(p.hair, bx, hy - r, 5, 0.3)); };
  const long = () => { if (p.cut === 'long') S.poly([[hx - r - 0.6, hy - 2], [hx + r + 0.6, hy - 2], [hx + r + 0.2, hy + 10], [hx + r - 3, hy + 11.5], [hx - r + 3, hy + 11.5], [hx - r - 0.2, hy + 10]], hair); };
  const skull = () => S.poly(ppArc(hx, hy, r, 8.8, 0, 63, 2).map(([x, y]) => [hx + (x - hx) * (y > hy + 5 ? 1 - ((y - hy - 5) / 3.8) * 0.2 : 1), y]), ppLit(p.skin, hx - 1, hy - 1, 11, 0.2));
  if (view === 'back') {
    bun(hx); tufts();
    for (const d of [-1, 1]) S.ellipse(hx + d * (r - 0.2), hy + 2, 1.7, 2.3, ppShade(p.skin, 0.86));
    skull();
    if (p.cut === 'bald') { S.poly([[hx - r - 0.3, hy - 1], [hx, hy + 2], [hx + r + 0.3, hy - 1], [hx + r - 1, hy + 4.5], [hx, hy + 7], [hx - r + 1, hy + 4.5]], hair); S.soft(hx - 2.5, hy - 5, 3, 2, [255, 236, 214], 0.6); }
    else S.poly([...ppArc(hx, hy - 0.5, r + 0.6, r + 1, 32, 64), [hx + r + 0.4, hy + 3], [hx + r - 2.5, hy + 5.6], [hx, hy + 6.4], [hx - r + 2.5, hy + 5.6], [hx - r - 0.4, hy + 3]], hair);
    long();
    ppHat(S, p, hx, hy, r, view);
    return;
  }
  if (view === 'side') { // facing right
    bun(hx - 6);
    if (p.cut === 'long') S.poly([[hx - r - 0.6, hy - 2], [hx + 1, hy - 2], [hx - 1, hy + 11], [hx - r + 1, hy + 11.5], [hx - r - 1, hy + 8]], hair);
    skull();
    S.ellipse(hx + r - 0.3, hy + 2.4, 2, 1.7, ppLit(p.skin, hx + r, hy + 2, 3, 0.2)); // the nose in profile
    if (p.face.closed) S.line([[hx + 3.2, hy + 1.5], [hx + 4.6, hy + 0.7], [hx + 6, hy + 1.5]], 0.85, PP_INK); else { S.ellipse(hx + 4.6, hy + 1.2, 1.1 * (p.face.big ?? 1), 1.6 * (p.face.big ?? 1), PP_INK); S.ellipse(hx + 4.3, hy + 0.6, 0.45, 0.5, [255, 252, 240]); }
    S.line([[hx + 3, hy - 2.2], [hx + 5, hy - 2.7], [hx + 6.6, hy - 2.1]], (p.face.brow ?? 0.8) * 0.75, p.face.beard || p.face.moustache ? ppShade(p.hair, 0.8) : PP_INK);
    S.soft(hx + 3.6, hy + 4.2, 2.2, 1.7, [214, 84, 70], 0.55);
    S.line([[hx + 4.4, hy + 5.8], [hx + 7, hy + 5.4]], 0.8, [140, 54, 46]);
    if (p.face.moustache) S.limb(hx + 4, hy + 4.6, hx + 8.4, hy + 5.6, 1.1, 0.35, p.face.moustache);
    if (p.face.beard) S.poly([[hx - 1, hy + 2], [hx + 3, hy + 5], [hx + 8, hy + 4.4], [hx + 7, hy + 9], [hx + 3, hy + 11.6], [hx - 0.5, hy + 8]], ppLit(p.hair, hx + 3, hy + 6, 8, 0.2));
    if (p.face.glasses) { S.line(ppArc(hx + 4.8, hy + 1.2, 2.5, 2.5, 0, 64), 0.6, [70, 52, 40]); S.line([[hx + 2.4, hy + 0.8], [hx - 1.4, hy + 1.6]], 0.6, [70, 52, 40]); }
    if (p.cut === 'bald') S.poly([[hx - r + 0.6, hy - 4], [hx - 4, hy - 3], [hx - 1.5, hy + 1], [hx - 3, hy + 5], [hx - r + 1.6, hy + 4.4], [hx - r - 0.4, hy + 1]], hair);
    else S.poly([...ppArc(hx, hy - 0.5, r + 0.5, r + 1, 32, 60), [hx + 4, hy - 4], [hx + 1, hy - 3.4], [hx - 1, hy + 1], [hx - 3, hy + 3.6], [hx - r + 1, hy + 4.5]], hair);
    S.ellipse(hx - 0.8, hy + 2.2, 1.6, 2.2, ppShade(p.skin, 0.9));
    ppHat(S, p, hx, hy, r, view);
    return;
  }
  long(); bun(hx + 5.5); tufts();
  if (p.cut === 'bun') S.line([[hx + 1, hy - r - 2.5], [hx + 11, hy - r + 2]], 1, p.trim);
  for (const d of [-1, 1]) S.ellipse(hx + d * (r - 0.2), hy + 2, 1.7, 2.3, ppShade(p.skin, d < 0 ? 0.98 : 0.84));
  skull();
  ppFace(S, p, hx, hy, look);
  const cap = (drop) => S.poly([...ppArc(hx, hy - 0.5, r + 0.5, r + 1, 32, 64), [hx + r + 0.4, hy + 2.5], [hx + r - 1.4, hy + 0.5], ...drop, [hx - r + 1.4, hy + 0.5], [hx - r - 0.4, hy + 2.5]], hair);
  if (p.cut === 'fringe') cap([[hx + r - 2, hy - 3], [hx + 3.5, hy - 2.2], [hx + 1, hy - 4.6], [hx - 1.5, hy - 2], [hx - 4, hy - 3.6], [hx - r + 1.6, hy - 2]]);
  else if (p.cut === 'short') cap([[hx + r - 2, hy - 4], [hx, hy - 5.6], [hx - r + 2, hy - 4]]);
  else if (p.cut === 'long' || p.cut === 'bun') cap([[hx + r - 1.8, hy - 2.5], [hx + 2, hy - 5.8], [hx, hy - 6.6], [hx - 2, hy - 5.8], [hx - r + 1.8, hy - 2.5]]);
  else if (p.cut === 'tufts') cap([[hx + r - 2, hy - 3.6], [hx + 2.5, hy - 2.4], [hx + 0.5, hy - 4], [hx - r + 2, hy - 3]]);
  else for (const d of [-1, 1]) S.poly([[hx + d * (r - 1.6), hy - 5], [hx + d * (r + 0.7), hy - 2], [hx + d * (r + 0.4), hy + 3.5], [hx + d * (r - 1.2), hy + 2.5], [hx + d * (r - 2), hy - 1]], hair);
  if (p.cut === 'bald') S.soft(hx - 2.5, hy - 5, 3, 2, [255, 236, 214], 0.6);
  else if (p.hat === 'none') S.line([[hx - 5, hy - 6.3], [hx - 2.5, hy - 7.8], [hx + 0.5, hy - 8]], 0.7, ppShade(p.hair, 1.75), 0.7);
  ppHat(S, p, hx, hy, r, view);
}

function ppLeg(S, p, hx, hy, fx, fy, k, shade = 1) {
  S.limb(hx, hy, fx - (fx - hx) * 0.2, fy - 2.2, 3.1 * k, 2.3 * k, ppLit(ppShade(p.legs, shade), hx, hy + 7, 9, 0.3));
  S.ellipse(fx, fy - 0.8, 3.1 * k, 1.9 * k, ppLit(ppShade(p.skin, shade), fx, fy - 1.5, 3, 0.3));
  S.line([[fx - 1.7 * k, fy - 1.2], [fx + 1.7 * k, fy - 1.2]], 0.8, [96, 60, 40]);
  if (p.wraps) S.line([[fx - 2.3 * k, fy - 4.6], [fx + 2.3 * k, fy - 4.4]], 2 * k, p.wraps);
}

function ppPerson(S, p, o) {
  const view = o.view ?? 'front', d = o.turn ?? 1, step = o.step ?? -1;
  const k = p.small ?? 1;
  const passing = step === 1 || step === 3;
  const up = passing ? -1.1 : 0;
  const hip = -14 * k + up;
  const stride = step === 0 ? 1 : step === 2 ? -1 : 0;
  if (view === 'side') { // drawn facing right; the caller mirrors the picture for the other way
    const at = (dx, dy) => [dx * k, dy * k + up];
    const leg = (s, shade) => ppLeg(S, p, s * 0.6 * k, hip, s * 2 * k + s * stride * 5 * k, passing && s === (step === 1 ? 1 : -1) ? -2.4 : 0, k, shade);
    leg(-1, 0.82);
    ppArm(S, p, at(-1, -26), at(-2 + stride * 2.4, -19), at(-1 + stride * 6, -13 - Math.abs(stride) * 1.5));
    leg(1, 1);
    ppProfile(S, p, 0, hip - 2.5 * k);
    ppHead(S, p, 1 * k, hip - 22.5 * k, 0, 'side');
    const hand = o.hands?.near;
    if (hand) ppArm(S, p, at(1, -26), at(3.5, -18), [hand[0], hand[1] + up]);
    else ppArm(S, p, at(1, -26), at(1 - stride * 2.4, -18.5), at(2 - stride * 6, -12.5 - Math.abs(stride) * 1.5));
    return;
  }
  const front = view === 'front';
  const fwd = [d * 2.2 * k, (front ? 1.7 : -1.7) * k]; // the way the feet step on screen
  const feet = [-1, 1].map((s) => {
    const lead = stride * -s; // +1 this foot is in front, -1 behind
    const lift = passing && s === (step === 1 ? -1 : 1) ? -2.2 : 0;
    return { s, x: s * 3.6 * k + lead * fwd[0], y: lead * fwd[1] + lift };
  });
  for (const f of feet.sort((a, b) => a.y - b.y)) ppLeg(S, p, f.s * 3 * k, hip, f.x + f.s * 0.5 * k, f.y, k);
  const hand = (s) => {
    const held = o.hands && s === d ? o.hands.near : null;
    if (held) return { el: [s * 9.4 * k, -18 * k + up], hand: [held[0] * d, held[1] + up] };
    const swing = stride * s; // arms swing against the legs
    return { el: [s * 9 * k + swing * fwd[0] * 0.5, -19 * k + up + swing * fwd[1] * 0.6], hand: [s * 9.2 * k + swing * fwd[0], -12 * k + up + swing * fwd[1] * 1.4] };
  };
  const arms = [-1, 1].map((s) => ({ s, ...hand(s) }));
  const draw = (a) => ppArm(S, p, [a.s * 6 * k, -26 * k + up], a.el, a.hand);
  for (const a of arms) if (a.s !== d && !front) draw(a);
  ppTorso(S, p, 0, hip - 2.5 * k, view);
  for (const a of arms) if (front || a.s === d) draw(a);
  ppHead(S, p, front ? 0 : d * 0.4, hip - 22.5 * k, front ? d * 0.8 : 0, view);
}

function ppSeated(S, p, x, y, lean, hands) {
  const chest = [x + lean, y - 9];
  S.limb(x - 1, y, x + 9, y - 2, 3.4, 2.8, ppLit(p.legs, x + 4, y, 8, 0.3));
  S.limb(x + 9, y - 2, x + 11.5, y + 6, 2.8, 2.2, ppLit(p.legs, x + 10, y, 8, 0.3));
  const arm = (i) => {
    const sh = [chest[0] + (i ? -5 : 5.5), chest[1] + (i ? -6 : -6.5)], hand = hands[i];
    ppArm(S, p, sh, [(sh[0] + hand[0]) / 2 - 2, (sh[1] + hand[1]) / 2 + 4.5], hand);
  };
  arm(0); // the far arm first
  ppTorso(S, p, chest[0], y - 3, 'front');
  ppHead(S, p, chest[0] + 1.2, y - 23, 0.8, 'front');
  arm(1);
}

function ppProp(S, kind, n, x, y) {
  if (PP_HELD[kind]) { PP_HELD[kind](S, n, x, y); return; }
  if (kind === 'reeds') {
    for (let i = 0; i < 3 + Math.min(3, n) * 2; i++) {
      const dx = (i % 4) * 1.6 - 2.4;
      S.limb(x + dx - 4, y + 9, x + dx + 3 + (i % 3), y - 22 - (i % 3) * 3, 0.8, 0.45, i & 1 ? [92, 136, 66] : [146, 172, 80]);
      if (i % 2 === 0) S.limb(x + dx + 3 + (i % 3), y - 22 - (i % 3) * 3, x + dx + 3.8 + (i % 3), y - 28 - (i % 3) * 3, 1.5, 1.2, [152, 100, 62]);
    }
    S.line([[x - 3.6, y - 2], [x + 2.6, y - 1]], 1.6, [196, 160, 96]);
    return;
  }
  if (kind === 'bucket') {
    S.line([[x - 4.6, y + 4], [x, y - 0.6], [x + 4.6, y + 4]], 0.8, [52, 36, 26]);
    S.poly([[x - 5, y + 3.6], [x + 5, y + 3.6], [x + 3.8, y + 11.5], [x - 3.8, y + 11.5]], ppLit([168, 122, 80], x - 1, y + 6, 7, 0.4));
    S.ellipse(x, y + 3.8, 5, 1.7, [190, 142, 96]); S.ellipse(x, y + 3.9, 3.8, 1.1, [96, 150, 200]);
    S.line([[x - 4.4, y + 8.6], [x + 4.4, y + 8.6]], 0.8, [110, 116, 128]);
    return;
  }
  const iron = [120, 164, 140]; // a watering can, spout forward
  S.limb(x + 3, y + 7, x + 10, y + 1, 1.5, 0.9, ppLit(iron, x, y + 4, 8, 0.4));
  S.ellipse(x + 10.4, y + 0.6, 1.2, 2.3, ppShade(iron, 1.15), 1, 7);
  S.poly([[x - 4.6, y + 2], [x + 4, y + 2], [x + 4.6, y + 9.4], [x - 5.2, y + 9.4]], ppLit(iron, x - 2, y + 4, 8, 0.4));
  S.ellipse(x - 0.3, y + 2, 4.3, 1.5, ppShade(iron, 1.2));
  S.line([[x - 3, y + 2], [x - 2.4, y - 1], [x + 1.6, y - 1], [x + 2.4, y + 2]], 1, ppShade(iron, 0.75));
}

function ppFigure(id, o, a11y, scale) {
  const view = o.view ?? 'front', turn = o.turn ?? 1, step = o.step ?? -1, carry = o.carry ?? '';
  const n = carry === 'reeds' || PP_HELD[carry] ? Math.min(3, o.n ?? 1) : 0, mirror = view === 'side' && turn < 0;
  return raSprite(`pp|${id}|${view}|${view === 'side' ? 1 : turn}|${step}|${carry}|${n}`, scale, { hc: !!(a11y && a11y.highContrast), cb: !!(a11y && a11y.cbSafe), mirror }, () => {
    const p = ppLook(id, !!(a11y && a11y.cbSafe)), side = view === 'side', t = side ? 1 : turn;
    const hand = carry ? [t * (side ? 8 : 10.5), carry === 'reeds' ? -22 : -19] : null;
    return {
      box: [-24, -58, 26, 7],
      under: (S) => S.soft(1.5, 0.5, 11 * (p.small ?? 1), 4.6, [34, 30, 26], 0.55),
      body: (S) => {
        const behind = carry === 'reeds' && view === 'back'; // the bundle is partly hidden by the body seen from behind
        if (behind && hand) ppProp(S, carry, n, hand[0], hand[1]);
        ppPerson(S, p, { view, turn: t, step, hands: hand ? { near: [side ? hand[0] : Math.abs(hand[0]), hand[1]] } : null });
        if (hand && !behind) { ppProp(S, carry, n, hand[0], hand[1]); S.ellipse(hand[0], hand[1], 2, 1.9, ppLit(p.skin, hand[0], hand[1], 3, 0.25)); }
      },
    };
  });
}

const ppFacing = (dir) => ({ view: dir === 1 || dir === 2 ? 'front' : 'back', turn: dir <= 1 ? 1 : -1 });

// styles/marks.js
const MARK_INK = [58, 36, 28], MARK_DARK = [20, 18, 16], MARK_LIGHT = [255, 252, 236];
const BOX = [-40, -24, 40, 24];

function putMark(f, depth, rank, key, make, x, y, opts = {}) {
  if (f.marks) { f.marks.push({ rank, key, make, x, y, opts }); return; }
  raBlit(f, raSprite(`mk|${key}`, 1, opts, make), x, y, depth ? (px, py) => depth[py * f.width + px] > rank : null);
}

const lit = (c, x, y, r, a = 0.26) => ppLit(c, x, y, r, a);
const hash = (a, b) => (Math.imul(a + 11, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca6b)) >>> 0;
const spread = (v, i, n) => (hash(v, i) >>> 7) % n;

function bedPoints(rx, ry, v) {
  const c = [[0, -ry], [rx, 0], [0, ry], [-rx, 0]], out = [];
  for (let i = 0; i < 4; i++) {
    const p = c[i], a = c[(i + 3) % 4], b = c[(i + 1) % 4];
    const s = [p[0] + (a[0] - p[0]) * 0.14, p[1] + (a[1] - p[1]) * 0.14], e = [p[0] + (b[0] - p[0]) * 0.14, p[1] + (b[1] - p[1]) * 0.14];
    for (let k = 0; k <= 4; k++) { const t = k / 4, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1]]); }
    for (let k = 1; k <= 3; k++) { const t = k / 4, w = ((spread(v, i * 4 + k, 5) - 2) * 0.35); out.push([e[0] + (b[0] + (p[0] - b[0]) * 0.14 - e[0]) * t + w, e[1] + (b[1] + (p[1] - b[1]) * 0.14 - e[1]) * t + w * 0.5]); }
  }
  return out;
}

function stone(S, x, y, r, v = 0) {
  S.soft(x + 1, y + r * 0.45, r * 1.5, r * 0.8, MARK_DARK, 0.45);
  const c = v & 1 ? [164, 158, 148] : [180, 172, 160];
  S.poly([[x - r, y + r * 0.2], [x - r * 0.75, y - r * 0.55], [x - r * 0.1, y - r * 0.85], [x + r * 0.7, y - r * 0.6], [x + r, y + r * 0.15], [x + r * 0.55, y + r * 0.55], [x - r * 0.55, y + r * 0.55]], lit(c, x - 1, y - 1, r + 1, 0.34));
  S.soft(x - r * 0.35, y - r * 0.45, r * 0.5, r * 0.3, [236, 232, 222], 0.9);
}
const blade = (S, x, y, dx, h, c, w = 1.1) => { S.limb(x, y, x + dx * 0.35, y - h * 0.6, w, w * 0.75, lit(c, x, y - h / 2, h, 0.3)); S.limb(x + dx * 0.35, y - h * 0.6, x + dx, y - h, w * 0.75, 0.25, lit(c, x, y - h / 2, h, 0.3)); };

const greens = (cb) => (cb ? { grass: [110, 150, 120], leaf: [60, 128, 170] } : { grass: [96, 148, 70], leaf: [70, 140, 70] });

const SOIL = { worked: [112, 76, 50], cleared: [210, 176, 130], fallow: [204, 194, 140], wet: [86, 62, 50] };

function mkSoil(soil, v, wet, o) {
  const g = greens(o.cb);
  if (soil === 'wild') return { box: BOX, line: 0.55,
    under: (S) => S.soft(0, 0, 30, 15, [70, 92, 46], 0.42),
    body: (S) => {
      for (let i = 0; i < 2; i++) stone(S, -12 + spread(v, i + 20, 25), -3 + spread(v, i + 30, 8), 3.2, i);
      for (let i = 0; i < 4; i++) {
        const x = -16 + i * 10 + spread(v, i, 5), y = -5 + spread(v, i + 9, 11) * (i === 0 || i === 3 ? 0.5 : 1);
        for (const [dx, h] of [[-3, 5], [0, 8], [3, 6]]) blade(S, x + dx * 0.4, y + 2, dx, h + spread(v, i + 5, 3), g.grass, 0.9);
      }
    } };
  const c = wet ? SOIL.wet : SOIL[soil] ?? SOIL.worked;
  return { box: BOX, line: 0.6, ink: ppShade(c, 0.48),
    body: (S) => S.poly(bedPoints(27, 13.6, v), lit(c, 0, -2, 30, 0.2)),
    over: (S) => {
      if (soil === 'cleared') for (let i = 0; i < 5; i++) {
        const x = -15 + i * 7 + spread(v, i, 4), y = -4 + spread(v, i + 50, 9);
        S.ellipse(x, y + 0.7, 2.6, 1.3, ppShade(c, 0.66)); S.ellipse(x - 0.3, y, 2.3, 1.1, lit([224, 192, 146], x - 1, y - 1, 3, 0.2));
      } else if (soil === 'fallow') for (let k = -1; k <= 1; k++) {
        const x = k * 9, y = k * 4.5;
        S.line([[x - 11, y + 5.5], [x + 11, y - 5.5]], 1.1, [172, 160, 112], 0.8);
        for (let i = 0; i < 3; i++) { const bx = x - 7 + i * 7, by = y + 3.5 - i * 3.5; S.limb(bx, by, bx - 1.2, by - 3, 0.6, 0.3, [138, 120, 70]); S.limb(bx + 1.4, by, bx + 2.2, by - 2.4, 0.55, 0.3, [160, 142, 84]); }
      } else for (let k = -1; k <= 1; k++) { // worked: three furrows, each a shaded trough beside a lit ridge
        const x = k * 8.5, y = k * 4.25, n = k ? 11 : 15, m = n / 2;
        S.line([[x - n, y + m], [x + n, y - m]], 3, ppShade(c, 0.62));
        S.line([[x - n, y + m - 2], [x + n, y - m - 2]], 1.5, ppShade(c, 1.34), 0.9);
      }
      if (wet) for (const [x, y] of [[-12, 2], [3, -5], [11, 4], [-2, 8]]) { S.ellipse(x, y, 2.1, 1.2, [96, 150, 200]); S.ellipse(x - 0.6, y - 0.4, 0.8, 0.5, [232, 248, 255]); }
    } };
}

function mkCorners(o) {
  const c = [[0, -14.5], [29, 0], [0, 14.5], [-29, 0]];
  return { box: BOX, line: 0, body: (S) => {
    const arms = c.map((p, i) => [c[(i + 3) % 4], c[(i + 1) % 4]].map((q) => [p[0] + (q[0] - p[0]) * 0.27, p[1] + (q[1] - p[1]) * 0.24]));
    const layers = o.hc ? [[4.6, [0, 0, 0], 0], [2, [255, 255, 255], 0]] : [[2.3, MARK_INK, 0.3], [1.05, MARK_LIGHT, 0]]; // width, colour, drop
    for (const [w, paint, dy] of layers) for (let i = 0; i < 4; i++) S.line([[arms[i][0][0], arms[i][0][1] + dy], [c[i][0], c[i][1] + dy], [arms[i][1][0], arms[i][1][1] + dy]], w, paint);
  } };
}

function ring(S, rx, ry, w, paint, alpha = 1, cy = 0) {
  const pts = [];
  for (let i = 0; i <= 64; i += 2) { const [c, s] = raTurn(i); pts.push([c * rx, cy + s * ry]); }
  S.line(pts, w, paint, alpha);
}

function mkSlot() {
  return { box: BOX, line: 0.6,
    under: (S) => { ring(S, 13.5, 6.8, 2.6, MARK_INK, 0.8); ring(S, 13.5, 6.8, 1.2, MARK_LIGHT); S.soft(2, 0.5, 6, 2.6, MARK_DARK, 0.45); },
    body: (S) => { S.limb(0, 0, 0, -12, 1.5, 1.2, lit([196, 150, 96], -1, -6, 6, 0.3)); S.ellipse(0, -13, 2.8, 2.1, lit([214, 170, 112], -1, -14, 3, 0.3)); } };
}

function mkWeed(o) {
  const g = greens(o.cb);
  return { box: [-18, -26, 18, 8], line: 0.6,
    under: (S) => S.soft(1, 1.5, 12, 4.5, MARK_DARK, 0.55),
    body: (S) => {
      for (const [x, h, lean, leaf] of [[-6, 9, -5, 0], [5, 8, 6, 1], [-3, 14, -3, 1], [3, 15, 3, 0], [0, 11, 0, 1], [-1, 7, -7, 0], [2, 7, 7, 1]]) blade(S, x * 0.6, 1, lean, h, o.hc ? MARK_LIGHT : leaf ? g.leaf : g.grass, 1.6);
      for (const [x, y, tx, ty] of [[-1, -7, -3, -17], [1, -8, 4, -19]]) { S.limb(x, y, tx, ty, 0.6, 0.5, [112, 104, 54]); S.ellipse(tx, ty - 1, 1.7, 2.3, lit([196, 160, 96], tx - 1, ty - 2, 3, 0.3)); }
    } };
}

function mkBranches() {
  const x = -20, y = 2;
  return { box: BOX, line: 0.6,
    under: (S) => S.soft(x, y + 1, 11, 4, MARK_DARK, 0.5),
    body: (S) => {
      S.limb(x - 9, y + 2, x + 9, y - 4, 1.7, 0.9, lit([150, 108, 70], x, y - 2, 8, 0.3));
      S.limb(x + 2, y - 1.6, x + 4, y - 7, 0.9, 0.4, [150, 108, 70]);
      S.limb(x - 7, y - 5, x + 8, y + 3, 1.5, 0.8, lit([128, 90, 58], x, y - 1, 8, 0.3));
      S.limb(x - 2, y - 2.3, x - 7, y - 1, 0.8, 0.4, [128, 90, 58]);
      S.ellipse(x - 9, y + 2, 1.4, 1.6, [214, 180, 130]); S.ellipse(x - 7, y - 5, 1.2, 1.4, [214, 180, 130]);
    } };
}

function mkTwig(o) {
  return { box: BOX, line: 0.65,
    under: (S) => { if (o.hc) { ring(S, 16, 8, 3.4, [0, 0, 0], 1, 1); ring(S, 16, 8, 1.4, [255, 255, 255], 1, 1); } S.soft(1, 2.5, 14, 4.5, MARK_DARK, 0.45); },
    body: (S) => {
      const stick = (x0, y0, x1, y1, c) => S.limb(x0, y0, x1, y1, 1.15, 0.6, lit(c, 0, -1, 9, 0.32));
      stick(-12, 2.5, 11, -5, [172, 124, 80]); stick(-10, -5, 11, 4, [134, 96, 62]); stick(-13, -1, 13, -0.5, [154, 112, 74]);
      S.limb(6, -3.3, 9, -9, 0.7, 0.4, [172, 124, 80]); S.limb(-6, -3.2, -11, -7, 0.7, 0.35, [134, 96, 62]);
      for (const [x, y, turn] of [[9.8, -9.6, -10], [-11.6, -7.4, 8]]) S.ellipse(x, y, 2.6, 1.3, lit([170, 142, 66], x - 1, y - 1, 3, 0.3), 1, turn); // two last dry leaves, the same in every mode
      for (const dx of [-1.3, 1.1]) S.line([[dx - 0.6, -3.8], [dx + 0.8, 1.4]], 1.3, [226, 204, 146]); // the cord, wound twice
    } };
}

function mkPoor(cls, v, o) {
  if (cls === 'barren') return { box: BOX, line: 0.6, body: (S) => { for (let i = 0; i < 3; i++) stone(S, -13 + i * 11 + spread(v, i + 80, 4), -4 + spread(v, i + 90, 10), 3.4 + (i % 2), i + v); } };
  if (cls === 'salty') return { box: BOX, line: 0.45, ink: [120, 104, 88],
    under: (S) => S.soft(0, 0, 26, 13, [244, 240, 228], 0.45),
    body: (S) => { for (let i = 0; i < 5; i++) { const x = -16 + i * 7 + spread(v, i, 4), y = -5 + spread(v, i + 110, 11), w = 3.6 + spread(v, i + 3, 2); S.poly([[x - w, y], [x - w * 0.4, y - 1.6], [x + w * 0.3, y - 0.8], [x + w, y - 0.2], [x + w * 0.4, y + 1.3], [x - w * 0.5, y + 1]], lit([250, 248, 240], x - 1, y - 1, w, 0.16)); } } };
  if (cls === 'waterlogged') return { box: [-32, -24, 32, 20], line: 0.55, ink: [52, 74, 82],
    under: (S) => { S.poly(bedPoints(23, 11.5, v + 3), [88, 140, 184], 0.72); S.soft(-4, -2, 16, 7, [190, 222, 240], 0.7); S.line([[-13, 1], [-5, 1]], 1.1, MARK_LIGHT, 0.95); S.line([[3, 5], [12, 5]], 1.1, MARK_LIGHT, 0.95); },
    body: (S) => { for (const dx of [-16, 14]) { blade(S, dx - 1, 0, -4, 9, [92, 138, 70]); S.limb(dx, -1, dx + 1.4, -15, 0.8, 0.6, [112, 148, 74]); S.ellipse(dx + 1.3, -14.5, 1.7, 3.2, lit([150, 104, 70], dx, -16, 4, 0.3)); } } };
  return { box: BOX, line: 0, body: (S) => { for (let k = -3; k <= 3; k++) { const x = k * 7, half = 1 - Math.abs(k) / 4.4; S.limb(x - 7 * half, -7 * half, x + 7 * half, 7 * half, 0.7, 1.1, o.hc ? [0, 0, 0] : [26, 34, 30], 0.55); } } };
}

function mkHook(o) {
  const pts = [[2.5, -15], [0, -15], [0, -5], [-0.6, -2.6], [-2.4, -2], [-4.2, -3], [-4.6, -5.6]];
  return { box: [-14, -22, 14, 8], line: o.hc ? 1.3 : 0.9, ink: MARK_INK, under: (S) => S.soft(0, 0, 7, 3, MARK_DARK, 0.4),
    body: (S) => { S.line(pts, 1.7, lit(MARK_LIGHT, -1, -9, 9, 0.14)); S.ellipse(0, -16.6, 1.9, 1.9, MARK_LIGHT); },
    over: (S) => S.ellipse(0, -16.6, 0.8, 0.8, MARK_INK) };
}
function mkNetPost(o) {
  return { box: [-16, -34, 16, 8], line: o.hc ? 1.1 : 0.7,
    under: (S) => { S.soft(0, 2, 8, 3, MARK_DARK, 0.4); ring(S, 6, 2.5, 0.8, MARK_LIGHT, 0.8, 2); },
    body: (S) => {
      for (const [a, b] of [[[-9, -22], [-4, -8]], [[9, -22], [4, -8]], [[-4, -22], [-2, -8]], [[4, -22], [2, -8]], [[-4, -8], [4, -8]], [[-7, -16], [7, -16]], [[-5.5, -12], [5.5, -12]]]) S.line([a, b], 0.7, [236, 226, 196]);
      S.limb(0, 2, 0, -27, 1.6, 1.2, lit([168, 118, 76], -1, -13, 10, 0.3));
      S.limb(-9.5, -22, 9.5, -22, 1.1, 1.1, lit([186, 136, 88], 0, -23, 6, 0.3));
      S.ellipse(0, -28, 1.8, 1.8, [200, 154, 104]);
    } };
}
function mkFloat(o) {
  return { box: [-9, -22, 9, 7], line: o.hc ? 1.2 : 0.8, body: (S) => {
    S.limb(0, -4, 0, -15, 0.7, 0.5, MARK_INK); S.ellipse(0, -15, 1.4, 1.4, o.cb ? [214, 112, 20] : [204, 62, 44]);
    const r = o.hc ? 5 : 4.4;
    S.ellipse(0, -1, r, r, lit([250, 244, 230], -1.5, -3, 5, 0.22));
    const cap = [[-r, -1]]; for (let i = 32; i <= 64; i += 4) { const [c, s] = raTurn(i); cap.push([c * r, -1 + s * r]); }
    S.poly(cap, lit(o.cb ? [214, 112, 20] : [204, 62, 44], -1.5, -3, 5, 0.3));
    S.line([[-r, -1], [r, -1]], 1.5, MARK_DARK); S.ellipse(-1.6, -3.3, 1, 0.8, [255, 236, 222]);
  } };
}
function mkRipple(r, o) {
  return { box: [-r - 3, -r / 2 - 3, r + 3, r / 2 + 4], line: 0, body: (S) => { ring(S, r, r / 2, o.hc ? 2.6 : 1.5, MARK_DARK, o.hc ? 1 : 0.55); ring(S, r, r / 2, 1.1, MARK_LIGHT, 1, 0.8); } };
}

function mkPond(stock, o) {
  return { box: [-30, -18, 30, 14], line: o.hc ? 1 : 0.65,
    body: (S) => {
      S.ellipse(0, -2, 23, 11, lit([140, 132, 118], -6, -8, 22, 0.3));
      S.ellipse(0, -2, 18, 7.6, (x, y) => (y < -5 ? [62, 116, 150] : y < 0 ? [88, 150, 190] : [112, 172, 206]));
      for (let i = 0; i < 16; i++) { const [c, s] = raTurn(i * 4); stone(S, c * 20.5, -2 + s * 9.3 - 0.5, 3.3 - (i % 3) * 0.3, i); }
    },
    over: (S) => {
      S.line([[-10, -4], [-6, -4.6], [-3, -4]], 0.8, MARK_LIGHT, 0.9); S.line([[5, 1], [9, 0.4], [12, 1]], 0.8, MARK_LIGHT, 0.9);
      for (let i = 0; i < stock; i++) { const x = -7 + i * 13, y = -3 + i * 2; S.ellipse(x, y, 4.2, 2.1, lit([236, 214, 150], x - 1, y - 1, 4, 0.25)); S.poly([[x + 3.4, y], [x + 7, y - 2.4], [x + 7, y + 2.4]], [214, 180, 110]); S.ellipse(x - 2.2, y - 0.5, 0.6, 0.6, MARK_DARK); }
    } };
}
function mkDitch(edge, o) {
  const [a, b] = { NE: [[0, -15], [30, 0]], SE: [[30, 0], [0, 15]], SW: [[0, 15], [-30, 0]], NW: [[-30, 0], [0, -15]] }[edge];
  const at = (t, dy) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + dy];
  return { box: [-36, -22, 36, 22], line: o.hc ? 0.9 : 0.5,
    body: (S) => S.line([at(0, 1.5), at(1, 1.5)], 5, lit([122, 90, 58], 0, 0, 20, 0.2)),
    over: (S) => { S.line([at(0.02, 1.8), at(0.98, 1.8)], 2.6, [88, 150, 190]); S.line([at(0.34, 1.3), at(0.5, 1.3)], 0.9, MARK_LIGHT); S.line([at(0.68, 1.3), at(0.76, 1.3)], 0.9, MARK_LIGHT); } };
}


function mkMarker(kind, inset, c, o) {
  const under = o.hc ? [0, 0, 0] : MARK_DARK, w = o.hc ? 4.4 : 3.4;
  const loop = (rx, ry) => { const p = bedPoints(rx, ry, 0); return [...p, p[0]]; };
  const rings = [loop(26 - inset * 2, 13 - inset), ...(kind === 'focus' || kind === 'pick' || kind === 'place' ? [loop(31, 15.5)] : [])];
  const mid = (pts) => pts.map(([x, y]) => [x + 0.5, y + 0.5]);
  const signs = kind === 'place' ? [[[-7, 0], [7, 0]], [[0, -4], [0, 4]]] : kind === 'blocked' ? [[[-6, -3], [6, 3]], [[-6, 3], [6, -3]]] : [];
  return { box: [-36, -20, 36, 20], line: 0, body: (S) => {
    for (const r of rings) S.line(mid(r), w, under, 0.92);
    for (const r of rings) S.line(mid(r), 1.6, c);
    for (const s of signs) S.line(mid(s), w, under);
    for (const s of signs) S.line(mid(s), 2, c);
  } };
}

function mkDrop() {
  return { box: [-6, -9, 6, 7], line: 0.7, body: (S) => { S.poly([[0, -6.5], [2.6, -1], [-2.6, -1]], [96, 170, 230]); S.ellipse(0, 0.6, 3, 3.1, lit([96, 170, 230], -1, -1, 4, 0.3)); S.ellipse(-1, -0.4, 0.9, 1.2, MARK_LIGHT); } };
}
function mkSpark() {
  return { box: [-9, -9, 9, 9], line: 0.8, body: (S) => S.poly([[0, -6], [1.4, -1.4], [6, 0], [1.4, 1.4], [0, 6], [-1.4, 1.4], [-6, 0], [-1.4, -1.4]], lit([255, 226, 110], -1, -1, 6, 0.2)), over: (S) => S.ellipse(0, 0, 1.4, 1.4, MARK_LIGHT) };
}
function mkPuff() {
  return { box: [-8, -7, 8, 7], line: 0.6, body: (S) => { for (const [x, y, r] of [[-2.4, 0.6, 2.6], [2.4, 0.8, 2.4], [0, -1.2, 3]]) S.ellipse(x, y, r, r * 0.85, lit([186, 150, 108], x - 1, y - 2, r + 1, 0.3)); } };
}
function mkSplash() {
  return { box: [-18, -10, 18, 11], line: 0, body: (S) => { ring(S, 14, 7, 2.6, MARK_DARK, 0.7); ring(S, 14, 7, 1.3, [160, 214, 250]); } };
}

function mkOffer(o) {
  return { box: [-13, -12, 13, 17], line: o.hc ? 1.3 : 1, ink: [52, 32, 24], body: (S) => {
    const pts = [];
    for (const [cx, cy, i0] of [[4, -3, 48], [4, 3, 0], [-4, 3, 16], [-4, -3, 32]]) for (let i = i0; i <= i0 + 16; i += 4) { const [c, s] = raTurn(i); pts.push([cx + c * 5.4, cy + s * 5.4]); }
    S.poly(pts, lit([255, 224, 104], -3, -5, 12, 0.18));
    S.poly([[-3.6, 7.6], [3.6, 7.6], [0, 13.6]], [246, 208, 84]);
  }, over: (S) => S.soft(-4.5, -5, 4, 2.4, MARK_LIGHT, 0.85) };
}

const LANTERNS = [[214, 52, 44], [236, 176, 48], [226, 96, 44]];
function mkLantern(i) {
  const c = LANTERNS[i % 3];
  return { box: [-13, -3, 13, 32], line: 0.8, ink: [70, 40, 30],
    under: (S) => S.soft(0, 12, 13, 14, [255, 214, 130], 0.45),
    body: (S) => {
      S.ellipse(0, 12, 10, 10.5, (x, y) => { const d = ((x + 2) * (x + 2) + (y - 10) * (y - 10)) / 150; return d < 0.18 ? [255, 236, 190] : ppShade(c, d < 0.5 ? 1.12 : d < 0.95 ? 1 : 0.78); });
      for (const [y, w] of [[1.5, 5], [22.5, 4.6]]) S.poly([[-w, y - 1.8], [w, y - 1.8], [w, y + 1.8], [-w, y + 1.8]], lit([128, 82, 48], -2, y - 1, 6, 0.3));
      S.line([[0, 24], [0, 26]], 1, [236, 176, 48]); S.poly([[-1.6, 25.5], [1.6, 25.5], [3, 31], [-3, 31]], [236, 176, 48]);
    },
    over: (S) => { for (const k of [-5.4, 0, 5.4]) S.line([[k * 0.55, 3.4], [k * 1.15, 12], [k * 0.55, 20.6]], 0.55, ppShade(c, 0.66), 0.75); } };
}

// styles/mk-boats.js
const BK_WOOD = [164, 112, 70], BK_WOOD_DARK = [104, 70, 46], BK_STRAW = [206, 164, 92];

function bkPole(S, x0, y0, x1, y1, r, c) {
  S.limb(x0, y0, x1, y1, r, r * 0.9, ppShade(c, 0.78));
  S.limb(x0 - r * 0.3, y0, x1 - r * 0.3, y1, r * 0.55, r * 0.5, ppShade(c, 1.12));
}

function bkWake(S, x, y, k = 1) {
  S.soft(x + 2, y + 6, 44 * k, 10, [24, 52, 92], 0.5);
  for (const [dx, dy, w] of [[-44, 8, 13], [-19, 13, 19], [23, 11, 13], [38, 5, 9]]) S.line([[x + dx * k, y + dy], [x + (dx + w / 2) * k, y + dy + 1], [x + (dx + w) * k, y + dy]], 0.8, [206, 232, 240], 0.7);
}

function bkHullBack(S, x, y, k = 1) {
  const gun = [[-40, -12], [-30, -13.5], [0, -10.5], [30, -13.5], [42, -15]].map(([a, b]) => [x + a * k, y + b]);
  S.poly([...gun, [x + 30 * k, y - 4.5], [x, y - 0.5], [x - 28 * k, y - 3.5]], [112, 72, 48]);
  S.line(gun, 1.6, [170, 122, 80]);
  for (const d of [-20, -3, 15]) S.line([[x + d * k, y - 11], [x + d * k + 2, y - 3]], 1.6, ppShade(BK_WOOD, 0.95));
}

function bkHullFront(S, x, y, k = 1, eyes = true) {
  const near = [[-40, -12], [-28, -3.5], [0, -0.5], [30, -4.5], [42, -15]].map(([a, b]) => [x + a * k, y + b]);
  S.poly([...near, [x + 30 * k, y + 4], [x + 14 * k, y + 8], [x - 14 * k, y + 8], [x - 30 * k, y + 2]], (px, py) => ppShade([190, 136, 84], 1.18 - (py - y + 8) / 34));
  for (const d of [1.2, 4.6]) S.line([[x - 33 * k, y - 5 + d * 0.8], [x - 14 * k, y + d], [x + 14 * k, y + d], [x + 34 * k, y - 7 + d]], 0.6, [114, 76, 50]);
  S.line(near, 2.2, [224, 180, 118]);
  S.line(near.map(([a, b]) => [a, b + 2.4]), 1.2, [186, 56, 40]);
  if (eyes) {
    S.ellipse(x + 32 * k, y - 6.5, 4.2, 2.7, [244, 238, 220], 1, -5); S.ellipse(x + 33 * k, y - 6.9, 1.7, 1.7, [30, 24, 24]);
    S.line([[x + 27.5 * k, y - 8], [x + 31 * k, y - 10.6], [x + 36 * k, y - 10.4]], 0.9, [40, 30, 28]);
  }
}

function bkCanopy(S, x, y) {
  for (const d of [-22, -6]) bkPole(S, x + d, y - 3, x + d, y - 18, 0.9, BK_WOOD_DARK);
  const top = [];
  for (let i = 32; i <= 64; i += 4) { const [c, s] = raTurn(i); top.push([x - 14 + c * 13, y - 16 + s * 9]); }
  S.poly(top, ppLit(BK_STRAW, x - 16, y - 20, 12, 0.35));
  for (const d of [-20, -14, -8]) S.line([[x + d, y - 23 + Math.abs(d + 14) * 0.3], [x + d, y - 16]], 0.6, ppShade(BK_STRAW, 0.62));
  S.line([[x + 14, y - 8], [x + 14, y - 18], [x + 18, y - 18]], 0.9, BK_WOOD_DARK);
  S.ellipse(x + 14, y - 10, 2.4, 3.2, ppLit([236, 168, 64], x + 13, y - 11, 4, 0.3));
}

function bkMoored(cover, eyes = true, k = 0.9) {
  return {
    box: [-46, -34, 46, 18],
    under: (S) => bkWake(S, 0, 0, k),
    body: (S) => {
      bkHullBack(S, 0, 0, k);
      if (cover) {
        const top = [];
        for (let i = 32; i <= 64; i += 4) { const [c, s] = raTurn(i); top.push([-6 + c * 14, -7 + s * 13]); }
        S.poly(top, ppLit(BK_STRAW, -10, -13, 16, 0.35));
        for (const d of [-14, -8, -2, 3]) S.line([[d, -18 + Math.abs(d + 6) * 0.35], [d, -7]], 0.6, ppShade(BK_STRAW, 0.62));
        S.line([[-19, -8], [-6, -20], [7, -8]], 0.8, ppShade(BK_STRAW, 0.55));
      }
      bkPole(S, 4, -5, 34 * k, -23, 1.1, [226, 188, 120]);
      S.ellipse(34 * k, -23, 5, 2.2, ppLit([206, 152, 88], 33, -24, 5, 0.3), 1, -6);
      bkPole(S, 0, -6, 0, -31, 0.7, BK_WOOD_DARK);
      S.line([[0, -31], [3.4, -30.6], [2, -30]], 0.7, BK_WOOD_DARK);
      S.ellipse(0, -27, 2.6, 3.2, ppLit([236, 168, 64], -1, -28, 4, 0.3));
      for (const d of [-3.4, 3.4]) S.line([[-1.4, -27 + d], [1.4, -27 + d]], 0.9, [150, 60, 44]);
      bkHullFront(S, 0, 0, k, eyes);
    },
  };
}

function bkRowing(p, u, eyes = true) {
  const s = u === null ? 0.25 : (u + 0.5) % 1;
  const [sweep] = raTurn(s * 64), inWater = u !== null && s >= 0.5;
  const pin = [14, -8], grip = [2.5 + sweep * 7, -16.5 + sweep * 2.5];
  const blade = [pin[0] + 13 - sweep * 14, inWater ? 13 : 4];
  const along = (t) => [grip[0] + (pin[0] - grip[0]) * t, grip[1] + (pin[1] - grip[1]) * t];
  const hands = [along(0.3), along(-0.02)];
  const dx = blade[0] - pin[0], dy = blade[1] - pin[1], len = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / len, uy = dy / len;
  return {
    box: [-48, -52, 50, 20],
    under: (S) => bkWake(S, 0, 0),
    body: (S) => {
      bkHullBack(S, 0, 0);
      ppSeated(S, p, -10, -8, sweep * -3.6, hands);
      bkHullFront(S, 0, 0, 1, eyes);
      const [ax, ay] = along(-0.22);
      bkPole(S, ax, ay, blade[0], blade[1], 1.35, [226, 188, 120]);
      const turn = []; // the blade: a long flat leaf along the loom
      for (let i = 0; i < 64; i += 4) { const [c, sn] = raTurn(i); turn.push([blade[0] + c * 9 * ux - sn * 3.4 * uy, blade[1] + c * 9 * uy + sn * 3.4 * ux]); }
      S.poly(turn, ppLit([206, 152, 88], blade[0] - 2, blade[1] - 1, 8, 0.35));
      S.line([[blade[0] - ux * 7, blade[1] - uy * 7], [blade[0] + ux * 6, blade[1] + uy * 6]], 0.6, [150, 100, 58]);
      S.limb(pin[0], pin[1] + 5, pin[0], pin[1] - 3, 1.4, 1.1, BK_WOOD_DARK);
      S.line([[pin[0] - 1.8, pin[1] - 0.8], [pin[0] + 1.8, pin[1] + 0.8]], 1.1, [236, 222, 180]);
      for (const h of hands) { S.ellipse(h[0], h[1], 2.1, 2, ppLit(p.skin, h[0] - 0.5, h[1] - 0.5, 3, 0.25)); for (const k of [-1, 0.2, 1.4]) S.line([[h[0] + k - 0.3, h[1] - 1.5], [h[0] + k + 0.3, h[1] + 1.4]], 0.4, ppShade(p.skin, 0.62)); }
    },
    over: (S) => {
      if (u === null) return;
      if (!inWater) { for (const [ox, oy] of [[-3, 4], [1, 7], [4, 5]]) S.ellipse(blade[0] + ox, blade[1] + oy, 0.7, 1.3, [224, 242, 250]); return; }
      for (const [ox, oy, w] of [[-14, 1, 8], [8, 0, 9], [-6, 4, 14]]) S.line([[blade[0] + ox, blade[1] + oy], [blade[0] + ox + w / 2, blade[1] + oy + 1.2], [blade[0] + ox + w, blade[1] + oy]], 1.1, [234, 248, 250]);
      for (const [ox, oy] of [[-9, -4], [-5, -7], [9, -4], [12, -6]]) S.ellipse(blade[0] + ox, blade[1] + oy, 0.9, 1.2, [236, 250, 252]);
    },
  };
}

const BK_ROD_TIP = [30, -36];

function bkFishing(p, roof) {
  return {
    box: [-48, -52, 46, 18],
    under: (S) => bkWake(S, 0, 0, 0.88),
    body: (S) => {
      bkHullBack(S, 0, 0, 0.88);
      if (roof) bkCanopy(S, 0, -1);
      const hands = [[9, -13], [4.5, -10.5]];
      ppSeated(S, p, -5, -7, 0, hands);
      bkHullFront(S, 0, 0, 0.88, false);
      bkPole(S, 2, -9.5, BK_ROD_TIP[0], BK_ROD_TIP[1], 0.85, [214, 178, 104]);
      ppArm(S, p, [-3, -23], [2, -15], hands[1]);
    },
  };
}

// styles/mk-things.js
const TH_WOOD = [164, 112, 70], TH_DARK = [104, 70, 46], TH_BAMBOO = [214, 178, 104], TH_STRAW = [206, 164, 92], TH_IRON = [140, 152, 164], TH_LEAF = [78, 138, 66], TH_CLAY = [184, 104, 70];
const TH_CLOTH = [244, 236, 214], TH_PAPER = [250, 246, 232], TH_INK = [56, 40, 34];
const thRnd = (a, b) => (hash3(a, b, 907) & 1023) / 1024;
const thAt = (u, v, z = 0) => [(u - v) * 32, (u + v) * 16 - z];
const thShadow = (S, x, y, rx, ry, a = 0.45) => S.soft(x + rx * 0.2, y + ry * 0.2, rx, ry, [34, 30, 26], a);
const thFlat = (S, pts, c) => S.poly(pts, ppShade(c, 1));

function thLeaf(S, x, y, a, len, c) {
  const [co, si] = raTurn(a), dx = co * len, dy = si * len, nx = -dy * 0.36, ny = dx * 0.36;
  S.poly([[x, y], [x + dx * 0.45 + nx, y + dy * 0.45 + ny], [x + dx, y + dy], [x + dx * 0.45 - nx, y + dy * 0.45 - ny]], c);
  S.line([[x, y], [x + dx * 0.8, y + dy * 0.8]], 0.35, ppShade(c, 1.35), 0.7);
}

function thCrown(S, clumps, seed, n = 30) {
  clumps.forEach(([x, y, r], k) => {
    S.ellipse(x, y, r, r * 0.82, ppShade(TH_LEAF, 0.66));
    for (let i = 0; i < n; i++) {
      const a = Math.floor(thRnd(k * 71 + i, seed) * 64), [co, si] = raTurn(a), d = Math.sqrt(thRnd(k * 13 + i * 3, seed + 5)) * r * 0.9;
      const px = x + co * d, py = y + si * d * 0.8;
      const light = 0.98 - ((px - x) * 0.5 + (py - y)) / (r * 2.6) + (thRnd(i + k, seed + 9) - 0.5) * 0.14;
      thLeaf(S, px, py, a + Math.floor(thRnd(i, k) * 10), 5.6, ppShade(light > 1.12 ? [132, 172, 70] : TH_LEAF, light));
    }
  });
}

function thTree(v = 0) {
  return {
    box: [-34, -74, 34, 12],
    under: (S) => thShadow(S, 2, 1, 24, 10, 0.5),
    body: (S) => {
      const bark = [112, 80, 58];
      S.limb(0, -2, -1, -20, 4.6, 3, ppLit(bark, -1, -10, 7, 0.4));
      for (const d of [-1, 1]) S.limb(0, -3, d * 8, 1.5, 2.6, 0.7, ppShade(bark, d < 0 ? 1 : 0.8));
      S.limb(-1, -18, -11, -32, 2.4, 1.2, bark);
      S.limb(-1, -19, 10, -31, 2.4, 1.2, ppShade(bark, 0.82));
      thCrown(S, v ? [[11, -33, 11], [-12, -36, 13], [0, -30, 11], [13, -47, 12], [-9, -50, 12], [3, -58, 12], [1, -43, 14]] : [[13, -34, 12], [-14, -34, 13], [2, -30, 11], [15, -45, 11], [-12, -47, 13], [3, -55, 13], [1, -42, 14]], v);
    },
  };
}

function thBush() {
  return {
    box: [-20, -26, 20, 9],
    under: (S) => thShadow(S, 1, 1, 14, 6, 0.45),
    body: (S) => {
      thCrown(S, [[-6, -6, 8], [6, -6, 8], [0, -11, 9]], 3, 22);
      for (const [x, y] of [[-8, -8], [3, -15], [8, -5]]) { S.ellipse(x, y, 1.6, 1.6, [240, 120, 100]); S.ellipse(x, y, 0.6, 0.6, [255, 220, 120]); }
    },
  };
}

function thReeds(v = 0) {
  return {
    box: [-26, -40, 26, 10],
    under: (S) => S.soft(1, 1, 18, 7, [30, 46, 40], 0.4),
    body: (S) => {
      for (let i = 0; i < 24; i++) {
        const x = -15 + thRnd(i, v * 7 + 1) * 30, y = -5 + thRnd(i, v * 7 + 2) * 10, h = 15 + thRnd(i, v * 7 + 3) * 15, lean = (thRnd(i, v * 7 + 4) - 0.5) * 9;
        const c = i % 3 === 0 ? [168, 184, 88] : i % 3 === 1 ? [112, 150, 66] : [140, 170, 76];
        S.limb(x, y, x + lean * 0.4, y - h * 0.55, 1, 0.7, c);
        S.limb(x + lean * 0.4, y - h * 0.55, x + lean, y - h, 0.7, 0.25, ppShade(c, 1.1));
        if (i % 7 === 0) S.limb(x + lean, y - h - 0.5, x + lean * 1.1, y - h - 5, 1.5, 1.2, [150, 98, 60]);
      }
    },
    line: 0.6,
  };
}

function thHouse(v = 0) {
  const P = thAt, wall = v ? [222, 196, 150] : [236, 214, 170];
  const red = v ? [164, 96, 62] : [190, 78, 52];
  return {
    box: [-46, -78, 48, 26],
    under: (S) => thShadow(S, 3, 4, 34, 15, 0.45),
    body: (S) => {
      const face = (pts, c) => S.poly(pts, ppLit(c, pts[0][0] + 12, pts[0][1] - 4, 44, 0.2));
      for (const [u, w] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42], [0.02, 0.42], [0.42, 0.02]]) bkPole(S, ...P(u, w, 0), ...P(u, w, 14), 1.8, TH_DARK);
      face([P(-0.55, 0.55, 17), P(0.55, 0.55, 17), P(0.55, 0.55, 12.5), P(-0.55, 0.55, 12.5)], TH_WOOD);
      face([P(0.55, 0.55, 17), P(0.55, -0.55, 17), P(0.55, -0.55, 12.5), P(0.55, 0.55, 12.5)], TH_DARK);
      thFlat(S, [P(-0.55, -0.55, 17), P(0.55, -0.55, 17), P(0.55, 0.55, 17), P(-0.55, 0.55, 17)], ppShade(TH_WOOD, 1.18));
      face([P(-0.42, 0.36, 17), P(0.4, 0.36, 17), P(0.4, 0.36, 42), P(-0.42, 0.36, 42)], wall);
      face([P(0.4, 0.36, 17), P(0.4, -0.42, 17), P(0.4, -0.42, 42), P(0.4, 0.36, 42)], ppShade(wall, 0.72));
      for (let u = -0.32; u < 0.4; u += 0.1) S.line([P(u, 0.36, 17), P(u, 0.36, 42)], 0.5, ppShade(wall, 0.75));
      for (let w = 0.26; w > -0.4; w -= 0.1) S.line([P(0.4, w, 17), P(0.4, w, 42)], 0.5, ppShade(wall, 0.58));
      S.poly([P(-0.36, 0.37, 17), P(-0.18, 0.37, 17), P(-0.18, 0.37, 36), P(-0.36, 0.37, 36)], [62, 40, 34]);
      S.poly([P(-0.36, 0.375, 36), P(-0.18, 0.375, 36), P(-0.18, 0.375, 29), P(-0.24, 0.375, 27), P(-0.3, 0.375, 30), P(-0.36, 0.375, 28)], [190, 62, 48]);
      for (const [x, y] of [[-11, -20], [11, -18]]) {
        const k = x < 0 ? 0.5 : -0.5, q = (dx, dy) => [x + dx, y + dy + dx * k];
        S.poly([q(-4, -5), q(4, -5), q(4, 5), q(-4, 5)], TH_DARK);
        S.poly([q(-3, -4), q(3, -4), q(3, 4), q(-3, 4)], [70, 48, 40]);
        S.line([q(0, -4), q(0, 4)], 0.7, TH_BAMBOO); S.line([q(-3, 0), q(3, 0)], 0.7, TH_BAMBOO);
      }
      const eave = [P(-0.66, 0.62, 41), P(0, 0.62, 38.5), P(0.66, 0.62, 42)], ridge = [P(0.44, 0, 66), P(-0.44, 0, 66)];
      thFlat(S, [P(-0.66, -0.62, 42), P(0.66, -0.62, 42), ...ridge], ppShade(red, 0.82));
      thFlat(S, [P(0.66, 0.62, 42), P(0.66, -0.62, 42), ridge[0]], ppShade(red, 0.64));
      thFlat(S, [P(0.4, 0.34, 42), P(0.4, -0.38, 42), P(0.42, 0, 60)], ppShade(wall, 0.66));
      S.poly([...eave, ...ridge], ppLit(red, -6, -52, 30, 0.2));
      const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      for (let r = 0; r < 5; r++) {
        const t = r / 5, a = lerp(eave[0], ridge[1], t), b = lerp(eave[2], ridge[0], t), n = 13 - r;
        for (let i = 0; i < n; i++) {
          const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), m = lerp(p, q, 0.5), sag = raTurn(((i + 0.5) / n) * 32)[1] * 3 * (1 - t);
          S.line([[p[0], p[1] + sag * 0.7], [m[0], m[1] + sag + 2], [q[0], q[1] + sag * 0.7]], 0.75, ppShade(red, 0.68));
        }
      }
      bkPole(S, ...ridge[1], ...ridge[0], 2.1, [120, 50, 40]);
      S.line(eave, 1.4, ppShade(red, 0.55));
      for (const u of [-0.37, -0.17]) bkPole(S, ...P(u, 0.9, 0), ...P(u, 0.56, 16), 1.1, TH_WOOD);
      for (let k = 1; k < 5; k++) bkPole(S, ...P(-0.37, 0.9 - k * 0.067, k * 3.2), ...P(-0.17, 0.9 - k * 0.067, k * 3.2), 0.9, TH_BAMBOO);
      const [jx, jy] = P(0.62, 0.3, 0);
      thShadow(S, jx, jy, 9, 4);
      S.ellipse(jx, jy - 6, 6.5, 7, ppLit([122, 82, 62], jx - 1, jy - 7, 8, 0.45));
      S.ellipse(jx, jy - 12.4, 4.2, 1.8, [96, 62, 48]);
      S.ellipse(jx, jy - 12.6, 3, 1.1, [74, 108, 128]);
    },
  };
}

function thLantern(S, x, y) {
  S.line([[x, y - 9], [x, y - 5]], 0.7, TH_INK);
  S.ellipse(x, y, 3.6, 4.4, ppLit([220, 72, 48], x - 1, y - 1, 5, 0.35));
  for (const d of [-4.4, 4.4]) S.line([[x - 2, y + d], [x + 2, y + d]], 1.1, [236, 190, 60]);
  S.line([[x, y + 5], [x, y + 8]], 0.7, [236, 190, 60]);
}

function thSack(S, x, y, c) {
  S.poly([[x - 2, y - 9], [x + 2, y - 9], [x + 5, y - 4], [x + 4, y + 1], [x - 4, y + 1], [x - 5, y - 4]], ppLit(c, x - 2, y - 5, 7, 0.34));
  S.limb(x - 1, y - 9, x - 3, y - 12, 1.2, 0.8, c); S.limb(x + 1, y - 9, x + 3, y - 12, 1.2, 0.8, ppShade(c, 0.85));
  S.line([[x - 2.4, y - 8.6], [x + 2.4, y - 8.6]], 1.1, [150, 60, 44]);
}

function thFish(S, x, y, a) {
  const [c, n] = raTurn(a);
  S.poly([[x - c * 4, y - n * 4], [x - c * 7.4 + n * 2.4, y - n * 7.4 - c * 2.4], [x - c * 7.4 - n * 2.4, y - n * 7.4 + c * 2.4]], [110, 132, 150]);
  S.ellipse(x, y, 5.2, 2.4, ppLit([176, 194, 206], x, y - 1, 5, 0.34), 1, a);
  S.ellipse(x + c * 3, y + n * 3 - 0.4, 0.8, 0.8, [28, 26, 30]);
}

const thStallAt = (u, v, z = 0) => [(u - v) * 26, (u + v) * 13 - z * 0.86];

function thStall(colour, behind, counter, roof) {
  const P = thStallAt;
  return {
    box: [-36, -60, 36, 20],
    under: (S) => thShadow(S, 3, 3, 28, 12, 0.45),
    body: (S) => {
      for (const u of [-0.37, 0.4]) bkPole(S, ...P(u, -0.38, 0), ...P(u, -0.38, 48), 1.4, TH_BAMBOO);
      behind(S);
      for (const u of [-0.34, 0.34]) bkPole(S, ...P(u, 0.24, 0), ...P(u, 0.24, 12), 1.9, TH_DARK);
      S.poly([P(-0.42, 0.34, 12), P(0.42, 0.34, 12), P(0.42, 0.34, 5), P(-0.42, 0.34, 5)], ppLit(colour, -14, 2, 30, 0.3));
      for (let u = -0.32; u < 0.42; u += 0.15) S.line([P(u, 0.345, 11), P(u, 0.345, 6)], 0.7, ppShade(colour, 0.7));
      thFlat(S, [P(-0.44, 0.08, 13), P(0.44, 0.08, 13), P(0.44, 0.36, 13), P(-0.44, 0.36, 13)], ppShade(TH_WOOD, 1.2));
      S.line([P(-0.44, 0.36, 13), P(0.44, 0.36, 13)], 1.4, TH_WOOD);
      counter(S);
      for (const u of [-0.39, 0.43]) bkPole(S, ...P(u, 0.38, 0), ...P(u, 0.38, 37), 1.3, TH_BAMBOO);
      if (roof) roof(S, P, colour); else for (let i = 0; i < 6; i++) {
        const u0 = -0.43 + (i * 0.9) / 6, u1 = u0 + 0.9 / 6, c = i % 2 ? TH_CLOTH : colour;
        S.poly([P(u0, -0.42, 50), P(u1, -0.42, 50), P(u1, 0.44, 39), P(u0, 0.44, 39)], ppLit(c, -10, -44, 36, 0.2));
        const [ax, ay] = P(u0, 0.44, 39), [bx, by] = P(u1, 0.44, 39);
        S.poly([[ax, ay], [bx, by], [bx - 0.6, by + 3], [(ax + bx) / 2, (ay + by) / 2 + 5], [ax + 0.6, ay + 3]], ppShade(c, 0.82));
      }
      if (!roof) bkPole(S, ...P(-0.42, -0.42, 50), ...P(0.46, -0.42, 50), 1, TH_DARK);
      thLantern(S, -14, -20);
    },
  };
}

const thFarmStall = (roof) => thStall([66, 134, 84], (S) => {
  bkPole(S, ...thStallAt(-0.3, -0.24, 0), ...thStallAt(-0.27, -0.26, 32), 1.1, TH_WOOD);
  const [hx, hy] = thStallAt(-0.27, -0.26, 32);
  S.poly([[hx - 1.5, hy - 2], [hx + 9, hy + 1], [hx + 8, hy + 6], [hx - 1.5, hy + 2]], ppLit(TH_IRON, hx + 2, hy, 8, 0.4));
  bkPole(S, ...thStallAt(0.16, -0.3, 0), ...thStallAt(0.18, -0.3, 29), 1.1, TH_WOOD);
  const [fx, fy] = thStallAt(0.18, -0.3, 29);
  S.line([[fx - 4.5, fy - 7], [fx - 4, fy - 1], [fx + 4, fy - 1], [fx + 4.5, fy - 7]], 1.3, TH_IRON);
  S.line([[fx, fy - 8], [fx, fy + 1]], 1.3, TH_IRON);
}, (S) => {
  for (const [u, c] of [[-0.16, [214, 188, 134]], [0.03, [190, 156, 106]]]) { const [x, y] = thStallAt(u, 0.22, 14); thSack(S, x, y, c); }
  const [x, y] = thStallAt(0.27, 0.22, 14);
  S.poly([[x - 5, y - 6], [x + 5, y - 6], [x + 3.6, y + 1], [x - 3.6, y + 1]], ppLit(TH_CLAY, x - 1, y - 4, 7, 0.4));
  for (const a of [40, 46, 54]) thLeaf(S, x, y - 6, a, 8, [108, 168, 68]);
}, roof);

const thWaterStall = (roof) => thStall([54, 108, 168], (S) => {
  for (const u of [-0.3, -0.18]) { const [x, y] = thStallAt(u, -0.24, 0); S.line([[x, y], [x + 7, y - 40]], 0.9, TH_BAMBOO); S.line([[x + 7, y - 40], [x + 10, y - 24]], 0.45, TH_INK); }
  const [nx, ny] = thStallAt(0.18, -0.3, 30);
  for (let k = 0; k <= 4; k++) { S.line([[nx - 9 + k * 4.5, ny - 9], [nx - 5 + k * 2.5, ny + 8]], 0.45, TH_CLOTH); S.line([[nx - 9 + k, ny - 9 + k * 4], [nx + 9 - k, ny - 9 + k * 4]], 0.45, TH_CLOTH); }
}, (S) => {
  const [a, b] = thStallAt(-0.2, 0.22, 15), [c, d] = thStallAt(0.02, 0.22, 15);
  thFish(S, a, b, 36); thFish(S, c, d, 30);
  const [x, y] = thStallAt(0.27, 0.22, 13);
  S.poly([[x - 6, y - 8], [x + 6, y - 8], [x + 4.5, y + 1], [x - 4.5, y + 1]], ppLit(TH_STRAW, x - 2, y - 5, 8, 0.34));
  S.ellipse(x, y - 8, 6, 2, ppShade(TH_STRAW, 0.62));
  for (let k = -1; k <= 1; k++) S.line([[x + k * 3, y - 6], [x + k * 2.4, y]], 0.6, ppShade(TH_STRAW, 0.7));
}, roof);

const thHomeStall = (roof) => thStall([214, 146, 40], (S) => {
  [[-0.24, [160, 60, 70]], [-0.08, [66, 96, 150]], [0.08, [84, 134, 88]]].forEach(([u, c]) => {
    const [x, y] = thStallAt(u, -0.24, 14);
    S.poly([[x - 3.6, y - 18], [x + 3.6, y - 16], [x + 3.6, y + 2], [x - 3.6, y]], ppLit(/** @type {number[]} */ (c), x - 2, y - 10, 9, 0.4));
    S.ellipse(x, y - 17, 3.6, 1.8, ppShade(/** @type {number[]} */ (c), 1.25), 1, 3);
  });
}, (S) => {
  for (const [u, r] of [[0.02, 6], [0.22, 4.6]]) {
    const [x, y] = thStallAt(u, 0.22, 13);
    S.ellipse(x, y - r + 1, r, r * 0.95, ppLit(TH_CLAY, x - 2, y - r - 1, r * 1.5, 0.4));
    S.limb(x, y - r * 2 + 1.4, x, y - r * 2 - 0.6, r * 0.4, r * 0.48, ppShade(TH_CLAY, 0.85));
  }
  const [x, y] = thStallAt(-0.2, 0.22, 13);
  S.poly([[x - 7, y - 3], [x + 7, y - 2], [x + 6, y + 1.5], [x - 6, y + 0.5]], [190, 70, 70]);
  S.poly([[x - 6, y - 6], [x + 6, y - 5], [x + 7, y - 2], [x - 7, y - 3]], [72, 104, 158]);
}, roof);

function thFerry() {
  const P = thStallAt;
  return {
    box: [-46, -52, 46, 26],
    under: (S) => S.soft(3, 4, 34, 13, [26, 50, 80], 0.5),
    body: (S) => {
      const deck = [P(-0.52, -0.28, 9), P(0.3, -0.28, 9), P(0.6, -0.09, 12), P(0.3, 0.12, 9), P(-0.52, 0.12, 9)];
      S.poly([deck[4], deck[3], deck[2], P(0.34, 0.12, 0), P(-0.46, 0.12, 0)], ppLit([66, 104, 150], -8, -2, 24, 0.3));
      thFlat(S, deck, ppShade(TH_WOOD, 1.1));
      S.line([deck[4], deck[3], deck[2]], 1.6, [224, 180, 118]);
      const x0 = -0.34, x1 = 0.02;
      S.poly([P(x0, 0, 9), P(x1, 0, 9), P(x1, 0, 27), P(x0, 0, 27)], ppLit(TH_CLOTH, -8, -22, 14, 0.2));
      S.poly([P(x1, 0, 9), P(x1, -0.24, 9), P(x1, -0.24, 27), P(x1, 0, 27)], ppShade(TH_CLOTH, 0.72));
      for (const u of [-0.26, -0.12]) S.poly([P(u, 0.005, 17), P(u + 0.09, 0.005, 17), P(u + 0.09, 0.005, 24), P(u, 0.005, 24)], [70, 96, 130]);
      thFlat(S, [P(x0 - 0.05, -0.3, 29), P(x1 + 0.05, -0.3, 29), P(x1 + 0.05, 0.06, 29), P(x0 - 0.05, 0.06, 29)], [56, 92, 140]);
      const [mx, my] = P(-0.16, -0.12, 29);
      bkPole(S, mx, my, mx, my - 16, 0.7, TH_DARK);
      S.poly([[mx + 0.5, my - 16], [mx + 13, my - 13], [mx + 0.5, my - 10]], [200, 66, 50]);
      for (const u of [-0.36, 0.22]) bkPole(S, ...P(u, 0.36, -2), ...P(u, 0.36, 15), 2, TH_DARK);
      const [rx, ry] = P(0.22, 0.38, 12);
      S.ellipse(rx, ry, 6.4, 6.4, [212, 70, 52]); S.ellipse(rx, ry, 2.8, 2.8, TH_DARK);
      for (let i = 8; i < 64; i += 16) { const [c, s] = raTurn(i); S.ellipse(rx + c * 4.6, ry + s * 4.6, 1.5, 1.5, TH_PAPER); }
      thLantern(S, -14, -20);
    },
  };
}

function thPost() {
  return {
    box: [-20, -52, 20, 10],
    under: (S) => thShadow(S, 2, 2, 13, 6, 0.45),
    body: (S) => {
      bkPole(S, 0, 1, 0, -16, 3, TH_IRON);
      S.poly([[-11, -36], [8, -36], [8, -13], [-11, -13]], ppLit([240, 190, 44], -5, -28, 16, 0.3));
      S.poly([[8, -36], [12, -39], [12, -17], [8, -13]], [186, 130, 30]);
      S.poly([[-13, -36], [-9, -42], [11, -42], [13, -39], [9, -35]], ppLit([214, 150, 32], -3, -40, 12, 0.3));
      S.line([[-7, -31], [3, -31]], 2, TH_INK);
      S.poly([[-7, -26], [5, -26], [5, -18], [-7, -18]], TH_PAPER);
      S.line([[-7, -26], [-1, -21.5], [5, -26]], 0.7, TH_INK);
      thLantern(S, -14, -20);
    },
  };
}

function thBoard() {
  const P = thStallAt;
  return {
    box: [-30, -56, 30, 14],
    under: (S) => thShadow(S, 2, 2, 22, 8, 0.4),
    body: (S) => {
      for (const u of [-0.34, 0.34]) bkPole(S, ...P(u, 0, 0), ...P(u, 0, 40), 1.6, TH_DARK);
      S.poly([P(-0.42, 0, 40), P(0.42, 0, 40), P(0.42, 0, 13), P(-0.42, 0, 13)], ppLit(TH_WOOD, -6, -30, 24, 0.25));
      S.line([P(-0.46, 0, 42), P(0.46, 0, 42)], 2.6, [150, 66, 46]);
      for (const [u, z, c] of [[-0.29, 36, TH_PAPER], [-0.02, 34, [246, 214, 120]], [0.24, 37, TH_PAPER], [-0.16, 24, [190, 222, 196]], [0.14, 24, TH_PAPER]]) {
        const uu = /** @type {number} */ (u), zz = /** @type {number} */ (z);
        S.poly([P(uu - 0.09, 0.01, zz), P(uu + 0.09, 0.01, zz), P(uu + 0.09, 0.01, zz - 9), P(uu - 0.09, 0.01, zz - 9)], /** @type {number[]} */ (c));
        for (const k of [3.5, 6]) S.line([P(uu - 0.06, 0.012, zz - k), P(uu + 0.06, 0.012, zz - k)], 0.5, [130, 110, 90]);
        const [x, y] = P(uu, 0.015, zz - 1.2); S.ellipse(x, y, 1, 1, [200, 60, 44]);
      }
      thLantern(S, -14, -20);
    },
  };
}

const TH_STALLS = { farm: thFarmStall, water: thWaterStall, home: thHomeStall };
const TH_BOOTHS = { farm: thFarmStall, water: thWaterStall, home: thHomeStall, ferry: thFerry, post: thPost, board: thBoard };

function thPress() {
  return {
    box: [-38, -54, 40, 18],
    under: (S) => thShadow(S, 3, 3, 28, 12, 0.45),
    body: (S) => {
      for (const x of [-24, 20]) bkPole(S, x, -5, x, -44, 1.4, TH_BAMBOO);
      S.line([[-24, -43], [-2, -40], [20, -43]], 0.7, TH_INK);
      [[-19, [208, 72, 52]], [-8, [244, 190, 60]], [3, [86, 140, 90]], [12, [208, 72, 52]]].forEach(([x, c], i) => {
        const ox = /** @type {number} */ (x), y = -40 + (i % 3 === 0 ? -1.6 : 0);
        S.poly([[ox, y], [ox + 8, y + 0.6], [ox + 7.6, y + 14], [ox - 0.4, y + 13.4]], TH_PAPER);
        S.ellipse(ox + 3.8, y + 7, 2.6, 3.4, /** @type {number[]} */ (c));
        S.line([[ox + 1.4, y + 11.4], [ox + 6.4, y + 11.6]], 0.7, TH_INK);
        S.ellipse(ox + 4, y + 0.4, 1.3, 1.1, TH_DARK);
      });
      for (const [x, y] of [[-17, 3], [1, 12], [18, 3]]) bkPole(S, x, y, x, y - 12, 2, TH_DARK);
      S.poly([[-22, -10], [-3, -19], [23, -9], [3, 1]], ppLit(TH_WOOD, -6, -12, 24, 0.2));
      S.poly([[-22, -10], [3, 1], [3, 4.6], [-22, -6.4]], ppShade(TH_WOOD, 0.8));
      S.poly([[3, 1], [23, -9], [23, -5.4], [3, 4.6]], ppShade(TH_WOOD, 0.62));
      S.poly([[-15, -11], [-6, -15], [3, -11], [-6, -7]], TH_PAPER);
      S.ellipse(-6, -11, 3, 1.7, [208, 72, 52]);
      S.poly([[3, -9.6], [11, -13], [19, -9.6], [11, -6]], [62, 44, 40]);
      for (const k of [-2.6, 0.4, 3.4]) S.line([[8 + k, -10.6 + k * 0.4], [11 + k, -9 + k * 0.4]], 0.6, [150, 116, 96]);
      S.ellipse(-16, -7, 3.6, 1.8, [46, 36, 38]);
      S.limb(16, -7, 22, -17, 1.2, 1.2, TH_WOOD); S.ellipse(22.6, -18, 3, 3.4, ppLit([190, 70, 54], 21, -19, 4, 0.3));
    },
  };
}

function thKitchen() {
  const clay = [190, 124, 88];
  return {
    box: [-32, -68, 32, 20],
    under: (S) => thShadow(S, 3, 3, 26, 12, 0.45),
    body: (S) => {
      S.poly([[9, -40], [17, -40], [18, -8], [8, -8]], ppLit(clay, 11, -28, 16, 0.3));
      S.ellipse(13, -40, 4.4, 1.9, [96, 58, 42]);
      S.poly([[-19, -14], [-19, -1], [-2, 9], [-2, -6]], ppLit(clay, -13, -6, 14, 0.2));
      S.poly([[-2, -6], [-2, 9], [16, -1], [16, -14]], ppShade(clay, 0.66));
      S.poly([[-19, -14], [-2, -22], [16, -14], [-2, -6]], [116, 98, 86]);
      S.ellipse(-7.5, -5, 5.4, 6.4, [44, 28, 22]);
      S.poly([[-11.5, -3], [-9.5, -10], [-8, -6], [-6.4, -11], [-5, -5], [-3.4, -8], [-3, -1], [-8, 1]], [250, 168, 52]);
      S.poly([[-9.8, -2], [-8, -6], [-6, -1.6], [-7.8, -0.4]], [255, 232, 130]);
      for (const d of [-1, 1]) S.limb(-7, 1, -7 + d * 8 - 5, 6 + d, 1.7, 1.5, TH_DARK);
      S.ellipse(-1, -23, 11, 9, ppLit([72, 74, 84], -5, -27, 13, 0.5));
      S.ellipse(-1, -30.4, 8.4, 2.6, [96, 100, 112]);
      S.ellipse(-1, -33, 1.8, 1.6, [60, 62, 70]);
    },
    over: (S) => { for (const [x, y, r] of [[-3, -42, 5], [2, -50, 4.4], [-1, -58, 3.4]]) S.soft(x, y, r, r * 0.8, [255, 255, 250], 0.75); },
  };
}

function thCottage(house = 0) {
  const wall = [240, 222, 180], red = [192, 84, 54];
  return {
    box: [-36, -66, 36, 28],
    under: (S) => thShadow(S, 3, 4, 28, 13, 0.45),
    body: (S) => {
      S.poly([[-20, -28], [-20, -2], [2, 9], [2, -18]], ppLit(wall, -14, -18, 20, 0.2));
      S.poly([[2, -18], [2, 9], [22, -1], [22, -28]], ppShade(wall, 0.72));
      for (const x of [-15, -10, -5]) S.line([[x, -26 + (x + 20) / 2], [x, -2 + (x + 20) / 2]], 0.5, ppShade(wall, 0.76));
      S.poly([[-15, -16], [-6, -11.5], [-6, 5], [-15, 0.5]], ppLit(TH_WOOD, -12, -8, 12, 0.3));
      S.ellipse(-8, -3, 0.9, 0.9, [240, 200, 80]);
      S.poly([[-19, 3], [-6, 9], [-12, 12], [-25, 6]], ppShade(TH_WOOD, 1.1));
      S.poly([[-26, -26], [-4, -47], [6, -13]], ppShade(red, 0.9));
      S.poly([[-26, -26], [6, -10], [20, -36], [-4, -48]], ppLit(red, -10, -36, 26, 0.22));
      S.poly([[6, -10], [28, -27], [20, -36]], ppShade(red, 0.66));
      for (const t of [0.3, 0.55, 0.8]) S.line([[-26 + 22 * t, -26 - 22 * t], [6 + 14 * t, -10 - 26 * t]], 0.7, ppShade(red, 0.68));
      bkPole(S, -4, -48, 20, -36, 1.8, house >= 1 ? [230, 176, 50] : [120, 50, 40]);
      if (house >= 1) for (const [x, y] of [[-4, -50], [20, -38]]) S.ellipse(x, y, 2.2, 2.2, [250, 206, 80]);
      bkPole(S, 6, -42, 6, -63, 0.8, TH_DARK);
      S.poly([[6.6, -63], [19, -59.6], [6.6, -55]], [204, 68, 52]);
      thLantern(S, 10, -6);
      if (house >= 2) {
        S.poly([[-24, 8], [-4, 18], [8, 12], [-12, 2]], ppShade(TH_WOOD, 1.2));
        for (const [x, y] of [[-23, 8], [-3, 18]]) bkPole(S, x, y, x, y - 20, 1, TH_BAMBOO);
        for (let k = 0; k < 4; k++) S.poly([[-25 + k * 5.5, -13 + k * 2.75], [-19.5 + k * 5.5, -10.25 + k * 2.75], [-19.5 + k * 5.5, -5 + k * 2.75], [-25 + k * 5.5, -7.75 + k * 2.75]], k & 1 ? TH_CLOTH : [200, 70, 54]);
      }
    },
  };
}

function thPagoda() {
  const P = thAt, GOLD = [232, 180, 50], PALE = [252, 220, 108], OCHRE = [236, 200, 116], PLASTER = [244, 234, 208], RED = [188, 74, 44], DARK = [58, 36, 28], STAIR = [186, 176, 156];
  const block = (S, u0, v0, u1, v1, z0, z1, c) => {
    S.poly([P(u0, v1, z0), P(u1, v1, z0), P(u1, v1, z1), P(u0, v1, z1)], ppLit(c, (u0 - v1) * 32, -z1, 44, 0.14));
    S.poly([P(u1, v1, z0), P(u1, v0, z0), P(u1, v0, z1), P(u1, v1, z1)], ppShade(c, 0.66));
    thFlat(S, [P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1)], ppShade(c, 1.08));
    S.line([P(u0, v1, z1), P(u1, v1, z1), P(u1, v0, z1)], 0.6, ppShade(c, 0.6));
  };
  const roof = (S, grow, z0, z1, c) => {
    const u0 = -0.98 - grow, u1 = -0.02 + grow, vm = (u0 + u1) / 2, r0 = P(u0 + 0.34, vm, z1), r1 = P(u1 - 0.34, vm, z1), e = z0 + 3;
    thFlat(S, [P(u0, u0, e), r0, r1, P(u1, u0, e)], ppShade(c, 0.9));
    thFlat(S, [P(u0, u0, e), r0, P(u0, u1, e)], ppShade(c, 0.95));
    S.poly([P(u0, u1, e), r0, r1, P(u1, u1, e), P(vm, u1, z0 - 1)], ppLit(c, (u0 - u1) * 32 + 20, -z1, 50, 0.22));
    thFlat(S, [P(u1, u1, e), r1, P(u1, u0, e)], ppShade(c, 0.66));
    for (let k = 1; k < 7; k++) { const t = k / 7, a = P(u0 + (1 - t) * 0 + t * 0.34, u1 + (vm - u1) * t, e + (z1 - e) * t), b = P(u1 - t * 0.34, u1 + (vm - u1) * t, e + (z1 - e) * t); if (k % 2) S.line([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 3 * (1 - t)], b], 0.7, ppShade(c, 0.74)); }
    S.line([P(u0, u1, e), P(vm, u1, z0 - 1), P(u1, u1, e), P(u1, u0, e)], 1.8, PALE);
    S.line([r0, r1], 1.8, PALE);
    for (const [u, v, d] of [[u0, u1, -1], [u1, u1, 1], [u1, u0, 1]]) {
      const [x, y] = P(u, v, e);
      S.limb(x, y, x + d * 5, y - 6, 1.7, 1.1, GOLD); S.limb(x + d * 5, y - 6, x + d * 3.6, y - 13, 1.1, 0.35, PALE);
    }
  };
  return {
    box: [-82, -158, 70, 32],
    under: (S) => S.soft(8, -6, 74, 34, [34, 30, 26], 0.45),
    body: (S) => {
      block(S, -1.4, -1.4, 0.4, 0.4, 0, 7, STAIR);
      block(S, -1.26, -1.26, 0.26, 0.26, 7, 13, PLASTER);
      block(S, -1.0, -1.0, 0.0, 0.0, 13, 46, OCHRE);
      const door = (u0, u1, v, z0, z1, arch) => { const pts = [P(u0, v, z0), P(u1, v, z0), P(u1, v, z1), P((u0 + u1) / 2, v, z1 + arch), P(u0, v, z1)]; S.poly(pts, DARK); S.line([pts[0], pts[4], pts[3], pts[2], pts[1]], 1.3, GOLD); };
      door(-0.62, -0.38, 0.0, 13, 32, 8);
      for (const v of [-0.73, -0.29]) { const pts = [P(0, v - 0.07, 20), P(0, v + 0.07, 20), P(0, v + 0.07, 33), P(0, v, 38), P(0, v - 0.07, 33)]; S.poly(pts, DARK); S.line([pts[0], pts[4], pts[3], pts[2], pts[1]], 1, GOLD); }
      const column = (u, v) => { bkPole(S, ...P(u, v, 13), ...P(u, v, 46), 2.3, PLASTER); for (const z of [15, 44]) { const [x, y] = P(u, v, z); S.ellipse(x, y, 3, 1.5, GOLD); } };
      for (const u of [-1.12, -0.74, -0.18, 0.2]) column(u, 0.14);
      for (const v of [-1.06, -0.68, -0.3]) column(0.14, v);
      roof(S, 0.34, 46, 66, RED); roof(S, 0.18, 60, 82, GOLD); roof(S, 0.0, 76, 100, RED);
      block(S, -0.6, -0.6, -0.4, -0.4, 96, 106, GOLD);
      const [sx, sy] = P(-0.5, -0.5, 106);
      for (let k = 0; k < 4; k++) S.ellipse(sx, sy - k * 6, 5.4 - k, 4.6 - k * 0.7, ppLit(GOLD, sx - 2, sy - k * 6 - 2, 6, 0.4));
      S.limb(sx, sy - 20, sx, sy - 38, 1.3, 0.3, PALE);
      for (const u of [-0.72, -0.28]) block(S, u, 0.4, u + 0.001, 0.52, 0, 5, STAIR);
      S.poly([P(-0.72, 0.4, 7), P(-0.28, 0.4, 7), P(-0.28, 0.54, 0), P(-0.72, 0.54, 0)], ppShade(STAIR, 1.05));
      S.line([P(-0.71, 0.47, 3.5), P(-0.29, 0.47, 3.5)], 0.7, ppShade(STAIR, 0.7));
    },
  };
}

function thDuck(v = 0) {
  const body = v ? [196, 156, 110] : [244, 240, 228];
  return {
    box: [-20, -22, 20, 10],
    under: (S) => { S.soft(0, 1, 13, 5, [24, 52, 92], 0.5); S.line([[-13, 3], [-7, 4.4], [-1, 3]], 0.7, [214, 236, 244], 0.8); S.line([[3, 4], [8, 5], [13, 3.4]], 0.7, [214, 236, 244], 0.8); },
    body: (S) => {
      S.poly([[-11, -6], [-6, -5], [-7, -1]], ppShade(body, 0.86));
      S.ellipse(-1, -3.4, 8, 4.6, ppLit(body, -3, -5, 8, 0.3));
      S.ellipse(-2, -4, 4.4, 2.4, ppShade(body, 0.84), 1, 3);
      S.limb(4, -5, 6, -10, 2.2, 1.9, body);
      S.ellipse(6.4, -11.4, 3.4, 3.2, ppLit(body, 5.4, -12.4, 4, 0.25));
      S.poly([[9.2, -12], [13.6, -10.4], [9.4, -9.4]], [240, 160, 40]);
      S.ellipse(7.4, -12.2, 0.8, 0.9, TH_INK);
    },
  };
}

function thCrane() {
  const white = [246, 244, 236];
  return {
    box: [-26, -54, 26, 10],
    under: (S) => S.soft(1, 1, 13, 5, [34, 30, 26], 0.35),
    body: (S) => {
      for (const d of [-3, 3]) { S.line([[d, 0], [d - 2, -9], [d * 0.6, -17]], 1.1, [70, 60, 56]); S.line([[d - 2.4, 0.4], [d + 3, 0]], 1, [70, 60, 56]); }
      S.poly([[-17, -16], [-7, -23], [-6, -18]], [62, 58, 64]);
      S.ellipse(-2, -21, 10, 6, ppLit(white, -5, -24, 10, 0.25), 1, -3);
      S.ellipse(-4, -22, 6.4, 3, ppShade(white, 0.84), 1, -4);
      S.limb(5, -23, 10, -31, 2.2, 1.6, white); S.limb(10, -31, 6, -40, 1.6, 1.4, white);
      S.ellipse(7, -41.4, 3.2, 2.8, white);
      S.ellipse(6.4, -43.6, 2.2, 1.2, [204, 60, 46]);
      S.poly([[9.6, -42.4], [19, -39.6], [9.4, -39.6]], [220, 170, 60]);
      S.ellipse(8, -42, 0.7, 0.8, TH_INK);
    },
  };
}

function thDecor(d, house = 0) {
  const v = (d.gx * 7 + d.gy * 13) & 1;
  switch (d.kind) {
    case 'reed': return { key: `th|reed|${v}`, make: () => thReeds(v) };
    case 'tree': return { key: `th|tree|${v}`, make: () => thTree(v) };
    case 'bush': return { key: 'th|bush', make: () => thBush() };
    case 'house': return { key: `th|house|${v}`, make: () => thHouse(v) };
    case 'boat': return { key: `th|boat|${v}`, make: () => bkMoored(v === 1) };
    case 'duck': return { key: `th|duck|${v}`, make: () => thDuck(v) };
    case 'crane': return { key: 'th|crane', make: () => thCrane() };
    case 'booth': return { key: `th|booth|${d.variant}`, make: () => TH_BOOTHS[d.variant]() };
    case 'landmark': return { key: 'th|pagoda', make: () => thPagoda() };
    case 'station':
      if (d.station === 'home') return { key: `th|home|${house}`, make: () => thCottage(house) };
      if (d.station === 'kitchen') return { key: 'th|kitchen', make: () => thKitchen() };
      return { key: 'th|press', make: () => thPress() };
    default: return null;
  }
}

// styles/gd-kit.js
const sgScale = (c, k) => [Math.min(255, (c[0] * k) | 0), Math.min(255, (c[1] * k) | 0), Math.min(255, (c[2] * k) | 0)];

const sgFields = new Map();
function sgNoise(cell) {
  let t = sgFields.get(cell);
  if (t) return t;
  t = new Uint8Array(65536);
  const n = 256 / cell, v = (i, j) => hash3(733 + cell, i % n, j % n) >>> 24;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const i = Math.floor(x / cell), j = Math.floor(y / cell), fx = x / cell - i, fy = y / cell - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const top = v(i, j) + (v(i + 1, j) - v(i, j)) * sx, bot = v(i, j + 1) + (v(i + 1, j + 1) - v(i, j + 1)) * sx;
    t[y * 256 + x] = top + (bot - top) * sy;
  }
  sgFields.set(cell, t);
  return t;
}
const sgAt = (t, x, y) => t[((y & 255) << 8) | (x & 255)];

const sgShades = new WeakMap();
function sgTones(base) {
  let v = sgShades.get(base);
  if (!v) {
    v = Object.fromEntries(Object.entries(FACE_LIGHT).map(([f, k]) => { const c = sgScale(base, k); return [f, [c, sgScale(c, 0.93), sgScale(c, 1.07), sgScale(c, 0.8), sgScale(c, 1.24)]]; }));
    sgShades.set(base, v);
  }
  return v;
}

function sgDab(buf, ctx, rank, x, y, rx, ry, c, alpha = 1) {
  const w = buf.width, d = buf.data, depth = ctx.depth; // the hottest loop of the bake: clip once, then ask who owns the pixel before any sums
  const x0 = Math.max(0, Math.floor(x - rx)), x1 = Math.min(w - 1, Math.ceil(x + rx)), y1 = Math.min(buf.height - 1, Math.ceil(y + ry));
  for (let py = Math.max(0, Math.floor(y - ry)); py <= y1; py++) for (let px = x0; px <= x1; px++) {
    const at = py * w + px;
    if (depth[at] !== rank) continue;
    const dx = (px - x) / (rx + 0.5), dy = (py - y) / (ry + 0.5), k = 1 - dx * dx - dy * dy;
    if (k <= 0) continue;
    const a = alpha * Math.min(1, k * 2.2), i = at * 4;
    d[i] += (c[0] - d[i]) * a; d[i + 1] += (c[1] - d[i + 1]) * a; d[i + 2] += (c[2] - d[i + 2]) * a;
  }
}

const SG_EDGES = [
  { n: [0, 1], a: [-32, 0], b: [0, 16], into: [0.45, -0.9], front: true },
  { n: [1, 0], a: [0, 16], b: [32, 0], into: [-0.45, -0.9], front: true },
  { n: [-1, 0], a: [-32, 0], b: [0, -16], into: [0.45, 0.9], front: false },
  { n: [0, -1], a: [0, -16], b: [32, 0], into: [-0.45, 0.9], front: false },
];

function sgAlong(cx, cy, e, inset, seed, f) {
  const field = sgNoise(8);
  for (let i = 0; i <= 18; i++) {
    const t = i / 18, x = cx + e.a[0] + (e.b[0] - e.a[0]) * t, y = cy + e.a[1] + (e.b[1] - e.a[1]) * t;
    const n = (sgAt(field, Math.round(x) + seed * 37, Math.round(y) + seed * 11) - 128) / 128;
    f(x + e.into[0] * (inset + n * 1.6), y + e.into[1] * (inset + n * 1.6), i, n);
  }
}

// styles/mk-props.js
const MP_WOOD = [164, 112, 70], MP_DARK = [104, 70, 46], MP_BAMBOO = [214, 178, 104], MP_STRAW = [214, 180, 110], MP_CLOTH = [244, 236, 214], MP_RED = [204, 68, 52], MP_STONE = [168, 162, 150];
const MP_INK = [56, 40, 34], MP_CLAY = [184, 104, 70], MP_WATER = [96, 160, 204];
const mpShadow = (S, x, y, rx, ry, a = 0.42) => S.soft(x + rx * 0.2, y + ry * 0.2, rx, ry, [34, 30, 26], a);
const mpBox = (S, x0, y0, x1, y1, c) => S.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], ppLit(c, (x0 + x1) / 2, (y0 + y1) / 2, Math.max(x1 - x0, y1 - y0), 0.22));
const mpGreen = (cb) => (cb ? [50, 128, 170] : [92, 154, 62]);
const mpFruit = (cb) => (cb ? [236, 140, 32] : [232, 90, 52]);
const mpCloth = (cb) => (cb ? [214, 112, 20] : MP_RED);

function mpSpark(S, x, y) {
  S.poly([[x, y - 7.6], [x + 1.8, y - 1.8], [x + 7.6, y], [x + 1.8, y + 1.8], [x, y + 7.6], [x - 1.8, y + 1.8], [x - 7.6, y], [x - 1.8, y - 1.8]], MP_INK);
  S.poly([[x, y - 6], [x + 1.2, y - 1.2], [x + 6, y], [x + 1.2, y + 1.2], [x, y + 6], [x - 1.2, y + 1.2], [x - 6, y], [x - 1.2, y - 1.2]], [255, 250, 222]);
}

function mpLeaf(S, x, y, a, len, c) {
  const [co, si] = raTurn(a), dx = co * len, dy = si * len, nx = -dy * 0.34, ny = dx * 0.34;
  S.poly([[x, y], [x + dx * 0.45 + nx, y + dy * 0.45 + ny], [x + dx, y + dy], [x + dx * 0.45 - nx, y + dy * 0.45 - ny]], c);
}

function mpCrop(look, stage, ripe, sway, o) {
  const green = mpGreen(o.cb), spots = [[-14, 0], [-7, -5], [2, -7], [-4, 3], [6, -1], [14, 1], [4, 6]];
  return {
    box: [-32, -46, 32, 18],
    under: (S) => {
      if (!ripe) return;
      const d = (rx, ry) => [[0, -ry], [rx, 0], [0, ry], [-rx, 0], [0, -ry]];
      S.poly(d(27, 13.5), [255, 240, 170], 0.3);
      S.line(d(27, 13.5), 3, MP_INK); S.line(d(27, 13.5), 1.3, [255, 252, 236]);
      if (o.hc) { S.line(d(22, 11), 3, MP_INK); S.line(d(22, 11), 1.3, [255, 252, 236]); }
    },
    body: (S) => {
      if (stage === 0) { for (const [x, y] of [[-9, 1], [0, -3], [9, 2], [-2, 5]]) { S.ellipse(x, y, 2.6, 1.6, [118, 78, 52]); S.ellipse(x, y - 1, 1.4, 1, [228, 200, 130]); } return; }
      for (const [x, y] of spots) {
        if (look === 'rice' || stage === 1) {
          const h = stage === 1 ? 8 : 19;
          for (const d of [-3.4, 0, 3.4]) S.line([[x, y], [x + d * 0.5, y - h * 0.65], [x + d * 1.3 + sway, y - h + Math.abs(d)]], 0.9, ripe ? [150, 150, 62] : ppShade(green, 1 + d * 0.04));
          if (ripe) for (const d of [-3.4, 3.4]) for (let g = 0; g < 4; g++) S.ellipse(x + d * 1.3 + sway + Math.sign(d) * g * 0.7, y - h + 3.4 + g * 1.7, 1.1, 1.6, g & 1 ? [232, 184, 66] : [250, 212, 96]);
        } else if (look === 'herbs') {
          const h = stage === 2 ? 6 : 8;
          for (const [a, len] of [[40, h], [48, h + 3], [56, h]]) mpLeaf(S, x + sway * 0.5, y, a, len, ppShade(green, a === 48 ? 1.22 : 0.92));
          if (ripe) for (const [dx, dy] of [[-2, -9], [1.6, -11], [2.6, -7]]) S.ellipse(x + dx + sway, y + dy, 1.5, 1.5, [252, 246, 252]);
        } else {
          const r = stage === 2 ? 4.6 : 6;
          for (const a of [34, 62, 48]) mpLeaf(S, x + sway * 0.5, y, a, r + 3, ppShade(green, a === 48 ? 1.25 : 0.95));
          if (ripe) S.ellipse(x + sway, y - r - 2, 2.2, 1.8, [206, 232, 140]);
        }
      }
    },
    over: (S) => { if (ripe) mpSpark(S, 0, -33); },
    line: 0.6,
  };
}

function mpFruitBunch(o) {
  return {
    box: [-20, -44, 20, -16],
    body: (S) => {
      for (const [x, y] of [[-13, -27], [-8, -30], [12, -37], [6, -23]]) {
        S.line([[x, y - 6], [x, y - 3]], 0.6, [112, 80, 58]);
        S.ellipse(x, y, 2.4, 3.3, ppLit(mpFruit(o.cb), x - 0.5, y - 0.8, 3.4, 0.4), 1, 3);
      }
    },
  };
}

function mpOrchard(stage, fruiting, blossom, sway, o) {
  const green = mpGreen(o.cb), bark = [116, 84, 60];
  return {
    box: [-30, -60, 30, 9],
    under: (S) => mpShadow(S, 1, 1, stage === 'sapling' ? 9 : 17, stage === 'sapling' ? 4 : 7),
    body: (S) => {
      const clump = (x, y, r) => {
        S.ellipse(x + sway, y, r, r * 0.8, ppShade(green, 0.74));
        for (let i = 0; i < 18; i++) { const [c, s] = raTurn(i * 23), d = r * (0.3 + 0.6 * ((i * 7) % 10) / 10); mpLeaf(S, x + sway + c * d, y + s * d * 0.75, i * 23 + 6, 5, ppShade(green, 1.18 - (c * 0.5 + s) * 0.24)); }
      };
      if (stage === 'sapling') { bkPole(S, 0, 0, sway * 0.5, -12, 0.9, bark); for (const [a, len] of [[36, 8], [60, 8], [48, 9]]) mpLeaf(S, sway * 0.6, -11, a, len, ppShade(green, a === 48 ? 1.25 : 1)); return; }
      const grown = stage !== 'young', top = grown ? -35 : -23;
      S.limb(0, -1, 0, top + 10, grown ? 3.6 : 2.4, grown ? 2.4 : 1.6, ppLit(bark, -1, -10, 6, 0.4));
      if (grown) { clump(-11, -31, 11); clump(11, -31, 11); clump(0, -43, 13); clump(0, -32, 11); } else { clump(-5, -21, 8); clump(5, -21, 8); clump(0, -28, 8); }
      if (blossom && grown) for (const [x, y] of [[-14, -37], [-2, -45], [10, -40], [15, -31], [-9, -28], [4, -29]]) { for (let i = 0; i < 64; i += 13) { const [c, s] = raTurn(i); S.ellipse(x + sway + c * 1.7, y + s * 1.7, 1.2, 1.2, [255, 250, 244]); } S.ellipse(x + sway, y, 0.9, 0.9, [240, 190, 60]); }
      if (fruiting && grown) for (const [x, y] of [[-12, -31], [-3, -26], [8, -37], [13, -28], [-6, -42], [3, -35]]) { S.ellipse(x + sway, y, 3.8, 3.9, MP_INK); S.ellipse(x + sway, y, 3, 3.1, ppLit(mpFruit(o.cb), x + sway - 1, y - 1, 3.6, 0.35)); S.ellipse(x + sway - 1, y - 1, 0.9, 0.9, [255, 236, 200]); }
    },
  };
}

function mpCrate(o) {
  const red = mpCloth(o.cb);
  return {
    box: [-20, -30, 20, 18],
    under: (S) => mpShadow(S, 2, 7, 18, 8),
    body: (S) => {
      S.poly([[-14, -7], [0, 0], [0, 14], [-14, 7]], ppLit(MP_WOOD, -9, 2, 14, 0.2));
      S.poly([[0, 0], [14, -7], [14, 7], [0, 14]], ppShade(MP_WOOD, 0.68));
      S.poly([[-14, -7], [0, -14], [14, -7], [0, 0]], ppLit(red, -3, -9, 14, 0.25));
      for (const [a, b] of [[[-14, -2], [0, 5]], [[0, 5], [14, -2]], [[-14, 3], [0, 10]], [[0, 10], [14, 3]]]) S.line([a, b], 0.7, MP_DARK);
      S.line([[-7, -10.5], [7, -3.5]], 2, MP_STRAW); S.line([[7, -10.5], [-7, -3.5]], 2, MP_STRAW);
      for (const [a, len] of [[38, 9], [52, 10], [45, 12]]) mpLeaf(S, 0, -8, a, len, [120, 176, 72]);
    },
  };
}


function mpWell() {
  return {
    box: [-32, -52, 34, 18],
    under: (S) => mpShadow(S, 2, 3, 26, 11),
    body: (S) => {
      for (const x of [-21, 8]) bkPole(S, x, -3, x, -36, 1.6, MP_DARK);
      S.poly([[-19, -8], [-19, 0], [-12, 6], [-1, 6], [7, 0], [7, -8]], ppLit(MP_STONE, -10, -3, 16, 0.3));
      S.ellipse(-6, -8, 13, 6, ppShade(MP_STONE, 1.14)); S.ellipse(-6, -8, 9, 3.8, [70, 118, 160]);
      for (const x of [-14, -6, 2]) S.line([[x, -2], [x + 1, 4]], 0.6, ppShade(MP_STONE, 0.66));
      S.poly([[-27, -33], [-6, -49], [15, -33], [-6, -27]], ppLit(MP_STRAW, -12, -39, 20, 0.3));
      for (const x of [-20, -13, -6, 1, 8]) S.line([[-6, -48], [x, -30]], 0.6, ppShade(MP_STRAW, 0.68));
      S.poly([[11, -6], [23, -6], [21, 5], [13, 5]], ppLit(MP_WOOD, 14, -3, 10, 0.4));
      S.ellipse(17, -6, 6, 2.2, ppShade(MP_WOOD, 1.2)); S.ellipse(17, -6, 4.6, 1.4, MP_WATER);
      S.line([[11.4, -6], [17, -14], [22.6, -6]], 0.9, MP_INK);
    },
  };
}

function mpPaddy(wet, o) {
  const green = mpGreen(o.cb);
  return {
    box: [-30, -22, 30, 14],
    under: (S) => { S.ellipse(0, 1, 23, 10.5, wet ? [72, 58, 40] : [116, 88, 56]); if (wet) { S.ellipse(0, 1.6, 20, 8.6, [90, 138, 188]); S.line([[-13, 3], [-5, 3.4]], 0.9, [214, 236, 248]); S.line([[3, 5], [12, 4.6]], 0.9, [214, 236, 248]); } },
    body: (S) => { for (const [x, y] of [[-13, 0], [-4, -4], [7, -3], [14, 1], [-7, 4], [4, 5], [1, 0]]) for (const d of [-2.6, 0, 2.6]) S.line([[x, y], [x + d, y - 9 + Math.abs(d)]], 0.9, ppShade(green, 1 + d * 0.06)); },
    line: 0.55,
  };
}

function mpPole(hung, o) {
  return {
    box: [-24, -52, 24, 9],
    under: (S) => mpShadow(S, 1, 1, 13, 5),
    body: (S) => {
      bkPole(S, 0, 1, 0, -45, 1.8, MP_BAMBOO);
      bkPole(S, -17, -41, 17, -41, 1, MP_BAMBOO);
      if (!hung) return;
      [mpCloth(o.cb), [244, 190, 60], MP_CLOTH].forEach((c, i) => {
        const x = -14 + i * 10.4;
        S.poly([[x, -40], [x + 8, -40], [x + 8.4, -26], [x - 0.4, -26.6]], c);
        S.ellipse(x + 4, -34, 2.2, 2.8, i === 2 ? mpCloth(o.cb) : MP_CLOTH);
        S.line([[x + 1.6, -29], [x + 6.4, -29]], 0.7, MP_INK);
        S.ellipse(x + 4, -40.4, 1.3, 1.1, MP_DARK);
      });
    },
  };
}

function mpReedStand(cut) {
  return {
    box: [-22, -50, 22, 10],
    under: (S) => mpShadow(S, 1, 2, 14, 6),
    body: (S) => {
      for (const [x, h, i] of [[-10, 30, 0], [-6, 38, 1], [-2, 32, 2], [2, 40, 3], [6, 28, 4], [10, 36, 5], [0, 24, 6]]) {
        const lean = x * 0.3, top = cut ? 6 : h, c = i & 1 ? [112, 150, 66] : [150, 176, 80];
        S.limb(x, i % 3, x + (cut ? 0 : lean), -top, 1.2, cut ? 1.1 : 0.5, c);
        if (cut) S.ellipse(x, -top, 1.3, 0.8, [222, 206, 150]); else if (i % 2 === 0 || i === 3) S.limb(x + lean, -top - 1, x + lean * 1.12, -top - 8, 1.9, 1.5, [152, 98, 60]);
      }
    },
    line: 0.6,
  };
}

function mpLanding() {
  return {
    box: [-14, -34, 36, 16],
    under: (S) => mpShadow(S, 12, 5, 20, 8),
    body: (S) => {
      for (const x of [2, 24]) bkPole(S, x, 8, x, 1, 1.6, MP_DARK);
      S.poly([[-6, 1], [12, -8], [30, 1], [12, 10]], ppLit(MP_WOOD, 8, -2, 20, 0.2));
      S.poly([[-6, 1], [12, 10], [12, 13], [-6, 4]], ppShade(MP_WOOD, 0.72));
      for (const k of [0.25, 0.5, 0.75]) S.line([[-6 + 18 * k, 1 - 9 * k], [12 + 18 * k, 10 - 9 * k]], 0.7, MP_DARK);
      bkPole(S, 24, 1, 24, -26, 2.2, MP_DARK);
      S.line([[21.6, -18], [26.4, -16.6]], 1.6, MP_STRAW); S.line([[21.6, -15], [26.4, -13.6]], 1.6, MP_STRAW);
    },
  };
}


const mpStripes = (S, x0, x1, y0, y1, c, n) => { for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n; S.poly([[a, y0], [b, y0], [b, y1], [a, y1]], i % 2 ? MP_CLOTH : c); } };
const mpJar = (S, x, y, h, c) => { S.ellipse(x, y - h * 0.45, 3.4, h * 0.55, ppLit(c, x - 1, y - h * 0.6, h, 0.35)); S.ellipse(x, y - h, 2.4, 1.1, MP_DARK); };
const mpBasket = (S, x, y, r, fill) => { S.poly([[x - r, y - r], [x + r, y - r], [x + r * 0.7, y + 1], [x - r * 0.7, y + 1]], ppLit(MP_STRAW, x - 2, y - 3, r * 2, 0.35)); S.ellipse(x, y - r, r, r * 0.42, ppShade(MP_STRAW, 0.7)); if (fill) for (const d of [-0.5, 0, 0.5]) S.ellipse(x + d * r, y - r - 0.6 + Math.abs(d), r * 0.34, r * 0.3, fill); };

function mpAwning(level, o) {
  const red = mpCloth(o.cb);
  return {
    box: [-36, -48, 36, 12],
    body: (S) => {
      for (const x of [-27, 27]) bkPole(S, x, 2, x, -36, 1.4, MP_BAMBOO);
      mpStripes(S, -31, 31, -42, -32, red, 7);
      if (level >= 2) for (let i = 0; i < 7; i++) S.poly([[-31 + i * 8.86, -32], [-22.14 + i * 8.86, -32], [-26.6 + i * 8.86, -27]], i % 2 ? MP_CLOTH : red);
      bkPole(S, -32, -42, 32, -42, 1.2, MP_DARK);
      if (level >= 3) { S.ellipse(0, -37, 6, 6, [240, 196, 70]); S.ellipse(0, -37, 2.6, 2.6, red); }
    },
  };
}

function mpSpice(o) {
  return {
    box: [18, -44, 54, -12],
    body: (S) => {
      for (const x of [25, 45]) S.line([[x, -25], [x, -16], [x - 3, -24]], 1.4, MP_DARK);
      mpBox(S, 21, -27, 49, -23.6, MP_WOOD);
      mpJar(S, 26, -27, 9, mpCloth(o.cb)); mpJar(S, 35, -27, 13, [230, 200, 130]); mpJar(S, 43.4, -27, 7, mpGreen(o.cb));
    },
  };
}

function mpPantry(level, o) {
  return {
    box: [-56, -46, -16, 20],
    body: (S) => {
      for (const x of [-48, -26]) bkPole(S, x, 0, x, -32, 1.4, MP_DARK);
      for (const y of [-30, -16]) mpBox(S, -51, y, -23, y + 3.2, MP_WOOD);
      mpJar(S, -44, -30, 9, mpCloth(o.cb)); mpJar(S, -36, -30, 12, [230, 200, 130]); mpJar(S, -29, -30, 7, mpGreen(o.cb));
      S.poly([[-46, -24], [-40, -24], [-36, -20], [-38, -16], [-48, -16], [-49, -20]], ppLit(MP_STRAW, -44, -21, 7, 0.34));
      mpBasket(S, -30, -18, 4.6, null);
      if (level >= 2) {
        S.poly([[-46, 6], [-22, 6], [-20, 15], [-48, 15]], ppLit(MP_DARK, -38, 9, 18, 0.3));
        S.line([[-34, 6], [-34, 15]], 0.8, MP_INK); S.ellipse(-39, 10.5, 2.2, 1.6, [240, 230, 200]); S.ellipse(-29, 10.5, 2.2, 1.6, [240, 230, 200]);
      }
    },
  };
}

function mpMarketStall(o) {
  const red = mpCloth(o.cb);
  return {
    box: [-30, -52, 30, 10],
    under: (S) => mpShadow(S, 2, 1, 22, 8),
    body: (S) => {
      for (const x of [-21, 21]) bkPole(S, x, -3, x, -40, 1.3, MP_BAMBOO);
      mpBox(S, -19, -14, 19, -10, MP_WOOD);
      for (const x of [-17, 17]) bkPole(S, x, 1, x, -10, 1.3, MP_DARK);
      mpBasket(S, -9, -16, 6, [236, 140, 50]); mpBasket(S, 8, -16, 6, mpGreen(o.cb));
      S.poly([[-22, -47], [22, -47], [27, -36], [-27, -36]], red);
      for (let i = 0; i < 4; i++) S.poly([[-19 + i * 11.6, -47], [-13.6 + i * 11.6, -47], [-15 + i * 14, -36], [-21.6 + i * 14, -36]], MP_CLOTH);
      for (let i = 0; i < 6; i++) S.ellipse(-22.5 + i * 9, -36, 4.5, 2.4, i % 2 ? MP_CLOTH : ppShade(red, 0.85));
    },
  };
}

function mpMarketSpot(o) {
  return {
    box: [-28, -38, 36, 12],
    under: (S) => { S.poly([[-24, 0], [0, -9], [24, 0], [0, 9]], MP_STRAW); for (const k of [-12, 0, 12]) S.line([[-12 + k, -4.5 + k * 0.4], [12 + k, 4.5 + k * 0.4]], 0.6, ppShade(MP_STRAW, 0.72)); },
    body: (S) => {
      mpBasket(S, -12, -3, 6, mpGreen(o.cb)); mpBasket(S, 1, -5, 6, mpCloth(o.cb)); mpBasket(S, 13, -2, 6, [246, 244, 236]);
      bkPole(S, 22, 1, 22, -32, 0.9, MP_DARK);
      S.poly([[22.6, -32], [34, -28.6], [22.6, -24]], mpCloth(o.cb));
    },
  };
}

function mpBench() {
  return {
    box: [-28, -32, 28, 9],
    under: (S) => mpShadow(S, 2, 0, 24, 7),
    body: (S) => {
      for (const x of [-18, 18]) { bkPole(S, x, -2, x, -25, 1.3, MP_BAMBOO); bkPole(S, x, 2, x, -9, 1.6, MP_DARK); }
      for (const y of [-23, -18]) bkPole(S, -21, y, 21, y, 1.4, MP_BAMBOO);
      S.poly([[-22, -12], [22, -12], [24, -7], [-20, -7]], ppLit(MP_BAMBOO, -6, -11, 22, 0.25));
      for (const y of [-10.4, -8.8]) S.line([[-20, y], [22, y]], 0.5, ppShade(MP_BAMBOO, 0.6));
    },
  };
}

function mpLamp(o) {
  const red = mpCloth(o.cb);
  return {
    box: [-6, -54, 22, 8],
    under: (S) => mpShadow(S, 0, 1, 7, 3),
    body: (S) => {
      bkPole(S, 0, 1, 0, -47, 1.7, MP_DARK); bkPole(S, 0, -47, 11, -47, 1, MP_DARK);
      S.line([[10, -47], [10, -43]], 0.8, MP_INK);
      S.ellipse(10, -34, 7.4, 9, ppLit(red, 8, -37, 10, 0.35));
      for (const d of [-3.6, 0, 3.6]) S.line([[10 + d, -42], [10 + d * 1.5, -34], [10 + d, -26]], 0.6, ppShade(red, 0.72));
      for (const y of [-43, -25]) mpBox(S, 6.4, y - 1.2, 13.6, y + 1.2, [236, 190, 60]);
      S.line([[10, -24], [10, -20]], 1, [236, 190, 60]);
    },
  };
}

function mpCompost(n) {
  const k = Math.min(5, n);
  return {
    box: [-28, -28, 28, 9],
    under: (S) => mpShadow(S, 2, 0, 15 + k * 2, 6 + k),
    body: (S) => {
      S.poly([[-13 - k * 2, 0], [-8 - k, -6 - k], [0, -10 - k * 1.6], [9 + k, -6 - k], [14 + k * 2, 0], [6, 4 + k * 0.4], [-6, 4 + k * 0.4]], ppLit([124, 92, 60], -4, -6, 16 + k * 2, 0.35));
      for (let i = 0; i < 3 + k * 2; i++) { const x = -9 - k + ((i * 13) % (18 + k * 2)), y = -1 - ((i * 7) % (6 + k)); S.line([[x, y], [x + 3.4, y - 1.6 + (i % 3)]], 0.8, i % 3 ? MP_STRAW : [120, 160, 70]); }
    },
  };
}

function mpShed(rows) {
  return {
    box: [-30, -52, 30, 9],
    under: (S) => mpShadow(S, 3, 0, 26, 9),
    body: (S) => {
      mpBox(S, -20, -30, 20, 0, MP_DARK); mpBox(S, -16, -25, 16, -2, [66, 46, 32]);
      for (let r = 0; r < rows; r++) for (let i = 0; i < 4; i++) { const x = -12 + i * 8, y = -5.6 - r * 5.2; S.ellipse(x, y, 4, 2.8, ppShade(MP_WOOD, 0.8)); S.ellipse(x, y, 2.8, 1.9, [222, 180, 124]); S.ellipse(x, y, 1, 0.7, MP_WOOD); }
      for (const x of [-18.4, 18.4]) bkPole(S, x, 1, x, -30, 1.6, MP_WOOD);
      S.poly([[-27, -28], [-12, -47], [12, -47], [27, -28]], ppLit(MP_STRAW, -8, -40, 24, 0.3));
      for (const x of [-18, -9, 0, 9, 18]) S.line([[x * 0.45, -46], [x * 1.25, -29]], 0.7, ppShade(MP_STRAW, 0.68));
      bkPole(S, -13, -47, 13, -47, 1.6, MP_DARK);
    },
  };
}

function mpFishRack(fresh, dried) {
  const list = [...Array(Math.min(5, dried)).fill(true), ...Array(Math.min(5 - Math.min(5, dried), fresh)).fill(false)];
  return {
    box: [-30, -42, 30, 9],
    under: (S) => mpShadow(S, 1, 0, 24, 6),
    body: (S) => {
      for (const x of [-22, 22]) bkPole(S, x, 1, x, -36, 1.5, MP_BAMBOO);
      bkPole(S, -26, -32, 26, -32, 1.2, MP_BAMBOO);
      list.forEach((dry, i) => {
        const x = -18 + i * 9, c = dry ? [182, 134, 84] : [176, 196, 210];
        S.line([[x, -32], [x, -28]], 0.7, MP_INK);
        S.ellipse(x, -21, 3, 7, ppLit(c, x - 1, -23, 6, 0.35));
        S.poly([[x, -15], [x - 3.4, -10], [x + 3.4, -10]], ppShade(c, 0.82));
        S.ellipse(x, -25.4, 0.8, 0.8, MP_INK);
        if (dry) for (const y of [-22, -18.6]) S.line([[x - 2.2, y - 1], [x + 2.2, y + 1]], 0.7, MP_DARK);
      });
    },
  };
}

function mpPulley() {
  return {
    box: [-22, -48, 22, 12],
    under: (S) => mpShadow(S, 2, 1, 17, 7),
    body: (S) => {
      S.ellipse(0, -2, 14, 7, ppLit(MP_STONE, -4, -5, 14, 0.3)); S.ellipse(0, -3, 10, 4.2, [52, 84, 112]);
      for (const x of [-12, 12]) bkPole(S, x, 0, x, -40, 1.6, MP_DARK);
      bkPole(S, -16, -39, 16, -39, 1.8, MP_WOOD);
      S.ellipse(0, -32, 6.6, 6.6, ppLit(MP_WOOD, -2, -34, 7, 0.35)); S.ellipse(0, -32, 4.4, 4.4, ppShade(MP_WOOD, 0.7)); S.ellipse(0, -32, 1.6, 1.6, MP_INK);
      S.line([[5.6, -30], [5.6, -13]], 0.8, MP_INK);
      S.poly([[1.6, -13], [9.6, -13], [8.4, -6], [2.8, -6]], ppLit(MP_WOOD, 4, -11, 7, 0.4));
    },
  };
}

function mpCanProp() {
  const iron = [120, 164, 140];
  return {
    box: [-14, -22, 20, 7],
    under: (S) => mpShadow(S, 1, 0, 10, 4),
    body: (S) => {
      S.limb(4, -4, 13, -12, 1.8, 1.1, ppLit(iron, 6, -8, 8, 0.4)); S.ellipse(13.4, -12.6, 1.4, 2.8, ppShade(iron, 1.15), 1, 8);
      S.poly([[-7, -11], [5, -11], [6, 1], [-8, 1]], ppLit(iron, -4, -8, 10, 0.4));
      S.ellipse(-1, -11, 6, 2.1, ppShade(iron, 1.22));
      S.line([[-6, -11], [-5, -17], [2, -17], [4, -11]], 1.5, ppShade(iron, 0.74));
    },
  };
}

const mpLine = (S) => { for (const x of [-46, 46]) bkPole(S, x, 1, x, -46, 1.6, MP_BAMBOO); S.line([[-46, -44], [-23, -39.6], [0, -38], [23, -39.6], [46, -44]], 0.8, MP_INK); };

function mpTetMarket(o) {
  const red = mpCloth(o.cb);
  return {
    box: [-52, -52, 52, 8],
    body: (S) => {
      mpLine(S);
      for (let i = 0; i < 6; i++) { const x = -38 + i * 15.2, y = -42.6 + raTurn((i / 5) * 32)[1] * 5; S.poly([[x, y], [x + 8, y + 0.6], [x + 7.4, y + 9], [x + 4, y + 7], [x + 0.4, y + 9]], i % 2 ? [244, 190, 60] : red); }
      for (let i = 0; i < 3; i++) { const x = -28 + i * 24; mpBox(S, x, -28, x + 11, -14, MP_CLOTH); S.ellipse(x + 5.5, -23, 2.8, 2.8, red); S.line([[x + 2.6, -17.6], [x + 8.4, -17.6]], 0.9, MP_INK); S.line([[x + 5.5, -28], [x + 5.5, -36]], 0.6, MP_INK); }
    },
  };
}

function mpLanternNight(shapes, o) {
  const red = mpCloth(o.cb), gold = [244, 196, 70];
  return {
    box: [-52, -52, 52, 8],
    body: (S) => {
      mpLine(S);
      shapes.forEach((shape, i) => {
        const x = Math.round(-40 + ((i + 0.5) * 80) / shapes.length), y = -41 + Math.round(4 * raTurn(((i + 0.5) / shapes.length) * 32)[1]);
        S.line([[x, y], [x, y + 5]], 0.8, MP_INK);
        if (shape === 'star') { const pts = []; for (let k = 0; k < 10; k++) { const [c, s] = raTurn(48 + k * 6.4), r = k % 2 ? 3.4 : 8; pts.push([x + c * r, y + 12 + s * r]); } S.poly(pts, gold); S.ellipse(x, y + 12, 2, 2, red); }
        else if (shape === 'fish') { S.ellipse(x - 1, y + 11, 6.4, 4.4, ppLit(red, x - 3, y + 9, 6, 0.35)); S.poly([[x + 4.6, y + 11], [x + 10, y + 6.6], [x + 10, y + 15.4]], red); S.ellipse(x - 4, y + 10, 1, 1, MP_INK); }
        else { S.ellipse(x, y + 11, 5.4, 7, ppLit(red, x - 2, y + 9, 7, 0.35)); S.line([[x - 5, y + 11], [x + 5, y + 11]], 1.6, gold); }
      });
    },
  };
}

function mpBaitPot(o) {
  return {
    box: [-4, -26, 38, 8],
    under: (S) => mpShadow(S, 17, 0, 12, 4),
    body: (S) => {
      S.ellipse(16, -7, 8.4, 8, ppLit(MP_CLAY, 13, -10, 10, 0.4)); mpBox(S, 9, -15.6, 23, -12.6, MP_DARK); S.ellipse(16, -16.6, 6.4, 2.4, MP_STRAW);
      for (const [x, y] of [[24, 0], [27, -1], [29, 1]]) S.ellipse(x, y, 1.5, 0.9, MP_STRAW);
      for (const [a, len] of [[42, 7], [56, 6]]) mpLeaf(S, 30, -1, a, len, mpGreen(o.cb));
    },
  };
}

function mpSkiff(roof) {
  return {
    box: [-42, -34, 42, 16],
    under: (S) => bkWake(S, 0, 0, 0.78),
    body: (S) => { bkHullBack(S, 0, 0, 0.78); if (roof) bkCanopy(S, 0, -1); S.line([[-11, -8], [12, -8]], 2.4, MP_DARK); bkHullFront(S, 0, 0, 0.78, false); },
  };
}

const mpJobBoat = () => bkMoored(true);

const MP_CORNER = { NE: [[0, -15], [30, 0]], SE: [[30, 0], [0, 15]], SW: [[0, 15], [-30, 0]], NW: [[-30, 0], [0, -15]] };

function mpFence(edge, tier, gate, o) {
  const [[ax, ay], [bx, by]] = MP_CORNER[edge], h = tier >= 2 ? 12 : 9;
  const at = (t) => [ax + (bx - ax) * t, ay + (by - ay) * t];
  return {
    box: [-34, -46, 34, 20],
    body: (S) => {
      const post = (t, hh) => { const [x, y] = at(t); bkPole(S, x, y, x, y - hh, 1.3, MP_BAMBOO); };
      const rail = (t0, t1, up) => { const [x0, y0] = at(t0), [x1, y1] = at(t1); bkPole(S, x0, y0 - up, x1, y1 - up, 0.8, MP_WOOD); };
      if (gate) {
        post(0, 12); post(1, 12); rail(0, 0.34, 8); rail(0.66, 1, 8); post(0.34, 21); post(0.66, 21);
        const [x0, y0] = at(0.3), [x1, y1] = at(0.7), [mx, my] = at(0.5);
        bkPole(S, x0, y0 - 21, x1, y1 - 21, 1.3, MP_DARK); mpBox(S, mx - 3.4, my - 28, mx + 3.4, my - 22, mpCloth(o.cb));
        return;
      }
      post(0, h); post(1, h);
      if (tier >= 2) { rail(0, 1, 9); rail(0, 1, 4); for (const t of [0.2, 0.4, 0.6, 0.8]) post(t, t === 0.4 || t === 0.8 ? 10 : 11); } else { post(0.33, 7); post(0.67, 7); rail(0, 1, 6); }
    },
    line: 0.55,
  };
}

function mpHedge(edge, o) {
  const [[ax, ay], [bx, by]] = MP_CORNER[edge], green = o.cb ? [46, 110, 150] : [72, 126, 62];
  return {
    box: [-38, -34, 38, 24],
    body: (S) => {
      for (let k = 0; k < 4; k++) {
        const x = ax + ((bx - ax) * (k + 0.5)) / 4, y = ay + ((by - ay) * (k + 0.5)) / 4;
        S.ellipse(x, y - 6, 6.4, 5.6, ppLit(green, x - 2, y - 9, 8, 0.45));
        for (const [dx, dy, a] of [[-3, -9, 40], [2, -10, 52], [1, -6, 46]]) mpLeaf(S, x + dx, y + dy, a, 4, ppShade(green, 1.45));
      }
    },
    line: 0.6,
  };
}
Object.assign(__shared, { BK_ROD_TIP, SG_EDGES, TH_BOOTHS, TH_STALLS, bkFishing, bkHullBack, bkHullFront, bkPole, bkRowing, bkWake, mkBranches, mkCorners, mkDitch, mkDrop, mkFloat, mkHook, mkLantern, mkMarker, mkNetPost, mkOffer, mkPond, mkPoor, mkPuff, mkRipple, mkSlot, mkSoil, mkSpark, mkSplash, mkTwig, mkWeed, mpAwning, mpBaitPot, mpBench, mpCanProp, mpCompost, mpCrate, mpCrop, mpFence, mpFishRack, mpFruitBunch, mpHedge, mpJobBoat, mpLamp, mpLanding, mpLanternNight, mpMarketSpot, mpMarketStall, mpOrchard, mpPaddy, mpPantry, mpPole, mpPulley, mpReedStand, mpShed, mpSkiff, mpSpice, mpTetMarket, mpWell, ppArm, ppFacing, ppFigure, ppHead, ppLit, ppLook, ppProfile, ppShade, putMark, sgAlong, sgAt, sgDab, sgNoise, sgScale, sgTones, thBoard, thDecor, thDuck, thKitchen, thLantern, thPost, thStallAt });
});
