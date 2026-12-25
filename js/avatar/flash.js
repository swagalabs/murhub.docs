/* The flash sheet: original tattoo designs, drawn with code at any size. Free to use with this prototype. */
const TAU = Math.PI * 2, INK = "#15171c";
const line = (g, w = 6) => { g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.strokeStyle = INK; g.fillStyle = INK; };
const path = (g, s, fill) => { const p = new Path2D(s); fill ? g.fill(p) : g.stroke(p); };
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const at = (g, x, y, a, s, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); f(); g.restore(); };
const poly = (g, pts, close) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); };
/* A brush stroke whose width follows w(t). */
const brush = (g, f, w, n = 90) => { const L = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = f(t), [a, b] = f(Math.min(1, t + .004)), [c, d] = f(Math.max(0, t - .004)), l = Math.hypot(a - c, b - d) || 1, k = w(t) / 2; L.push([x - (b - d) / l * k, y + (a - c) / l * k]); R.push([x + (b - d) / l * k, y - (a - c) / l * k]); } poly(g, L.concat(R.reverse()), true); g.fill(); };
const star = (g, x, y, r, k = .16) => { const p = []; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 - Math.PI / 2, q = i % 2 ? r * k : i % 4 ? r * .62 : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } poly(g, p, true); g.fill(); };
const leaf = (g, l, w, veins = 5) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .25, -w, l * .7, -w * .9, l, 0); g.bezierCurveTo(l * .7, w * .9, l * .25, w, 0, 0); g.stroke(); const v = g.lineWidth; g.lineWidth = v * .55; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .92, 0); for (let i = 1; i <= veins; i++) { const x = l * (.10 + .68 * i / veins), h = w * .62 * Math.sin(Math.PI * Math.min(1, x / l * 1.02)); g.moveTo(x - l * .09, 0); g.lineTo(x + l * .05, -h); } g.stroke(); g.lineWidth = v; };

const DESIGNS = {
  branch: ["Olive branch", .13, (g) => {
    line(g, 6); const s = (t) => [256 + 46 * Math.sin(t * 3.4 - .4), 490 - 452 * t]; brush(g, s, (t) => 9 - 6 * t);
    for (let i = 0; i < 11; i++) { const t = .10 + i * .078, [x, y] = s(t), [a, b] = s(t + .02), d = Math.atan2(b - y, a - x), q = i % 2 ? 1 : -1; at(g, x, y, d + q * (.95 - .35 * t), 1, () => leaf(g, 118 - 52 * t, 25 - 9 * t, 4)); }
    { const [x, y] = s(1); at(g, x, y, -1.4, 1, () => leaf(g, 62, 14, 3)); } for (const [t, q] of [[.22, 1], [.46, -1], [.66, 1]]) { const [x, y] = s(t); line(g, 4); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + q * 22, y - 4, x + q * 30, y + 14); g.stroke(); dot(g, x + q * 31, y + 23, 10); }
  }],
  moon: ["Moon and stars", .09, (g) => {
    line(g, 6); g.beginPath(); g.arc(236, 266, 168, 0.509, TAU -1.270); g.arc(306, 238, 134, TAU -1.722, 0.961, true); g.closePath(); g.stroke(); g.save(); g.clip(); for (let i = 0; i < 520; i++) { const a = i * 2.39996, r = 168 * Math.sqrt((i + .5) / 520), x = 236 + Math.cos(a) * r, y = 266 + Math.sin(a) * r, k = Math.max(0, (300 - x) / 230); dot(g, x, y, .8 + 3.0 * k * k); } g.restore();
    star(g, 330, 210, 62); star(g, 410, 330, 30); star(g, 262, 330, 22); for (const [x, y, r] of [[392, 236, 5], [340, 296, 4], [300, 380, 5], [446, 268, 4], [420, 150, 5], [296, 150, 4]]) dot(g, x, y, r);
  }],
  butterfly: ["Butterfly", .10, (g) => {
    for (const s of [1, -1]) { g.save(); g.translate(256, 0); g.scale(s, 1); line(g, 7); path(g, "M10 214 C40 110 150 60 214 92 C236 150 190 236 104 262 C66 272 30 262 10 244 Z"); path(g, "M12 262 C60 270 132 280 150 334 C158 392 108 430 78 402 C50 372 22 330 10 286 Z");
      line(g, 3.5); path(g, "M14 224 C60 180 130 140 196 106 M14 232 C70 214 140 196 198 156 M16 240 C70 244 130 232 170 206 M16 274 C60 296 110 320 140 344 M14 282 C44 318 80 360 104 398"); for (const [x, y, r] of [[186, 112, 9], [196, 142, 7], [184, 176, 6], [130, 322, 7], [132, 350, 8], [116, 378, 7]]) dot(g, x, y, r);
      path(g, "M150 128 C176 118 196 118 206 126 C206 150 194 176 172 194 C186 166 178 140 150 128 Z", 1); path(g, "M96 300 C124 304 138 320 142 342 C126 326 110 314 96 300 Z", 1); line(g, 3.5); path(g, "M4 190 C16 140 40 112 70 104"); dot(g, 71, 103, 6); g.restore(); }
    line(g, 4); g.beginPath(); g.ellipse(256, 226, 11, 34, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(256, 318, 8, 62, 0, 0, TAU); g.fill(); dot(g, 256, 184, 12);
  }],
  snake: ["Snake", .15, (g) => {
    const f = (t) => [256 + (112 - 40 * t) * Math.sin(t * 8.6 + .4), 462 - 380 * t], w = (t) => Math.min(1, .15 + t * 9) * 6 + Math.min(1, t * 9) * 40 * Math.sin(Math.PI * Math.min(.80, t * .92 + .02)) ** .7;
    brush(g, f, w, 200); g.globalCompositeOperation = "destination-out"; brush(g, f, (t) => Math.max(0, w(t) - 11), 200); g.globalCompositeOperation = "source-over"; line(g, 3.4);
    for (let i = 4; i < 86; i++) { const t = i / 92, [x, y] = f(t), [a, b] = f(t + .004), d = Math.atan2(b - y, a - x), k = w(t) / 2 - 7; if (k < 3) continue; at(g, x, y, d, 1, () => { g.beginPath(); g.moveTo(-5, -k); g.quadraticCurveTo(6, 0, -5, k); g.stroke(); if (i % 4 === 0) { g.beginPath(); g.ellipse(0, 0, 5, k * .62, 0, 0, TAU); g.fill(); } }); }
    const [x, y] = f(.985), [a, b] = f(.955); at(g, x, y, Math.atan2(y - b, x - a), 1.05, () => { g.globalCompositeOperation = "destination-out"; g.beginPath(); g.ellipse(14, 0, 34, 22, 0, 0, TAU); g.fill(); g.globalCompositeOperation = "source-over"; line(g, 6); path(g, "M-20 -17 C0 -28 34 -24 48 -6 C52 0 52 0 48 6 C34 24 0 28 -20 17"); dot(g, 22, -10, 4.5); dot(g, 22, 10, 4.5); line(g, 4); path(g, "M50 0 L74 0 M74 0 L88 -9 M74 0 L88 9"); });
    [[150, 420], [366, 330], [140, 250], [352, 170]].forEach(([x, y], i) => star(g, x, y, 20 - i * 2));
  }],
  rose: ["Rose", .11, (g) => {
    line(g, 6); const c = [256, 196]; for (let r = 0; r < 4; r++) for (let i = 0; i < 3 + r; i++) { const a = i * TAU / (3 + r) + r * .72, R = 24 + r * 33, w = 1.35 * TAU / (3 + r) / 2, p = (k, q) => [c[0] + Math.cos(a + k * w) * R * q, c[1] + Math.sin(a + k * w) * R * q * .93], [x0, y0] = p(-1, .92), [x1, y1] = p(-.55, 1.30), [x2, y2] = p(.55, 1.30), [x3, y3] = p(1, .86); g.beginPath(); g.moveTo(x0, y0); g.bezierCurveTo(x1, y1, x2, y2, x3, y3); g.stroke(); g.lineWidth = 2.6; for (let k = -3; k <= 3; k++) { const [x, y] = p(k * .19, 1.10 - .012 * k * k), [u, v] = p(k * .17, .84 - .02 * (k & 1)); g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke(); } g.lineWidth = 6; }
    path(g, "M244 196 C244 182 268 180 270 196 C272 214 240 216 238 194 C238 174 262 168 276 178"); brush(g, (t) => [262 - 26 * Math.sin(t * 2.6), 338 + 156 * t], (t) => 9 - 4 * t); at(g, 246, 392, 2.55, 1, () => leaf(g, 122, 38, 6)); at(g, 238, 424, .42, 1, () => leaf(g, 126, 38, 6)); path(g, "M258 356 L276 348 L262 366 M240 452 L224 446 L240 464", 1);
  }],
  mandala: ["Mandala", .12, (g) => {
    line(g, 4.5); g.translate(256, 256); const ring = (n, f) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i * TAU / n); f(i); g.restore(); } }; dot(g, 0, 0, 9); g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.stroke();
    ring(8, () => { path(g, "M0 -26 C20 -44 20 -72 0 -92 C-20 -72 -20 -44 0 -26 Z"); path(g, "M0 -42 C8 -52 8 -66 0 -78 C-8 -66 -8 -52 0 -42 Z", 1); }); ring(8, () => { g.rotate(TAU / 16); path(g, "M-24 -74 C-18 -118 -8 -128 0 -144 C8 -128 18 -118 24 -74"); dot(g, 0, -104, 6); });
    g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 150, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 158, 0, TAU); g.stroke(); g.lineWidth = 4.5; ring(16, (i) => { path(g, "M-30 -158 C-26 -192 -10 -206 0 -" + (i % 2 ? 214 : 238) + " C10 -206 26 -192 30 -158"); path(g, "M-14 -160 C-12 -180 -4 -190 0 -198 C4 -190 12 -180 14 -160 Z", 1); if (i % 2) dot(g, 0, -228, 5); }); ring(48, () => dot(g, 0, -139, 2.6));
  }],
  wave: ["Wave", .10, (g) => {
    line(g, 8); g.beginPath(); g.arc(256, 256, 196, 0, TAU); g.stroke(); g.save(); g.beginPath(); g.arc(256, 256, 192, 0, TAU); g.clip(); line(g, 7); path(g, "M40 372 C120 372 150 300 176 232 C206 154 300 120 356 176 C392 214 372 268 330 268 C300 268 286 238 304 218 M356 176 C340 168 318 170 306 180 M330 268 C300 330 380 360 480 344"); line(g, 4);
    for (let k = 1; k < 6; k++) path(g, `M${50 + k * 14} ${384 + k * 9} C${134 + k * 8} ${376 + k * 8} ${164 + k * 9} ${306 + k * 12} ${188 + k * 10} ${240 + k * 11} C${204 + k * 11} ${200 + k * 9} ${240 + k * 7} ${178 + k * 8} ${272 + k * 4} ${180 + k * 7}`); for (let k = 0; k < 5; k++) path(g, `M${250 - k * 14} ${352 + k * 20} C${320 - k * 10} ${392 + k * 12} ${400 - k * 6} ${384 + k * 14} 480 ${368 + k * 17}`); g.restore(); line(g, 5); g.beginPath(); g.arc(168, 150, 34, 0, TAU); g.stroke(); for (const [x, y, r] of [[390, 142, 6], [410, 172, 4], [372, 124, 4], [338, 118, 5]]) dot(g, x, y, r);
  }],
  mountains: ["Mountains", .12, (g) => {
    line(g, 6); poly(g, [[40, 372], [150, 214], [190, 262], [276, 120], [352, 246], [386, 206], [472, 372]]); g.stroke(); line(g, 3.4); path(g, "M276 120 L262 172 L282 190 L268 232 L292 258 L280 300 M150 214 L146 250 L162 268 L152 300 M386 206 L380 244 L394 262 L388 296"); for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(290 + i * 7, 152 + i * 12); g.lineTo(290 + i * 3, 196 + i * 15); g.stroke(); } for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(160 + i * 6, 236 + i * 8); g.lineTo(160 + i * 3, 262 + i * 11); g.stroke(); g.beginPath(); g.moveTo(398 + i * 9, 236 + i * 17); g.lineTo(396 + i * 6, 262 + i * 18); g.stroke(); }
    line(g, 5); path(g, "M60 398 H452 M110 420 H402 M170 442 H342"); g.beginPath(); g.arc(392, 124, 28, 0, TAU); g.stroke(); for (let i = 0; i < 12; i++) at(g, 392, 124, i * TAU / 12, 1, () => { g.beginPath(); g.moveTo(38, 0); g.lineTo(i % 2 ? 46 : 54, 0); g.stroke(); });
  }],
  sun: ["Sun", .09, (g) => {
    line(g, 6); g.translate(256, 256); g.beginPath(); g.arc(0, 0, 84, 0, TAU); g.stroke(); for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * TAU / 16); if (i % 2) { path(g, "M-15 -100 C-26 -138 20 -150 0 -206 C34 -158 2 -136 15 -100"); } else { path(g, "M-17 -98 L0 -222 L17 -98"); path(g, "M0 -108 L0 -222 L15 -104 Z", 1); } g.restore(); }
    line(g, 5); path(g, "M-46 -14 C-36 -28 -18 -28 -10 -14 M46 -14 C36 -28 18 -28 10 -14 M-42 -6 C-34 4 -20 4 -14 -6 M42 -6 C34 4 20 4 14 -6 M-2 -8 C-4 10 -12 20 -2 22 C2 23 6 22 8 20 M-24 42 C-10 36 -4 40 0 42 C4 40 10 36 24 42 C12 54 -12 54 -24 42 Z"); for (let i = 0; i < 60; i++) { const a = -.7 + 2.2 * (i * .618 % 1), r = 78 - 30 * Math.sqrt((i * .377) % 1); dot(g, Math.cos(a) * r, Math.sin(a) * r, 1.6); }
  }],
  dagger: ["Dagger", .14, (g) => {
    line(g, 6); path(g, "M232 196 L236 420 L256 486 L276 420 L280 196 Z"); path(g, "M256 206 L256 470 L270 418 L274 206 Z", 1); path(g, "M150 176 C168 160 190 168 206 172 H306 C322 168 344 160 362 176 C348 196 326 194 306 196 H206 C186 194 164 196 150 176 Z"); dot(g, 150, 177, 9); dot(g, 362, 177, 9); path(g, "M240 172 L236 76 H276 L272 172"); line(g, 4); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(238, 92 + i * 14); g.lineTo(274, 84 + i * 14); g.stroke(); } line(g, 6); g.beginPath(); g.arc(256, 52, 24, 0, TAU); g.stroke(); dot(g, 256, 52, 9);
    brush(g, (t) => [256 + 62 * Math.sin(t * 7.4 + .5), 214 + 214 * t], (t) => 7 - 3 * t); for (const [t, q] of [[.10, 1], [.28, 1], [.50, -1], [.66, -1], [.88, 1]]) at(g, 256 + 62 * Math.sin(t * 7.4 + .5), 214 + 214 * t, q > 0 ? -.35 : Math.PI + .35, 1, () => leaf(g, 56, 17, 3));
  }],
  eye: ["Eye", .10, (g) => {
    line(g, 7); path(g, "M60 262 C130 170 220 150 256 150 C292 150 382 170 452 262 C382 338 300 352 256 352 C212 352 130 338 60 262 Z"); g.beginPath(); g.arc(256, 252, 76, 0, TAU); g.stroke(); dot(g, 256, 252, 32); line(g, 3); for (let i = 0; i < 40; i++) at(g, 256, 252, i * TAU / 40, 1, () => { g.beginPath(); g.moveTo(40, 0); g.lineTo(i % 2 ? 58 : 68, 0); g.stroke(); }); g.globalCompositeOperation = "destination-out"; dot(g, 244, 238, 10); g.globalCompositeOperation = "source-over";
    line(g, 5); path(g, "M84 214 C150 140 220 120 256 120 C292 120 362 140 428 214"); for (let i = -4; i <= 4; i++) at(g, 256 + i * 40, 104 + i * i * 4.6, i * .16, 1, () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(0, i % 2 ? -34 : -52); g.stroke(); dot(g, 0, i % 2 ? -44 : -64, 4.5); }); for (let i = -2; i <= 2; i++) path(g, `M${256 + i * 46} ${384 - i * i * 7} c11 20 11 30 0 38 c-11 -8 -11 -18 0 -38 Z`, i % 2 === 0);
  }],
  heart: ["Flaming heart", .09, (g) => {
    line(g, 7); path(g, "M256 452 C150 372 104 310 116 246 C128 190 206 178 256 236 C306 178 384 190 396 246 C408 310 362 372 256 452 Z"); path(g, "M356 226 C390 236 392 290 350 344 C326 374 292 400 258 428 C330 356 372 296 356 226 Z", 1); line(g, 6); path(g, "M196 196 C176 150 214 130 208 82 C240 104 240 130 236 146 C262 118 256 72 244 40 C300 74 306 128 288 156 C306 148 314 130 312 110 C340 144 330 180 314 196"); line(g, 4); path(g, "M228 194 C222 170 246 160 246 132 C268 152 280 174 272 198"); for (let i = 0; i < 12; i++) { const a = Math.PI * (.10 + .80 * i / 11), r = i % 2 ? 176 : 196; g.beginPath(); g.moveTo(256 + Math.cos(a) * 158 * 1.02, 300 + Math.sin(a) * 158 * 1.06); g.lineTo(256 + Math.cos(a) * r, 300 + Math.sin(a) * r * 1.06); g.stroke(); }
  }]
};
/** [{id, name, size}] in the order of the sheet. */
export const FLASH = Object.entries(DESIGNS).map(([id, [name, size]]) => ({ id, name, size }));
export function drawFlash(id, px = 1024) { const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d", { willReadFrequently: true }); g.scale(px / 512, px / 512); if (DESIGNS[id]) DESIGNS[id][2](g); return c; }
