/* Tattoos: a picture is laid on the skin around one point, following its curves, and then moves with the body. */
import * as T from "../vendor/three.min.js";

const ADD = 100, ZERO = 200, ONE = 201, DST_COLOR = 208;      // three.js blending constants: the ink multiplies the lit skin, so it shades like skin
export const LIMITS = { bytes: 12e6, side: 8000, keep: 1024, count: 12, triangles: 30000, min: .02, max: .45 };
const TYPES = [["image/png", [0x89, 0x50, 0x4e, 0x47]], ["image/jpeg", [0xff, 0xd8, 0xff]], ["image/webp", [0x52, 0x49, 0x46, 0x46]]];

/** Read a picture the person picked: checks what the file really is, limits its size and drops everything but the pixels. */
export async function readPicture(file, most = LIMITS) {
  if (file.size > most.bytes) throw new Error(`This picture is over ${Math.round(most.bytes / 1e6)} MB. Try a smaller one.`);
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer()), t = TYPES.find(([, m]) => m.every((x, i) => b[i] === x));
  if (!t || (t[0] === "image/webp" && String.fromCharCode(...b.slice(8, 12)) !== "WEBP")) throw new Error("Use a PNG, JPEG or WebP picture.");
  let img; try { img = await createImageBitmap(new Blob([file], { type: t[0] })); } catch (e) { throw new Error("This picture can't be opened. It may be damaged."); }
  if (Math.max(img.width, img.height) > most.side) { img.close(); throw new Error(`This picture is larger than ${most.side} pixels. Try a smaller one.`); }
  const k = Math.min(1, most.keep / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, c.width, c.height); img.close(); return c;
}

/** A sketch on light paper: opaque picture whose border is mostly one light colour. */
export function paperOf(c) {
  const w = c.width, h = c.height, d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data, px = []; let clear = 0, n = 0;
  const step = Math.max(1, Math.round((w + h) / 200)), at = (x, y) => { const i = 4 * (y * w + x); n++; if (d[i + 3] < 200) clear++; px.push([d[i], d[i + 1], d[i + 2]]); };
  for (let x = 0; x < w; x += step) { at(x, 0); at(x, h - 1); } for (let y = 0; y < h; y += step) { at(0, y); at(w - 1, y); }
  if (clear > n * .15) return null; const med = [0, 1, 2].map((k) => px.map((p) => p[k]).sort((a, b) => a - b)[px.length >> 1]);
  return Math.min(...med) > 135 ? med : null;
}

/** Turns paper into transparency, trims the empty border, and returns the ink as its own picture. */
export function inkOf(src, { cut = false, black = false } = {}) {
  const w = src.width, h = src.height, c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(src, 0, 0); const im = g.getImageData(0, 0, w, h), d = im.data, paper = cut ? paperOf(src) || [255, 255, 255] : null;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    let a = d[i + 3] / 255;
    if (paper) { const k = Math.max(0, ...[0, 1, 2].map((j) => 1 - d[i + j] / paper[j])), m = Math.min(1, Math.max(0, (k - .12) / .55)); a *= m; if (m > 0) for (let j = 0; j < 3; j++) d[i + j] = Math.max(0, Math.min(255, (d[i + j] - (1 - m) * paper[j]) / m)); }
    if (black) { const l = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; a *= Math.min(1, 1.15 - l * .85); d[i] = 24; d[i + 1] = 26; d[i + 2] = 30; }
    d[i + 3] = Math.round(a * 255); if (a > .06) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return null; g.putImageData(im, 0, 0); const p = 4, W = x1 - x0 + 1 + 2 * p, H = y1 - y0 + 1 + 2 * p, o = document.createElement("canvas"); o.width = W; o.height = H; o.getContext("2d").drawImage(c, p - x0, p - y0); return o;
}

const SKINNED = `#include <common>
#include <skinning_pars_vertex>
attribute vec2 tuv; varying vec2 vT; varying float vFace; uniform float uLift;
void main(){
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
transformed += normal * uLift;
#include <skinning_vertex>
vT = tuv; vec4 mv = modelViewMatrix * vec4(transformed, 1.); vFace = dot(normalize(normalMatrix * objectNormal), normalize(-mv.xyz)); gl_Position = projectionMatrix * mv; }`;

/* Ink over time, 0 fresh, 1 healed, 2 five years, 3 ten years. Lines spread under the skin, black turns blue-grey, colour fades; a fresh one is darker with reddened skin around it.
   uMm is one millimetre in texture units. */
export const AGES = [{ id: "fresh", name: "Fresh" }, { id: "healed", name: "Healed" }, { id: "y5", name: "5 years" }, { id: "y10", name: "10 years" }];
export const INK = `uniform sampler2D map; uniform float uInk, uAge; uniform vec2 uMm; varying vec2 vT; varying float vFace;
vec4 ring(float r, float turn){ vec4 s=vec4(0.); for(int i=0;i<8;i++){ float a=(float(i)+turn)*.7854; s+=texture2D(map,vT+vec2(cos(a),sin(a))*r*uMm); } return s*.125; }
void main(){ if(vT.x<-.05||vT.x>1.05||vT.y<-.05||vT.y>1.05) discard;
  float old=max(uAge-1.,0.), young=max(1.-uAge,0.); vec4 c=texture2D(map,vT); if(old>.01){ float r=.62*old; c=c*.22+ring(r*.5,.5)*.36+ring(r,0.)*.42; }
  float a=c.a; vec3 ink=a>.004?c.rgb/a:vec3(0.); ink=mix(ink,vec3(dot(ink,vec3(.3,.59,.11))),.16*old); ink=mix(ink,vec3(.13,.15,.19)+old*vec3(.035,.075,.070),.22-.14*young+.17*old);
  vec3 o=mix(vec3(1.),ink,min(1.,a*uInk*(.94+.06*young-.10*old)));
  if(young>.01){ float h=ring(1.6,0.).a*.4+ring(3.4,.5).a*.35+ring(5.5,.2).a*.25; o*=mix(vec3(1.),vec3(1.,.70,.66),young*uInk*smoothstep(0.,.55,h)*.80); }
  gl_FragColor=vec4(o,1.); }`;

export class Tattoos {
  constructor(engine) {
    this.engine = engine; this.body = engine.body; this.items = []; this.chosen = null; this.next = 1; this.age = this.aged = 1; engine.layers.push(this);
    const n = this.body.count, I = this.body.index, deg = new Uint32Array(n + 1), seen = new Set(), E = [];
    for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = I[t + k], b = I[t + (k + 1) % 3], q = a < b ? a * n + b : b * n + a; if (!seen.has(q)) { seen.add(q); E.push(a, b); deg[a + 1]++; deg[b + 1]++; } }
    for (let i = 0; i < n; i++) deg[i + 1] += deg[i]; this.first = deg; const at = Uint32Array.from(deg), nb = this.nb = new Uint32Array(E.length); for (let e = 0; e < E.length; e += 2) { nb[at[E[e]]++] = E[e + 1]; nb[at[E[e + 1]]++] = E[e]; }
    this.U = new Float32Array(2 * n); this.D = new Float32Array(n); this.state = new Uint8Array(n);
    this.frameMat = new T.ShaderMaterial({ vertexShader: SKINNED, uniforms: { uLift: { value: .0009 }, uAspect: { value: new T.Vector2(1, 1) }, uColor: { value: new T.Color("#ff5a43") } }, transparent: true, depthWrite: false, toneMapped: false,
      fragmentShader: `varying vec2 vT; varying float vFace; uniform vec2 uAspect; uniform vec3 uColor; void main(){ vec2 q=(vT-.5)*uAspect, h=.5*uAspect; vec2 d=abs(q)-h; float e=max(d.x,d.y); float w=fwidth(e)*1.3; float along=d.x>d.y?q.y:q.x; float dash=step(.0,sin(along*170.)); float corner=smoothstep(.034,.030,length(max(abs(abs(q)-h),0.))); float a=max(smoothstep(w,0.,abs(e))*(.35+.65*dash),corner); if(a<.02||vFace<.02) discard; gl_FragColor=vec4(uColor,a);
#include <colorspace_fragment>
}` });
  }

  // ---------------------------------------------------------------- picking
  /** What is under a point of the canvas (0..1 from the top left): the skin triangle and where in it. */
  pickAt(u, v) {
    const e = this.engine, cam = e.camera; e.aim(); const o = cam.position, d = new T.Vector3(u * 2 - 1, 1 - v * 2, .5).unproject(cam).sub(o).normalize();
    if (!this.posed || e.still > 0 || e.posing) this.posed = this.body.posed(this.posed);
    const P = this.posed, I = this.body.index; let best = 1e9, hit = null; const dx = d.x, dy = d.y, dz = d.z, ox = o.x, oy = o.y, oz = o.z;
    for (let t = 0; t < I.length; t += 3) {
      const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2], ax = P[a] - ox, ay = P[a + 1] - oy, az = P[a + 2] - oz, along = ax * dx + ay * dy + az * dz, rx = ax - dx * along, ry = ay - dy * along, rz = az - dz * along; if (rx * rx + ry * ry + rz * rz > .0009) continue;
      const e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det < 1e-12) continue;   // back faces too
      const f = 1 / det, s = -(ax * px + ay * py + az * pz) * f; if (s < 0 || s > 1) continue;
      const qx = -(ay * e1z - az * e1y), qy = -(az * e1x - ax * e1z), qz = -(ax * e1y - ay * e1x), w = (dx * qx + dy * qy + dz * qz) * f; if (w < 0 || s + w > 1) continue;
      const k = (e2x * qx + e2y * qy + e2z * qz) * f; if (k > 0 && k < best) { best = k; hit = { tri: t, w: [1 - s - w, s, w], far: k }; }
    }
    return hit;
  }
  /** The top tattoo at a picked place, if any. */
  hit(p, slack = .04) {
    if (!p) return null; const I = this.body.index;
    for (let i = this.items.length - 1; i >= 0; i--) { const t = this.items[i], a = t.uv; if (!a || !t.has(I[p.tri], I[p.tri + 1], I[p.tri + 2])) continue; let u = 0, v = 0; for (let k = 0; k < 3; k++) { u += p.w[k] * a[2 * I[p.tri + k]]; v += p.w[k] * a[2 * I[p.tri + k] + 1]; } if (u > -slack && u < 1 + slack && v > -slack && v < 1 + slack) return t; }
    return null;
  }

  // ---------------------------------------------------------------- laying the picture on the skin
  /** Flat coordinates around a point: walk outwards over the mesh and unroll every step into the plane of the start. */
  unroll(p, reach) {
    const P = this.body.position, N = this.body.normal, I = this.body.index, U = this.U, D = this.D, S = this.state, nb = this.nb, first = this.first, w = p.w, tri = [I[p.tri], I[p.tri + 1], I[p.tri + 2]], c = [0, 0, 0], n = [0, 0, 0];
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) { c[j] += w[k] * P[3 * tri[k] + j]; n[j] += w[k] * N[3 * tri[k] + j]; } let l = Math.hypot(...n); for (let j = 0; j < 3; j++) n[j] /= l;
    let up = [0, 1, 0], d = n[1]; if (Math.abs(d) > .93) { const s = (Math.abs(d) - .93) / .07; up = [0, 1 - s, -s * Math.sign(d)]; d = up[1] * n[1] + up[2] * n[2]; } let v = [up[0] - n[0] * d, up[1] - n[1] * d, up[2] - n[2] * d]; l = Math.hypot(...v); v = v.map((x) => x / l); const u = [v[1] * n[2] - v[2] * n[1], v[2] * n[0] - v[0] * n[2], v[0] * n[1] - v[1] * n[0]];
    // frames: u and v carried to every vertex by the shortest turn from the start normal along the way
    const F = this.F || (this.F = new Float32Array(6 * this.body.count)), done = [], heap = [], hd = []; this.touched && this.touched.forEach((i) => { S[i] = 0; }); const touched = this.touched = [];
    const push = (i, k) => { let q = heap.length; heap.push(i); hd.push(k); while (q) { const m = (q - 1) >> 1; if (hd[m] <= k) break; heap[q] = heap[m]; hd[q] = hd[m]; q = m; } heap[q] = i; hd[q] = k; };
    const pop = () => { const r = heap[0], x = heap.pop(), k = hd.pop(), m = heap.length; if (m) { let q = 0; for (;;) { let s = 2 * q + 1; if (s >= m) break; if (s + 1 < m && hd[s + 1] < hd[s]) s++; if (hd[s] >= k) break; heap[q] = heap[s]; hd[q] = hd[s]; q = s; } heap[q] = x; hd[q] = k; } return r; };
    const turn = (ax, ay, az, bx, by, bz, x, y, z, o, at) => { const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, co = ax * bx + ay * by + az * bz, k = 1 / (1 + Math.max(co, -.95)), q = cx * x + cy * y + cz * z; o[at] = x * co + cy * z - cz * y + cx * q * k; o[at + 1] = y * co + cz * x - cx * z + cy * q * k; o[at + 2] = z * co + cx * y - cy * x + cz * q * k; };
    const step = (i, sx, sy, sz, nx, ny, nz, f, fo, bu, bv, out) => { let ex = P[3 * i] - sx, ey = P[3 * i + 1] - sy, ez = P[3 * i + 2] - sz; const L = Math.hypot(ex, ey, ez), h = ex * nx + ey * ny + ez * nz; ex -= h * nx; ey -= h * ny; ez -= h * nz; const m = Math.hypot(ex, ey, ez) || 1, k = L / m; out[0] = bu + (ex * f[fo] + ey * f[fo + 1] + ez * f[fo + 2]) * k; out[1] = bv + (ex * f[fo + 3] + ey * f[fo + 4] + ez * f[fo + 5]) * k; };
    const f0 = [...u, ...v], q = [0, 0];
    for (const i of tri) { step(i, c[0], c[1], c[2], n[0], n[1], n[2], f0, 0, 0, 0, q); U[2 * i] = q[0]; U[2 * i + 1] = q[1]; D[i] = Math.hypot(q[0], q[1]); turn(n[0], n[1], n[2], N[3 * i], N[3 * i + 1], N[3 * i + 2], u[0], u[1], u[2], F, 6 * i); turn(n[0], n[1], n[2], N[3 * i], N[3 * i + 1], N[3 * i + 2], v[0], v[1], v[2], F, 6 * i + 3); S[i] = 3; touched.push(i); push(i, D[i]); }
    while (heap.length) {
      const i = pop(); if (S[i] === 2) continue; const seed = S[i] === 3; S[i] = 2; done.push(i);
      if (!seed) {                                                          // average over the neighbours that are already flat
        let a = 0, b = 0, W = 0, best = -1, bd = 1e9; for (let e = first[i]; e < first[i + 1]; e++) { const j = nb[e]; if (S[j] !== 2 || j === i) continue; const l = Math.hypot(P[3 * i] - P[3 * j], P[3 * i + 1] - P[3 * j + 1], P[3 * i + 2] - P[3 * j + 2]); step(i, P[3 * j], P[3 * j + 1], P[3 * j + 2], N[3 * j], N[3 * j + 1], N[3 * j + 2], F, 6 * j, U[2 * j], U[2 * j + 1], q); if (Math.abs(q[0] - U[2 * i]) + Math.abs(q[1] - U[2 * i + 1]) > 3 * l) continue; const k = 1 / (l + 1e-5); a += q[0] * k; b += q[1] * k; W += k; if (D[j] < bd) { bd = D[j]; best = j; } }
        if (W) { U[2 * i] = a / W; U[2 * i + 1] = b / W; } if (best >= 0) for (const o of [0, 3]) turn(N[3 * best], N[3 * best + 1], N[3 * best + 2], N[3 * i], N[3 * i + 1], N[3 * i + 2], F[6 * best + o], F[6 * best + o + 1], F[6 * best + o + 2], F, 6 * i + o);
      }
      if (Math.hypot(U[2 * i], U[2 * i + 1]) > reach) continue;
      for (let e = first[i]; e < first[i + 1]; e++) { const j = nb[e]; if (S[j] >= 2) continue; const g = D[i] + Math.hypot(P[3 * i] - P[3 * j], P[3 * i + 1] - P[3 * j + 1], P[3 * i + 2] - P[3 * j + 2]); if (S[j] === 1 && g >= D[j]) continue; if (!S[j]) touched.push(j); S[j] = 1; D[j] = g; step(j, P[3 * i], P[3 * i + 1], P[3 * i + 2], N[3 * i], N[3 * i + 1], N[3 * i + 2], F, 6 * i, U[2 * i], U[2 * i + 1], q); U[2 * j] = q[0]; U[2 * j + 1] = q[1]; push(j, g); }
    }
    return { done: done.filter((i) => { if (D[i] < 1.42 * Math.hypot(U[2 * i], U[2 * i + 1]) + .022) return true; S[i] = 1; return false; }) };      // leave out places the map only reaches by a detour
  }

  lay(t) {
    t.mesh.material.uniforms.uMm.value.set(.001 / t.size, .001 * t.aspect / t.size); const size = t.size / (this.engine.scale || 1), h = size / t.aspect, reach = Math.hypot(size, h) / 2 * 1.12 + .012, { done } = this.unroll(t.at, reach), U = this.U, a = t.uv, c = Math.cos(t.angle), s = Math.sin(t.angle), I = this.body.index, S = this.state, D = this.D, P = this.body.position;
    for (const i of done) { const x = U[2 * i], y = U[2 * i + 1]; let u = (x * c + y * s) / size; const v = (y * c - x * s) / h; if (t.flip) u = -u; a[2 * i] = u + .5; a[2 * i + 1] = v + .5; }
    let n = 0; const J = t.index; t.own.fill(0);
    if (!this.byVertex) { const f = this.vf = new Uint32Array(this.body.count + 1); for (const v of I) f[v + 1]++; for (let i = 0; i < this.body.count; i++) f[i + 1] += f[i]; const at = Uint32Array.from(f), b = this.byVertex = new Uint32Array(I.length); for (let k = 0; k < I.length; k++) b[at[I[k]]++] = k - k % 3; }
    for (const i of done) for (let e = this.vf[i]; e < this.vf[i + 1]; e++) {
      const q = this.byVertex[e], x = I[q], y = I[q + 1], z = I[q + 2]; if (S[x] !== 2 || S[y] !== 2 || S[z] !== 2 || Math.min(x, y, z) !== i) continue;
      const u0 = Math.min(a[2 * x], a[2 * y], a[2 * z]), u1 = Math.max(a[2 * x], a[2 * y], a[2 * z]), v0 = Math.min(a[2 * x + 1], a[2 * y + 1], a[2 * z + 1]), v1 = Math.max(a[2 * x + 1], a[2 * y + 1], a[2 * z + 1]); if (u1 < -.05 || u0 > 1.05 || v1 < -.05 || v0 > 1.05) continue;
      const L = Math.hypot(P[3 * x] - P[3 * y], P[3 * x + 1] - P[3 * y + 1], P[3 * x + 2] - P[3 * y + 2]) + Math.hypot(P[3 * z] - P[3 * y], P[3 * z + 1] - P[3 * y + 1], P[3 * z + 2] - P[3 * y + 2]); if (Math.max((u1 - u0) * size, (v1 - v0) * h) > 2.2 * L + .001) continue;      // where a big picture meets itself behind an arm
      if (n + 3 > J.length) break; J[n++] = x; J[n++] = y; J[n++] = z; t.own[x] = t.own[y] = t.own[z] = 1;
    }
    const g = t.mesh.geometry; g.attributes.tuv.needsUpdate = true; g.index.needsUpdate = true; g.setDrawRange(0, n); this.engine.touch();
  }

  // ---------------------------------------------------------------- the list
  /** ink: canvas with transparency; at: result of pickAt or {point:[x,y,z]} on the original body. */
  add(ink, at, o = {}) {
    if (!at || this.items.length >= LIMITS.count) return null; const n = this.body.count, body = this.body.geometry, g = new T.BufferGeometry(); for (const k of ["position", "normal", "skinIndex", "skinWeight"]) g.setAttribute(k, body.attributes[k]);
    const uv = new Float32Array(2 * n), index = new Uint32Array(LIMITS.triangles * 3), own = new Uint8Array(n); g.setAttribute("tuv", new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(index, 1));
    const map = new T.CanvasTexture(ink); map.colorSpace = ""; map.anisotropy = 8; map.premultiplyAlpha = true; map.generateMipmaps = true; map.minFilter = T.LinearMipmapLinearFilter;
    const m = new T.ShaderMaterial({ vertexShader: SKINNED, uniforms: { map: { value: map }, uInk: { value: 1 }, uAge: { value: this.aged }, uMm: { value: new T.Vector2() }, uLift: { value: .00035 } }, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
      blending: T.CustomBlending, blendEquation: ADD, blendSrc: DST_COLOR, blendDst: ZERO, blendSrcAlpha: ZERO, blendDstAlpha: ONE,
      fragmentShader: INK });
    const mesh = this.body.mesh(g, m), t = { id: o.id || "t" + this.next++, name: o.name || "Tattoo", source: o.source || null, ink, uv, index, own, mesh, aspect: ink.width / ink.height, size: o.size || .12, angle: o.angle || 0, opacity: o.opacity === undefined ? .92 : o.opacity, flip: !!o.flip, at: null, has: (a, b, c) => own[a] && own[b] && own[c] };
    mesh.renderOrder = 2 + this.items.length; m.uniforms.uInk.value = t.opacity; this.items.push(t); this.engine.figure.add(mesh); this.place(t, at.point ? this.nearest(at.point) : at); return t;
  }
  place(t, at) { if (!at) return; t.at = { tri: at.tri, w: at.w }; this.lay(t); }
  /** `size` is the width; the limits are for the longer side. */
  set(t, o) { if (o.size !== undefined) { const k = Math.min(1, t.aspect); o.size = Math.max(LIMITS.min * k, Math.min(LIMITS.max * k, o.size)); } Object.assign(t, o); if (o.opacity !== undefined) t.mesh.material.uniforms.uInk.value = t.opacity; if (o.size !== undefined || o.angle !== undefined || o.flip !== undefined) this.lay(t); this.engine.touch(); }
  repaint(t, ink) { t.ink = ink; t.aspect = ink.width / ink.height; const old = t.mesh.material.uniforms.map.value, map = new T.CanvasTexture(ink); Object.assign(map, { colorSpace: "", anisotropy: 8, premultiplyAlpha: true, minFilter: T.LinearMipmapLinearFilter }); t.mesh.material.uniforms.map.value = map; old.dispose(); this.lay(t); }
  remove(t) { this.items = this.items.filter((x) => x !== t); this.engine.figure.remove(t.mesh); t.mesh.material.uniforms.map.value.dispose(); t.mesh.material.dispose(); this.drop(t.mesh.geometry); if (this.chosen === t) this.choose(null); this.items.forEach((x, i) => x.mesh.renderOrder = 2 + i); this.engine.touch(); }
  raise(t) { this.items = this.items.filter((x) => x !== t).concat(t); this.items.forEach((x, i) => x.mesh.renderOrder = 2 + i); this.engine.touch(); }
  drop(g) { g.deleteAttribute("position"); g.deleteAttribute("normal"); g.deleteAttribute("skinIndex"); g.deleteAttribute("skinWeight"); g.dispose(); }     // those buffers belong to the body
  choose(t) {
    if (this.outline) { this.engine.figure.remove(this.outline); this.outline = null; } this.chosen = t || null; if (!t) return this.engine.touch();
    this.frameMat.uniforms.uAspect.value.set(t.aspect, 1).multiplyScalar(1 / Math.max(t.aspect, 1)); this.outline = this.body.mesh(t.mesh.geometry, this.frameMat); this.outline.renderOrder = 40; this.engine.figure.add(this.outline); this.engine.touch();
  }
  /** The place on the original body, so it can be kept and found again. */
  point(t) { const B = this.body.base, I = this.body.index, o = [0, 0, 0]; for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) o[j] += t.at.w[k] * B[3 * I[t.at.tri + k] + j]; return o.map((x) => +x.toFixed(5)); }
  nearest([x, y, z]) {
    const B = this.body.base, I = this.body.index; let best = 1e9, r = null;
    for (let t = 0; t < I.length; t += 3) { const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2], mx = (B[a] + B[b] + B[c]) / 3 - x, my = (B[a + 1] + B[b + 1] + B[c + 1]) / 3 - y, mz = (B[a + 2] + B[b + 2] + B[c + 2]) / 3 - z, d = mx * mx + my * my + mz * mz; if (d < best) { best = d; r = t; } }
    const a = 3 * I[r], b = 3 * I[r + 1], c = 3 * I[r + 2], A = new T.Vector3(B[a], B[a + 1], B[a + 2]), e1 = new T.Vector3(B[b], B[b + 1], B[b + 2]).sub(A), e2 = new T.Vector3(B[c], B[c + 1], B[c + 2]).sub(A), p = new T.Vector3(x, y, z).sub(A), d11 = e1.dot(e1), d12 = e1.dot(e2), d22 = e2.dot(e2), p1 = p.dot(e1), p2 = p.dot(e2), q = d11 * d22 - d12 * d12 || 1; let s = Math.max(0, Math.min(1, (d22 * p1 - d12 * p2) / q)), w = Math.max(0, Math.min(1 - s, (d11 * p2 - d12 * p1) / q)); return { tri: r, w: [1 - s - w, s, w] };
  }
  /** How old the tattoos look (0..3, see INK). They get there within a second unless `now`. */
  setAge(id, now) { this.age = Math.max(0, AGES.findIndex((a) => a.id === id)); if (now) this.aged = this.age; this.ageing(); this.engine.touch(); }
  ageing() { for (const t of this.items) t.mesh.material.uniforms.uAge.value = this.aged; }
  update() { if (this.aged === this.age) return; const d = this.age - this.aged; this.aged = Math.abs(d) < .01 ? this.age : this.aged + d * .09; this.ageing(); }
  /** Called by the engine after the body changed shape. */
  follow() { this.posed = null; for (const t of this.items) this.lay(t); }
}
