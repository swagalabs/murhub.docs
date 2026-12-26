/* The Tattoo try-on screen: panel with tabs under a live avatar. Mounted by js/beta-tryon.js. */
import { AvatarEngine } from "./engine.js";
import { Tattoos, LIMITS, AGES, readPicture, paperOf, inkOf } from "./tattoo.js";
import { CATALOG, DEFAULT_LOOK, PRESETS, FIGURES, POSES } from "./catalog.js";
import { Sizes } from "./sizes.js";
import { drawFlash } from "./flash.js";
import { beforeAfter, film, canFilm } from "./film.js";
import { readLook, writeLook, forgetLook, putPicture, getPicture, keepPictures } from "./store.js";
import { openPhoto, photoFiles } from "./photo.js";

const HERE = new URL(".", import.meta.url), DATA = new URL("../../avatar/", HERE).href;
const TABS = [["tattoo", "Tattoo"], ["body", "Body"], ["pose", "Pose"], ["skin", "Skin"], ["face", "Face"], ["hair", "Hair"], ["makeup", "Makeup"], ["nails", "Nails"], ["wear", "Clothes"]];
const VIEW = { body: "full", pose: "full", skin: "body", face: "face", hair: "hair", makeup: "face", nails: "hand", wear: "full" };
/* name, camera, and how the figure stands there when it differs from the chosen pose */
const PLACES = [["Upper arm", { at: [.205, 1.25, 0], h: .46, yaw: 72, bone: "armL" }], ["Forearm", { at: [.255, .99, .01], h: .42, yaw: 40, bone: "foreL" }], ["Inner arm", { at: [.205, 1.24, 0], h: .46, yaw: -35, bone: "armL" }, "up"], ["Chest", { at: [0, 1.30, 0], h: .52, yaw: 6 }], ["Back", { at: [0, 1.22, 0], h: .66, yaw: 180 }], ["Ribs", { at: [.07, 1.13, 0], h: .50, yaw: 62 }, "up"], ["Belly", { at: [0, 1.05, 0], h: .46, yaw: 4 }], ["Hip", { at: [.09, .90, 0], h: .46, yaw: 128 }], ["Bum", { at: [0, .90, 0], h: .52, yaw: 180 }], ["Thigh", { at: [.10, .66, 0], h: .50, yaw: 34 }], ["Calf", { at: [.09, .33, 0], h: .46, yaw: 150 }], ["Neck", { at: [0, 1.46, 0], h: .30, yaw: 172 }], ["Hand", "hand"]];
/* slider, label, measurement shown next to it, lowest, highest */
const SIZE = [["weight", "Weight", "kilos", -1, 3], ["bust", "Chest", "chest"], ["waist", "Waist", "waist"], ["hips", "Hips", "hips"]];
const MORE = [["male", "Build", "", 0, 1], ["muscle", "Muscle", "", 0, 1], ["shoulders", "Shoulders"], ["belly", "Belly"], ["glutes", "Bum"], ["arms", "Upper arms", "arm"], ["forearms", "Forearms", "forearm"], ["legs", "Thighs", "thigh"], ["calves", "Calves", "calf"], ["neck", "Neck"], ["legLength", "Leg length"]];
const TALL = [145, 205];
const SPOTS = [.5, .62, .38, .72, .28, .82, .18].flatMap((v) => [.5, .57, .43, .64, .36].map((u) => [u, v]));
const FACE = [["face_w", "Face width"], ["jaw", "Jaw"], ["chin", "Chin"], ["cheek", "Cheekbones"], ["eye_size", "Eye size"], ["eye_tilt", "Eye tilt"], ["nose_w", "Nose width"], ["nose_l", "Nose length"], ["nose_b", "Nose bridge"], ["lips", "Lip fullness"], ["mouth_w", "Mouth width"], ["smile", "Smile", "", "", 0, 1], ["ears", "Ears"]];
const PEOPLE = [["female", "Woman"], ["male", "Man"], ["neutral", "Neutral"]];
const UNDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5 4 9l4 4"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>';
const TURN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="13" rx="9" ry="4"/><path d="m14 20-3-3 3-2.6"/><path d="M12 9V3"/></svg>';
const FIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="4.6" r="2"/><path d="M12 8v7M7.5 10.5 12 9l4.5 1.5M9.5 21l2.5-6 2.5 6"/></svg>';
const FLIP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18"/><path d="M8.5 7 3 17h5.5zM15.5 7 21 17h-5.5z"/></svg>';
const SHIRT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 7l2 5 2.5-1V20h9v-9l2.5 1 2-5-6-3a3 3 0 0 1-6 0z"/></svg>';
const HAIR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="4.5" r="2.3"/><path d="M6 20v-6a6 6 0 0 1 12 0v6"/><path d="M6 14c3 0 5-1.5 6-3.5 1 2 3 3.5 6 3.5"/></svg>';
const man = (d) => `<svg viewBox="0 0 48 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="24" cy="10" r="5.5"/><path d="${d}"/></svg>`;
const POSE = { relaxed: man("M24 21v17M24 22c-6 1-7 6-7 16M24 22c6 1 7 6 8 16M24 38l-5 20M24 38l5 20"), open: man("M24 21v17M24 22 10 37M24 22l14 15M24 38l-6 20M24 38l6 20"), hip: man("M24 21v17M24 22 12 29l9 7M24 22c6 1 7 6 8 16M24 38l-6 20M24 38l5 20"), up: man("M24 21v17M24 22c-6 1-7 6-7 16M24 22l13-7-5-11M24 38l-5 20M24 38l5 20") };
const LONG = ["long_straight", "long_waves", "curls_long", "lob", "bob", "ponytail"];      // styles that cover the neck, back or chest
const clone = (x) => JSON.parse(JSON.stringify(x));

/** `wish` is the id of an artist's design the person came here to try, `onPhoto` opens it on their photo. */
export async function mount(el, A, MF, wish, onPhoto) {
  const icon = MF.icon, esc = A.esc, stage = el.querySelector(".av-stage"), canvas = stage.querySelector("canvas"), body = el.querySelector(".av-body"), tabs = el.querySelector(".av-tabs"), side = el.querySelector(".av-side"), panel = el.querySelector(".av-panel"), times = el.querySelector(".av-times");
  const saved = readLook(), D = window.MFD; if (saved && !saved.look.height) saved.look.height = (saved.look.shape || {}).male > .75 ? 180 : 168; let look = { ...clone(DEFAULT_LOOK), ...(saved ? saved.look : {}) }, begun = !!saved, tab = "tattoo", place = -1, tied = true, dressed = false, busy = false, past = [], now = null, sizes = null;
  /** What is shown now: while a tattoo is being placed the hair is tied up and the clothes are off; the body and the skin are shown without clothes too. */
  const worn = () => { const work = begun && tab === "tattoo" && !dressed; return { ...look, ...(work && tied && LONG.includes(look.hair) ? { hair: "bun_high" } : {}), ...(!begun || work || tab === "body" || tab === "skin" ? { wearTop: null, wearBottom: null } : {}) }; };
  const stance = () => begun && tab === "tattoo" && place >= 0 && PLACES[place][2] || look.pose;      // an arm goes up while its ribs are being looked at
  const wear = (l = worn()) => { engine.stand(stance()); tattoos && tattoos.setAge(look.age); return engine.setLook(l); }, aimAt = (v, now) => { engine.stand(stance(), now); engine.setView(v, now); };
  let tattoos = null; const engine = new AvatarEngine(canvas, DATA); window.MFAVATAR = engine;
  engine.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (canvas.isConnected && engine.running) { engine.stop(); el.dispatchEvent(new CustomEvent("av-fail")); } });
  await engine.load(); if (!canvas.isConnected) return engine.dispose();
  tattoos = new Tattoos(engine); tattoos.setAge(look.age, true); engine.resize(); aimAt(begun ? "body" : "full", true); await wear(); if (!canvas.isConnected) return engine.dispose();

  // ---------------------------------------------------------------- state, undo, saving
  function state() { return { look: clone(look), tattoos: tattoos.items.map((t) => ({ source: t.source, black: !!t.black, name: t.name, point: tattoos.point(t), size: +t.size.toFixed(4), angle: +t.angle.toFixed(4), opacity: +t.opacity.toFixed(2), flip: t.flip })) }; }
  function files(s) { return s.tattoos.map((t) => t.source.file).filter(Boolean); }
  function commit() { const s = state(); if (JSON.stringify(s) === JSON.stringify(now)) return; past.push(now); if (past.length > 40) past.shift(); now = s; save(); buttons(); }
  function save() { if (begun && !writeLook(now) && !save.told) { save.told = true; A.toast("Your avatar can't be saved in this browser", "shield"); } }
  async function undo() { if (!past.length || busy) return; busy = true; const s = past.pop(); try { look = clone(s.look); await wear(); await restore(s.tattoos); now = s; save(); draw(); } finally { busy = false; buttons(); } }
  async function paint(source, black) { const c = source.flash ? drawFlash(source.flash, 768) : await getPicture(source.file); return c && inkOf(c, { cut: !!source.cut, black }); }
  async function restore(list) {
    const made = []; for (const t of list || []) { const ink = await paint(t.source, t.black).catch(() => null); if (ink) made.push([ink, t]); } if (!canvas.isConnected) return;
    tattoos.choose(null); for (const t of tattoos.items.slice()) tattoos.remove(t); for (const [ink, t] of made) { const x = tattoos.add(ink, { point: t.point }, t); if (x) x.black = t.black; }
  }
  let pending = 0; function show() { if (!pending) pending = requestAnimationFrame(() => { pending = 0; wear().catch(() => A.toast("This hairstyle didn't load. Check your connection.", "x")); numbers(); }); }

  // ---------------------------------------------------------------- real sizes
  function numbers() { const list = body.querySelectorAll("[data-size]"); if (!list.length) return; if (!sizes) sizes = new Sizes(engine); list.forEach((i) => { if (i !== document.activeElement) i.value = Math.round(i.dataset.size === "height" ? look.height : sizes.read(i.dataset.size)); }); }
  function sync() { body.querySelectorAll("[data-range]").forEach((i) => { const k = i.dataset.range, v = k === "height" ? look.height : k.startsWith("shape.") ? (look.shape[k.slice(6)] || 0) * 100 : null; if (v === null) return; i.value = Math.round(v); i.style.cssText = fill(+i.value, +i.min, +i.max); }); }
  /** Typed sizes stay as typed: a new one moves its own slider, then the others are brought back to theirs. */
  function fit(name, want) {
    if (!sizes) sizes = new Sizes(engine); const all = look.fit = { ...look.fit, ...(name ? { [name]: want } : {}) }, rows = [...SIZE, ...MORE].filter((r) => r[2] && all[r[2]] != null); let far = null;
    engine.setHeight(look.height);
    for (let pass = 0; pass < 4; pass++) { let moved = false; for (const [slider, , key, lo = -1, hi = 1] of rows) { if (all[key] == null) continue; engine.body.shape(look.shape); if (Math.abs(sizes.read(key) - all[key]) < .4) continue; const r = sizes.solve(key, all[key], look.shape, slider, lo, hi); look.shape = { ...look.shape, [slider]: r.value }; moved = true; if (!r.reached) { if (key === name) far = r; delete all[key]; } } if (!moved) break; }
    engine.applied.shape = null; return far;
  }
  function typed(i) {
    const k = i.dataset.size, v = parseFloat(i.value.replace(",", ".")); if (!isFinite(v) || v <= 0) return show();
    if (k === "height") { look.height = Math.round(Math.max(TALL[0], Math.min(TALL[1], v))); if (look.height !== Math.round(v)) A.toast(`Height goes from ${TALL[0]} to ${TALL[1]} cm`, "x"); fit(); }
    else { const far = fit(k, v), unit = k === "kilos" ? "kg" : "cm"; if (far) A.toast(`For this figure it goes from ${Math.ceil(far.min)} to ${Math.floor(far.max)} ${unit}`, "x"); }
    show(); sync(); commit();
  }

  // ---------------------------------------------------------------- panel
  function slider(key, label, value, min, max, lo = "", hi = "", text = "") { const mid = min < 0 && max > 0; return `<label class="av-row"><span>${label}</span><input type="range" min="${min}" max="${max}" step="1" value="${Math.round(value)}" data-range="${key}" class="${mid ? "mid" : ""}" style="${fill(value, min, max)}"${lo ? ` aria-description="${lo} to ${hi}"` : ""}>${text === "" ? "" : `<output>${text}</output>`}</label>`; }
  function fill(v, min, max) { const p = (v - min) / (max - min) * 100, z = min < 0 && max > 0 ? -min / (max - min) * 100 : 0; return `--a:${Math.min(p, z)}%;--b:${Math.max(p, z)}%`; }
  function sliders(list) { return list.map(([k, l, lo, hi, min = -1, max = 1]) => slider("shape." + k, l, (look.shape[k] || 0) * 100, min * 100, max * 100, lo, hi)).join(""); }
  /* a slider with the real measurement next to it; type your own and the figure follows */
  function measure([k, l, size, min = -1, max = 1]) { const v = (look.shape[k] || 0) * 100; return size ? row("shape." + k, l, v, min * 100, max * 100, size, size === "kilos" ? "kg" : "cm") : slider("shape." + k, l, v, min * 100, max * 100); }
  function row(key, label, v, min, max, size, unit) { return `<div class="av-row"><span>${label}</span><input type="range" min="${min}" max="${max}" step="1" value="${Math.round(v)}" data-range="${key}" class="${min < 0 ? "mid" : ""}" style="${fill(v, min, max)}" aria-label="${label}"><span class="av-num"><input data-size="${size}" inputmode="decimal" autocomplete="off" maxlength="5" aria-label="${label}, ${unit}"><small>${unit}</small></span></div>`; }
  const none = (key) => `<button class="av-dot none" data-pick="${key}:" aria-label="None" title="None">${icon("x")}</button>`;
  const dots = (key, list, off) => `<div class="av-dots hscroll">${off ? none(key) : ""}${list.map((c) => `<button class="av-dot" data-pick="${key}:${c.id}" style="--c:${c.color}" aria-label="${c.name}" title="${c.name}"></button>`).join("")}</div>`;
  const chips = (key, list) => `<div class="av-chips hscroll">${list.map((c) => `<button class="chip sm" data-pick="${key}:${c.id}">${c.name}</button>`).join("")}</div>`;
  const flag = (key, label, sub) => `<button class="av-flag" data-flag="${key}" role="switch"><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ""}</span><i class="tg"></i></button>`;
  const cap = (t) => `<h3 class="av-cap">${t}</h3>`;
  const reset = (keys) => `<button class="link av-reset" data-reset="${keys}">Reset these</button>`;
  const PAGE = {
    start: () => `<div class="av-start"><h2>Who are we drawing on?</h2><p>Pick a starting point. Everything can be changed later.</p><div class="av-people">${PEOPLE.map(([id, name]) => `<button data-person="${id}"><img src="${DATA}look/${id}.webp" alt="" width="96" height="120"><b>${name}</b></button>`).join("")}</div><button class="link av-reset" data-mode="photo">Or use a photo of your arm or leg</button></div>`,
    tattoo: () => {
      const t = tattoos.chosen, d = t && design(t); if (t) return `<div class="av-tools"><b class="grow">${esc(t.name)}${d ? `<small>${esc(MF.PEOPLE[d.by].short)} · €${d.price}</small>` : ""}</b><button data-do="flip" aria-label="Mirror" title="Mirror">${FLIP}</button><button data-do="copy" aria-label="Duplicate" title="Duplicate">${icon("plus")}</button><button data-do="remove" aria-label="Remove" title="Remove">${icon("x")}</button><button class="ok" data-do="done" aria-label="Done" title="Done">${icon("check")}</button></div>` +
        slider("t.size", "Size", long(t) * 1000, LIMITS.min * 1000, LIMITS.max * 1000, "", "", cm(t)) + slider("t.angle", "Turn", deg(t), -180, 180, "", "", deg(t) + "°") + slider("t.opacity", "Ink", t.opacity * 100, 20, 100, "", "", Math.round(t.opacity * 100) + "%") +
        flag("t.black", "Black ink only") + (t.source.file ? flag("t.cut", "Remove paper", "For a sketch on a white sheet") : "") + `<p class="av-hint">Drag it on the body to move it. Two fingers change size and angle.</p>`;
      return `<div class="av-chips hscroll">${PLACES.map(([n], i) => `<button class="chip sm${i === place ? " on" : ""}" data-place="${i}">${n}</button>`).join("")}</div><div class="av-flash hscroll"><label class="add">${icon("image")}<small>Upload</small><input type="file" accept="image/png,image/jpeg,image/webp" hidden></label>${designs().map((f) => `<button data-design="${f.id}" aria-label="${esc(f.name)} by ${esc(MF.PEOPLE[f.by].short)}"><canvas data-dz="${f.id}" width="144" height="144" aria-hidden="true"></canvas><small>${esc(MF.PEOPLE[f.by].short)}</small></button>`).join("")}</div>` +
        (tattoos.items.length ? `<button class="btn av-book" data-do="book">${offer()}</button>` : `<p class="av-hint">Pick a spot, then tap an artist’s design. Your own sketch works too.</p>`);
    },
    body: () => `<div class="av-chips">${PEOPLE.map(([id, n]) => `<button class="chip sm" data-person="${id}">${n}</button>`).join("")}</div>` + `<div class="av-chips hscroll">${FIGURES.map((f) => `<button class="chip sm soft" data-figure="${f.id}">${f.name}</button>`).join("")}</div>` + cap("My size") + row("height", "Height", look.height, TALL[0], TALL[1], "height", "cm") + SIZE.map(measure).join("") + `<p class="av-hint">Tap a number to type your own. Weight is estimated from the figure.</p>` + cap("Details") + MORE.map(measure).join("") + reset("body"),
    pose: () => `<div class="av-poses">${POSES.map((p) => `<button data-pose="${p.id}">${POSE[p.id]}<small>${p.name}</small></button>`).join("")}</div><p class="av-hint">Tattoos stay in place when the figure moves.</p>`,
    skin: () => cap("Tone") + dots("skin", CATALOG.skin) + slider("freckles", "Freckles", look.freckles * 100, 0, 100),
    face: () => cap("Eyes") + dots("eyes", CATALOG.eyes) + cap("Brows") + chips("brows", CATALOG.brows) + sliders(FACE) + reset("face"),
    hair: () => `<div class="av-hair hscroll">${CATALOG.hair.map((h) => `<button data-pick="hair:${h.id}"><img src="${DATA}look/${h.id}.webp" alt="" width="68" height="68" loading="lazy"><small>${h.name}</small></button>`).join("")}</div>` + cap("Colour") + dots("hairColor", CATALOG.hairColor) + cap("Tips") + dots("hairTips", CATALOG.hairColor, true) + cap("Beard") + chips("beard", CATALOG.beard),
    makeup: () => cap("Lips") + dots("lips", CATALOG.lips, true) + flag("gloss", "Lip gloss") + cap("Eyeshadow") + dots("shadow", CATALOG.shadow, true) + flag("liner", "Eyeliner") + cap("Lashes") + chips("lashes", CATALOG.lashes) + cap("Blush") + dots("blush", CATALOG.blush, true),
    nails: () => cap("Colour") + dots("nails", CATALOG.nails, true) + cap("Shape") + chips("nailShape", CATALOG.nailShape) + slider("nailLength", "Length", look.nailLength * 100, 0, 100) + cap("Finish") + chips("nailFinish", CATALOG.nailFinish),
    wear: () => cap("Top") + chips("wearTop", [{ id: "", name: "None" }, ...CATALOG.wearTop]) + dots("topColor", CATALOG.fabric) + cap("Bottom") + chips("wearBottom", [{ id: "", name: "None" }, ...CATALOG.wearBottom]) + dots("bottomColor", CATALOG.fabric) + `<p class="av-hint">Tattoos under clothes are hidden, as in real life. While you place one the clothes come off.</p>` + cap("Underwear") + flag("top", "Top") + flag("bottom", "Bottom") + dots("cloth", CATALOG.cloth) + `<p class="av-hint">Take it off to place a tattoo underneath. The figure is a smooth mannequin without intimate details.</p>`
  };
  const long = (t) => t.size / Math.min(1, t.aspect), cm = (t) => Math.max(1, Math.round(long(t) * 100)) + " cm", deg = (t) => { let d = Math.round(-t.angle * 180 / Math.PI) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
  function draw() {
    const keep = body.scrollTop, strips = [...body.querySelectorAll(".hscroll")].map((s) => s.scrollLeft), same = body.dataset.page === page(); body.dataset.page = page();
    panel.classList.toggle("first", !begun); tabs.innerHTML = TABS.map(([id, n]) => `<button role="tab" aria-selected="${id === tab}" class="${id === tab ? "on" : ""}" data-page="${id}">${n}</button>`).join("");
    body.innerHTML = begun ? PAGE[tab]() : PAGE.start(); if (same) { body.scrollTop = keep; body.querySelectorAll(".hscroll").forEach((s, i) => { s.scrollLeft = strips[i] || 0; }); }
    D.fill(body); numbers(); marks(); buttons();
  }
  function page() { return begun ? tab + (tab === "tattoo" && tattoos.chosen ? "+" : "") : "start"; }
  const design = (t) => t.source.design ? D.get(t.source.design) : null;
  /** Designs by the artist the person came from go first. */
  function designs() { const by = wish && D.get(wish) ? D.get(wish).by : null, l = D.all(); return by ? l.filter((d) => d.by === by).concat(l.filter((d) => d.by !== by)) : l; }
  function offer(items = tattoos.items) { const l = items.map(design), d = l.length === 1 && l[0]; return d ? `Book it with ${esc(MF.PEOPLE[d.by].short)} · €${d.price}` : l.some(Boolean) ? "Book it with the artist" : "Show it to a tattoo artist"; }
  function marks() {
    body.querySelectorAll("[data-pick]").forEach((b) => { const [k, v] = b.dataset.pick.split(":"), on = (look[k] || "") === v; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    body.querySelectorAll("[data-flag]").forEach((b) => { const k = b.dataset.flag, t = tattoos.chosen, on = k === "t.black" ? t.black : k === "t.cut" ? t.source.cut : look[k]; b.querySelector(".tg").classList.toggle("on", !!on); b.setAttribute("aria-checked", !!on); });
    body.querySelectorAll("[data-pose]").forEach((b) => { const on = b.dataset.pose === look.pose; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    body.querySelectorAll("[data-person]").forEach((b) => { const m = look.shape.male || 0; b.classList.toggle("on", begun && b.dataset.person === (m > .75 ? "male" : m > .25 ? "neutral" : "female")); });
    body.querySelectorAll("[data-figure]").forEach((b) => { const s = { ...look.shape }; delete s.male; const f = FIGURES.find((x) => x.id === b.dataset.figure).shape, keys = [...SIZE, ...MORE].map((r) => r[0]).filter((k) => k !== "male"); b.classList.toggle("on", keys.every((k) => Math.abs((s[k] || 0) - (f[k] || 0)) < .005)); });
  }
  function buttons() { stage.classList.toggle("begun", begun); times.hidden = !(begun && tab === "tattoo" && tattoos.items.length); times.innerHTML = AGES.map((a) => `<button data-age="${a.id}" aria-pressed="${a.id === look.age}" class="${a.id === look.age ? "on" : ""}">${a.name}</button>`).join(""); side.innerHTML = `<button class="iconbtn" data-do="undo" aria-label="Undo" title="Undo"${past.length ? "" : " disabled"}>${UNDO}</button>${begun && tab === "tattoo" ? `<button class="iconbtn${dressed ? " on" : ""}" data-do="dress" aria-pressed="${dressed}" aria-label="With clothes" title="With clothes">${SHIRT}</button>` : ""}${begun && tab === "tattoo" && !dressed && LONG.includes(look.hair) ? `<button class="iconbtn${tied ? " on" : ""}" data-do="tie" aria-pressed="${tied}" aria-label="Tie hair up" title="Tie hair up">${HAIR}</button>` : ""}<button class="iconbtn" data-do="turn" aria-label="Turn around" title="Turn around">${TURN}</button><button class="iconbtn" data-do="fit" aria-label="Whole body" title="Whole body">${FIT}</button>`; }
  function open(id) { tab = id; show(); if (id !== "tattoo") { tattoos.choose(null); place = -1; aimAt(VIEW[id]); } draw(); const b = tabs.querySelector(".on"); if (b) tabs.scrollTo({ left: b.offsetLeft - tabs.clientWidth / 2 + b.clientWidth / 2, behavior: "smooth" }); body.scrollTop = 0; }
  function undress() { if (dressed) { dressed = false; show(); } }
  function choose(t) { if (t) undress(); tattoos.choose(t); if (tab !== "tattoo") { tab = "tattoo"; show(); } draw(); }
  choose.none = () => { if (tattoos.chosen) { tattoos.choose(null); draw(); } };
  async function person(id) {
    const first = !begun, keep = { skin: look.skin, hairColor: look.hairColor, eyes: look.eyes }; look = { ...clone(first ? DEFAULT_LOOK : look), ...clone(PRESETS[id]), ...(first ? {} : keep) }; begun = true; await wear(first ? { ...look, hair: LONG.includes(look.hair) ? "bun_high" : look.hair } : worn());
    if (first) { past = []; now = state(); save(); tab = "tattoo"; place = 0; aimAt(PLACES[0][1]); draw(); if (wish) await want(); } else { delete look.fit; commit(); draw(); }
  }

  // ---------------------------------------------------------------- tattoos
  async function add(source, name, size) {
    if (busy) return; if (tattoos.items.length >= LIMITS.count) return A.toast("That's " + LIMITS.count + " tattoos. Remove one to add another.", "x"); busy = true;
    try {
      undress(); const ink = await paint(source, false); if (!ink) return A.toast("This picture looks empty. Try another one.", "x");
      if (place < 0 && engine.goal.h > 1.1) { place = 0; aimAt(PLACES[0][1], true); }      // from far away the middle is the underwear, start with the arm
      engine.settle(); let at = null; let limb = null;
      const apart = (p) => { const a = tattoos.point({ at: p }); return tattoos.items.every((t) => Math.hypot(...tattoos.point(t).map((x, k) => x - a[k])) * engine.scale > (long(t) + size) * .45); };
      for (const [u, v] of SPOTS) { const p = tattoos.pickAt(u, v); if (!p) continue; if (!at) { at = p; limb = part(p).bone; } if (part(p).bone === limb && apart(p)) { at = p; break; } }      // the middle, or the nearest free spot on the same part of the body
      if (!at) { aimAt(PLACES[0][1], true); at = tattoos.pickAt(.5, .5); } const t = tattoos.add(ink, at, { source, name, size: ink.width >= ink.height ? size : size * ink.width / ink.height }); if (!t) return; choose(t); commit();
    } finally { busy = false; }
  }
  function want() { const d = D.get(wish); if (!d) return; tab = "tattoo"; if (place < 0) { place = 0; aimAt(PLACES[0][1]); } return addDesign(d); }
  function addDesign(d) { return add(d.flash ? { flash: d.flash, design: d.id } : { file: d.file, cut: d.cut, design: d.id }, d.name, d.cm / 100); }
  async function upload(file) {
    try { const pic = await readPicture(file), key = await putPicture(pic); await add({ file: key, cut: !!paperOf(pic) }, "Your design", .12); }
    catch (e) { A.toast(e.message || "This picture can't be opened.", "x"); }
  }
  /** The colours of the app for everything that is saved or shared. */
  function style() { const css = getComputedStyle(document.documentElement), v = (k, d) => css.getPropertyValue(k).trim() || d, bg = v("--bg", "#fff9f6"), hex = /^#[0-9a-f]{6}$/i.test(bg) ? bg : "#fff9f6"; return { colours: [bg, v("--soft", "#ffe9e2")], text: v("--text", "#2a211f"), accent: v("--p", "#ff6a4d"), second: v("--s", "#1e4b5f"), fade0: hex + "00", fade: hex, name: A.NAME }; }
  function picture() { const t = tattoos.chosen; tattoos.choose(null); const c = engine.snapshot(900, 1200, style().colours); if (t) tattoos.choose(t); return c.toDataURL("image/jpeg", .9); }
  const visible = (t) => { tattoos.posed = null; engine.aim(); const [u, v] = spot(t); return u > .1 && u < .9 && v > .08 && v < .92 && tattoos.hit(tattoos.pickAt(u, v)) === t; };
  /** A picture that shows this tattoo: the current view if it is in it, otherwise the camera goes there. */
  function pictureOf(t) {
    if (t && !visible(t)) { const g = engine.goal, s = facing(t); g.at.copy(s.at); g.h = s.h; g.yaw = s.yaw; g.pitch = 0; engine.viewing = null; engine.settle(); }
    return picture();
  }
  /** Straight in front of a tattoo. */
  function facing(t) {
    const P = engine.body.posed(), I = engine.body.index, v = [0, 1, 2].map((k) => { const q = 3 * I[t.at.tri + k]; return [P[q], P[q + 1], P[q + 2]]; }), a = v[1].map((x, c) => x - v[0][c]), b = v[2].map((x, c) => x - v[0][c]);
    return { at: engine.goal.at.clone().set(...v[0]), h: Math.max(.52, long(t) * 2.8), yaw: Math.atan2(a[1] * b[2] - a[2] * b[1], a[0] * b[1] - a[1] * b[0]) };
  }
  /** The vertex closest to a spot and the bone that moves it. */
  function part(at) { const B = engine.body, v = B.index[at.tri + at.w.indexOf(Math.max(...at.w))], g = B.geometry.attributes; let k = 0; for (let c = 1; c < 4; c++) if (g.skinWeight.array[4 * v + c] > g.skinWeight.array[4 * v + k]) k = c; return { v, bone: B.info.bones[g.skinIndex.array[4 * v + k]] }; }
  /** Where on the body a tattoo is, in words an artist would use. */
  function where(t) {
    const B = engine.body, { v, bone } = part(t.at), x = B.base[3 * v], y = B.base[3 * v + 1], front = B.baseNormal[3 * v + 2] > 0, s = x > 0 ? "left " : "right ", limb = bone.replace(/[LR]$/, "");
    if (limb === "arm") return s + (y > 1.30 ? "shoulder" : "upper arm"); if (limb === "fore") return s + "forearm"; if (limb === "hand") return s + "hand"; if (/^(neck|head)$/.test(bone)) return front ? "neck" : "back of the neck";
    if (y < .10) return s + "foot"; if (y < .46) return s + (front ? "shin" : "calf"); if (y < .80) return s + "thigh"; const mid = Math.abs(x) < .03 ? "" : s;
    if (!front) return y > 1.12 ? mid + "upper back" : y > .98 ? mid + "lower back" : s + "buttock"; return Math.abs(B.baseNormal[3 * v]) > .75 ? s + (y > 1 ? "ribs" : "hip") : y > 1.18 ? mid + "chest" : y > .93 ? mid + "belly" : s + "hip";
  }
  async function give(src) {
    const app = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.share; if (app) return app.postMessage(typeof src === "string" ? src : await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(src); }));      // inside the iPhone app (ios/)
    const b = typeof src === "string" ? await (await fetch(src)).blob() : src, f = new File([b], "morfana-tattoo." + ({ "video/mp4": "mp4", "video/webm": "webm" }[b.type] || "jpg"), { type: b.type || "image/jpeg" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; } }
    const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  /** Save, share or book what is on the avatar now. */
  async function book() {
    const clothed = dressed; if (dressed) { dressed = false; await wear(); buttons(); }      // the artist needs to see the tattoo
    const all = tattoos.items, src = pictureOf(all.some(visible) ? null : all[all.length - 1]), main = () => all.find(visible) || all[all.length - 1];
    handOver({
      all, src, where, cm, heading: all.length ? "Take it to the artist" : "Your avatar", text: all.length ? "This picture goes with your booking, so the artist sees the exact spot and size." : "", word: "Tried on my avatar", pictureOf: (t) => visible(t) ? src : pictureOf(t),
      both: all.length ? (look, title) => {
        const chosen = tattoos.chosen, v = engine.view, was = { h: v.h, yaw: v.yaw, pitch: v.pitch }, at = v.at.clone(), near = facing(main()); tattoos.choose(null); v.at.copy(near.at); Object.assign(v, { h: Math.max(.62, near.h), yaw: near.yaw, pitch: 0 });      // close to the tattoo, wherever the camera is now
        const c = beforeAfter((w, h, on) => { all.forEach((t) => { t.mesh.visible = on; }); return engine.snapshot(w, h, look.colours); }, look, title);
        v.at.copy(at); Object.assign(v, was); if (chosen) tattoos.choose(chosen); return c.toDataURL("image/jpeg", .9);
      } : null,
      film: canFilm() ? (out, title, progress) => {
        let f = null, off = false; const run = async () => { try { if (clothed) { dressed = true; await wear(); } if (off) throw new DOMException("stopped", "AbortError"); f = film(engine, tattoos, main() ? facing(main()) : null, out, style(), title, progress); return await f.done; } finally { if (clothed) { dressed = false; await wear(); } } };
        return { done: run(), stop() { off = true; if (f) f.stop(); } };
      } : null
    });
  }
  /** The sheet for sharing and booking, for the avatar and for the photo. `o`: all tattoos, src picture, where(t), cm(t), pictureOf(t), both(style, title) for before / after, film(canvas, title, progress) for a clip, and the words. */
  function handOver(o) {
    const { all, src } = o, P = MF.PEOPLE, mine = all.filter(design), once = mine.filter((t, i) => mine.findIndex((x) => x.source.design === t.source.design) === i), note = o.word + ": " + all.map((t) => `${t.name}, about ${o.cm(t)}, ${o.where(t)}`).join("; ") + ".";
    const artists = (window.MFC ? window.MFC.MASTERS : []).filter((k) => P[k].cat && P[k].cat.indexOf("Tattoo") >= 0);
    const how = once.length ? once.map((t) => { const d = design(t); return `<button class="av-offer" data-take="${all.indexOf(t)}"><img src="${P[d.by].av}" alt="" width="44" height="44"><span><b>${esc(d.name)} by ${esc(P[d.by].short)}</b><small>${esc(o.where(t))}, about ${o.cm(t)}</small></span><em>€${d.price}</em></button>`; }).join("") : "";
    let shared = src, clip = null, take = null; const only = once.length === 1 && all.length === 1 ? design(once[0]) : null, title = only ? `${only.name} by ${P[only.by].short}` : all.length === 1 ? all[0].name : all.length ? "My tattoo ideas" : "My avatar";
    A.sheet(`<h2>${o.heading}</h2>${o.text ? `<p class="sub" style="margin:0 0 12px">${o.text}</p>` : ""}<div class="av-kind" role="group" aria-label="What to share">${[["picture", "Picture"], ...(o.both ? [["both", "Before / after"]] : []), ...(o.film ? [["film", "Video"]] : [])].map(([k, n], i) => `<button data-kind="${k}" class="${i ? "" : "on"}" aria-pressed="${!i}">${n}</button>`).join("")}</div><div class="av-frame"><img class="av-shot" src="${src}" alt="${o.heading}"></div>${how}<div class="stack">${!how && all.length ? artists.slice(0, 1).map((k) => `<button class="btn" data-artist="${k}">Book with ${esc(P[k].short || P[k].name)}</button>`).join("") : ""}<button class="btn ghost" data-save>Save or share the picture</button></div>${!how && all.length && artists.length > 1 ? `<h3 class="av-cap">Or another artist</h3><div class="av-chips hscroll av-more">${artists.slice(1).map((k) => `<button class="chip sm" data-artist="${k}">${esc(P[k].short || P[k].name)}</button>`).join("")}</div>` : ""}`, (sh, close) => {
      const frame = sh.querySelector(".av-frame"), save = sh.querySelector("[data-save]"), still = (s, alt) => { shared = s; frame.innerHTML = `<img class="av-shot" src="${s}" alt="${alt}">`; save.disabled = false; save.textContent = "Save or share the picture"; };
      const play = (c) => { shared = c.blob; frame.innerHTML = '<video class="av-shot" autoplay loop muted playsinline></video>'; frame.firstChild.src = c.url; save.disabled = false; save.textContent = "Save or share the video"; };
      const present = async (k) => {
        if (take) { const t = take; take = null; t.stop(); await t.done.catch(() => {}); } sh.querySelectorAll("[data-kind]").forEach((b) => { const on = b.dataset.kind === k; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
        if (k === "picture") return still(src, o.heading); if (k === "both") return still(o.both(style(), title), "Before and after"); if (clip) return play(clip);
        frame.innerHTML = '<canvas class="av-shot"></canvas><div class="av-bar"><i></i></div>'; save.disabled = true; save.textContent = "Filming, about 8 seconds…"; const i = frame.querySelector("i"), mine = take = o.film(frame.querySelector("canvas"), title, (u) => { i.style.width = u * 100 + "%"; });
        try { const c = await mine.done; if (take === mine) take = null; if (!sh.isConnected) return; clip = { ...c, url: URL.createObjectURL(c.blob) }; play(clip); }
        catch (e) { if (take === mine) take = null; if (e.name !== "AbortError" && sh.isConnected) { console.error(e); A.toast("This phone can’t make videos here. The picture works.", "x"); present("picture"); } }
      };
      sh.addEventListener("click", (e) => {
        const kind = e.target.closest("[data-kind]"); if (kind) return present(kind.dataset.kind); if (e.target.closest("[data-save]")) return give(shared); const b = e.target.closest("[data-take]"); if (b) { const t = all[+b.dataset.take]; close(); return D.book(design(t), { photo: o.pictureOf(t), note }); }
        const w = e.target.closest("[data-artist]"); if (!w) return; close(); const go = () => { const before = A.S.bk; A.startBooking(w.dataset.artist, null); if (A.S.bk && A.S.bk !== before) { A.S.bk.photos.push(src); A.S.bk.comment = note; } }; if (!A.needAuth("Sign up to book", go)) go();
      });
    });
  }

  // ---------------------------------------------------------------- on a photo
  let photo = null; const pill = (on) => `<div class="av-mode" role="group" aria-label="Where to try it on">${[["avatar", "Avatar"], ["photo", "My photo"]].map(([id, n]) => `<button data-mode="${id}" aria-pressed="${id === on}" class="${id === on ? "on" : ""}">${n}</button>`).join("")}</div>`;
  function toPhoto(id) {
    if (photo) return; choose.none(); engine.stop();
    photo = openPhoto({ el, A, icon, esc, D, wish: id, pill, paint, design, designs, offer, share: handOver, ui: { slider, flag, fill, UNDO, FLIP }, by: (d) => MF.PEOPLE[d.by].short, artist: (t) => `${MF.PEOPLE[design(t).by].short} · €${design(t).price}`, tape: (name) => (sizes || (sizes = new Sizes(engine))).read(name), age: () => look.age, setAge(a) { look.age = a; tattoos.setAge(a, true); if (begun) commit(); } });
    const watch = setInterval(() => { if (!photo) clearInterval(watch); else if (!canvas.isConnected) { clearInterval(watch); photo.close(); engine.dispose(); } }, 500); return photo.ready;
  }
  function toAvatar() { if (!photo) return; photo.close(); photo = null; engine.start(); draw(); }
  el.addEventListener("click", (e) => { const b = e.target.closest("button[data-mode]"); if (b) b.dataset.mode === "photo" ? toPhoto() : toAvatar(); });

  // ---------------------------------------------------------------- events: panel
  tabs.addEventListener("click", (e) => { const b = e.target.closest("[data-page]"); if (b) open(b.dataset.page); });
  el.querySelector(".av-grab").addEventListener("click", () => { const m = panel.classList.toggle("min"); el.querySelector(".av-grab").setAttribute("aria-expanded", !m); });
  const act = async (what) => {
    const t = tattoos.chosen;
    if (what === "undo") return undo(); if (what === "turn") return engine.turn(); if (what === "tie") { tied = !tied; show(); return buttons(); }
    if (what === "dress") { dressed = !dressed; if (dressed) { if (t) tattoos.choose(null); if (!look.wearTop && !look.wearBottom) { look.wearTop = "tee"; look.wearBottom = "jeans"; commit(); A.toast("Dressed. Pick other clothes under Clothes.", "check"); } } show(); return draw(); } if (what === "fit") { place = -1; aimAt("full"); if (tab === "tattoo" && !t) draw(); return; } if (what === "book") return book(); if (!t) return;
    if (what === "done") { choose(null); return commit(); } if (what === "remove") { tattoos.remove(t); draw(); return commit(); } if (what === "flip") { tattoos.set(t, { flip: !t.flip }); return commit(); }
    if (what === "copy") { if (tattoos.items.length >= LIMITS.count) return A.toast("That's " + LIMITS.count + " tattoos. Remove one to add another.", "x"); const p = tattoos.point(t); p[1] -= t.size * .5; const c = tattoos.add(t.ink, { point: p }, { source: clone(t.source), name: t.name, size: t.size, angle: t.angle, opacity: t.opacity, flip: t.flip }); if (c) { c.black = t.black; choose(c); commit(); } }
  };
  times.addEventListener("click", (e) => { const b = e.target.closest("[data-age]"); if (!b || b.dataset.age === look.age) return; look.age = b.dataset.age; tattoos.setAge(look.age); buttons(); commit(); });
  side.addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (b) act(b.dataset.do); });
  el.addEventListener("click", (e) => { if (e.target.closest("[data-shot]")) book(); });
  body.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.do) return act(d.do); if (d.pose) { look.pose = d.pose; aimAt(VIEW.pose); marks(); return commit(); } if (d.person) return person(d.person); if (d.design) return addDesign(D.get(d.design));
    if (d.figure) { const own = Object.fromEntries(Object.entries(look.shape).filter(([k]) => k === "male" || FACE.some((f) => f[0] === k))); look.shape = { ...own, ...FIGURES.find((f) => f.id === d.figure).shape }; delete look.fit; show(); sync(); marks(); return commit(); }
    if (d.place) { place = +d.place; aimAt(PLACES[place][1]); body.querySelectorAll("[data-place]").forEach((x) => x.classList.toggle("on", x === b)); return; }
    if (d.pick) { const [k, v] = d.pick.split(":"); look[k] = v || null; if (k === "nails" && v && look.nailLength < .1) look.nailLength = .1; show(); marks(); return commit(); }
    if (d.flag) { const t = tattoos.chosen; if (d.flag.startsWith("t.")) { if (d.flag === "t.black") t.black = !t.black; else t.source = { ...t.source, cut: !t.source.cut }; const ink = await paint(t.source, t.black); if (ink && tattoos.items.includes(t)) { tattoos.repaint(t, ink); if (tattoos.chosen === t) tattoos.choose(t); } } else { look[d.flag] = !look[d.flag]; show(); } marks(); return commit(); }
    if (d.reset) { for (const [k] of d.reset === "body" ? [...SIZE, ...MORE] : FACE) if (k !== "male") delete look.shape[k]; if (d.reset === "body") { const p = PRESETS[look.shape.male > .75 ? "male" : look.shape.male > .25 ? "neutral" : "female"]; look.shape = { ...look.shape, ...p.shape, male: look.shape.male || 0 }; look.height = p.height; delete look.fit; } else { const p = PRESETS[look.shape.male > .75 ? "male" : look.shape.male > .25 ? "neutral" : "female"].shape; for (const [k] of FACE) if (p[k] != null) look.shape[k] = p[k]; } show(); sync(); marks(); return commit(); }
  });
  body.addEventListener("input", (e) => {
    const i = e.target, k = i.dataset.range; if (!k) return; const v = +i.value; i.style.cssText = fill(v, +i.min, +i.max); const out = i.parentElement.querySelector("output"), t = tattoos.chosen;
    if (k === "t.size") tattoos.set(t, { size: v / 1000 * Math.min(1, t.aspect) }); else if (k === "t.angle") tattoos.set(t, { angle: -v * Math.PI / 180 }); else if (k === "t.opacity") tattoos.set(t, { opacity: v / 100 });
    else if (k === "height") { look.height = v; show(); } else if (k.startsWith("shape.")) { const s = k.slice(6), r = [...SIZE, ...MORE].find((x) => x[0] === s); look.shape = { ...look.shape, [s]: v / 100 }; if (look.fit && r && r[2]) { delete look.fit[r[2]]; } show(); marks(); } else { look[k] = v / 100; show(); }
    if (out) out.textContent = k === "t.size" ? cm(t) : k === "t.angle" ? v + "°" : v + "%";
  });
  body.addEventListener("change", (e) => { if (e.target.type === "file") { const f = e.target.files[0]; e.target.value = ""; if (f) upload(f); } else if (e.target.dataset.size) typed(e.target); else if (e.target.dataset.range) commit(); });
  body.addEventListener("focusin", (e) => { if (e.target.dataset.size) e.target.select(); });
  body.addEventListener("keydown", (e) => { if (e.target.dataset.size && e.key === "Enter") e.target.blur(); });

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
  engine.start(); await restore(saved ? saved.tattoos : []); if (!canvas.isConnected) return engine.dispose(); now = state(); keepPictures([...files(now), ...photoFiles()]); el.querySelector(".topbar").insertAdjacentHTML("beforeend", pill("avatar")); draw(); stage.classList.add("ready"); if (onPhoto) await toPhoto(wish); else if (begun && wish) await want();
  return { engine, tattoos, state, get photo() { return photo; }, forget() { forgetLook(); keepPictures(photoFiles()); } };
}
