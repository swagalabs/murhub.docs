/* Turns the lock paths of avatar/hair/<style>.bin into geometry, and builds lashes and nails. */
import * as T from "../vendor/three.min.js";
import { fetchPack } from "./model.js";

const COLS = 5;
const packs = {};
export function loadHair(base, name) { return packs[name] || (packs[name] = fetchPack("hair/" + name, base).catch((e) => { delete packs[name]; throw e; })); }

/** One hairstyle as {geometry, bindId, bindWeight}; every lock is a slightly domed ribbon. */
export function hairGeometry({ info: s, arrays }) {
  const K = s.points, A = (k) => arrays[k], n = s.locks, V = n * K * COLS;
  const P = new Float32Array(3 * V), N = new Float32Array(3 * V), S = new Float32Array(4 * V), F = new Float32Array(3 * V), id = new Uint32Array(3 * V), iw = new Float32Array(3 * V), bi = new Uint8Array(4 * V), bw = new Uint8Array(4 * V);
  const path = A("path"), nor = A("nor"), width = A("width"), tone = A("tone"), occ = A("occ"), thick = A("thick"), ids = A("ids"), w = A("w"), bone = A("bone"), bwt = A("bw"), I = new Uint32Array(n * (K - 1) * (COLS - 1) * 6);
  const pt = (o, c) => s.lo[c] + path[3 * o + c] / 65535 * (s.hi[c] - s.lo[c]); let q = 0;
  const al = new Float32Array(K);
  for (let l = 0; l < n; l++) { const dome = Math.min(1, thick[l] / 255 / .45); for (let k = 1; k < K; k++) { const a = l * K + k - 1, b = a + 1; al[k] = al[k - 1] + Math.hypot(pt(b, 0) - pt(a, 0), pt(b, 1) - pt(a, 1), pt(b, 2) - pt(a, 2)); } for (let k = 0; k < K; k++) {
    const o = l * K + k, a = l * K + Math.max(0, k - 1), b = l * K + Math.min(K - 1, k + 1);
    let tx = pt(b, 0) - pt(a, 0), ty = pt(b, 1) - pt(a, 1), tz = pt(b, 2) - pt(a, 2), m = Math.hypot(tx, ty, tz) || 1; tx /= m; ty /= m; tz /= m;
    let nx = nor[3 * o] / 127, ny = nor[3 * o + 1] / 127, nz = nor[3 * o + 2] / 127, d = nx * tx + ny * ty + nz * tz; nx -= tx * d; ny -= ty * d; nz -= tz * d; m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m;
    const sx = ty * nz - tz * ny, sy = tz * nx - tx * nz, sz = tx * ny - ty * nx, W = width[o] / 255 * .04 * .5, H = W * thick[l] / 255 * 1.6;
    for (let c = 0; c < COLS; c++) {
      const v = o * COLS + c, u = 2 * c / (COLS - 1) - 1, h = H * (1 - 1.7 * u * u), sl = u * .95 * dome;
      P[3 * v] = pt(o, 0) + sx * u * W + nx * h; P[3 * v + 1] = pt(o, 1) + sy * u * W + ny * h; P[3 * v + 2] = pt(o, 2) + sz * u * W + nz * h;
      const f = Math.hypot(1, sl); N[3 * v] = (nx + sx * sl) / f; N[3 * v + 1] = (ny + sy * sl) / f; N[3 * v + 2] = (nz + sz * sl) / f;
      F[3 * v] = tx; F[3 * v + 1] = ty; F[3 * v + 2] = tz; S[4 * v] = al[k] / al[K - 1]; S[4 * v + 1] = c / (COLS - 1); S[4 * v + 2] = tone[l] / 255; S[4 * v + 3] = occ[o] / 255 * (1 - .22 * u * u);
      for (let j = 0; j < 3; j++) { id[3 * v + j] = ids[3 * o + j]; iw[3 * v + j] = w[3 * o + j] / 255; } for (let j = 0; j < 4; j++) { bi[4 * v + j] = bone[4 * o + j]; bw[4 * v + j] = bwt[4 * o + j]; }
      if (k < K - 1 && c < COLS - 1) { I[q++] = v; I[q++] = v + 1; I[q++] = v + COLS + 1; I[q++] = v; I[q++] = v + COLS + 1; I[q++] = v + COLS; }
    }
  } }
  const g = new T.BufferGeometry(), set = (k, a, c, z) => g.setAttribute(k, new T.BufferAttribute(a, c, z)); set("position", P, 3); set("normal", N, 3); set("strand", S, 4); set("flow", F, 3); set("skinIndex", bi, 4); set("skinWeight", bw, 4, true); g.setIndex(new T.BufferAttribute(I, 1));
  return { geometry: g, bindId: id, bindWeight: iw };
}

/** Upper and lower lashes along the lid edges (same curves as lids() in character.py). */
export function lashGeometry(info, { length = 1, count = 1, lower = true }) {
  const [ex, ey, ez] = info.eye.centre, K = info.eye.k, R = info.eye.r / K + .0012, hw = .0181, P = [], N = [], I = [], add = (x, y, z) => { P.push(x, y, z); N.push(0, .3, 1); return P.length / 3 - 1; };
  const lid = (x, up) => { const t = Math.max(-1, Math.min(1, x / hw)), a = 1 - t * t, tilt = .0021 * t; return up ? .0079 * Math.pow(a, .62) * (1 + .1 * t) + tilt : -.0055 * Math.pow(a, .75) * (1 + .16 * t) + tilt; };
  for (const side of [1, -1]) for (const up of lower ? [1, 0] : [1]) {
    const n = Math.round((up ? 34 : 20) * count);
    for (let i = 0; i < n; i++) {
      const f = (i + .5) / n, x = hw * (up ? -.80 + 1.78 * f : -.55 + 1.45 * f), y = lid(x, up), z = Math.sqrt(Math.max(1e-6, R * R - x * x - y * y)), rnd = Math.sin(i * 91.7 + side * 3 + up) * .5 + .5;
      const L = (up ? .0040 + .0052 * Math.pow(f, 1.2) * (f > .93 ? .75 : 1) : .0022 + .0010 * f) * length * (.82 + .3 * rnd), fan = (f - .42) * (up ? 1.25 : .9) + (rnd - .5) * .22, w = (up ? .00034 : .00020) * (.8 + .4 * rnd);
      let last = null; for (let k = 0; k <= 4; k++) { const t = k / 4, a = up ? -.15 + 1.35 * t : -.35 - .5 * t, r = L * t; const px = x + Math.sin(fan) * r, py = y + (up ? -.0002 : .0001) + (up ? L * (.62 * t * t + .10 * t) : -L * .7 * t), pz = z + L * (up ? .82 * t - .22 * t * t : .55 * t) * Math.cos(fan), ww = w * (1 - t * .92);
        const A = add(side * (ex + (px - ww) * K), ey + py * K, ez + pz * K), B = add(side * (ex + (px + ww) * K), ey + py * K, ez + pz * K); if (last !== null) I.push(last, last + 1, B, last, B, A); last = A; }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

/** Ten curved nail plates. `nail` holds across (-1..1), cuticle to tip (0..1) and the finger number. */
export function nailGeometry(info, male, shape, length) {
  const P = [], N = [], U = [], I = [], X = 6, Y = 10, V = (a) => new T.Vector3(...a);
  const half = (e, free) => { if (!free) return 1; const r = (f) => e < f ? 1 : Math.sqrt(Math.max(0, 1 - ((e - f) / (1 - f)) ** 2)); return shape === "square" ? 1 - .04 * e : shape === "round" ? r(.15) : shape === "almond" ? (1 - .55 * e) * r(.55) : shape === "coffin" ? 1 - .42 * e : shape === "stiletto" ? 1 - .97 * e : 1 - .5 * Math.max(0, (e - .6) / .4) ** 2; };
  for (const side of [1, -1]) info.nails[0].forEach((a, fi) => {
    const b = info.nails[1][fi], mix = (k) => V(a[k]).lerp(V(b[k]), male), tip = mix("tip"), ax = mix("axis").normalize(), up = mix("up"); up.addScaledVector(ax, -up.dot(ax)).normalize(); const r = a.r + (b.r - a.r) * male, s = new T.Vector3().crossVectors(ax, up);
    const w = r * (fi === 4 ? .98 : .90), bed = r * 1.75, free = .0010 + length * .0165, c = tip.clone().addScaledVector(ax, r * .72 - bed), first = P.length / 3;
    for (let i = 0; i <= Y; i++) { const d = (bed + free) * i / Y, e = Math.max(0, (d - bed) / free), k = Math.min(1, d / (bed * .28)), h = w * Math.sqrt(Math.max(.12, 1 - (1 - k) ** 2)) * half(e, d > bed + 1e-6);
      for (let j = 0; j <= X; j++) { const u = 2 * j / X - 1, x = u * h, lift = Math.sqrt(Math.max(0, r * r - x * x * .92)) + .00050 - .10 * r * Math.max(0, .25 - d / bed) - e * free * .10 - .16 * r * Math.max(0, d / bed - .55) * (d <= bed ? 1 : 0) - (d > bed ? .16 * r * .45 : 0);
        const p = c.clone().addScaledVector(ax, d).addScaledVector(s, x).addScaledVector(up, lift), n = up.clone().multiplyScalar(lift).addScaledVector(s, x).normalize(); P.push(p.x * side, p.y, p.z); N.push(n.x * side, n.y, n.z); U.push(u, i / Y, fi + (side > 0 ? 0 : 5)); } }
    for (let i = 0; i < Y; i++) for (let j = 0; j < X; j++) { const q = first + i * (X + 1) + j, t = q + X + 1; I.push(...(side > 0 ? [q, q + 1, t + 1, q, t + 1, t] : [q, t + 1, q + 1, q, t, t + 1])); }
  });
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("nail", new T.Float32BufferAttribute(U, 3)); g.setIndex(I); return g;
}
