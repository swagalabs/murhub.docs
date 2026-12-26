/* The avatar body: loads avatar.bin, applies the shape sliders and carries everything worn on it. */
import * as T from "../vendor/three.min.js";

const TYPES = { float32: Float32Array, int16: Int16Array, uint16: Uint16Array, uint32: Uint32Array, int8: Int8Array, uint8: Uint8Array };

async function fetchPack(name, base) {
  const [info, bin] = await Promise.all([
    fetch(base + name + ".json").then(ok).then((r) => r.json()),
    fetch(base + name + ".bin").then(ok).then((r) => r.arrayBuffer())
  ]);
  const arrays = {};
  for (const [k, a] of Object.entries(info.arrays)) arrays[k] = new TYPES[a.type](bin, a.offset, a.count);
  return { info, arrays };
}
function ok(r) { if (!r.ok) throw new Error(r.url + " " + r.status); return r; }

const PARENT = { root: null, spine: "root", chest: "spine", neck: "chest", head: "neck", armL: "chest", foreL: "armL", handL: "foreL", armR: "chest", foreR: "armR", handR: "foreR", legL: "root", legR: "root" };
/** Add `k` of one stored change to the positions and normals. */
function push(m, k, p, n) {
  const I = m.i, A = m.p, B = m.n, s = m.scale * k, t = k / 63;
  for (let j = 0, q = 0, l = I.length; j < l; j++, q += 3) { const o = 3 * I[j]; p[o] += A[q] * s; p[o + 1] += A[q + 1] * s; p[o + 2] += A[q + 2] * s; n[o] += B[q] * t; n[o + 1] += B[q + 1] * t; n[o + 2] += B[q + 2] * t; }
}

export class Body {
  static async load(base) { return new Body(await fetchPack("avatar", base)); }

  constructor({ info, arrays }) {
    this.info = info; this.count = info.vertices;
    this.base = arrays.position;
    this.baseNormal = Float32Array.from(arrays.normal, (v) => v / 127);
    this.index = arrays.index;
    this.morphs = {};
    for (const m of info.morphs) (this.morphs[m.name] = this.morphs[m.name] || []).push({ at: m.at, scale: m.scale, joints: Object.fromEntries(Object.entries(m.joints || {}).flatMap(([k, d]) => [[k, d], [k.replace(/L$/, "R"), [-d[0], d[1], d[2]]]])), i: arrays[m.key + ":i"], p: Int16Array.from(arrays[m.key + ":p"]), n: arrays[m.key + ":n"] });
    this.morphs.smile = [this.smile()];
    this.position = Float32Array.from(this.base); this.normal = Float32Array.from(this.baseNormal);

    const g = this.geometry = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(this.position, 3));
    g.setAttribute("normal", new T.BufferAttribute(this.normal, 3));
    g.setAttribute("rest", new T.BufferAttribute(this.base, 3));
    g.setAttribute("ao", new T.BufferAttribute(arrays.ao, 1, true));
    g.setAttribute("skinIndex", new T.BufferAttribute(arrays.bone, 4));
    g.setAttribute("skinWeight", new T.BufferAttribute(arrays.weight, 4, true));
    g.setIndex(new T.BufferAttribute(this.index, 1));
    g.boundingSphere = null;

    this.bones = {}; const J = info.joints, up = PARENT; this.lift = 0; this.tall = this.base.reduce((m, v, i) => i % 3 === 1 && v > m ? v : m, 0);
    const list = info.bones.map((name) => { const b = new T.Bone(); b.name = name; this.bones[name] = b; return b; });
    info.bones.forEach((name) => {
      const p = up[name], a = J[name], o = p ? J[p] : [0, 0, 0], b = this.bones[name];
      b.position.set(a[0] - o[0], a[1] - o[1], a[2] - o[2]); if (p) this.bones[p].add(b);
    });
    this.root = this.bones.root; this.root.updateMatrixWorld(true);
    this.skeleton = new T.Skeleton(list);
    this.worn = [];
  }

  /** One more face shape, made here: the corners of the mouth go up and out, the cheeks fill a little. */
  smile() {
    const B = this.base, I = this.index, i = [], p = [], to = new Int32Array(this.count).fill(-1), y0 = this.info.mouth.y, x0 = this.info.mouth.hw;
    for (let v = 0; v < this.count; v++) {
      const s = B[3 * v] < 0 ? -1 : 1, x = B[3 * v] * s, y = B[3 * v + 1], z = B[3 * v + 2]; if (z < .02 || y < y0 - .03 || y > y0 + .07 || x > .08) continue;
      const a = Math.exp(-(((x - x0) / .0105) ** 2) - ((y - y0 - .001) / .0115) ** 2), c = Math.exp(-(((x - .040) / .015) ** 2) - ((y - y0 - .036) / .013) ** 2); if (a + c < .01) continue;
      to[v] = i.length; i.push(v); p.push(s * (.0034 * a + .0006 * c), .0050 * a + .0020 * c, -.0014 * a + .0026 * c);
    }
    const n = new Float32Array(p.length), sum = (moved) => {
      const o = new Float32Array(p.length), at = (v, k) => B[3 * v + k] + (moved && to[v] >= 0 ? p[3 * to[v] + k] : 0);
      for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]]; if (to[a] < 0 && to[b] < 0 && to[c] < 0) continue;
        const e = [0, 1, 2].map((k) => at(b, k) - at(a, k)), f = [0, 1, 2].map((k) => at(c, k) - at(a, k)), m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const v of [a, b, c]) if (to[v] >= 0) for (let k = 0; k < 3; k++) o[3 * to[v] + k] += m[k]; }
      for (let q = 0; q < o.length; q += 3) { const l = Math.hypot(o[q], o[q + 1], o[q + 2]) || 1; o[q] /= l; o[q + 1] /= l; o[q + 2] /= l; } return o; };
    const a = sum(false), b = sum(true); for (let q = 0; q < n.length; q++) n[q] = (b[q] - a[q]) * 63;
    return { at: 1, scale: 1, joints: {}, i: Uint32Array.from(i), p: Float32Array.from(p), n };
  }

  mesh(geometry, material) {
    const m = new T.SkinnedMesh(geometry, material); m.bind(this.skeleton, new T.Matrix4()); m.frustumCulled = false; return m;
  }

  /** Which stored shapes a set of sliders needs, and how much of each. Sliders bend at every stored value; `male*weight` corrects `weight` on a man. */
  mix(values) {
    const out = [], add = (name, v, w) => {
      const list = this.morphs[name]; if (!v || !w || !list) return; const side = list.filter((m) => m.at * v > 0).sort((a, b) => Math.abs(a.at) - Math.abs(b.at)); if (!side.length) return;
      const x = Math.abs(v), k = side.findIndex((m) => x <= Math.abs(m.at));
      if (k < 1) { const m = k < 0 && side.length > 1 ? null : side[0]; if (m) return out.push([m, x / Math.abs(m.at) * w]); }
      const j = k < 0 ? side.length - 1 : k, lo = side[j - 1], hi = side[j], t = (x - Math.abs(lo.at)) / (Math.abs(hi.at) - Math.abs(lo.at)); out.push([lo, (1 - t) * w], [hi, t * w]);
    };
    for (const [name, v] of Object.entries(values)) { add(name, v, 1); if (name !== "male") add("male*" + name, v, values.male || 0); } return out;
  }
  /** Shape sliders: {name: value}, each -1..1 (0..1, or -1..3 for weight). `legLength` stretches the figure below the hips. */
  shape(values) {
    const P = this.position, N = this.normal, J = this.joint = {}, want = new Map(); for (const k of this.info.bones) J[k] = [...this.info.joints[k]];
    for (const [m, k] of this.mix(values)) want.set(m, (want.get(m) || 0) + k);
    // only what changed since the last time is added; now and then everything is summed up again, so rounding never builds up
    if (!this.raw || ++this.raw.steps > 400) this.raw = { p: Float32Array.from(this.base), n: Float32Array.from(this.baseNormal), held: new Map(), steps: 0 };
    const { p, n, held } = this.raw; for (const m of held.keys()) if (!want.has(m)) want.set(m, 0);
    for (const [m, k] of want) { const d = k - (held.get(m) || 0); if (d) push(m, d, p, n); if (k) held.set(m, k); else held.delete(m); for (const b in m.joints) for (let c = 0; c < 3; c++) J[b][c] += m.joints[b][c] * k; }
    P.set(p); N.set(n);
    const e = this.legs = .065 * (values.legLength || 0), up = (y) => this.stretch(y);
    if (e) { for (let i = 1; i < P.length; i += 3) { const y = P[i]; P[i] = y + up(y); if (y < .92) N[i] /= 1 + e * Math.min(1, (.92 - y) / .20); } for (const k in J) J[k][1] += up(J[k][1]); }
    this.lift = up(9);
    for (let i = 0; i < N.length; i += 3) { const l = Math.sqrt(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
    this.info.bones.forEach((k, i) => { const p = PARENT[k], o = p ? J[p] : [0, 0, 0]; this.bones[k].position.set(J[k][0] - o[0], J[k][1] - o[1], J[k][2] - o[2]); this.skeleton.boneInverses[i].makeTranslation(-J[k][0], -J[k][1], -J[k][2]); });
    const g = this.geometry; g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    for (const w of this.worn) this.follow(w);
  }

  /** A spot on each side of a man's chest: how far every skin point is from it, the same on both sides, so it moves with the muscle. */
  chest(x, y) {
    this.shape({ male: 1 }); const n = this.count, P = this.position, N = this.normal, out = new Float32Array(3 * n); let c = 0, best = 1;
    for (let v = 0; v < n; v++) { const d = Math.hypot(P[3 * v] - x, P[3 * v + 1] - y); if (P[3 * v + 2] > 0 && N[3 * v + 2] > .3 && d < best) { best = d; c = 3 * v; } }
    const z = P[c + 2] - ((x - P[c]) * N[c] + (y - P[c + 1]) * N[c + 1]) / N[c + 2]; for (let v = 0; v < 3 * n; v += 3) { out[v] = Math.abs(P[v]) - x; out[v + 1] = P[v + 1] - y; out[v + 2] = P[v + 2] - z; }
    this.shape({}); return out;
  }

  /** How much longer legs move a point at height y; it fades out over the hips. */
  stretch(y) { const t = Math.max(0, Math.min(1, (y - .72) / .20)); return (this.legs || 0) * (y < .72 ? y : y > .92 ? .82 : .72 + .20 * (t - t * t / 2)); }

  /** The upper lids: every vertex that takes part and where it goes when the eye is shut. */
  lids(eyes) {
    const B = this.base, P = this.position, E = this.info.eye, K = E.k, hw = .0181, L = this.lid = { i: [], open: [], move: [] };
    for (let v = 0; v < this.count; v++) {
      const s = B[3 * v] < 0 ? -1 : 1, x = (B[3 * v] * s - E.centre[0]) / K, y = (B[3 * v + 1] - E.centre[1]) / K, z = (B[3 * v + 2] - E.centre[2]) / K; if (z < 0 || Math.abs(x) > hw * 1.12 || Math.abs(y) > .02 || Math.hypot(x, y, z) > E.r / K + .0075) continue;
      const q = Math.max(-1, Math.min(1, x / hw)), a = 1 - q * q, tilt = .0021 * q, up = .0079 * Math.pow(a, .62) * (1 + .1 * q) + tilt, lo = -.0055 * Math.pow(a, .75) * (1 + .16 * q) + tilt; if (y < (up + lo) / 2) continue;
      const t = Math.max(0, (y - up) / .0066); if (t >= 1) continue; const w = 1 - t * t * (3 - 2 * t), turn = (Math.asin(Math.max(-.95, (lo * 1.10 - .0003) * K / E.r)) - Math.asin(Math.min(.95, up * K / E.r))) * w, c = eyes[s > 0 ? 0 : 1], dy = P[3 * v + 1] - c.y, dz = P[3 * v + 2] - c.z, C = Math.cos(turn), S = Math.sin(turn);
      L.i.push(v); L.open.push(P[3 * v + 1], P[3 * v + 2]); L.move.push(dy * C + dz * S - dy, dz * C - dy * S - dz + .0004 * w);
    }
    this.shut = 0;
  }
  blink(k) {
    const L = this.lid; if (!L || this.shut === k) return; this.shut = k; const P = this.position; for (let j = 0; j < L.i.length; j++) { const o = 3 * L.i[j]; P[o + 1] = L.open[2 * j] + k * L.move[2 * j]; P[o + 2] = L.open[2 * j + 1] + k * L.move[2 * j + 1]; }
    this.geometry.attributes.position.needsUpdate = true; for (const w of this.worn) if (w.lash) this.follow(w);
  }

  /** Attach a geometry with `bindId` / `bindWeight` arrays so that it moves with the skin. */
  wear(geometry, bindId, bindWeight) {
    if (geometry.attributes.skinIndex) return this.keep(geometry, bindId, bindWeight);
    const n = bindId.length / 3, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), BI = this.geometry.attributes.skinIndex.array, BW = this.geometry.attributes.skinWeight.array;
    for (let i = 0; i < n; i++) { let b = 0; for (let k = 1; k < 3; k++) if (bindWeight[3 * i + k] > bindWeight[3 * i + b]) b = k; const v = bindId[3 * i + b]; for (let c = 0; c < 4; c++) { si[4 * i + c] = BI[4 * v + c]; sw[4 * i + c] = BW[4 * v + c] / 255; } }
    geometry.setAttribute("skinIndex", new T.BufferAttribute(si, 4)); geometry.setAttribute("skinWeight", new T.BufferAttribute(sw, 4));
    return this.keep(geometry, bindId, bindWeight);
  }
  keep(geometry, bindId, bindWeight) {
    const n = bindId.length / 3, runs = [0], w = { geometry, bindId, bindWeight, rest: Float32Array.from(geometry.attributes.position.array) };
    // a lock of hair hangs on one spot of the skin: its points move together
    for (let i = 1; i < n; i++) for (let k = 0; k < 3; k++) if (bindId[3 * i + k] !== bindId[3 * i + k - 3] || bindWeight[3 * i + k] !== bindWeight[3 * i + k - 3]) { runs.push(i); break; }
    runs.push(n); w.runs = Uint32Array.from(runs); w.moved = new Float32Array(3 * (runs.length - 1)); this.worn.push(w); this.follow(w); return w;
  }
  follow(w) {
    const a = w.geometry.attributes.position, P = a.array, R = w.rest, M = w.moved, S = this.position, B = this.base, I = w.bindId, W = w.bindWeight; let any = false;
    for (let r = 0, l = w.runs.length - 1; r < l; r++) {
      const m = 3 * r, q = 3 * w.runs[r], i = 3 * I[q], j = 3 * I[q + 1], k = 3 * I[q + 2], u = W[q], v = W[q + 1], t = W[q + 2];
      const x = u * (S[i] - B[i]) + v * (S[j] - B[j]) + t * (S[k] - B[k]), y = u * (S[i + 1] - B[i + 1]) + v * (S[j + 1] - B[j + 1]) + t * (S[k + 1] - B[k + 1]), z = u * (S[i + 2] - B[i + 2]) + v * (S[j + 2] - B[j + 2]) + t * (S[k + 2] - B[k + 2]);
      if (Math.abs(x - M[m]) + Math.abs(y - M[m + 1]) + Math.abs(z - M[m + 2]) < 1e-6) continue; any = true; M[m] = x; M[m + 1] = y; M[m + 2] = z;
      for (let o = q, e = 3 * w.runs[r + 1]; o < e; o += 3) { P[o] = R[o] + x; P[o + 1] = R[o + 1] + y; P[o + 2] = R[o + 2] + z; }
    }
    if (any) a.needsUpdate = true;
  }
  drop(w) { this.worn = this.worn.filter((x) => x !== w); }

  /** Three closest skin vertices for every point. */
  bind(points, filter) {
    const n = points.length / 3, ids = new Uint32Array(n * 3), ws = new Float32Array(n * 3), B = this.base, cand = [];
    for (let v = 0; v < this.count; v++) if (!filter || filter(B[3 * v], B[3 * v + 1], B[3 * v + 2])) cand.push(v);
    for (let i = 0; i < n; i++) {
      const x = points[3 * i], y = points[3 * i + 1], z = points[3 * i + 2], best = [1e9, 1e9, 1e9], id = [0, 0, 0];
      for (const v of cand) {
        const dx = B[3 * v] - x, dy = B[3 * v + 1] - y, dz = B[3 * v + 2] - z, d = dx * dx + dy * dy + dz * dz;
        if (d < best[2]) { let k = 2; while (k > 0 && best[k - 1] > d) { best[k] = best[k - 1]; id[k] = id[k - 1]; k--; } best[k] = d; id[k] = v; }
      }
      let s = 0; for (let k = 0; k < 3; k++) { ws[3 * i + k] = 1 / (best[k] + 1e-8); s += ws[3 * i + k]; }
      for (let k = 0; k < 3; k++) { ws[3 * i + k] /= s; ids[3 * i + k] = id[k]; }
    }
    return [ids, ws];
  }

  /** Skin positions in the current pose, for picking. */
  posed(out) {
    const P = this.position, n = this.count, SI = this.geometry.attributes.skinIndex.array, SW = this.geometry.attributes.skinWeight.array;
    (this.root.parent || this.root).updateMatrixWorld(true); this.skeleton.update(); const M = this.skeleton.boneMatrices; out = out || new Float32Array(3 * n);
    for (let i = 0; i < n; i++) {
      const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; let X = 0, Y = 0, Z = 0, S = 0;
      for (let k = 0; k < 4; k++) { const w = SW[4 * i + k]; if (!w) continue; const m = 16 * SI[4 * i + k]; S += w;
        X += w * (M[m] * x + M[m + 4] * y + M[m + 8] * z + M[m + 12]); Y += w * (M[m + 1] * x + M[m + 5] * y + M[m + 9] * z + M[m + 13]); Z += w * (M[m + 2] * x + M[m + 6] * y + M[m + 10] * z + M[m + 14]); }
      out[3 * i] = X / S; out[3 * i + 1] = Y / S; out[3 * i + 2] = Z / S;
    }
    return out;
  }
}
export { fetchPack };
