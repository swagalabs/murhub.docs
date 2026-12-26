/* "On my photo": the same designs and the same ink on a photo of the person's own arm, leg or back.
   No server and no AI. The limb is found by its colour, the design bends around it as around a cylinder, and the ink multiplies the light of the photo.
   The photo is kept on this device only. */
import * as T from "../vendor/three.min.js";
import { INK, AGES, readPicture, paperOf } from "./tattoo.js";
import { putPicture, getPicture, dropPictures } from "./store.js";
import { beforeAfter } from "./film.js";

const KEY = "morfana-photo", MAX = 6, CM = [2, 45], FILE = { bytes: 40e6, side: 12000, keep: 1600 };
/* name, how wide it is (a tape of the avatar, or centimetres), how round, and what the artist reads */
const PARTS = [
  { id: "forearm", name: "Forearm", tape: "forearm", round: .9 }, { id: "arm", name: "Upper arm", tape: "arm", round: .9 }, { id: "calf", name: "Calf", tape: "calf", round: .9 }, { id: "thigh", name: "Thigh", tape: "thigh", round: .85 },
  { id: "hand", name: "Hand", wide: 8.5, round: .25 }, { id: "back", name: "Back", wide: 38, round: .35 }, { id: "chest", name: "Chest", wide: 36, round: .35 }, { id: "neck", name: "Neck", wide: 12, round: .8 }
];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, turnOf = (a) => { a %= Math.PI; return a > Math.PI / 2 ? a - Math.PI : a <= -Math.PI / 2 ? a + Math.PI : a; };      // a line has no direction: -90°..90°

function read() { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v === 1 ? d : null; } catch (e) { return null; } }
/** Own sketches used on the photo, so that tidying up after the avatar does not delete them. */
export const photoFiles = () => ((read() || {}).items || []).map((t) => t.source.file).filter(Boolean);

// ------------------------------------------------------------------ finding the arm

/** Three equations with three unknowns. */
function solve(m, b) { const det = (a, b, c, d, e, f, g, h, i) => a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g), D = det(...m) || 1e-9; return [0, 1, 2].map((k) => { const q = m.slice(); for (let i = 0; i < 3; i++) q[3 * i + k] = b[i]; return det(...q) / D; }); }
/** Squared distance of every pixel to the nearest one that is set. */
function squares(on, w, h) {
  const n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), d = new Float32Array(w * h); for (let i = 0; i < w * h; i++) d[i] = on[i] ? 0 : 1e8;
  const line = (at, step, m) => { for (let q = 0; q < m; q++) f[q] = d[at + q * step]; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < m; q++) { let s; do { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * (q - p)); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; d[at + q * step] = (q - v[k]) ** 2 + f[v[k]]; } };
  for (let x = 0; x < w; x++) line(x, w, h); for (let y = 0; y < h; y++) line(y * w, 1, w); return d;
}
/** Works on a small copy of the photo: grows a region of one colour from a point and finds the direction and width of the limb there. */
export class Skin {
  constructor(photo, side = 400) {
    const k = this.k = side / Math.max(photo.width, photo.height), w = this.w = Math.max(8, Math.round(photo.width * k)), h = this.h = Math.max(8, Math.round(photo.height * k)), c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(photo, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, n = w * h, soft = (s) => this.soft(s);
    let r = new Float32Array(n), q = new Float32Array(n), l = new Float32Array(n);      // shares of red and green do not change in shade; the light is kept apart as a logarithm
    for (let i = 0; i < n; i++) { const R = d[4 * i], G = d[4 * i + 1], B = d[4 * i + 2], s = R + G + B + 18; r[i] = (R + 6) / s; q[i] = (G + 6) / s; l[i] = Math.log(s); }
    this.r = soft(soft(r)); this.g = soft(soft(q)); this.l = soft(l); this.areas = [];
    const L = soft(this.l), E = this.edge = new Float32Array(n), rough = new Float32Array(n); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; E[i] = Math.hypot(L[i + 1] - L[i - 1], L[i + w] - L[i - w]) / 2; rough[i] = Math.abs(l[i] * 4 - l[i - 1] - l[i + 1] - l[i - w] - l[i + w]); } this.rough = soft(soft(soft(rough)));
    const seen = new Uint8Array(n), wall = this.wall = new Uint8Array(n), st = []; for (let s = 0; s < n; s++) if (E[s] > .045 && !seen[s]) { const own = [s]; seen[s] = 1; st.push(s); while (st.length) { const p = st.pop(); for (const v of [p - 1, p + 1, p - w, p + w, p - w - 1, p - w + 1, p + w - 1, p + w + 1]) if (v >= 0 && v < n && !seen[v] && E[v] > .045) { seen[v] = 1; own.push(v); st.push(v); } } if (own.length > 40) for (const p of own) wall[p] = 1; }      // creases and outlines; hairs and moles are too small to count
  }
  soft(s) { const { w, h } = this, o = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 0, m = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; a += s[Y * w + X]; m++; } o[y * w + x] = a / m; } return o; }
  /** Is the colour at `i` close to another one? Gloss mixes in white and shade takes it out, so along the way to grey more is allowed than across it, and more still where it is brighter. Walls are nearly always further that way. */
  same(i, r, g, across, back, on) { const dr = this.r[i] - r, dg = this.g[i] - g, x = .333 - r, y = .333 - g, l = Math.max(.055, Math.hypot(x, y)), a = (dr * x + dg * y) / l / l; return Math.abs(dr * y - dg * x) / l < across && a > -back && a < on; }
  /** The place nearest to the middle that looks like skin, smooth and of the right colour, in pixels of the photo. */
  middle() {
    const { w, h } = this, step = 5, W = Math.floor((w - 8) / step), H = Math.floor((h - 8) / step), odd = new Float32Array(W * H); let best = 1e9, at = [w / 2, h / 2];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (4 + y * step) * w + 4 + x * step; odd[y * W + x] = this.strange(i) + Math.max(0, 4.6 - this.l[i]) * .05 + Math.min(.15, this.rough[i] * .6) + this.edge[i] * .6; }
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { let s = 0; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) s += odd[(y + j) * W + x + i]; s = s / 25 + Math.hypot(x / W - .5, y / H - .5) * .10; if (s < best) { best = s; at = [4 + x * step, 4 + y * step]; } }      // a patch of 20 pixels, not a single one: it has to lie inside the arm
    return [at[0] / this.k, at[1] / this.k];
  }
  /** How far a colour is from any skin. */
  strange(i) { return Math.max(0, Math.abs(this.r[i] - .44) - .05) * 2 + Math.abs(this.g[i] - .315) * 1.6; }
  /** The area a point belongs to; grown once and remembered. */
  area(x, y, grow = true, home = null) {
    const w = this.w, i = clamp(Math.round(y * this.k), 0, this.h - 1) * w + clamp(Math.round(x * this.k), 0, w - 1); const a = this.areas.find((a) => a.in[i]); if (a || !grow) return a || null; return home && this.strange(i) > home.strange + .04 ? home : this.grow(i);      // a design dragged off the arm does not take the table for a new arm
  }
  grow(seed) {
    const { w, h, r, g, l } = this, n = w * h, sx = seed % w, sy = (seed - sx) / w, near = []; for (let y = Math.max(0, sy - 4); y <= Math.min(h - 1, sy + 4); y++) for (let x = Math.max(0, sx - 4); x <= Math.min(w - 1, sx + 4); x++) near.push(y * w + x);
    const med = (s) => near.map((i) => s[i]).sort((a, b) => a - b)[near.length >> 1], r0 = med(r), g0 = med(g), l0 = med(l), raw = new Uint8Array(n), R = new Float32Array(n), G = new Float32Array(n), stack = new Int32Array(n); let top = 0;
    for (const i of near) if (this.same(i, r0, g0, .02, .3, .3)) { raw[i] = 1; R[i] = r0; G[i] = g0; stack[top++] = i; }
    while (top) {
      const p = stack[--top], x = p % w; for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (q < 0 || q >= n || raw[q]) continue; if (!this.same(q, R[p], G[p], .014, .25, .20) || !this.same(q, r0, g0, .024, Math.min(1.1, .6 + .9 * Math.max(0, l0 - l[q])), Math.min(.5, .28 + .9 * Math.max(0, l[q] - l0))) || Math.abs(l[q] - l[p]) > .11 || Math.abs(l[q] - l0) > 1.25) continue;
        raw[q] = 1; R[q] = R[p] * .84 + r[q] * .16; G[q] = G[p] * .84 + g[q] * .16; stack[top++] = q;      // the colour may drift slowly, as on a red elbow
      }
    }
    // cut thin bridges to the background, keep the piece with the point in it, then give the edge back
    const far = (m, on) => { const d = new Uint16Array(n).fill(60000); for (let i = 0; i < n; i++) { if (m[i] !== on) { d[i] = 0; continue; } const x = i % w; if (x) d[i] = Math.min(d[i], d[i - 1] + 1); if (i >= w) d[i] = Math.min(d[i], d[i - w] + 1); } for (let i = n - 1; i >= 0; i--) { const x = i % w; if (x < w - 1) d[i] = Math.min(d[i], d[i + 1] + 1); if (i < n - w) d[i] = Math.min(d[i], d[i + w] + 1); } return d; };
    const flood = (from, ok) => { const o = new Uint8Array(n); let t = 0; for (const i of from) if (ok(i) && !o[i]) { o[i] = 1; stack[t++] = i; } while (t) { const p = stack[--t], x = p % w; for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < n && !o[q] && ok(q)) { o[q] = 1; stack[t++] = q; } } return o; };
    const cut = 3, deep = far(raw, 1); let core = near.concat(seed).filter((i) => deep[i] > cut); if (!core.length) { let b = 1e9, at = -1; for (let i = 0; i < n; i++) if (deep[i] > cut) { const e = Math.hypot(i % w - sx, (i / w | 0) - sy); if (e < b) { b = e; at = i; } } if (at >= 0 && b < 16) core = [at]; }
    let piece = core.length ? flood(core, (i) => deep[i] > cut) : raw; if (core.length) { const back = far(piece, 0); piece = piece.map((v, i) => raw[i] && (v || back[i] <= cut + 1) ? 1 : 0); }
    const a = { in: piece, wall: this.wall, strange: this.strange(seed) }; this.whole(a); piece = a.in;
    const rim = []; for (let x = 0; x < w; x++) rim.push(x, n - w + x); for (let y = 0; y < h; y++) rim.push(y * w, y * w + w - 1); const out = flood(rim, (i) => !piece[i]); let size = 0; for (let i = 0; i < n; i++) { if (!piece[i] && !out[i]) piece[i] = 1; size += piece[i]; }      // hairs, moles, a watch face
    a.size = size / n; if (this.areas.length > 11) this.areas.shift(); this.areas.push(a); return a;
  }
  /** Old tattoos, glare and deep shade are not skin by their colour. On an arm or a leg they lie between its two smooth edges and do not look like the background next to them; this adds them to the area. */
  whole(a) {
    const { w, h, r, g, l } = this, n = w * h, M = a.in, flat = this.flat || (this.flat = this.soft(this.soft(this.soft(l)))); let c = 0, mx = 0, my = 0, xx = 0, yy = 0, xy = 0; for (let i = 0; i < n; i++) if (M[i]) { const x = i % w, y = (i - x) / w; c++; mx += x; my += y; xx += x * x; yy += y * y; xy += x * y; }
    if (c < n * .02) return; mx /= c; my /= c; xx = xx / c - mx * mx; yy = yy / c - my * my; xy = xy / c - mx * my; const turn = Math.atan2(2 * xy, xx - yy) / 2, half = (xx + yy) / 2, d = Math.hypot((xx - yy) / 2, xy), long = Math.sqrt((half + d) / Math.max(1, half - d)); if (long < 2.1) return;      // a back or a chest has no two edges to go by
    const ux = Math.cos(turn), uy = Math.sin(turn), T = Math.ceil(Math.hypot(w, h) / 2), N = 2 * T + 1, top = new Float32Array(N).fill(-1e9), low = new Float32Array(N).fill(1e9), has = new Uint16Array(N), bin = (x, y) => Math.round(((x - mx) * ux + (y - my) * uy) / 2) + T, side = (x, y) => (y - my) * ux - (x - mx) * uy;
    for (let i = 0; i < n; i++) if (M[i]) { const x = i % w, y = (i - x) / w, o = bin(x, y), v = side(x, y); if (o < 0 || o >= N) continue; has[o]++; if (v > top[o]) top[o] = v; if (v < low[o]) low[o] = v; }
    const wide = []; for (let o = 0; o < N; o++) if (has[o] > 2) wide.push(top[o] - low[o]); wide.sort((p, q) => p - q); const R = wide[Math.floor(wide.length * .6)] / 2; if (!(R > 5)) return;
    const open = (o, v) => { const x = mx + (o - T) * 2 * ux - v * uy, y = my + (o - T) * 2 * uy + v * ux; return x < 3 || y < 3 || x > w - 4 || y > h - 4; };
    // a smooth edge that rests on the outermost skin: a local curve that hardly gives way outwards and easily inwards
    const edge = (e, sign) => { const out = new Float32Array(N).fill(NaN), P = []; for (let o = 0; o < N; o += 2) if (has[o] > 2 && !open(o, e[o])) P.push([2 * (o - T), sign * e[o]]); if (P.length < 8) return out; const reach = 3.2 * R;
      for (let o = 0; o < N; o += 6) { const at = 2 * (o - T), Q = P.filter((p) => Math.abs(p[0] - at) < reach * 1.6); if (Q.length < 6) continue; let A = 0, B = 0, K = 0; for (let pass = 0; pass < 14; pass++) { const S = new Float64Array(8); for (const [x, y] of Q) { const t = (x - at) / reach, k = Math.exp(-2 * t * t) * (!pass ? 1 : y > A + B * t + K * t * t ? 1 : .01); S[0] += k; S[1] += k * t; S[2] += k * t * t; S[3] += k * t * t * t; S[4] += k * t * t * t * t; S[5] += k * y; S[6] += k * y * t; S[7] += k * y * t * t; } const m = S[0] * .25; [A, B, K] = solve([S[0], S[1], S[2], S[1], S[2] + m * .02, S[3], S[2], S[3], S[4] + m], [S[5], S[6], S[7]]); } out[o] = sign * A; } for (let o = 0; o + 6 < N; o += 6) for (let i = 1; i < 6; i++) out[o + i] = mix(out[o], out[o + 6], i / 6); return out; };
    const E = edge(top, 1), F = edge(low, -1), zone = new Uint8Array(n), far = new Uint8Array(n); for (let i = 0; i < n; i++) { if (M[i]) continue; const x = i % w, y = (i - x) / w, o = bin(x, y), v = side(x, y); if (!(o >= 0 && o < N) || isNaN(E[o]) || isNaN(F[o])) { far[i] = 1; continue; } if (v < E[o] + 1 && v > F[o] - 1) zone[i] = 1; else if (v > E[o] + 5 || v < F[o] - 5) far[i] = 1; }
    const gap = squares(M, w, h), most = (1.6 * R) ** 2, least = (1.2 * R) ** 2; let seeds = 0; for (let i = 0; i < n; i++) if (far[i] && gap[i] > least) seeds++; if (seeds > n * .04) for (let i = 0; i < n; i++) if (gap[i] <= least) far[i] = 0;
    // what the background looks like: cells of 16 pixels far from the skin; a colour that few of them share is not background
    const C = 16, cw = Math.ceil(w / C), sum = new Map(); for (let i = 0; i < n; i++) if (far[i]) { const x = i % w, y = (i - x) / w, c = (y / C | 0) * cw + (x / C | 0); let q = sum.get(c); if (!q) sum.set(c, q = [0, 0, 0, 0]); q[0]++; q[1] += r[i]; q[2] += g[i]; q[3] += flat[i]; }
    const cells = [...sum].filter(([, q]) => q[0] > 80).map(([c, q]) => [(c % cw + .5) * C, ((c / cw | 0) + .5) * C, q[1] / q[0], q[2] / q[0], q[3] / q[0]]); if (cells.length < 12) return; const spread = 2 * (.3 * Math.max(w, h)) ** 2;
    const weights = [], weigh = (c) => { if (weights[c]) return weights[c]; const x = (c % cw + .5) * C, y = ((c / cw | 0) + .5) * C, k = weights[c] = Float32Array.from(cells, (q) => Math.exp(-((q[0] - x) ** 2 + (q[1] - y) ** 2) / spread)); k.all = k.reduce((a, b) => a + b, 0); return k; };
    let odd = new Float32Array(n); const black = new Uint8Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (M[i]) { odd[i] = 1; continue; } if (gap[i] > most) continue; const j = (y & 1 ? i - w : i) - (x & 1); if (j !== i && !M[j] && gap[j] <= most && !zone[j] === !zone[i]) { odd[i] = odd[j]; black[i] = black[j]; continue; }
      const inside = zone[i], dc = (inside ? .024 : .04) ** 2, up = inside ? .24 : .35; if (!inside && l[i] < 4.6) continue; const c = (y / C | 0) * cw + (x / C | 0), k = weigh(c); let like = 0, dark = 0; for (let j = 0; j < cells.length; j++) { const q = cells[j], d = flat[i] - q[4], u = r[i] - q[2], v = g[i] - q[3], e = u * u + v * v; if (d < up && e < (d < -.5 ? .0036 : dc)) { like += k[j]; if (d < -.4) dark += k[j]; } }
      if (like < .09 * k.all) odd[i] = 1; else if (inside && like - dark < .09 * k.all) black[i] = 1; }
    odd = this.soft(this.soft(odd)); const add = new Uint8Array(n), seen = new Uint8Array(n), st = []; for (let i = 0; i < n; i++) if (!M[i] && odd[i] > .5) add[i] = 1;
    // a patch needs skin on a good part of its border and beside it on the same cut: a sleeve or a sock has neither
    const patches = (set, least) => { seen.fill(0); for (let s = 0; s < n; s++) if (set[s] && !seen[s]) { const own = [s]; let skin = 0, other = 0, beside = 0; seen[s] = 1; st.push(s); while (st.length) { const p = st.pop(), x = p % w, o = bin(x, (p - x) / w); if (has[o] > .2 * (E[o] - F[o])) beside++; for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) { if (q < 0 || q >= n) continue; if (set[q]) { if (!seen[q]) { seen[q] = 1; own.push(q); st.push(q); } } else if (M[q] || add[q]) skin++; else other++; } } if (skin < least * (skin + other) || beside < .6 * own.length) for (const p of own) set[p] = 0; } };
    patches(add, .25); const ring = this.soft(this.soft(Float32Array.from(M, (v, i) => v || add[i] || black[i]))); for (let i = 0; i < n; i++) black[i] = zone[i] && !M[i] && !add[i] && ring[i] > .5 ? 1 : 0; patches(black, .6); for (let i = 0; i < n; i++) if (black[i]) add[i] = 1;      // black next to the limb is mostly its shadow, black with skin around it is a tattoo
    let more = 0; for (let i = 0; i < n; i++) more += add[i]; if (more > c * .004) { let m = Float32Array.from(M, (v, i) => v || add[i]); m = this.soft(this.soft(m)); a.in = Uint8Array.from(m, (v, i) => v > .5 || M[i] ? 1 : 0); }
    // lines inside a limb are drawings, not creases, unless they run along most of it
    const wall = a.wall = new Uint8Array(n), old = squares(add, w, h); seen.fill(0); for (let s = 0; s < n; s++) if (this.wall[s] && a.in[s] && !seen[s]) { const own = [s]; let from = 1e9, to = -1e9, drawn = 0; seen[s] = 1; st.push(s); while (st.length) { const p = st.pop(), x = p % w, o = bin(x, (p - x) / w); from = Math.min(from, o); to = Math.max(to, o); if (old[p] < 20) drawn++; for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < n && this.wall[q] && a.in[q] && !seen[q]) { seen[q] = 1; own.push(q); st.push(q); } } if ((to - from) * 2 > 5 * R && drawn < .1 * own.length) for (const p of own) wall[p] = 1; }
    if (more > c * .004) { a.turn = (turn + Math.PI * 1.5) % Math.PI; a.R = R; }
  }
  /** Distance to the edge of an area or to a crease, in pixels of the small copy. The border of the photo is not an edge: the arm goes on there. */
  depth(area) {
    if (area.depth) return area.depth; const { w, h } = this, wall = area.wall, n = w * h, d = area.depth = new Float32Array(n).fill(1e4), near = (i, j, l) => { if (d[j] + l < d[i]) d[i] = d[j] + l; }; for (let i = 0; i < n; i++) if (!area.in[i] || wall[i]) d[i] = 0;
    for (let i = 0; i < n; i++) { const x = i % w; if (x) near(i, i - 1, 1); if (i >= w) { near(i, i - w, 1); if (x) near(i, i - w - 1, 1.41); if (x < w - 1) near(i, i - w + 1, 1.41); } } for (let i = n - 1; i >= 0; i--) { const x = i % w; if (x < w - 1) near(i, i + 1, 1); if (i < n - w) { near(i, i + w, 1); if (x) near(i, i + w - 1, 1.41); if (x < w - 1) near(i, i + w + 1, 1.41); } } return d;
  }
  /** The line along the limb near a point and half of its width: {a: angle of the cross-section, x, y: a point of the line, R, open}. Pixels of the photo. */
  limb(x, y, area, upright = false) {
    const { w, h, k } = this, wall = area.wall, M = area.in, run = (px, py, dx, dy) => { let miss = 0; for (let t = 1; ; t++) { const ix = Math.round(px + dx * t), iy = Math.round(py + dy * t); if (ix < 0 || iy < 0 || ix >= w || iy >= h) return [t, 1]; if (!M[iy * w + ix] || wall[iy * w + ix]) { if (++miss > 2) return [t - 2, 0]; } else miss = 0; } }, inside = (px, py) => { const ix = Math.round(px), iy = Math.round(py); return ix >= 0 && iy >= 0 && ix < w && iy < h && M[iy * w + ix]; };
    let X = x * k, Y = y * k; if (!inside(X, Y) || area.size < .004) return null; let best = null;
    const d = this.depth(area); for (let i = 0, p = Math.min(h - 1, Math.round(Y)) * w + Math.min(w - 1, Math.round(X)); i < 200; i++) {      // from the side of the limb to its middle, where the distance to the edge stops growing
      let q = -1, up = .5; const px = p % w; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const j = p + dy * w + dx; if (px + dx < 0 || px + dx >= w || j < 0 || j >= w * h) continue; const g = (d[j] - d[p]) / Math.hypot(dx, dy); if (g > up) { up = g; q = j; } } if (q < 0) { X = p % w; Y = (p - X) / w; break; } p = q;
    }
    for (let i = 0; i < (upright ? 1 : 36); i++) {      // the narrowest way across, on average over a few cuts side by side
      const a = i * Math.PI / 36, nx = Math.cos(a), ny = Math.sin(a); let sum = 0, c = 0, open = 0; for (const o of [-16, -8, 0, 8, 16]) { const px = X - ny * o, py = Y + nx * o; if (!inside(px, py)) continue; const p = run(px, py, nx, ny), q = run(px, py, -nx, -ny); sum += p[0] + q[0] + (p[1] + q[1]) * w * .12; c++; if (!o) open = p[1] + q[1]; }
      if (c && (!best || sum / c < best.W)) best = { a, W: sum / c, open };
    }
    const cuts = (a) => { const nx = Math.cos(a), ny = Math.sin(a), l = []; for (let j = -9; j <= 9; j++) { const o = j / 9 * clamp(best.W * .7, 10, 70), px = X - ny * o, py = Y + nx * o; if (!inside(px, py)) continue; const p = run(px, py, nx, ny), q = run(px, py, -nx, -ny); l.push({ o, m: (p[0] - q[0]) / 2, W: p[0] + q[0], open: p[1] + q[1], p: p[0], q: q[0], right: p[1], left: q[1] }); } return l; }, med = (l) => l.sort((p, q) => p - q)[l.length >> 1];
    if (!best) return null; let a = best.a; for (let pass = 0; pass < 2 && !upright; pass++) { const l = cuts(a), s = []; for (let i = 0; i < l.length; i++) for (let j = i + 4; j < l.length; j++) if (!l[i].open && !l[j].open) s.push((l[j].m - l[i].m) / (l[j].o - l[i].o)); if (s.length > 6) a -= clamp(Math.atan(med(s)), -.5, .5); }      // the middles of the cuts lie on the axis
    let l = cuts(a), full = l.filter((c) => !c.open); if (full.length < 4 && area.turn != null) { a = area.turn; l = cuts(a); full = l.filter((c) => !c.open); if (full.length < 4) l.forEach((c) => { if (c.right !== c.left) c.m = c.right ? area.R - c.q : c.p - area.R; c.W = Math.max(c.W, 2 * area.R); }); }      // where the photo cuts the limb off, the whole of it tells the direction
    const use = full.length > 3 ? full : l, m = med(use.map((c) => c.m)), R = med(use.map((c) => c.W)) / 2; return { a, x: (X + Math.cos(a) * m) / k, y: (Y + Math.sin(a) * m) / k, R: Math.max(4, R) / k, open: full.length < 4 };
  }
  /** All areas in use as one soft picture for the shader. */
  paint(areas, c) {
    const { w, h } = this, n = w * h, s = new Float32Array(n); for (const a of areas) for (let i = 0; i < n; i++) if (a.in[i]) s[i] = 1;
    c.width = w; c.height = h; const g = c.getContext("2d"), im = g.createImageData(w, h), d = im.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0, m = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; v += s[Y * w + X]; m++; } const i = 4 * (y * w + x); d[i] = d[i + 1] = d[i + 2] = Math.round(255 * v / m); d[i + 3] = 255; } g.putImageData(im, 0, 0); return c;
  }
}

// ------------------------------------------------------------------ drawing

const VERTEX = `uniform vec2 uStage; uniform vec3 uView; uniform vec4 uBox; varying vec2 vP;
void main(){ vP=uBox.xy+position.xy*uBox.zw; vec2 q=(vP-uView.xy)*uView.z*2./uStage; gl_Position=vec4(q.x,-q.y,0.,1.); }`;
/* From a point of the photo to a point of the design: sideways the distance is measured along the round surface, and a limb that points at the camera bows the lines. `mapped()` below is the same in JavaScript. */
const WRAP = `uniform vec2 uC, uAxis, uSize, uRot, uPhoto; uniform float uMid, uR, uBend, uTilt, uFlip, uHold; uniform sampler2D uSkin; varying vec2 vP; vec2 vT; float hold;
float around(float x){ return mix(x,uR*asin(clamp(x/uR,-1.,1.)),uBend); } float bulge(float x){ return sqrt(max(uR*uR-x*x,0.)); }
void wrap(){ vec2 n=vec2(-uAxis.y,uAxis.x), d=vP-uC; float x=dot(d,n)-uMid, a=(dot(d,uAxis)-uBend*sin(uTilt)*(bulge(x)-bulge(-uMid)))/cos(uTilt); vec2 q=(around(x)-around(-uMid))*n+a*uAxis;
  vT=vec2(dot(q,uRot),dot(q,vec2(-uRot.y,uRot.x)))/uSize; if(uFlip>.5) vT.x=-vT.x; vT=vec2(vT.x+.5,.5-vT.y); hold=uBend>.02?1.-smoothstep(uR*.975,uR,abs(x)):1.; }
`;
const PAINT = INK.replace("varying vec2 vT; varying float vFace;", WRAP).replace("void main(){", "void main(){ wrap(); if(uHold>.5) hold*=smoothstep(.30,.75,texture2D(uSkin,vec2(vP.x/uPhoto.x,1.-vP.y/uPhoto.y)).r); if(hold<.004) discard;").replace("gl_FragColor=vec4(o,1.);", "gl_FragColor=vec4(mix(vec3(1.),o,hold),1.);");
const FRAME = `${WRAP}uniform vec3 uColor; void main(){ wrap(); if(hold<.5) discard; vec2 h=.5*uSize/max(uSize.x,uSize.y), q=(vT-.5)*2.*h; vec2 d=abs(q)-h; float e=max(d.x,d.y), w=fwidth(e)*1.3, along=d.x>d.y?q.y:q.x; float a=max(smoothstep(w,0.,abs(e))*(.35+.65*step(0.,sin(along*170.))),smoothstep(.034,.030,length(abs(abs(q)-h)))); if(a<.02) discard; gl_FragColor=vec4(uColor,a); }`;

class Board {
  constructor(canvas) {
    this.canvas = canvas; const r = this.renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true }); r.setClearColor(0, 0); r.setPixelRatio(Math.min(2.5, devicePixelRatio || 1)); this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(); this.items = []; this.chosen = null; this.aged = this.age = 1; this.w = this.h = 0; this.pending = 0;
    this.quad = new T.BufferGeometry(); this.quad.setAttribute("position", new T.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); this.quad.setIndex([0, 1, 2, 0, 2, 3]); this.view = { x: 0, y: 0, k: 1 };
    this.shared = { uStage: { value: new T.Vector2(1, 1) }, uView: { value: new T.Vector3() }, uPhoto: { value: new T.Vector2(1, 1) }, uSkin: { value: null }, uHold: { value: 1 }, uAge: { value: 1 } }; this.maskPic = document.createElement("canvas");
    this.watch = new ResizeObserver(() => this.touch()); this.watch.observe(canvas);
  }
  mesh(fragmentShader, uniforms, o) { const m = new T.Mesh(this.quad, new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms: { ...this.shared, uBox: { value: new T.Vector4() }, ...uniforms }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: T.DoubleSide, ...o })); m.frustumCulled = false; this.scene.add(m); return m; }
  texture(c) { const t = new T.CanvasTexture(c); Object.assign(t, { colorSpace: "", anisotropy: 8, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); return t; }
  photo(c) {
    this.pic = c; this.shared.uPhoto.value.set(c.width, c.height); this.skin = new Skin(c); const map = { value: this.texture(c) };
    this.back = this.mesh("uniform sampler2D map; uniform vec2 uPhoto; varying vec2 vP; void main(){ gl_FragColor=vec4(texture2D(map,vec2(vP.x/uPhoto.x,1.-vP.y/uPhoto.y)).rgb,1.); }", { map }, {}); this.back.renderOrder = 0; this.back.material.uniforms.uBox.value.set(c.width / 2, c.height / 2, c.width, c.height); this.mask(); this.home();
  }
  /** Ink stays on the areas under the designs. */
  mask() { const on = [...new Set(this.items.map((t) => t.area).filter(Boolean))]; const old = this.shared.uSkin.value, t = this.shared.uSkin.value = new T.CanvasTexture(this.skin.paint(on, this.maskPic)); t.colorSpace = ""; if (old) old.dispose(); this.touch(); }
  add(ink, o) {
    const map = this.texture(ink); map.premultiplyAlpha = true; const own = { map: { value: map }, uInk: { value: 1 }, uMm: { value: new T.Vector2() }, uC: { value: new T.Vector2() }, uAxis: { value: new T.Vector2(0, 1) }, uSize: { value: new T.Vector2(1, 1) }, uRot: { value: new T.Vector2(1, 0) }, uMid: { value: 0 }, uR: { value: 1 }, uBend: { value: 0 }, uTilt: { value: 0 }, uFlip: { value: 0 }, uBox: { value: new T.Vector4() } };
    const t = { cm: 10, angle: 0, opacity: .92, flip: false, bend: .9, tilt: 0, black: false, ...o, ink, aspect: ink.width / ink.height, own }; t.mesh = this.mesh(PAINT, own, { blending: T.CustomBlending, blendEquation: 100, blendSrc: 208, blendDst: 200, blendSrcAlpha: 200, blendDstAlpha: 201 }); this.items.push(t); this.order(); return t;      // multiply, keep the alpha of the canvas
  }
  order() { this.items.forEach((t, i) => { t.mesh.renderOrder = 1 + i; }); this.touch(); }
  repaint(t, ink) { t.ink = ink; t.aspect = ink.width / ink.height; t.own.map.value.dispose(); const m = this.texture(ink); m.premultiplyAlpha = true; t.own.map.value = m; this.touch(); }
  remove(t) { if (this.chosen === t) this.choose(null); this.items = this.items.filter((x) => x !== t); this.scene.remove(t.mesh); t.own.map.value.dispose(); t.mesh.material.dispose(); this.order(); }
  choose(t) { if (this.frame) { this.scene.remove(this.frame); this.frame.material.dispose(); this.frame = null; } this.chosen = t || null; if (t) { this.frame = this.mesh(FRAME, { ...t.own, uColor: { value: new T.Vector3(1, .354, .263) } }, {}); this.frame.renderOrder = 50; } this.touch(); }
  /** Width and height of a design in pixels of the photo. */
  size(t) { const l = t.cm * this.ppc; return t.aspect >= 1 ? [l, l / t.aspect] : [l * t.aspect, l]; }
  /** Sideways place of the limb's middle, seen from the design. */
  mid(t) { const f = t.fit, n = [-Math.cos(f.a), -Math.sin(f.a)]; return clamp((f.x - t.x) * n[0] + (f.y - t.y) * n[1], -.96 * f.R, .96 * f.R); }
  sync(t) {
    const o = t.own, [w, h] = this.size(t), f = t.fit, reach = Math.hypot(w, h) * 1.12 / Math.cos(t.tilt) + f.R * Math.abs(Math.sin(t.tilt)); o.uC.value.set(t.x, t.y); o.uAxis.value.set(-Math.sin(f.a), Math.cos(f.a)); o.uSize.value.set(w, h); o.uRot.value.set(Math.cos(t.angle), Math.sin(t.angle)); o.uMid.value = this.mid(t); o.uR.value = f.R; o.uBend.value = t.bend; o.uTilt.value = t.tilt; o.uFlip.value = t.flip ? 1 : 0; o.uInk.value = t.opacity;
    o.uBox.value.set(t.x, t.y, reach, reach); const c = t.cm * 10, a = t.aspect; o.uMm.value.set(1 / (a >= 1 ? c : c * a), 1 / (a >= 1 ? c / a : c));
  }
  /** The point of a design under a point of the photo, 0..1; the same as in the shader. */
  mapped(t, x, y) {
    const f = t.fit, ax = [-Math.sin(f.a), Math.cos(f.a)], n = [-ax[1], ax[0]], dx = x - t.x, dy = y - t.y, mid = this.mid(t), s = dx * n[0] + dy * n[1] - mid, R = f.R, around = (v) => mix(v, R * Math.asin(clamp(v / R, -1, 1)), t.bend), bulge = (v) => Math.sqrt(Math.max(R * R - v * v, 0)); if (t.bend > .02 && Math.abs(s) > R) return null;
    const a = (dx * ax[0] + dy * ax[1] - t.bend * Math.sin(t.tilt) * (bulge(s) - bulge(-mid))) / Math.cos(t.tilt), b = around(s) - around(-mid), qx = b * n[0] + a * ax[0], qy = b * n[1] + a * ax[1], c = Math.cos(t.angle), d = Math.sin(t.angle), [w, h] = this.size(t); let u = (qx * c + qy * d) / w; const v = (qy * c - qx * d) / h; if (t.flip) u = -u; return [u + .5, v + .5];
  }
  hit(x, y) { const slack = 14 / this.view.k; for (let i = this.items.length - 1; i >= 0; i--) { const t = this.items[i], p = this.mapped(t, x, y), [w, h] = this.size(t); if (p && p[0] > -slack / w && p[0] < 1 + slack / w && p[1] > -slack / h && p[1] < 1 + slack / h) return t; } return null; }

  // the camera over the photo
  least() { return Math.min(this.w / this.pic.width, this.h / this.pic.height); }
  home() { this.homed = true; this.touch(); }
  hold() {      // no empty borders where the photo is larger than the stage
    const v = this.view, p = this.pic; v.k = clamp(v.k, this.least(), 8 * this.least()); for (const [c, s, l] of [["x", this.w, p.width], ["y", this.h, p.height]]) { const half = s / 2 / v.k; v[c] = half * 2 >= l ? l / 2 : clamp(v[c], half, l - half); }
  }
  zoom(f, u = .5, v = .5) { const V = this.view, x = V.x + (u - .5) * this.w / V.k, y = V.y + (v - .5) * this.h / V.k; this.homed = false; V.k = clamp(V.k * f, this.least(), 8 * this.least()); V.x = x - (u - .5) * this.w / V.k; V.y = y - (v - .5) * this.h / V.k; this.touch(); }
  pan(dx, dy) { const V = this.view; this.homed = false; V.x -= dx / V.k; V.y -= dy / V.k; this.touch(); }
  at(u, v) { const V = this.view; return [V.x + (u - .5) * this.w / V.k, V.y + (v - .5) * this.h / V.k]; }

  touch() { if (!this.pending && !this.gone) this.pending = requestAnimationFrame(() => { this.pending = 0; this.tick(); }); }
  tick() {
    if (this.gone || !this.pic) return; const r = this.renderer, w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; if (w !== this.w || h !== this.h) { this.w = w; this.h = h; r.setSize(w, h, false); }
    if (this.homed) { const p = this.pic, a = this.least(), b = Math.max(w / p.width, h / p.height); const f = this.focus || [p.width / 2, p.height / 2]; this.view = { x: f[0], y: f[1], k: Math.min(b, a * 1.35) }; } this.hold();
    let more = false; for (const t of this.items) if (t.goal) { const f = t.fit, g = t.goal, da = turnOf(g.a - f.a); if (Math.abs(da) < .004 && Math.hypot(g.x - f.x, g.y - f.y, g.R - f.R) < .4) { this.lean(t, da); t.fit = g; t.goal = null; } else { more = true; const e = .3; this.lean(t, da * e); t.fit = { a: f.a + da * e, x: mix(f.x, g.x, e), y: mix(f.y, g.y, e), R: mix(f.R, g.R, e) }; } }
    if (Math.abs(this.age - this.aged) > .01) { this.aged = mix(this.aged, this.age, .16); more = true; } else this.aged = this.age; this.shared.uAge.value = this.aged;
    this.render(w, h, this.view); if (more) this.touch();
  }
  lean(t, a) { if (t.round > .6) t.angle += a; }      // a design on an arm turns with the arm
  render(w, h, view) { this.shared.uStage.value.set(w, h); this.shared.uView.value.set(view.x, view.y, view.k); for (const t of this.items) this.sync(t); this.renderer.render(this.scene, this.camera); }
  /** A still picture: the whole photo, or the part around a design. */
  shot(w, h, { on = true, around = null } = {}) {
    const r = this.renderer, d = r.getPixelRatio(), p = this.pic, cover = Math.max(w / p.width, h / p.height), c = document.createElement("canvas"); c.width = w; c.height = h; let k = cover, x = p.width / 2, y = p.height / 2;
    if (around) { const l = Math.max(...this.size(around)); k = Math.max(cover, Math.min(h, w * 1.35) / (l * 2.2)); x = clamp(around.x, w / 2 / k, p.width - w / 2 / k); y = clamp(around.y, h / 2 / k, p.height - h / 2 / k); }
    this.items.forEach((t) => { t.mesh.visible = on; }); if (this.frame) this.frame.visible = false; r.setPixelRatio(1); r.setSize(w, h, false); this.render(w, h, { x, y, k }); c.getContext("2d").drawImage(r.domElement, 0, 0);
    this.items.forEach((t) => { t.mesh.visible = true; }); if (this.frame) this.frame.visible = true; r.setPixelRatio(d); this.w = 0; this.tick(); return c;
  }
  dispose() { this.gone = true; this.watch.disconnect(); cancelAnimationFrame(this.pending); for (const t of this.items.slice()) this.remove(t); if (this.back) { this.back.material.uniforms.map.value.dispose(); this.back.material.dispose(); } if (this.shared.uSkin.value) this.shared.uSkin.value.dispose(); this.quad.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); }
}

// ------------------------------------------------------------------ the screen

/** Opens over the avatar. `k` brings what both screens share: controls, designs, the sheet for sharing and booking. Returns {close}. */
export function openPhoto(k) {
  const { el, A, icon, esc, ui, D } = k, own = document.createElement("div"); own.className = "av-own"; own.innerHTML = `<div class="av-stage begun"><canvas tabindex="0" role="img" aria-label="Your photo. Drag a tattoo to move it, pinch to zoom."></canvas><div class="av-ask"></div><div class="topbar slim"><button class="iconbtn" data-act="back" aria-label="Back">${icon("back")}</button><span class="grow"></span>${k.pill("photo")}<button class="iconbtn" data-snap aria-label="Save or share" title="Save or share">${icon("camera")}</button></div><div class="av-times" role="group" aria-label="How the tattoo looks over time" hidden></div><div class="av-side"></div></div><div class="av-panel"><button class="av-grab" aria-label="Show or hide the tools" aria-expanded="true"><i></i></button><div class="av-body"></div></div><input type="file" accept="image/png,image/jpeg,image/webp" hidden data-photo>`;
  el.append(own); const $ = (s) => own.querySelector(s), stage = $(".av-stage"), canvas = $("canvas"), ask = $(".av-ask"), body = $(".av-body"), side = $(".av-side"), times = $(".av-times"), file = $("[data-photo]");
  let board = null, S = { file: null, part: "forearm", hold: true }, past = [], now = "", busy = false, open = true; const inks = new Map(), part = () => PARTS.find((p) => p.id === S.part) || PARTS[0], wide = () => part().wide || k.tape(part().tape) / Math.PI * 1.06;

  // ---------------------------------------------------------------- keeping it on this device
  const pack = () => ({ part: S.part, ppc: +S.ppc.toFixed(3), hold: S.hold, items: board.items.map((t) => ({ source: t.source, name: t.name, black: t.black, x: +t.x.toFixed(1), y: +t.y.toFixed(1), cm: +t.cm.toFixed(2), angle: +t.angle.toFixed(4), opacity: +t.opacity.toFixed(2), flip: t.flip, bend: +t.bend.toFixed(2), tilt: +t.tilt.toFixed(3), round: t.round, fit: Object.fromEntries(Object.entries(t.goal || t.fit).map(([a, b]) => [a, typeof b === "number" ? +b.toFixed(3) : b])) })) });
  function commit() { if (!board) return; const s = JSON.stringify(pack()); if (s === now) return; if (now) { past.push(now); if (past.length > 40) past.shift(); } now = s; save(); buttons(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, file: S.file, ...JSON.parse(now) })); } catch (e) { if (!save.told) { save.told = true; A.toast("The photo can't be saved in this browser", "shield"); } } }
  async function inkFor(t) { const id = JSON.stringify([t.source, !!t.black]); if (!inks.has(id)) { const c = await k.paint(t.source, !!t.black); if (!c) return null; inks.set(id, c); } return inks.get(id); }
  async function apply(s) {
    S.part = s.part; S.ppc = board.ppc = s.ppc; S.hold = s.hold; board.shared.uHold.value = s.hold ? 1 : 0; const made = []; for (const t of s.items) { const ink = await inkFor(t).catch(() => null); if (ink) made.push([ink, t]); } if (!open || !board) return;
    board.choose(null); board.items.slice().forEach((t) => board.remove(t)); const skin = board.skin, home = made.length ? skin.area(...skin.middle()) : null; for (const [ink, t] of made) { const x = board.add(ink, { ...t }); x.area = skin.area(t.x, t.y, true, home); } board.mask();
  }
  async function undo() { if (!past.length || busy) return; busy = true; try { now = past.pop(); await apply(JSON.parse(now)); save(); draw(); } finally { busy = false; } }

  // ---------------------------------------------------------------- the photo
  async function load() { const s = read(), c = s && s.file && await getPicture(s.file); if (!open) return; if (!c) return draw(); S.file = s.file; start(c); await apply(s); if (!open) return; now = JSON.stringify(pack()); draw(); }
  function start(c) { if (board) board.dispose(); const fresh = canvas.cloneNode(); $("canvas").replaceWith(fresh); board = new Board(fresh); listen(fresh); board.photo(c); board.age = board.aged = AGES.findIndex((a) => a.id === k.age()); past = []; stage.classList.add("ready"); window.MFPHOTO = board; }
  async function pick(f) {
    if (busy) return; busy = true; try {
      const c = await readPicture(f, FILE), g = c.getContext("2d"), old = S.file, was = board ? board.items.map((t) => ({ source: t.source, name: t.name, black: t.black, cm: t.cm })) : []; if (!open) return; g.globalCompositeOperation = "destination-over"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); S.file = await putPicture(c, "f", "image/jpeg"); if (!open) return; start(c); if (old) dropPictures([old]); measure(); now = ""; for (const t of was) await put(t); commit(); draw(); busy = false; await wish();
    } catch (e) { A.toast(e.message || "This picture can't be opened.", "x"); } finally { busy = false; }
  }
  /** Centimetres on the photo, from the width of the limb: the avatar knows how wide the person's arm is. */
  function measure() { const s = board.skin, [x, y] = board.items.length ? [board.items[0].x, board.items[0].y] : s.middle(), f = s.limb(x, y, s.area(x, y), part().round <= .6), W = f ? Math.min(2 * f.R, board.pic.width) : board.pic.width * .4; if (f) board.focus = [f.x, f.y]; S.ppc = board.ppc = clamp(W / wide(), board.pic.width / 120, board.pic.width / 4); }
  function forget() { const f = S.file; if (board) { board.dispose(); board = null; } S.file = null; now = ""; past = []; stage.classList.remove("ready"); try { localStorage.removeItem(KEY); } catch (e) { /* private mode */ } if (f) dropPictures([f]); draw(); A.toast("The photo is deleted from this phone", "check"); }

  // ---------------------------------------------------------------- designs on it
  function fitTo(t, now, grow) {
    const s = board.skin, a = s.area(t.x, t.y, grow, t.area); if (a && a !== t.area) { t.area = a; board.mask(); } const f = a && s.limb(t.x, t.y, a, t.round <= .6); if (!f) { if (!t.fit) t.fit = { a: 0, x: t.x, y: t.y, R: board.pic.width * .3 }; return; }
    const g = { a: f.a, x: f.x, y: f.y, R: f.R * 1.04 }; if (now) { t.fit = g; t.goal = null; } else t.goal = g; board.touch();
  }
  async function put(o) {
    const ink = await inkFor(o); if (!ink || !open) { if (!ink) A.toast("This picture looks empty. Try another one.", "x"); return null; } const s = board.skin; let [x, y] = s.middle(); const f0 = s.limb(x, y, s.area(x, y)); if (f0) { x = clamp(f0.x, 0, board.pic.width); y = clamp(f0.y, 0, board.pic.height); }
    const most = .8 * Math.min(board.pic.width, board.pic.height) / board.ppc, t = board.add(ink, { source: o.source, name: o.name, black: !!o.black, cm: clamp(Math.min(o.cm, most), ...CM), x, y, bend: part().round, round: part().round });
    if (f0 && board.items.length > 1) {      // the next free spot along the arm, or the emptiest one
      const l = t.cm * board.ppc, home = s.area(x, y); let most = -1; for (const step of [0, 1.05, -1.05, 2.1, -2.1, .5, -.5, 1.6, -1.6]) { const X = x - Math.sin(f0.a) * step * l, Y = y + Math.cos(f0.a) * step * l; if (X < 0 || Y < 0 || X > board.pic.width || Y > board.pic.height || s.area(X, Y, false) !== home) continue; const room = Math.min(1, ...board.items.filter((q) => q !== t).map((q) => Math.hypot(q.x - X, q.y - Y) / ((q.cm + t.cm) * board.ppc * .45))); if (room > most + .01) { most = room; t.x = X; t.y = Y; } if (room === 1) break; }
    }
    fitTo(t, true, true); if (t.round > .6) t.angle = turnOf(t.fit.a); return t;
  }
  async function add(source, name, cm) { if (busy || !board) return; if (board.items.length >= MAX) return A.toast("That's " + MAX + " tattoos. Remove one to add another.", "x"); busy = true; try { const t = await put({ source, name, cm }); if (t) { choose(t); commit(); } } finally { busy = false; } }
  const addDesign = (d) => add(d.flash ? { flash: d.flash, design: d.id } : { file: d.file, cut: d.cut, design: d.id }, d.name, d.cm);
  async function wish() { const d = k.wish && D.get(k.wish); if (!d || !board) return; k.wish = null; await addDesign(d); }
  async function upload(f) { try { const c = await readPicture(f); await add({ file: await putPicture(c), cut: !!paperOf(c) }, "Your design", 12); } catch (e) { A.toast(e.message || "This picture can't be opened.", "x"); } }
  function choose(t) { board.choose(t); draw(); }

  // ---------------------------------------------------------------- the panel
  const cm = (t) => Math.max(1, Math.round(t.cm)) + " cm", deg = (t) => { let d = Math.round(t.angle * 180 / Math.PI) % 360; return d > 180 ? d - 360 : d < -180 ? d + 360 : d; }, pct = (x) => Math.round(x * 100) + "%";
  function draw() {
    if (!open) return; const t = board && board.chosen, page = !board ? "none" : t ? "tool" : "list", keep = body.scrollTop, strips = [...body.querySelectorAll(".hscroll")].map((s) => s.scrollLeft), same = body.dataset.page === page; body.dataset.page = page; ask.hidden = !!board; stage.classList.toggle("empty", !board);
    if (!board) { ask.innerHTML = `<button data-do="photo"><span>${icon("camera")}</span><b>Take or choose a photo</b></button>`; body.innerHTML = `<div class="av-start"><h2>See it on your own skin</h2><p>Photograph your arm, leg or back in even light, on a plain background. The photo stays on this phone.</p></div><button class="btn" data-do="photo">Take or choose a photo</button>`; return buttons(); }
    body.innerHTML = t ? `<div class="av-tools"><b class="grow">${esc(t.name)}${k.design(t) ? `<small>${esc(k.artist(t))}</small>` : ""}</b><button data-do="flip" aria-label="Mirror" title="Mirror">${ui.FLIP}</button><button data-do="remove" aria-label="Remove" title="Remove">${icon("x")}</button><button class="ok" data-do="done" aria-label="Done" title="Done">${icon("check")}</button></div>` + ui.slider("cm", "Size", t.cm, CM[0], CM[1], "", "", cm(t)) + ui.slider("angle", "Turn", deg(t), -180, 180, "", "", deg(t) + "°") + ui.slider("bend", "Wrap around", t.bend * 100, 0, 100, "", "", pct(t.bend)) + ui.slider("tilt", "Tilt", t.tilt * 180 / Math.PI, -50, 50, "", "", Math.round(t.tilt * 180 / Math.PI) + "°") + ui.slider("opacity", "Ink", t.opacity * 100, 20, 100, "", "", pct(t.opacity)) + ui.flag("hold", "Keep it on the skin", "Switch off if parts of the tattoo are missing") + ui.flag("black", "Black ink only") + (t.source.file ? ui.flag("cut", "Remove paper", "For a sketch on a white sheet") : "") + '<p class="av-hint">Drag it to move it. Two fingers change size and angle.</p>'
      : `<div class="av-chips hscroll" role="group" aria-label="What is on the photo">${PARTS.map((p) => `<button class="chip sm${p.id === S.part ? " on" : ""}" data-part="${p.id}" aria-pressed="${p.id === S.part}">${p.name}</button>`).join("")}</div><div class="av-flash hscroll"><label class="add">${icon("image")}<small>Upload</small><input type="file" accept="image/png,image/jpeg,image/webp" hidden data-sketch></label>${k.designs().map((f) => `<button data-design="${f.id}" aria-label="${esc(f.name)}"><canvas data-dz="${f.id}" width="144" height="144" aria-hidden="true"></canvas><small>${esc(k.by(f))}</small></button>`).join("")}</div>` + (board.items.length ? `<button class="btn av-book" data-do="book">${k.offer(board.items)}</button>` : '<p class="av-hint">Say what is on the photo, then tap a design. The size comes from your avatar’s measurements.</p>') + `<div class="av-links"><button class="link" data-do="photo">Another photo</button><button class="link" data-do="forget">Delete this photo</button></div>`;
    if (same) { body.scrollTop = keep; body.querySelectorAll(".hscroll").forEach((s, i) => { s.scrollLeft = strips[i] || 0; }); } else body.scrollTop = 0; D.fill(body); marks(); buttons();
  }
  function marks() { const t = board && board.chosen; if (t) body.querySelectorAll("[data-flag]").forEach((b) => { const f = b.dataset.flag, on = f === "hold" ? S.hold : f === "black" ? t.black : t.source.cut; b.querySelector(".tg").classList.toggle("on", !!on); b.setAttribute("aria-checked", !!on); }); }
  function buttons() { const n = board ? board.items.length : 0; times.hidden = !n; times.innerHTML = AGES.map((a) => `<button data-age="${a.id}" aria-pressed="${a.id === k.age()}" class="${a.id === k.age() ? "on" : ""}">${a.name}</button>`).join(""); side.innerHTML = board ? `<button class="iconbtn" data-do="undo" aria-label="Undo" title="Undo"${past.length ? "" : " disabled"}>${ui.UNDO}</button>` : ""; $("[data-snap]").style.visibility = board ? "" : "hidden"; }
  function share() {
    const p = board.pic, s = Math.min(1, 1200 / Math.max(p.width, p.height)), whole = () => board.shot(Math.round(p.width * s), Math.round(p.height * s)), url = (c) => c.toDataURL("image/jpeg", .9), chosen = board.chosen; if (chosen) choose(null); const all = board.items, main = all[all.length - 1];
    k.share({ all, src: url(whole()), cm, where: () => part().name.toLowerCase(), pictureOf: () => url(whole()), both: all.length ? (style, title) => url(beforeAfter((w, h, on) => board.shot(w, h, { on, around: main }), style, title)) : null, word: "Tried on a photo of me", heading: "Your photo", text: "The photo stays on this phone. The artist gets this picture only with your booking." });
  }

  // ---------------------------------------------------------------- events
  async function act(what) {
    if (what === "photo") return file.click(); if (!board) return; const t = board.chosen; if (what === "undo") return undo(); if (what === "book") return share(); if (what === "forget") return forget(); if (!t) return;
    if (what === "done") { choose(null); commit(); } else if (what === "flip") { t.flip = !t.flip; board.touch(); commit(); } else if (what === "remove") { board.remove(t); board.mask(); draw(); commit(); }
  }
  own.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset; if (d.do) return act(d.do); if ("snap" in d) return share(); if (d.design) return addDesign(D.get(d.design));
    if (d.age) { k.setAge(d.age); board.age = AGES.findIndex((a) => a.id === d.age); board.touch(); return buttons(); } if (b.classList.contains("av-grab")) { const m = $(".av-panel").classList.toggle("min"); return b.setAttribute("aria-expanded", !m); }
    if (d.part) { if (d.part === S.part) return; const was = part().round; S.part = d.part; measure(); board.items.forEach((t) => { if (Math.abs(t.bend - was) < .01) t.bend = part().round; t.round = part().round; }); board.touch(); draw(); return commit(); }
    if (d.flag) { const t = board.chosen; if (d.flag === "hold") { S.hold = !S.hold; board.shared.uHold.value = S.hold ? 1 : 0; board.touch(); } else { const next = { source: t.source, black: t.black }; if (d.flag === "black") next.black = !t.black; else next.source = { ...t.source, cut: !t.source.cut }; const ink = await inkFor(next); if (!ink || !board || !board.items.includes(t)) return; Object.assign(t, next); board.repaint(t, ink); } marks(); commit(); }
  });
  own.addEventListener("input", (e) => { const i = e.target, f = i.dataset.range, t = board && board.chosen; if (!f || !t) return; const v = +i.value, out = i.parentElement.querySelector("output"); i.style.cssText = ui.fill(v, +i.min, +i.max); if (f === "cm") t.cm = v; else if (f === "angle") t.angle = v * Math.PI / 180; else if (f === "tilt") t.tilt = v * Math.PI / 180; else t[f] = v / 100; out.textContent = f === "cm" ? cm(t) : f === "angle" || f === "tilt" ? v + "°" : v + "%"; board.touch(); });
  own.addEventListener("change", (e) => { const i = e.target; if (i.type === "file") { const f = i.files[0]; i.value = ""; if (f) ("photo" in i.dataset ? pick : upload)(f); } else if (i.dataset.range) commit(); });
  function listen(c) {
    const pts = new Map(); let g = null; const uv = (x, y) => { const r = c.getBoundingClientRect(); return [(x - r.left) / r.width, (y - r.top) / r.height]; }, scale = () => c.clientWidth / (c.getBoundingClientRect().width || 1);
    const begin = () => { const [a, b] = [...pts.values()]; if (!b) { const p = board.at(...uv(a.x, a.y)), t = board.hit(...p); g = { one: true, t, moved: 0, at: performance.now(), off: t && [t.x - p[0], t.y - p[1]] }; return; } const t = g && g.t || board.chosen; g = { t, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, a: Math.atan2(b.y - a.y, b.x - a.x), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, cm: t && t.cm, angle: t && t.angle, moved: 99 }; };
    c.addEventListener("pointerdown", (e) => { if (e.button > 0) return; c.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size < 3) begin(); });
    c.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId); if (!p || !g) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (g.one) { g.moved += Math.hypot(dx, dy); if (g.moved <= 4) return; if (!g.t) return board.pan(dx * scale(), dy * scale()); if (board.chosen !== g.t) choose(g.t); g.to = [p.x, p.y]; if (!g.raf) { const G = g; G.raf = requestAnimationFrame(() => { G.raf = 0; if (!open || !board || !board.items.includes(G.t)) return; const q = board.at(...uv(...G.to)); G.t.x = clamp(q[0] + G.off[0], 0, board.pic.width); G.t.y = clamp(q[1] + G.off[1], 0, board.pic.height); fitTo(G.t, false, false); board.touch(); }); } return; }
      const [a, b] = [...pts.values()]; if (!b) return; const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, an = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (g.t) { g.t.cm = clamp(g.cm * d / g.d, ...CM); g.t.angle = g.angle + an - g.a; board.touch(); } else { board.zoom(d / g.d, ...uv(mx, my)); g.d = d; board.pan((mx - g.mx) * scale(), (my - g.my) * scale()); g.mx = mx; g.my = my; }
    });
    const finish = (e) => {
      if (!pts.delete(e.pointerId)) return; const was = g; g = null; if (pts.size) { if (pts.size === 1) g = { one: true, t: null, moved: 99 }; if (was && was.t) { draw(); commit(); } return; } if (!was || !board) return;
      const tap = was.one && was.moved <= 6 && performance.now() - was.at < 400; if (tap && e.type === "pointerup") { if (was.t) choose(was.t); else if (board.chosen) choose(null); } else if (was.t && board.items.includes(was.t)) { if (was.one) fitTo(was.t, false, true); if (board.chosen !== was.t) choose(was.t); else draw(); commit(); }
    };
    c.addEventListener("pointerup", finish); c.addEventListener("pointercancel", finish); c.addEventListener("wheel", (e) => { e.preventDefault(); board.zoom(Math.exp(-clamp(e.deltaY, -60, 60) * .0025), ...uv(e.clientX, e.clientY)); }, { passive: false }); c.addEventListener("dblclick", () => board.home());
    c.addEventListener("keydown", (e) => { const t = board.chosen, s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (s) { e.preventDefault(); if (t) { t.x = clamp(t.x + s[0] * 6 / board.view.k, 0, board.pic.width); t.y = clamp(t.y + s[1] * 6 / board.view.k, 0, board.pic.height); fitTo(t, false, true); board.touch(); clearTimeout(listen.later); listen.later = setTimeout(commit, 400); } else board.pan(-s[0] * 24, -s[1] * 24); } else if (e.key === "+" || e.key === "=") board.zoom(1.14); else if (e.key === "-") board.zoom(.88); else if ((e.key === "Delete" || e.key === "Backspace") && t) act("remove"); else if (e.key === "Escape" && t) act("done"); else if (e.key === "z" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); undo(); } });
    c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (open && board && board.canvas === c && !board.gone) setTimeout(() => { if (open && c.isConnected) load(); }, 300); });
  }
  draw(); const ready = load().then(wish);
  return { ready, share, get board() { return board; }, close() { if (!open) return; open = false; if (board) board.dispose(); board = null; own.remove(); } };
}
