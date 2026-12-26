/* The live avatar: scene, light, camera, idle motion. Used by the Tattoo try-on screen. */
import * as T from "../vendor/three.min.js";
import { Body, fetchPack } from "./model.js";
import { skinMaterial, clothMaterial, eyeMaterial, hairMaterial, nailMaterial } from "./materials.js";
import { loadHair, hairGeometry, lashGeometry, nailGeometry } from "./hair.js";
import { Clothes } from "./clothes.js";
import { DEFAULT_LOOK, colorOf, CATALOG, POSES } from "./catalog.js";

export const VIEWS = {
  full: { at: [0, .905, 0], h: 2.02, yaw: 18 }, body: { at: [0, 1.05, 0], h: 1.25, yaw: 18 }, face: { at: [0, 1.580, .02], h: .335, yaw: 14 }, hair: { at: [0, 1.555, 0], h: .50, yaw: 28 },
  chest: { at: [0, 1.27, 0], h: .62, yaw: 8 }, back: { at: [0, 1.20, 0], h: .80, yaw: 180 }, hips: { at: [0, .90, 0], h: .62, yaw: 180 },
  armL: { at: [.215, 1.13, 0], h: .66, yaw: 70 }, armR: { at: [-.215, 1.13, 0], h: .66, yaw: -70 }, legs: { at: [0, .45, 0], h: 1.05, yaw: 24 }, hand: { at: [.250, .790, .055], h: .27, yaw: 60, bone: "handL" }
};
const LID = .10;      // how far the upper lids rest over the eye
const rad = (d) => d * Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t;

export class AvatarEngine {
  constructor(canvas, base) {
    this.canvas = canvas; this.baseUrl = base || "avatar/";
    const r = this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false, powerPreference: "high-performance" });
    r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.0; r.outputColorSpace = T.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(22, 1, .05, 30);
    this.view = { at: new T.Vector3(...VIEWS.full.at), h: VIEWS.full.h, yaw: rad(VIEWS.full.yaw), pitch: 0 }; this.goal = { at: this.view.at.clone(), h: this.view.h, yaw: this.view.yaw, pitch: 0 };
    this.lights(); this.time = 0; this.still = 0; this.blink = 2; this.frames = 0; this.shapes = {}; this.running = false; this.look = { x: 0, y: 0 };
    this.layers = []; this.joints = Object.fromEntries(Object.entries(POSES[0].at).map(([k, v]) => [k, [...v]])); this.stance = POSES[0]; this.posing = 0;
  }

  lights() {
    const s = new T.Scene(), box = (w, h, x, y, z, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: new T.Color("#d9d2cf").multiplyScalar(.62), side: T.BackSide })));
    box(7, 7, -6, 6, 7, "#fff3e6", 5.2); box(5, 8, 9, 2, 4, "#e6ecff", 1.7); box(3, 9, 7, 3, -8, "#ffe3d2", 4.0); box(3, 9, -8, 3, -7, "#f3eeff", 2.4); box(14, 14, 0, -8, 0, "#c98f78", .55);
    const p = new T.PMREMGenerator(this.renderer); this.scene.environment = p.fromScene(s, .035).texture; this.scene.environmentIntensity = .54; p.dispose();
    const key = this.key = new T.DirectionalLight("#fff3e8", 2.15); key.position.set(-1.6, 3.6, 3.2); key.target.position.set(0, .9, 0); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 9; key.shadow.intensity = .42; key.shadow.normalBias = .004; key.shadow.bias = -.0004; Object.assign(key.shadow.camera, { left: -.95, right: .95, top: 1.35, bottom: -1.35, near: 1.5, far: 7.5 });
    this.scene.add(key, key.target);
    const rim = new T.DirectionalLight("#ffdcc8", 1.2); rim.position.set(2.4, 2.2, -2.8); this.scene.add(rim);
    const rim2 = new T.DirectionalLight("#f0ecff", .5); rim2.position.set(-2.8, 1.8, -2.2); this.scene.add(rim2);
    this.fill = new T.DirectionalLight("#fff1ea", .42); this.scene.add(this.fill);                 // a soft light that stays with the viewer
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"), q = g.createRadialGradient(128, 128, 6, 128, 128, 126);
    q.addColorStop(0, "rgba(40,20,12,.50)"); q.addColorStop(.45, "rgba(40,20,12,.20)"); q.addColorStop(1, "rgba(40,20,12,0)"); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
    const f = new T.Mesh(new T.PlaneGeometry(1.15, .85), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); f.rotation.x = -Math.PI / 2; f.position.y = .0005; this.scene.add(f);
  }

  async load() {
    const body = this.body = await Body.load(this.baseUrl), I = body.info;
    body.geometry.setAttribute("chest", new T.BufferAttribute(body.chest(.0915, 1.2630), 3));
    this.skin = skinMaterial(I); this.cloth = clothMaterial();
    const root = this.figure = new T.Group(); root.add(body.root); this.scene.add(root);
    this.skinMesh = body.mesh(body.geometry, this.skin); this.skinMesh.castShadow = this.skinMesh.receiveShadow = true; root.add(this.skinMesh);
    this.clothMesh = body.mesh(this.clothGeometry(), this.cloth); this.clothMesh.receiveShadow = true; root.add(this.clothMesh);
    this.eyeMat = eyeMaterial(); this.eyes = [1, -1].map((s) => { const m = new T.Mesh(new T.SphereGeometry(1, 48, 32), this.eyeMat); m.userData.side = s; body.bones.head.add(m); return m; });
    this.hairMat = hairMaterial(); this.nailMat = nailMaterial(); this.lashMat = new T.MeshBasicMaterial({ color: "#1a100c", side: T.DoubleSide });
    this.clothes = new Clothes(this); this.pose(0); this.placeEyes();
    return this;
  }

  /** Everything about the person at once. Only what changed is rebuilt. */
  async setLook(look) {
    const old = this.applied || {}, L = this.look_ = { ...DEFAULT_LOOK, ...look }, ch = (k) => JSON.stringify(old[k]) !== JSON.stringify(L[k]), U = this.skin.userData.uniforms, set = (u, hex) => u.value.set(hex);
    this.applied = JSON.parse(JSON.stringify(L));
    if (ch("shape") || ch("height")) this.setShape(L.shape, L.height);
    const tone = CATALOG.skin.find((s) => s.id === L.skin) || CATALOG.skin[3], hair = colorOf("hairColor", L.hairColor), tips = L.hairTips ? colorOf("hairColor", L.hairTips) : hair;
    set(U.uSkin, tone.color); set(U.uWarm, tone.warm); U.uFreckles.value = L.freckles;
    const man = L.shape.male || 0; U.uMan.value = Math.max(0, Math.min(1, (man - .6) / .25)); set(U.uNipple, tone.lip); U.uLipA.value = L.lips ? .80 : .42 - .24 * man; set(U.uLip, L.lips ? colorOf("lips", L.lips) : tone.lip); if (L.lips) U.uLip.value.multiplyScalar(.72); U.uLipGloss.value = L.gloss ? 1 : .3; U.uBlushA.value = L.blush ? .62 : .16; set(U.uBlush, L.blush ? colorOf("blush", L.blush) : tone.warm);
    U.uShadowA.value = L.shadow ? .8 : 0; if (L.shadow) set(U.uShadow, colorOf("shadow", L.shadow)); U.uLiner.value = L.liner ? 1 : 0;
    const brow = CATALOG.brows.find((b) => b.id === L.brows) || CATALOG.brows[0]; U.uBrowShape.value.set(...brow.shape); U.uBrow.value.set(hair).lerp(new T.Color("#1c110b"), .55);
    set(this.hairMat.userData.uniforms.uHair, hair); set(this.hairMat.userData.uniforms.uTips, tips); this.hairMat.userData.uniforms.uMix.value = L.hairTips ? 1 : 0;
    U.uScalpColor.value.set(hair).multiplyScalar(.55); U.uScalp.value = L.hair === "bald" ? 0 : L.hair === "buzz" ? .90 : 1;
    set(this.eyeMat.userData.uniforms.uIris, colorOf("eyes", L.eyes));
    const C = this.cloth.userData.uniforms; C.uTop.value = L.top && !L.wearTop ? 1 : 0; C.uBottom.value = L.bottom && !L.wearBottom ? 1 : 0; C.uBoxer.value = (L.shape.male || 0) > .5 ? 1 : 0; set(C.uCloth, colorOf("cloth", L.cloth)); this.clothMesh.visible = !!(C.uTop.value || C.uBottom.value);
    const fabric = (id) => ({ color: colorOf("fabric", id), denim: /denim|night/.test(id) }); this.clothes.wear(L.wearTop, L.wearBottom, { top: fabric(L.topColor), bottom: fabric(L.bottomColor) });
    if (ch("lashes")) { this.take("lash"); const q = CATALOG.lashes.find((x) => x.id === L.lashes); if (q && q.length) { const g = lashGeometry(this.body.info, q), e = this.body.info.eye.centre; this.put("lash", g, this.lashMat, ...this.body.bind(g.attributes.position.array, (x, y, z) => Math.hypot(Math.abs(x) - e[0], y - e[1], z - e[2]) < .021)); this.parts.lash.userData.worn.lash = true; } }
    if (ch("nailShape") || ch("nailLength")) { this.take("nails"); this.body.shape({}); const g = nailGeometry(this.body.info, 0, L.nailShape, L.nailLength); this.put("nails", g, this.nailMat, ...this.body.bind(g.attributes.position.array, (x, y) => y < .84 && Math.abs(x) > .2), true); this.setShape(L.shape, L.height); }
    const NU = this.nailMat.userData.uniforms, fin = ["gloss", "matte", "glitter", "chrome", "french", "ombre"].indexOf(L.nailFinish); set(NU.uNail, L.nails ? colorOf("nails", L.nails) : tone.nail); NU.uFinish.value = L.nails ? fin : 0;
    this.nailMat.roughness = fin === 1 && L.nails ? .72 : fin === 3 && L.nails ? .16 : .24; this.nailMat.clearcoat = fin === 1 && L.nails ? 0 : 1; this.nailMat.metalness = fin === 3 && L.nails ? .95 : 0;
    this.touch();
    if (ch("beard")) {
      const q = CATALOG.beard.find((x) => x.id === L.beard) || CATALOG.beard[0]; U.uBeard.value = q.skin; U.uLash.value = q.lip;
      if (!q.grown) this.take("beard"); else { const p = await loadHair(this.baseUrl, "beard_" + q.id); if (this.look_.beard === q.id) { const h = hairGeometry(p); this.take("beard"); this.put("beard", h.geometry, this.hairMat, h.bindId, h.bindWeight, true); } }
      this.touch();
    }
    if (ch("hair")) {
      const want = L.hair; if (want === "bald" || want === "buzz") this.take("hair");
      else { const p = await loadHair(this.baseUrl, want); if (this.look_.hair !== want) return; const h = hairGeometry(p); this.take("hair"); this.put("hair", h.geometry, this.hairMat, h.bindId, h.bindWeight, true); }
      this.touch();
    }
  }
  put(name, g, mat, id, w, shadow) { const m = this.body.mesh(g, mat); m.userData.worn = this.body.wear(g, id, w); m.receiveShadow = true; m.castShadow = !!shadow; this.figure.add(m); (this.parts = this.parts || {})[name] = m; }
  take(name) { const m = this.parts && this.parts[name]; if (!m) return; this.body.drop(m.userData.worn); this.figure.remove(m); m.geometry.dispose(); delete this.parts[name]; }

  /** Only the triangles that can ever be covered by underwear. */
  clothGeometry() {
    const g = this.body.geometry, B = this.body.base, I = this.body.index, keep = [], bi = g.attributes.skinIndex.array, bw = g.attributes.skinWeight.array, arm = (v) => { let s = 0; for (let k = 0; k < 4; k++) if (bi[4 * v + k] > 5 && bi[4 * v + k] !== 8 && bi[4 * v + k] < 11) s += bw[4 * v + k]; return s > 60; };
    for (let t = 0; t < I.length; t += 3) { let k = 0; for (let c = 0; c < 3; c++) { const v = 3 * I[t + c], x = Math.abs(B[v]), y = B[v + 1]; if (y > .66 && y < 1.48 && x < .20 && !arm(I[t + c])) k++; } if (k === 3) keep.push(I[t], I[t + 1], I[t + 2]); }
    const o = new T.BufferGeometry(); for (const n of ["position", "normal", "rest", "ao", "skinIndex", "skinWeight"]) o.setAttribute(n, g.attributes[n]);
    o.setIndex(new T.BufferAttribute(new Uint32Array(keep), 1)); return o;
  }

  /** `cm` is how tall the person is; the whole figure is scaled to it, so sizes on the skin are real centimetres. */
  setHeight(cm) { this.tall = cm; this.scale = cm / 100 / (this.body.tall + this.body.lift); this.figure.scale.setScalar(this.scale); }
  setShape(values, cm = this.tall || 168) { this.shapes = { ...values }; this.body.shape(this.shapes); this.setHeight(cm); if (this.viewing === "full") this.setView("full"); this.placeEyes(); for (const l of this.layers) l.follow && l.follow(); this.touch(); }
  placeEyes() {
    const e = this.body.info.eye, s = this.shapes, h = this.body.info.joints.head, r = e.r * (1 + .10 * (s.eye_size || 0) - .05 * (s.male || 0));
    for (const m of this.eyes) { m.position.set(m.userData.side * (e.centre[0] + .0012 * (s.face_w || 0) + .0006 * (s.male || 0)) - h[0], e.centre[1] - h[1], e.centre[2] - .001 * (s.male || 0) - h[2]); m.scale.setScalar(r); }
    this.body.lids(this.eyes.map((m) => ({ y: m.position.y + h[1] + this.body.lift, z: m.position.z + h[2] })));
  }

  /** Change how the figure stands; it moves there within half a second unless `now`. */
  stand(id, now) {
    const p = POSES.find((x) => x.id === id) || POSES[0]; if (p === this.stance && !now) return; this.stance = p; this.posing = 1; if (now) { this.posing = 0; for (const k in p.at) this.joints[k] = [...p.at[k]]; if (this.body) this.pose(this.time, this.still); } this.touch();
  }
  /** Idle motion on top of the stance: breathing and small shifts of weight. `k` 0 gives the resting frame used while placing a tattoo. */
  pose(t, k = 1, joints = this.joints) {
    const b = this.body.bones, s = (f, p = 0) => Math.sin(t * f + p) * k, br = s(1.5), add = { spine: [.35 * br, .5 * s(.6), .35 * s(.6)], chest: [-.6 * br, 0, 0], neck: [.2 * br, 0, 0], head: [1.0 * s(.5, 1), 2.2 * s(.37), .8 * s(.43, 2)], armL: [.5 * br, 0, .5 * br], armR: [.5 * br, 0, -.5 * br], foreL: [.6 * br, 0, 0], foreR: [.6 * br, 0, 0] };
    for (const n in joints) { const j = joints[n], a = add[n] || [0, 0, 0]; b[n].rotation.set(rad(j[0] + a[0]), rad(j[1] + a[1]), rad(j[2] + a[2])); }
    this.skin.userData.uniforms.uRaised.value = Math.max(0, Math.min(1, joints.armL[2] / 100)); b.chest.scale.setScalar(1 + .0022 * br); b.head.rotation.x += this.look.y * .35; b.head.rotation.y += this.look.x * .45;
  }
  /** Where a view written for the first stance goes in another one: the camera stays with the limb. */
  carry(v) {
    const b = this.body.bones[v.bone]; if (!b || this.stance === POSES[0]) return v; const world = (p) => { this.pose(0, 0, p.at); this.body.root.updateMatrixWorld(true); return b.matrixWorld.clone(); };
    const k = this.scale || 1, m = world(POSES[0]).invert().premultiply(world(this.stance)), at = new T.Vector3(v.at[0], v.at[1] + this.body.stretch(v.at[1]), v.at[2]).multiplyScalar(k).applyMatrix4(m).divideScalar(k), d = new T.Vector3(Math.sin(rad(v.yaw)), 0, Math.cos(rad(v.yaw))).transformDirection(m); this.pose(this.time, this.still); this.body.root.updateMatrixWorld(true);
    return { at: at.toArray(), held: true, h: v.h, yaw: Math.atan2(d.x, d.z) * 180 / Math.PI, pitch: Math.max(-20, Math.min(40, Math.asin(d.y) * 180 / Math.PI)) };
  }

  /** Views are written for the resting figure and follow the person's height. The whole figure is always seen from the same place, so taller looks taller. */
  setView(name, now) {
    let v = typeof name === "string" ? VIEWS[name] : name; if (v.bone && this.body) v = this.carry(v); const g = this.goal, k = this.scale || 1; this.viewing = typeof name === "string" ? name : null;
    if (name === "full") { g.h = Math.max(2.04, (this.tall || 168) / 100 * 1.09); g.at.set(0, g.h / 2 - .085, 0); } else { g.at.set(v.at[0] * k, (v.at[1] + (v.held ? 0 : this.body ? this.body.stretch(v.at[1]) : 0)) * k, v.at[2] * k); g.h = v.h * k; }
    let y = rad(v.yaw); while (y - this.view.yaw > Math.PI) y -= 2 * Math.PI; while (y - this.view.yaw < -Math.PI) y += 2 * Math.PI; g.yaw = y; g.pitch = rad(v.pitch || 0); if (now) { this.view.at.copy(g.at); Object.assign(this.view, { h: g.h, yaw: g.yaw, pitch: g.pitch }); } this.touch(); }
  /** Finish a camera move at once. */
  settle() { this.view.at.copy(this.goal.at); Object.assign(this.view, { h: this.goal.h, yaw: this.goal.yaw, pitch: this.goal.pitch }); this.aim(); }
  turn() { this.goal.yaw += Math.PI; this.touch(); }
  orbit(dx, dy) { this.goal.yaw -= dx * .0085; this.goal.pitch = Math.max(-.5, Math.min(.85, this.goal.pitch + dy * .005)); this.touch(); }
  zoom(k) { this.viewing = null; this.goal.h = Math.max(.16, Math.min(2.2, this.goal.h * k)); this.touch(); }
  pan(dx, dy) { const s = this.goal.h / this.canvas.clientHeight, y = this.goal.yaw; this.goal.at.x = Math.max(-.4, Math.min(.4, this.goal.at.x - dx * s * Math.cos(y))); this.goal.at.z = Math.max(-.2, Math.min(.2, this.goal.at.z + dx * s * Math.sin(y))); this.goal.at.y = Math.max(.05, Math.min(1.68 * (this.scale || 1), this.goal.at.y + dy * s)); this.viewing = null; this.touch(); }
  touch() { this.dirty = true; }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; const d = Math.min(window.devicePixelRatio || 1, 2);
    if (this.w === w && this.hh === h && this.d === d) return; this.w = w; this.hh = h; this.d = d;
    this.renderer.setPixelRatio(d); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.dirty = true;
  }
  aim(cam = this.camera, v = this.view) {
    const need = Math.max(v.h, v.h > 1.4 ? .62 / cam.aspect : 0), D = need / 2 / Math.tan(rad(cam.fov / 2)) + .06, c = Math.cos(v.pitch);
    cam.position.set(v.at.x + Math.sin(v.yaw) * c * D, v.at.y + Math.sin(v.pitch) * D, v.at.z + Math.cos(v.yaw) * c * D); cam.lookAt(v.at); cam.near = Math.max(.05, D - 1.4); cam.far = D + 3; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.fill.position.copy(cam.position).sub(v.at).normalize().multiplyScalar(3); this.fill.position.y += .8;
  }

  tick(dt) {
    const v = this.view, g = this.goal, a = 1 - Math.exp(-dt * 9); v.at.lerp(g.at, a); v.h = lerp(v.h, g.h, a); v.yaw = lerp(v.yaw, g.yaw, a); v.pitch = lerp(v.pitch, g.pitch, a);
    this.still = this.hold || this.calm ? Math.max(0, this.still - dt * 4) : Math.min(1, this.still + dt * 2); this.time += dt;
    // the head turns a little towards the viewer, the eyes a little more
    let y = v.yaw % (2 * Math.PI); if (y > Math.PI) y -= 2 * Math.PI; if (y < -Math.PI) y += 2 * Math.PI; const front = Math.max(0, 1 - Math.abs(y) / 1.5) * this.still;
    this.look.x = lerp(this.look.x, Math.max(-.5, Math.min(.5, y)) * front, a * .35); this.look.y = lerp(this.look.y, -v.pitch * front * .4, a * .35);
    if (this.posing) { const q = 1 - Math.exp(-dt * 8); let far = 0; for (const n in this.joints) for (let c = 0; c < 3; c++) { const w = this.stance.at[n][c], d = w - this.joints[n][c]; far = Math.max(far, Math.abs(d)); this.joints[n][c] = Math.abs(d) < .02 ? w : this.joints[n][c] + d * q; } if (far < .02) this.posing = 0; }
    this.pose(this.time, this.still);
    for (const e of this.eyes) { e.rotation.y = this.look.x * .55 + e.userData.side * -.03; e.rotation.x = this.look.y * .4 + .01; }
    this.blink -= dt; if (this.blink < 0) this.blink = 2.5 + Math.random() * 3.5;
    const b = this.blink < .16 && this.still > .9 ? Math.sin(this.blink / .16 * Math.PI) : 0; this.body.blink(Math.max(LID, b));
    this.aim(); for (const l of this.layers) l.update && l.update(this);
    this.renderer.render(this.scene, this.camera); this.frames++;
  }
  start() { if (this.running) return; this.running = true; let last = performance.now(); const f = (n) => { if (!this.running) return; if (!this.canvas.isConnected) return this.dispose(); this.resize(); if (this.w) this.tick(Math.min(.05, (n - last) / 1000)); last = n; requestAnimationFrame(f); }; requestAnimationFrame(f); }
  stop() { this.running = false; }

  /** A still picture of the current view. */
  snapshot(w, h, background) {
    const r = this.renderer, cam = this.camera.clone(); cam.aspect = w / h; this.aim(cam); const d = r.getPixelRatio(); r.setPixelRatio(1); r.setSize(w, h, false);
    r.render(this.scene, cam); const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); if (background) { const q = g.createLinearGradient(0, 0, 0, h); background.forEach((s, i) => q.addColorStop(i / (background.length - 1), s)); g.fillStyle = q; g.fillRect(0, 0, w, h); }
    g.drawImage(r.domElement, 0, 0); r.setPixelRatio(d); this.w = 0; this.resize(); return c;
  }
  dispose() { this.running = false; this.renderer.dispose(); this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); this.renderer.forceContextLoss(); }
}
