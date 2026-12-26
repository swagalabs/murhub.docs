/* Everyday clothes, made from the figure itself: a piece of the skin is taken, lifted off and left to hang from the widest places above it.
   They follow every body size, move with the same bones and are cut along smooth hems in the shader. */
import * as T from "../vendor/three.min.js";
import { fabricMaterial } from "./materials.js";

const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const BARE = .03;                                            // `cover` of skin with no cloth near it: metres, small so the value never jumps between two points
const TURN = 72, DY = .012;                                  // the grid a garment hangs on: directions around the body, metres between rings

/* hem: height of the lower edge; sleeve: length from the shoulder; slope: how fast cloth may come back in below a wide place; ease: air around the body */
export const CUTS = {
  tank: { part: "top", hem: .915, sleeve: 0, ease: .004, slope: .42, flare: .004 },
  tee: { part: "top", hem: .895, sleeve: .165, ease: .007, slope: .20, flare: .009 },
  long: { part: "top", hem: .890, sleeve: .485, ease: .007, slope: .22, flare: .007 },
  shorts: { part: "bottom", hem: .600, waist: 1.018, ease: .004, slope: .05, flare: .010 },
  jeans: { part: "bottom", hem: .078, waist: 1.012, ease: .0035, slope: .115, flare: .003 }
};

/** Metres to the edge of the garment for one point of the resting skin: below zero is inside. The second number is the distance to the collar alone. */
function edge(cut, x, y, z, arm, along) {
  const ax = Math.abs(x);
  if (cut.part === "bottom") return arm > .4 ? [.05, 1] : [Math.max(y - cut.waist - .008 * step(.02, -.06, z), cut.hem - y), 1];
  // the collar is a bowl-shaped line: lowest in the middle, deeper in front than behind
  const back = step(.02, -.03, z), low = cut.sleeve ? mix(1.366, 1.420, back) : mix(1.318, 1.372, back), k = cut.sleeve ? mix(9.5, 3, back) : 15.5; let collar = (y - low - k * ax * ax) / Math.hypot(1, 2 * k * ax); if (y < low - .08) collar = Math.min(collar, -.02);
  if (!cut.sleeve) {
    if (arm > .5 && y < 1.26) return [.05, collar]; const hole = ax - mix(.165, .121, step(1.21, 1.35, y)) - .10 * step(1.15, 1.06, y); return [Math.max(collar, hole, cut.hem - y), collar];
  }
  return arm > .5 ? [Math.max(collar, along - cut.sleeve), collar] : [Math.max(collar, cut.hem - y), collar];
}

export class Clothes {
  constructor(engine) {
    this.engine = engine; this.body = engine.body; this.worn = {}; const B = this.body, n = B.count, J = B.info.joints, bi = B.geometry.attributes.skinIndex.array, bw = B.geometry.attributes.skinWeight.array, P = B.base;
    const names = B.info.bones, isArm = names.map((k) => /^(arm|fore|hand)/.test(k)), len = Math.hypot(...J.foreL.map((v, c) => v - J.armL[c])), low = Math.hypot(...J.handL.map((v, c) => v - J.foreL[c]));
    this.arm = new Float32Array(n); this.along = new Float32Array(n);
    for (let v = 0; v < n; v++) {
      let a = 0; for (let c = 0; c < 4; c++) if (isArm[bi[4 * v + c]]) a += bw[4 * v + c] / 255; this.arm[v] = a; if (a < .05) continue;
      const x = Math.abs(P[3 * v]), y = P[3 * v + 1], z = P[3 * v + 2], on = (from, to, l) => ((x - from[0]) * (to[0] - from[0]) + (y - from[1]) * (to[1] - from[1]) + (z - from[2]) * (to[2] - from[2])) / l, u = on(J.armL, J.foreL, len); this.along[v] = u < len ? u : len + Math.max(0, on(J.foreL, J.handL, low));
    }
    this.cover = new Float32Array(n).fill(BARE); B.geometry.setAttribute("cover", new T.BufferAttribute(this.cover, 1)); engine.layers.push(this);
  }

  /** What is worn: {top, bottom} as names of CUTS, with their colours. */
  wear(top, bottom, colours) {
    let changed = false; for (const [part, id] of [["top", top], ["bottom", bottom]]) {
      const g = this.worn[part]; if ((g && g.id) !== (id || undefined)) { if (g) { this.engine.figure.remove(g.mesh); g.mesh.geometry.dispose(); g.mesh.material.dispose(); delete this.worn[part]; } if (id) this.worn[part] = this.sew(id); changed = true; }
      const w = this.worn[part]; if (w) { const u = w.mesh.material.userData.uniforms, c = colours[part]; u.uCloth.value.set(c.color); u.uDenim.value = c.denim ? 1 : 0; }
    }
    if (changed) { this.shade(); this.follow(); } this.engine.touch();
  }
  /** The skin under the cloth is left out, so it never shows through. */
  shade() {
    this.cover.fill(BARE); for (const g of Object.values(this.worn)) g.of.forEach((v, i) => { this.cover[v] = Math.min(this.cover[v], g.cut[2 * i]); }); this.body.geometry.attributes.cover.needsUpdate = true;
  }

  sew(id) {
    const cut = CUTS[id], B = this.body, P = B.base, I = B.index, n = B.count, d = new Float32Array(2 * n), to = new Int32Array(n).fill(-1), of = [], tri = [];
    for (let v = 0; v < n; v++) { const e = edge(cut, P[3 * v], P[3 * v + 1], P[3 * v + 2], this.arm[v], this.along[v]); d[2 * v] = e[0]; d[2 * v + 1] = e[1]; }
    for (let t = 0; t < I.length; t += 3) { const q = [I[t], I[t + 1], I[t + 2]]; if (Math.min(...q.map((v) => d[2 * v])) > .020 || Math.max(...q.map((v) => d[2 * v])) > .05) continue; for (const v of q) { if (to[v] < 0) { to[v] = of.length; of.push(v); } tri.push(to[v]); } }
    const m = of.length, pos = new Float32Array(3 * m), nor = new Float32Array(3 * m), rest = new Float32Array(3 * m), c = new Float32Array(2 * m), si = new Uint8Array(4 * m), sw = new Uint8Array(4 * m), A = B.geometry.attributes, link = Array.from({ length: m }, () => new Set());
    of.forEach((v, i) => { for (let k = 0; k < 3; k++) rest[3 * i + k] = P[3 * v + k]; c[2 * i] = d[2 * v]; c[2 * i + 1] = d[2 * v + 1]; for (let k = 0; k < 4; k++) { si[4 * i + k] = A.skinIndex.array[4 * v + k]; sw[4 * i + k] = A.skinWeight.array[4 * v + k]; } });
    for (let t = 0; t < tri.length; t += 3) for (let k = 0; k < 3; k++) { link[tri[t + k]].add(tri[t + (k + 1) % 3]); link[tri[t + (k + 1) % 3]].add(tri[t + k]); }
    const first = new Uint32Array(m + 1), near = []; link.forEach((s, i) => { near.push(...s); first[i + 1] = near.length; });
    for (let pass = 0; pass < 4; pass++) { const o = c.slice(); for (let i = 0; i < m; i++) { const a = first[i], n = first[i + 1] - a; if (!n || o[2 * i] > .016) continue; for (const k of [0, 1]) { let s = 0; for (let q = a; q < a + n; q++) s += o[2 * near[q] + k]; c[2 * i + k] = o[2 * i + k] * .4 + s / n * .6; } } }      // even hems
    const g = new T.BufferGeometry(), set = (k, a, s, z) => g.setAttribute(k, new T.BufferAttribute(a, s, z)); set("position", pos, 3); set("normal", nor, 3); set("rest", rest, 3); set("cut", c, 2); set("skinIndex", si, 4); set("skinWeight", sw, 4, true); g.setIndex(new T.BufferAttribute(new Uint32Array(tri), 1));
    const mesh = B.mesh(g, fabricMaterial()); mesh.castShadow = mesh.receiveShadow = true; mesh.renderOrder = 1; this.engine.figure.add(mesh); return { id, spec: cut, of, tri, cut: c, pos, nor, rest, first, near: Uint32Array.from(near), mesh };
  }

  /** Radius of the hanging cloth around an axis, ring by ring from the top down. `at` gives the axis at a height. */
  hang(points, top, bottom, at, slope, bridge) {
    const rows = Math.max(2, Math.ceil((top - bottom) / DY) + 1), R = new Float32Array(rows * TURN), cell = (j, k) => j * TURN + (k + TURN) % TURN;
    for (const [x, y, z] of points) { const j = Math.round((top - y) / DY); if (j < 0 || j >= rows) continue; const [cx, cz] = at(y), dx = x - cx, dz = z - cz, k = Math.round((Math.atan2(dz, dx) / (2 * Math.PI) + 1) * TURN), r = Math.hypot(dx, dz), q = cell(j, k); if (r > R[q]) R[q] = r; }
    for (let j = 0; j < rows; j++) {
      const row = []; for (let k = 0; k < TURN; k++) { let r = R[cell(j, k)]; if (!r) { let a = 1; while (a < TURN / 2 && !R[cell(j, k - a)]) a++; let b = 1; while (b < TURN / 2 && !R[cell(j, k + b)]) b++; const ra = R[cell(j, k - a)], rb = R[cell(j, k + b)]; r = ra && rb ? (ra * b + rb * a) / (a + b) : ra || rb; } row.push(r); }
      if (bridge) {                                          // cloth spans the hollows: the outline of every ring is convex
        const p = row.map((r, k) => { const a = k / TURN * 2 * Math.PI; return [r * Math.cos(a), r * Math.sin(a)]; }), k0 = row.indexOf(Math.max(...row)), hull = [];
        for (let i = 0; i <= TURN; i++) { const k = k0 + i, c = p[k % TURN]; while (hull.length > 1) { const a = p[hull[hull.length - 2] % TURN], b = p[hull[hull.length - 1] % TURN]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0) break; hull.pop(); } hull.push(k); }
        for (let h = 1; h < hull.length; h++) { const a = p[hull[h - 1] % TURN], b = p[hull[h] % TURN], ex = b[0] - a[0], ey = b[1] - a[1]; for (let k = hull[h - 1] + 1; k < hull[h]; k++) { const w = k / TURN * 2 * Math.PI, q = Math.cos(w) * ey - Math.sin(w) * ex; if (Math.abs(q) > 1e-9) row[k % TURN] = mix(row[k % TURN], Math.max(row[k % TURN], (a[0] * ey - a[1] * ex) / q), bridge); } }
      }
      for (let k = 0; k < TURN; k++) R[cell(j, k)] = j ? Math.max(row[k], R[cell(j - 1, k)] - slope * DY) : row[k];
    }
    for (let pass = 0; pass < 2; pass++) for (let j = 0; j < rows; j++) { const row = []; for (let k = 0; k < TURN; k++) row.push(.5 * R[cell(j, k)] + .25 * (R[cell(j, k - 1)] + R[cell(j, k + 1)])); for (let k = 0; k < TURN; k++) R[cell(j, k)] = row[k]; }
    return (x, y, z) => { const [cx, cz] = at(y), a = (Math.atan2(z - cz, x - cx) / (2 * Math.PI) + 1) * TURN, k = Math.floor(a), u = a - k, j = Math.max(0, Math.min(rows - 1.001, (top - y) / DY)), i = Math.floor(j), v = j - i; return mix(mix(R[cell(i, k)], R[cell(i, k + 1)], u), mix(R[cell(i + 1, k)], R[cell(i + 1, k + 1)], u), v); };
  }

  follow() { const { top, bottom } = this.worn; if (bottom) this.drape(bottom, this.body.position); if (!top) return; let P = this.body.position; if (bottom) { P = Float32Array.from(P); bottom.of.forEach((v, i) => { if (bottom.cut[2 * i] < .006) for (let k = 0; k < 3; k++) P[3 * v + k] = bottom.pos[3 * i + k]; }); } this.drape(top, P); }      // the top hangs over the bottom
  drape(g, P) {
    const B = this.body, N = B.normal, { of, pos, nor, rest, spec, tri, first, near } = g, m = of.length, up = (y) => y + B.stretch(y), pts = [], legs = [[], []];
    for (let i = 0; i < m; i++) { const v = of[i], p = [P[3 * v], P[3 * v + 1], P[3 * v + 2]]; if (this.arm[v] > .35) continue; pts.push(p); if (rest[3 * i + 1] < .90) legs[p[0] > 0 ? 0 : 1].push(p); }
    const top = spec.part === "top" ? 1.33 : spec.waist, round = this.hang(pts, up(top), up(spec.part === "top" ? spec.hem - .04 : .74), () => [0, -.008], spec.slope, spec.part === "top" ? 1 : .8); let leg = null;
    if (spec.part === "bottom") leg = legs.map((l) => { const c = []; for (const [x, y, z] of l) { const j = Math.round(y / .03); (c[j] = c[j] || [0, 0, 0]); c[j][0] += x; c[j][1] += z; c[j][2]++; } const mid = c.map((q) => q && [q[0] / q[2], q[1] / q[2]]), at = (y) => { const f = y / .03, a = Math.floor(f), u = f - a, p = mid[a] || mid[a + 1] || mid[a - 1] || [0, 0], q = mid[a + 1] || p; return [mix(p[0], q[0], u), mix(p[1], q[1], u)]; }; return { at, r: this.hang(l, up(.90), up(spec.hem) - .04, at, spec.slope, .6) }; });
    for (let i = 0; i < m; i++) {
      const v = of[i], x = P[3 * v], y = P[3 * v + 1], z = P[3 * v + 2], ry = rest[3 * i + 1], a = this.arm[v], low = step(top - .10, spec.hem, ry); let e = spec.ease + spec.flare * low * (spec.part === "top" ? 1 : step(.95, .75, ry));
      if (a > 0) e = mix(e, .0045 + .0095 * step(.02, spec.sleeve || .1, this.along[v]) * (spec.sleeve > .3 ? .55 : 1), a); if (spec.part === "top") e = mix(e, .0024, step(1.33, 1.40, ry));
      let ox = x + N[3 * v] * e, oy = y + N[3 * v + 1] * e * .5, oz = z + N[3 * v + 2] * e;
      const put = (r, c, w) => { const dx = x - c[0], dz = z - c[1], l = Math.hypot(dx, dz) || 1, wave = spec.flare * .35 * low * Math.sin(Math.atan2(dz, dx) * 9 + ry * 7) * low, k = (r + e + wave) / l; ox = mix(ox, c[0] + dx * k, w); oz = mix(oz, c[1] + dz * k, w); };
      if (spec.part === "top") { const w = step(1.325, 1.24, ry) * (1 - step(.15, .55, a)); if (w) put(round(x, y, z), [0, -.008], w); }
      else { const w = 1 - step(.79, .87, ry); if (w < 1) put(round(x, y, z), [0, -.008], 1 - w); if (w > 0) { const s = x > 0 ? 0 : 1, c = leg[s].at(y); put(leg[s].r(x, y, z), c, w); ox = s ? Math.min(ox, .0010) : Math.max(ox, -.0010); } }
      pos[3 * i] = ox; pos[3 * i + 1] = oy; pos[3 * i + 2] = oz;
    }
    const tmp = new Float32Array(pos.length);
    for (let pass = 0; pass < 5; pass++) {                     // even it out, then lift whatever sank into the skin
      for (let i = 0; i < m; i++) { const a = first[i], b = first[i + 1], n = b - a; let x = 0, y = 0, z = 0; for (let q = a; q < b; q++) { const o = 3 * near[q]; x += pos[o]; y += pos[o + 1]; z += pos[o + 2]; } const k = g.cut[2 * i] > 0 ? 0 : .55; tmp[3 * i] = mix(pos[3 * i], x / n, k); tmp[3 * i + 1] = mix(pos[3 * i + 1], y / n, k); tmp[3 * i + 2] = mix(pos[3 * i + 2], z / n, k); }
      for (let i = 0; i < m; i++) { const v = 3 * of[i], d = (tmp[3 * i] - P[v]) * N[v] + (tmp[3 * i + 1] - P[v + 1]) * N[v + 1] + (tmp[3 * i + 2] - P[v + 2]) * N[v + 2], s = Math.max(0, .0024 - d); for (let k = 0; k < 3; k++) pos[3 * i + k] = tmp[3 * i + k] + N[v + k] * s; if (spec.part === "bottom" && rest[3 * i + 1] < .806) pos[3 * i] = rest[3 * i] > 0 ? Math.max(.0004, pos[3 * i]) : Math.min(-.0004, pos[3 * i]); }
    }
    nor.fill(0); for (let t = 0; t < tri.length; t += 3) {
      const a = 3 * tri[t], b = 3 * tri[t + 1], c = 3 * tri[t + 2], ex = pos[b] - pos[a], ey = pos[b + 1] - pos[a + 1], ez = pos[b + 2] - pos[a + 2], fx = pos[c] - pos[a], fy = pos[c + 1] - pos[a + 1], fz = pos[c + 2] - pos[a + 2], nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx;
      for (const o of [a, b, c]) { nor[o] += nx; nor[o + 1] += ny; nor[o + 2] += nz; }
    }
    for (let i = 0; i < 3 * m; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
    g.mesh.geometry.attributes.position.needsUpdate = g.mesh.geometry.attributes.normal.needsUpdate = true;
  }
}
