/* The Tattoo try-on screen: panel with tabs under a live avatar. Mounted by js/beta-tryon.js. */
import { AvatarEngine } from "./engine.js";
import { Tattoos, LIMITS, readPicture, paperOf, inkOf } from "./tattoo.js";
import { CATALOG, DEFAULT_LOOK, PRESETS } from "./catalog.js";
import { FLASH, drawFlash } from "./flash.js";
import { readLook, writeLook, forgetLook, putPicture, getPicture, keepPictures } from "./store.js";

const HERE = new URL(".", import.meta.url), DATA = new URL("../../avatar/", HERE).href;
const TABS = [["tattoo", "Tattoo"], ["body", "Body"], ["skin", "Skin"], ["face", "Face"], ["hair", "Hair"], ["makeup", "Makeup"], ["nails", "Nails"], ["wear", "Underwear"]];
const VIEW = { body: "full", skin: "body", face: "face", hair: "hair", makeup: "face", nails: "hand", wear: "body" };
const PLACES = [["Upper arm", { at: [.205, 1.25, 0], h: .46, yaw: 72 }], ["Forearm", { at: [.255, .99, .01], h: .42, yaw: 40 }], ["Chest", { at: [0, 1.30, 0], h: .52, yaw: 6 }], ["Back", { at: [0, 1.22, 0], h: .66, yaw: 180 }], ["Ribs", { at: [.08, 1.10, 0], h: .46, yaw: 62 }], ["Belly", { at: [0, 1.05, 0], h: .46, yaw: 4 }], ["Hip", { at: [.09, .90, 0], h: .46, yaw: 128 }], ["Bum", { at: [0, .90, 0], h: .52, yaw: 180 }], ["Thigh", { at: [.10, .66, 0], h: .50, yaw: 34 }], ["Calf", { at: [.09, .33, 0], h: .46, yaw: 150 }], ["Neck", { at: [0, 1.46, 0], h: .30, yaw: 172 }], ["Hand", "hand"]];
const BODY = [["male", "Build", "soft", "broad", 0, 1], ["weight", "Weight", "slim", "full", -1, 1, .6], ["muscle", "Muscle", "", "", 0, 1], ["shoulders", "Shoulders"], ["bust", "Chest"], ["waist", "Waist"], ["hips", "Hips"], ["glutes", "Bum"], ["arms", "Arms"], ["legs", "Legs"]];
const FACE = [["face_w", "Face width"], ["jaw", "Jaw"], ["chin", "Chin"], ["cheek", "Cheekbones"], ["eye_size", "Eye size"], ["eye_tilt", "Eye tilt"], ["nose_w", "Nose width"], ["nose_l", "Nose length"], ["nose_b", "Nose bridge"], ["lips", "Lip fullness"], ["mouth_w", "Mouth width"]];
const PEOPLE = [["female", "Woman"], ["male", "Man"], ["neutral", "Neutral"]];
const UNDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5 4 9l4 4"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>';
const TURN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="13" rx="9" ry="4"/><path d="m14 20-3-3 3-2.6"/><path d="M12 9V3"/></svg>';
const FIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="4.6" r="2"/><path d="M12 8v7M7.5 10.5 12 9l4.5 1.5M9.5 21l2.5-6 2.5 6"/></svg>';
const FLIP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18"/><path d="M8.5 7 3 17h5.5zM15.5 7 21 17h-5.5z"/></svg>';
const HAIR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="4.5" r="2.3"/><path d="M6 20v-6a6 6 0 0 1 12 0v6"/><path d="M6 14c3 0 5-1.5 6-3.5 1 2 3 3.5 6 3.5"/></svg>';
const LONG = ["long_straight", "long_waves", "curls_long", "lob", "bob", "ponytail"];      // styles that cover the neck, back or chest
const clone = (x) => JSON.parse(JSON.stringify(x));

export async function mount(el, A, MF) {
  const icon = MF.icon, esc = A.esc, stage = el.querySelector(".av-stage"), canvas = stage.querySelector("canvas"), body = el.querySelector(".av-body"), tabs = el.querySelector(".av-tabs"), side = el.querySelector(".av-side"), panel = el.querySelector(".av-panel");
  const saved = readLook(); let look = { ...clone(DEFAULT_LOOK), ...(saved ? saved.look : {}) }, begun = !!saved, tab = "tattoo", place = -1, tied = true, busy = false, past = [], now = null;
  const worn = () => begun && tab === "tattoo" && tied && LONG.includes(look.hair) ? { ...look, hair: "bun_high" } : look;      // tied up while a tattoo is being placed
  const engine = new AvatarEngine(canvas, DATA); window.MFAVATAR = engine;
  engine.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (canvas.isConnected && engine.running) { engine.stop(); el.dispatchEvent(new CustomEvent("av-fail")); } });
  await engine.load(); if (!canvas.isConnected) return engine.dispose();
  const tattoos = new Tattoos(engine); engine.resize(); engine.setView(begun ? "body" : "full", true); await engine.setLook(worn()); if (!canvas.isConnected) return engine.dispose();

  // ---------------------------------------------------------------- state, undo, saving
  function state() { return { look: clone(look), tattoos: tattoos.items.map((t) => ({ source: t.source, black: !!t.black, name: t.name, point: tattoos.point(t), size: +t.size.toFixed(4), angle: +t.angle.toFixed(4), opacity: +t.opacity.toFixed(2), flip: t.flip })) }; }
  function files(s) { return s.tattoos.map((t) => t.source.file).filter(Boolean); }
  function commit() { const s = state(); if (JSON.stringify(s) === JSON.stringify(now)) return; past.push(now); if (past.length > 40) past.shift(); now = s; save(); buttons(); }
  function save() { if (begun && !writeLook(now) && !save.told) { save.told = true; A.toast("Your avatar can't be saved in this browser", "shield"); } }
  async function undo() { if (!past.length || busy) return; busy = true; const s = past.pop(); try { look = clone(s.look); await engine.setLook(worn()); await restore(s.tattoos); now = s; save(); draw(); } finally { busy = false; buttons(); } }
  async function paint(source, black) { const c = source.flash ? drawFlash(source.flash, 768) : await getPicture(source.file); return c && inkOf(c, { cut: !!source.cut, black }); }
  async function restore(list) {
    const made = []; for (const t of list || []) { const ink = await paint(t.source, t.black).catch(() => null); if (ink) made.push([ink, t]); } if (!canvas.isConnected) return;
    tattoos.choose(null); for (const t of tattoos.items.slice()) tattoos.remove(t); for (const [ink, t] of made) { const x = tattoos.add(ink, { point: t.point }, t); if (x) x.black = t.black; }
  }
  let pending = 0; function show() { if (!pending) pending = requestAnimationFrame(() => { pending = 0; engine.setLook(worn()).catch(() => A.toast("This hairstyle didn't load. Check your connection.", "x")); }); }

  // ---------------------------------------------------------------- panel
  function slider(key, label, value, min, max, lo = "", hi = "", text = "") { const mid = min < 0 && max > 0; return `<label class="av-row"><span>${label}</span><input type="range" min="${min}" max="${max}" step="1" value="${Math.round(value)}" data-range="${key}" class="${mid ? "mid" : ""}" style="${fill(value, min, max)}"${lo ? ` aria-description="${lo} to ${hi}"` : ""}>${text === "" ? "" : `<output>${text}</output>`}</label>`; }
  function fill(v, min, max) { const p = (v - min) / (max - min) * 100, z = min < 0 && max > 0 ? -min / (max - min) * 100 : 0; return `--a:${Math.min(p, z)}%;--b:${Math.max(p, z)}%`; }
  function sliders(list) { return list.map(([k, l, lo, hi, min = -1, max = 1]) => slider("shape." + k, l, (look.shape[k] || 0) * 100, min * 100, max * 100, lo, hi)).join(""); }
  const none = (key) => `<button class="av-dot none" data-pick="${key}:" aria-label="None" title="None">${icon("x")}</button>`;
  const dots = (key, list, off) => `<div class="av-dots hscroll">${off ? none(key) : ""}${list.map((c) => `<button class="av-dot" data-pick="${key}:${c.id}" style="--c:${c.color}" aria-label="${c.name}" title="${c.name}"></button>`).join("")}</div>`;
  const chips = (key, list) => `<div class="av-chips hscroll">${list.map((c) => `<button class="chip sm" data-pick="${key}:${c.id}">${c.name}</button>`).join("")}</div>`;
  const flag = (key, label, sub) => `<button class="av-flag" data-flag="${key}" role="switch"><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ""}</span><i class="tg"></i></button>`;
  const cap = (t) => `<h3 class="av-cap">${t}</h3>`;
  const reset = (keys) => `<button class="link av-reset" data-reset="${keys}">Reset these</button>`;
  const PAGE = {
    start: () => `<div class="av-start"><h2>Who are we drawing on?</h2><p>Pick a starting point. Everything can be changed later.</p><div class="av-people">${PEOPLE.map(([id, name]) => `<button data-person="${id}"><img src="${DATA}look/${id}.webp" alt="" width="96" height="120"><b>${name}</b></button>`).join("")}</div></div>`,
    tattoo: () => {
      const t = tattoos.chosen; if (t) return `<div class="av-tools"><b class="grow">${esc(t.name)}</b><button data-do="flip" aria-label="Mirror" title="Mirror">${FLIP}</button><button data-do="copy" aria-label="Duplicate" title="Duplicate">${icon("plus")}</button><button data-do="remove" aria-label="Remove" title="Remove">${icon("x")}</button><button class="ok" data-do="done" aria-label="Done" title="Done">${icon("check")}</button></div>` +
        slider("t.size", "Size", t.size * 1000, LIMITS.min * 1000, LIMITS.max * 1000, "", "", cm(t)) + slider("t.angle", "Turn", deg(t), -180, 180, "", "", deg(t) + "°") + slider("t.opacity", "Ink", t.opacity * 100, 20, 100, "", "", Math.round(t.opacity * 100) + "%") +
        flag("t.black", "Black ink only") + (t.source.file ? flag("t.cut", "Remove paper", "For a sketch on a white sheet") : "") + `<p class="av-hint">Drag it on the body to move it. Two fingers change size and angle.</p>`;
      return `<div class="av-chips hscroll">${PLACES.map(([n], i) => `<button class="chip sm${i === place ? " on" : ""}" data-place="${i}">${n}</button>`).join("")}</div><div class="av-flash hscroll"><label class="add">${icon("image")}<small>Upload</small><input type="file" accept="image/png,image/jpeg,image/webp" hidden></label>${FLASH.map((f) => `<button data-flash="${f.id}" aria-label="${f.name}" title="${f.name}"></button>`).join("")}</div>` +
        (tattoos.items.length ? `<button class="btn av-book" data-do="book">Show it to a tattoo artist</button>` : `<p class="av-hint">Pick a spot, then tap a design. Your own sketch works too: PNG, JPEG or WebP, up to 12 MB.</p>`);
    },
    body: () => `<div class="av-chips">${PEOPLE.map(([id, n]) => `<button class="chip sm" data-person="${id}">${n}</button>`).join("")}</div>` + sliders(BODY) + reset("body"),
    skin: () => cap("Tone") + dots("skin", CATALOG.skin) + slider("freckles", "Freckles", look.freckles * 100, 0, 100),
    face: () => cap("Eyes") + dots("eyes", CATALOG.eyes) + cap("Brows") + chips("brows", CATALOG.brows) + sliders(FACE) + reset("face"),
    hair: () => `<div class="av-hair hscroll">${CATALOG.hair.map((h) => `<button data-pick="hair:${h.id}"><img src="${DATA}look/${h.id}.webp" alt="" width="68" height="68" loading="lazy"><small>${h.name}</small></button>`).join("")}</div>` + cap("Colour") + dots("hairColor", CATALOG.hairColor) + cap("Tips") + dots("hairTips", CATALOG.hairColor, true),
    makeup: () => cap("Lips") + dots("lips", CATALOG.lips, true) + flag("gloss", "Lip gloss") + cap("Eyeshadow") + dots("shadow", CATALOG.shadow, true) + flag("liner", "Eyeliner") + cap("Lashes") + chips("lashes", CATALOG.lashes) + cap("Blush") + dots("blush", CATALOG.blush, true),
    nails: () => cap("Colour") + dots("nails", CATALOG.nails, true) + cap("Shape") + chips("nailShape", CATALOG.nailShape) + slider("nailLength", "Length", look.nailLength * 100, 0, 100) + cap("Finish") + chips("nailFinish", CATALOG.nailFinish),
    wear: () => flag("top", "Top") + flag("bottom", "Bottom") + cap("Colour") + dots("cloth", CATALOG.cloth) + `<p class="av-hint">Take it off to place a tattoo underneath. The figure is a smooth mannequin without intimate details.</p>`
  };
  const cm = (t) => Math.round(t.size * 100) + " cm", deg = (t) => { let d = Math.round(-t.angle * 180 / Math.PI) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
  function draw() {
    const keep = body.scrollTop, strips = [...body.querySelectorAll(".hscroll")].map((s) => s.scrollLeft), same = body.dataset.page === page(); body.dataset.page = page();
    panel.classList.toggle("first", !begun); tabs.innerHTML = TABS.map(([id, n]) => `<button role="tab" aria-selected="${id === tab}" class="${id === tab ? "on" : ""}" data-page="${id}">${n}</button>`).join("");
    body.innerHTML = begun ? PAGE[tab]() : PAGE.start(); if (same) { body.scrollTop = keep; body.querySelectorAll(".hscroll").forEach((s, i) => { s.scrollLeft = strips[i] || 0; }); }
    body.querySelectorAll("[data-flash]").forEach((b) => { b.append(thumb(b.dataset.flash)); }); marks(); buttons();
  }
  function page() { return begun ? tab + (tab === "tattoo" && tattoos.chosen ? "+" : "") : "start"; }
  function thumb(id) { const src = thumb[id] || (thumb[id] = drawFlash(id, 144)), c = document.createElement("canvas"); c.width = c.height = 144; c.getContext("2d").drawImage(src, 0, 0); return c; }
  function marks() {
    body.querySelectorAll("[data-pick]").forEach((b) => { const [k, v] = b.dataset.pick.split(":"), on = (look[k] || "") === v; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    body.querySelectorAll("[data-flag]").forEach((b) => { const k = b.dataset.flag, t = tattoos.chosen, on = k === "t.black" ? t.black : k === "t.cut" ? t.source.cut : look[k]; b.querySelector(".tg").classList.toggle("on", !!on); b.setAttribute("aria-checked", !!on); });
  }
  function buttons() { stage.classList.toggle("begun", begun); side.innerHTML = `<button class="iconbtn" data-do="undo" aria-label="Undo" title="Undo"${past.length ? "" : " disabled"}>${UNDO}</button>${begun && tab === "tattoo" && LONG.includes(look.hair) ? `<button class="iconbtn${tied ? " on" : ""}" data-do="tie" aria-pressed="${tied}" aria-label="Tie hair up" title="Tie hair up">${HAIR}</button>` : ""}<button class="iconbtn" data-do="turn" aria-label="Turn around" title="Turn around">${TURN}</button><button class="iconbtn" data-do="fit" aria-label="Whole body" title="Whole body">${FIT}</button>`; }
  function open(id) { tab = id; show(); if (id !== "tattoo") { tattoos.choose(null); engine.setView(VIEW[id]); place = -1; } draw(); const b = tabs.querySelector(".on"); if (b) tabs.scrollTo({ left: b.offsetLeft - tabs.clientWidth / 2 + b.clientWidth / 2, behavior: "smooth" }); body.scrollTop = 0; }
  function choose(t) { tattoos.choose(t); if (tab !== "tattoo") { tab = "tattoo"; show(); } draw(); }
  async function person(id) {
    const first = !begun, keep = { skin: look.skin, hairColor: look.hairColor, eyes: look.eyes }; look = { ...clone(first ? DEFAULT_LOOK : look), ...clone(PRESETS[id]), ...(first ? {} : keep) }; begun = true; await engine.setLook(first ? { ...look, hair: LONG.includes(look.hair) ? "bun_high" : look.hair } : worn());
    if (first) { past = []; now = state(); save(); tab = "tattoo"; place = 0; engine.setView(PLACES[0][1]); draw(); } else { commit(); draw(); }
  }

  // ---------------------------------------------------------------- tattoos
  async function add(source, name, size) {
    if (busy) return; if (tattoos.items.length >= LIMITS.count) return A.toast("That's " + LIMITS.count + " tattoos. Remove one to add another.", "x"); busy = true;
    try {
      const ink = await paint(source, false); if (!ink) return A.toast("This picture looks empty. Try another one.", "x");
      engine.settle(); let at = null; for (const [u, v] of [[.5, .5], [.5, .42], [.42, .5], [.58, .5], [.5, .62]]) if ((at = tattoos.pickAt(u, v))) break;
      if (!at) { engine.setView(PLACES[0][1], true); at = tattoos.pickAt(.5, .5); } const t = tattoos.add(ink, at, { source, name, size: ink.width >= ink.height ? size : size * ink.width / ink.height }); if (!t) return; choose(t); commit();
    } finally { busy = false; }
  }
  async function upload(file) {
    try { const pic = await readPicture(file), key = await putPicture(pic); await add({ file: key, cut: !!paperOf(pic) }, "Your design", .12); }
    catch (e) { A.toast(e.message || "This picture can't be opened.", "x"); }
  }
  function picture() {
    const t = tattoos.chosen, css = getComputedStyle(document.documentElement); tattoos.choose(null); const c = engine.snapshot(900, 1200, [css.getPropertyValue("--bg").trim() || "#fff9f6", css.getPropertyValue("--soft").trim() || "#ffe9e2"]); if (t) tattoos.choose(t); return c.toDataURL("image/jpeg", .9);
  }
  function book() {
    const src = picture(), P = MF.PEOPLE, artists = (window.MFC ? window.MFC.MASTERS : []).filter((k) => P[k].cat && P[k].cat.indexOf("Tattoo") >= 0);
    A.sheet(`<h2>Take it to an artist</h2><p class="sub" style="margin:0 0 12px">This picture goes with your booking as a reference.</p><img class="av-shot" src="${src}" alt="Your avatar with the tattoo"><div class="stack">${artists.slice(0, 1).map((k) => `<button class="btn" data-artist="${k}">Book with ${esc(P[k].short || P[k].name)}</button>`).join("")}<a class="btn ghost" download="morfana-tattoo.jpg" href="${src}">Save picture</a></div>${artists.length > 1 ? `<h3 class="av-cap">Or another artist</h3><div class="av-chips hscroll av-more">${artists.slice(1).map((k) => `<button class="chip sm" data-artist="${k}">${esc(P[k].short || P[k].name)}</button>`).join("")}</div>` : ""}`, (sh, close) => {
      sh.addEventListener("click", (e) => { const b = e.target.closest("[data-artist]"); if (!b) return; close(); const before = A.S.bk; A.startBooking(b.dataset.artist, null); if (A.S.bk && A.S.bk !== before) A.S.bk.photos.push(src); });
    });
  }

  // ---------------------------------------------------------------- events: panel
  tabs.addEventListener("click", (e) => { const b = e.target.closest("[data-page]"); if (b) open(b.dataset.page); });
  el.querySelector(".av-grab").addEventListener("click", () => { const m = panel.classList.toggle("min"); el.querySelector(".av-grab").setAttribute("aria-expanded", !m); });
  const act = async (what) => {
    const t = tattoos.chosen;
    if (what === "undo") return undo(); if (what === "turn") { const g = engine.goal; engine.setView({ at: g.at.toArray(), h: g.h, yaw: g.yaw * 180 / Math.PI + 180 }); return; } if (what === "tie") { tied = !tied; show(); return buttons(); } if (what === "fit") { place = -1; engine.setView("full"); if (tab === "tattoo" && !t) draw(); return; } if (what === "book") return book(); if (!t) return;
    if (what === "done") { choose(null); return commit(); } if (what === "remove") { tattoos.remove(t); draw(); return commit(); } if (what === "flip") { tattoos.set(t, { flip: !t.flip }); return commit(); }
    if (what === "copy") { if (tattoos.items.length >= LIMITS.count) return A.toast("That's " + LIMITS.count + " tattoos. Remove one to add another.", "x"); const p = tattoos.point(t); p[1] -= t.size * .5; const c = tattoos.add(t.ink, { point: p }, { source: clone(t.source), name: t.name, size: t.size, angle: t.angle, opacity: t.opacity, flip: t.flip }); if (c) { c.black = t.black; choose(c); commit(); } }
  };
  side.addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (b) act(b.dataset.do); });
  el.addEventListener("click", (e) => { if (e.target.closest("[data-shot]")) book(); });
  body.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.do) return act(d.do); if (d.person) return person(d.person); if (d.flash) { const f = FLASH.find((x) => x.id === d.flash); return add({ flash: f.id }, f.name, f.size); }
    if (d.place) { place = +d.place; engine.setView(PLACES[place][1]); body.querySelectorAll("[data-place]").forEach((x) => x.classList.toggle("on", x === b)); return; }
    if (d.pick) { const [k, v] = d.pick.split(":"); look[k] = v || null; if (k === "nails" && v && look.nailLength < .1) look.nailLength = .1; show(); marks(); return commit(); }
    if (d.flag) { const t = tattoos.chosen; if (d.flag.startsWith("t.")) { if (d.flag === "t.black") t.black = !t.black; else t.source = { ...t.source, cut: !t.source.cut }; const ink = await paint(t.source, t.black); if (ink && tattoos.items.includes(t)) { tattoos.repaint(t, ink); if (tattoos.chosen === t) tattoos.choose(t); } } else { look[d.flag] = !look[d.flag]; show(); } marks(); return commit(); }
    if (d.reset) { for (const [k] of d.reset === "body" ? BODY : FACE) if (k !== "male") delete look.shape[k]; show(); draw(); return commit(); }
  });
  body.addEventListener("input", (e) => {
    const i = e.target, k = i.dataset.range; if (!k) return; const v = +i.value; i.style.cssText = fill(v, +i.min, +i.max); const out = i.parentElement.querySelector("output"), t = tattoos.chosen;
    if (k === "t.size") tattoos.set(t, { size: v / 1000 }); else if (k === "t.angle") tattoos.set(t, { angle: -v * Math.PI / 180 }); else if (k === "t.opacity") tattoos.set(t, { opacity: v / 100 });
    else if (k.startsWith("shape.")) { look.shape[k.slice(6)] = v / 100; show(); } else { look[k] = v / 100; show(); }
    if (out) out.textContent = k === "t.size" ? cm(t) : k === "t.angle" ? v + "°" : v + "%";
  });
  body.addEventListener("change", (e) => { if (e.target.type === "file") { const f = e.target.files[0]; e.target.value = ""; if (f) upload(f); } else if (e.target.dataset.range) commit(); });

  // ---------------------------------------------------------------- events: the figure
  const pts = new Map(); let g = null; const uv = (x, y) => { const r = canvas.getBoundingClientRect(); return [(x - r.left) / r.width, (y - r.top) / r.height]; }, scale = () => canvas.clientWidth / (canvas.getBoundingClientRect().width || 1);
  const spot = (t) => { const v = engine.camera.position.clone().set(0, 0, 0), P = tattoos.posed || (tattoos.posed = engine.body.posed()), I = engine.body.index; for (let k = 0; k < 3; k++) { const q = 3 * I[t.at.tri + k]; v.x += t.at.w[k] * P[q]; v.y += t.at.w[k] * P[q + 1]; v.z += t.at.w[k] * P[q + 2]; } v.project(engine.camera); return [(v.x + 1) / 2, (1 - v.y) / 2]; };
  function begin() {
    const [a, b] = [...pts.values()]; if (!b) { const [u, v] = uv(a.x, a.y), t = tab === "tattoo" ? tattoos.hit(tattoos.pickAt(u, v)) : null; g = { x: a.x, y: a.y, t, moved: 0, at: performance.now(), one: true }; if (t) { engine.hold = true; const s = spot(t); g.off = [s[0] - u, s[1] - v]; } return; }
    const t = g && g.t || null; g = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, a: Math.atan2(b.y - a.y, b.x - a.x), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, t, size: t && t.size, angle: t && t.angle, moved: 99 };
  }
  canvas.addEventListener("pointerdown", (e) => { if (e.button > 0) return; canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size < 3) begin(); });
  canvas.addEventListener("pointermove", (e) => {
    const p = pts.get(e.pointerId); if (!p) { if (e.pointerType === "mouse" && tab === "tattoo") hover(e); return; } const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (!g) return; const k = scale();
    if (g.one) { g.moved += Math.hypot(dx, dy); if (g.t) { if (g.moved > 4) { if (tattoos.chosen !== g.t) choose(g.t); g.to = [p.x, p.y]; if (!g.raf) g.raf = requestAnimationFrame(() => { if (!g || !g.to) return; g.raf = 0; const [u, v] = uv(...g.to), at = tattoos.pickAt(u + g.off[0], v + g.off[1]); if (at) tattoos.place(g.t, at); }); } } else engine.orbit(dx * k, dy * k); return; }
    const [a, b] = [...pts.values()]; if (!b) return; const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, an = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    if (g.t) tattoos.set(g.t, { size: g.size * d / g.d, angle: g.angle - (an - g.a) }); else { engine.zoom(g.d / d); g.d = d; engine.pan((mx - g.mx) * k, (my - g.my) * k); g.mx = mx; g.my = my; }
  });
  function finish(e) {
    if (!pts.delete(e.pointerId)) return; const was = g; if (pts.size) { g = null; if (pts.size === 1) { const [p] = pts.values(); g = { x: p.x, y: p.y, t: null, moved: 99, one: true }; } if (was && was.t) { draw(); commit(); } return; }
    g = null; engine.hold = !!engine.calm; if (!was) return; const tap = was.one && was.moved <= 6 && performance.now() - was.at < 400;
    if (tap && e.type === "pointerup") { if (was.t) choose(was.t); else if (tattoos.chosen) choose(null); } else if (was.t) { if (tattoos.chosen !== was.t) choose(was.t); else draw(); commit(); }
  }
  canvas.addEventListener("pointerup", finish); canvas.addEventListener("pointercancel", finish);
  let hovered = 0; function hover(e) { if (hovered) return; hovered = requestAnimationFrame(() => { hovered = 0; const [u, v] = uv(e.clientX, e.clientY); canvas.style.cursor = tattoos.items.length && tattoos.hit(tattoos.pickAt(u, v)) ? "move" : "grab"; }); }
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); engine.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0025)); }, { passive: false });
  canvas.addEventListener("keydown", (e) => {
    const t = tattoos.chosen, s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (s) { e.preventDefault(); if (t) { tattoos.posed = null; const [u, v] = spot(t), at = tattoos.pickAt(u + s[0] * .012, v + s[1] * .012); if (at) { tattoos.place(t, at); clearTimeout(spot.later); spot.later = setTimeout(commit, 400); } } else engine.orbit(-s[0] * 24, -s[1] * 24); }
    else if (e.key === "+" || e.key === "=") engine.zoom(.88); else if (e.key === "-") engine.zoom(1.14); else if ((e.key === "Delete" || e.key === "Backspace") && t) act("remove"); else if (e.key === "Escape" && t) act("done"); else if (e.key === "z" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); undo(); }
  });

  // ---------------------------------------------------------------- begin
  engine.start(); await restore(saved ? saved.tattoos : []); if (!canvas.isConnected) return engine.dispose(); now = state(); keepPictures(files(now)); draw(); stage.classList.add("ready");
  return { engine, tattoos, state, forget() { forgetLook(); keepPictures([]); } };
}
