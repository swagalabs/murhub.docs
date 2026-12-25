/* Measures the avatar the way a tailor would: a tape around the body, in real centimetres, and an estimate of its weight. */

/* name, height on the resting figure (or how far along the arm), which part it goes around, which slider changes it */
export const TAPES = {
  chest: { y: 1.222, part: "trunk", slider: "bust" }, waist: { y: 1.070, part: "trunk", slider: "waist" }, hips: { y: .885, part: "trunk", slider: "hips" },
  thigh: { y: .765, part: "leg", slider: "legs" }, calf: { y: .305, part: "leg", slider: "calves" },
  arm: { along: .52, from: "foreL", to: "armL", part: "arm", slider: "arms" }, forearm: { along: .76, from: "handL", to: "foreL", part: "arm", slider: "forearms" }
};
const DENSITY = 985;      // kg per cubic metre, a person with some air in the lungs

export class Sizes {
  constructor(engine) { this.engine = engine; this.body = engine.body; this.edges = {}; for (const k in TAPES) this.edges[k] = this.near(TAPES[k]); }

  /** Edges of the mesh that a tape could cross. They are found once on the resting figure. */
  near(tape) {
    const { base: B, index: I, info } = this.body, a = this.body.geometry.attributes, SI = a.skinIndex.array, SW = a.skinWeight.array, arms = info.bones.map((b) => /^(arm|fore|hand)/.test(b)), n = this.body.count, out = [], seen = new Set(), J = info.joints;
    const arm = (v) => { let s = 0; for (let k = 0; k < 4; k++) if (arms[SI[4 * v + k]]) s += SW[4 * v + k]; return s / 255; };
    const plane = this.plane(tape, J, 0), ok = (v) => {
      const x = B[3 * v], y = B[3 * v + 1], z = B[3 * v + 2]; if (Math.abs((x - plane.o[0]) * plane.n[0] + (y - plane.o[1]) * plane.n[1] + (z - plane.o[2]) * plane.n[2]) > .055) return false;
      return tape.part === "arm" ? x > 0 && arm(v) > .55 : tape.part === "leg" ? x > 0 && arm(v) < .5 : arm(v) < .5 && Math.abs(x) < .22;
    };
    for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { let p = I[t + k], q = I[t + (k + 1) % 3]; if (p > q) [p, q] = [q, p]; if (!ok(p) || !ok(q)) continue; const key = p * n + q; if (!seen.has(key)) { seen.add(key); out.push(p, q); } }
    return Uint32Array.from(out);
  }
  plane(tape, J, stretch) {
    if (tape.y) return { o: [0, tape.y + (stretch ? this.body.stretch(tape.y) : 0), 0], n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] };
    const a = J[tape.from], b = J[tape.to], d = [0, 1, 2].map((c) => b[c] - a[c]), l = Math.hypot(...d), n = d.map((x) => x / l), o = a.map((x, c) => x + d[c] * tape.along), q = Math.hypot(n[1], n[2]), v = [0, -n[2] / q, n[1] / q];
    return { o, n, v, u: [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]] };
  }

  /** Length of the tape in centimetres for the current shape. */
  tape(name) {
    const P = this.body.position, E = this.edges[name], { o, n, u, v } = this.plane(TAPES[name], this.body.joint, 1), pts = [], far = (i) => (P[i] - o[0]) * n[0] + (P[i + 1] - o[1]) * n[1] + (P[i + 2] - o[2]) * n[2];
    for (let e = 0; e < E.length; e += 2) { const a = 3 * E[e], b = 3 * E[e + 1], da = far(a), db = far(b); if (da * db > 0 || da === db) continue; const t = da / (da - db), p = [0, 1, 2].map((c) => P[a + c] + (P[b + c] - P[a + c]) * t - o[c]); pts.push([p[0] * u[0] + p[1] * u[1] + p[2] * u[2], p[0] * v[0] + p[1] * v[1] + p[2] * v[2]]); }
    return hull(pts) * 100 * this.engine.scale;
  }
  /** Weight in kilograms, from the volume of the figure. */
  kilos() {
    const P = this.body.position, I = this.body.index; let s = 0;
    for (let t = 0; t < I.length; t += 3) { const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2]; s += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); }
    return s / 6 * this.engine.scale ** 3 * DENSITY;
  }
  read(name) { return name === "kilos" ? this.kilos() : this.tape(name); }

  /** The slider position that gives the wanted size, everything else unchanged. */
  solve(name, want, shape, slider, lo, hi) {
    const b = this.body, at = (x) => { b.shape({ ...shape, [slider]: x }); return this.read(name); }, worn = b.worn; b.worn = [];      // hair and nails can wait
    let a = lo, z = hi, first = at(lo), last = at(hi), x; if (want <= first) x = lo; else if (want >= last) x = hi; else { for (let i = 0; i < 12; i++) { x = (a + z) / 2; if (at(x) < want) a = x; else z = x; } x = (a + z) / 2; }
    b.worn = worn; b.shape(shape); return { value: Math.round(x * 100) / 100, reached: want > first - .6 && want < last + .6, min: first, max: last };
  }
}

/** Perimeter of the convex outline, as a tape would lie. */
function hull(p) {
  if (p.length < 3) return 0; p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (q) => { const h = []; for (const x of q) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], x) <= 0) h.pop(); h.push(x); } h.pop(); return h; }, h = half(p).concat(half(p.slice().reverse()));
  return h.reduce((s, a, i) => { const b = h[(i + 1) % h.length]; return s + Math.hypot(a[0] - b[0], a[1] - b[1]); }, 0);
}
