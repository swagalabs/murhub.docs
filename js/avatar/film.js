/* Pictures and clips to show friends: before / after, and a short turn around the figure. Everything is made on the device. */
import * as T from "../vendor/three.min.js";

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * t * (t * (6 * t - 15) + 10); }, lerp = (a, b, t) => a + (b - a) * t;
const FONT = (w, px) => `${w} ${px}px Nunito, system-ui, sans-serif`;

function backdrop(g, w, h, colours) { const q = g.createLinearGradient(0, 0, 0, h); colours.forEach((c, i) => q.addColorStop(i / (colours.length - 1), c)); g.fillStyle = q; g.fillRect(0, 0, w, h); }
/** Two overlapping dots and the name: the sign in the corner of everything that is shared. */
function sign(g, x, y, s, accent, second, text, name) {
  g.save(); g.globalAlpha = 1; g.fillStyle = accent; g.beginPath(); g.arc(x + s * .5, y, s * .5, 0, 7); g.fill(); g.fillStyle = second; g.globalAlpha = .82; g.beginPath(); g.arc(x + s * 1.12, y, s * .5, 0, 7); g.fill(); g.globalAlpha = 1;
  g.fillStyle = text; g.font = FONT(900, s * 1.15); g.textBaseline = "middle"; g.textAlign = "left"; g.fillText(name, x + s * 1.95, y + s * .04); g.restore();
}
function pill(g, x, y, label, px, fill, ink) { g.save(); g.font = FONT(800, px); const w = g.measureText(label).width + px * 1.5, h = px * 2; g.fillStyle = fill; g.beginPath(); g.roundRect(x - w / 2, y, w, h, h / 2); g.fill(); g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label, x, y + h * .53); g.restore(); }
function fit(g, text, weight, px, room) { g.font = FONT(weight, px); while (px > 12 && g.measureText(text).width > room) g.font = FONT(weight, px -= 1); return px; }

/** The same view twice, without and with the tattoos. `style`: {colours, text, muted, accent, second, name}. */
export function beforeAfter(engine, tattoos, style, title) {
  const W = 1080, H = 1350, half = W / 2 - 6, top = H - 130, c = document.createElement("canvas"), g = c.getContext("2d"), chosen = tattoos.chosen; c.width = W; c.height = H; tattoos.choose(null);
  const shot = (on) => { tattoos.items.forEach((t) => { t.mesh.visible = on; }); return engine.snapshot(half, top, style.colours); };
  const was = engine.view.h; engine.view.h = Math.max(was, .60); const a = shot(false), b = shot(true); engine.view.h = was; if (chosen) tattoos.choose(chosen);
  g.fillStyle = style.colours[0]; g.fillRect(0, 0, W, H); g.drawImage(a, 0, 0); g.drawImage(b, half + 12, 0); pill(g, half / 2, 34, "Before", 30, "rgba(255,255,255,.92)", "#2a211f"); pill(g, half * 1.5 + 12, 34, "After", 30, style.accent, "#fff");
  g.fillStyle = style.text; g.textBaseline = "middle"; g.textAlign = "left"; fit(g, title, 800, 36, W - 420); g.fillText(title, 44, H - 64); g.font = FONT(900, 40); sign(g, W - 86 - g.measureText(style.name).width - 44, H - 64, 36, style.accent, style.second, style.text, style.name); return c;
}

const TYPES = ["video/mp4;codecs=avc1.4d0028", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
export const canFilm = () => !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream);

/** Films one turn around the figure, starting and ending at the tattoo. `out` is the canvas on the screen: people watch it being made.
    Resolves with {blob, type}; `stop()` on the returned object ends it early. */
export function film(engine, tattoos, spot, out, style, title, progress, seconds = 7.5) {
  const W = 720, H = 1280, g = out.getContext("2d"), r = engine.renderer, ratio = r.getPixelRatio(), view = engine.view, goal = engine.goal, before = { at: view.at.clone(), h: view.h, yaw: view.yaw, pitch: view.pitch }, chosen = tattoos.chosen; let stopped = false, cancel = null;
  out.width = W; out.height = H; const scene = document.createElement("canvas"); scene.width = W; scene.height = H; { const s = scene.getContext("2d"); backdrop(s, W, H, style.colours); const q = s.createLinearGradient(0, H - 230, 0, H); q.addColorStop(0, "rgba(255,255,255,0)"); q.addColorStop(1, style.colours[0]); s.fillStyle = q; s.fillRect(0, H - 230, W, 230); }
  const done = new Promise((ok, no) => {
    const stream = out.captureStream(30), type = TYPES.find((t) => MediaRecorder.isTypeSupported(t)), rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 7e6 }), parts = [];
    const running = engine.running; engine.stop(); tattoos.choose(null); r.setPixelRatio(1); r.setSize(W, H, false); engine.camera.aspect = W / H;
    const tidy = () => { stream.getTracks().forEach((t) => t.stop()); r.setPixelRatio(ratio); engine.w = 0; view.at.copy(before.at); goal.at.copy(before.at); Object.assign(view, { h: before.h, yaw: before.yaw, pitch: before.pitch }); Object.assign(goal, { h: before.h, yaw: before.yaw, pitch: before.pitch }); engine.resize(); engine.aim(); if (chosen && tattoos.items.includes(chosen)) tattoos.choose(chosen); if (running) setTimeout(() => engine.start(), 40); };
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); }; rec.onerror = (e) => { stopped = true; tidy(); no(e.error || new Error("recording")); };
    rec.onstop = () => { tidy(); if (cancel) return no(cancel); const t = (rec.mimeType || type || "video/mp4").split(";")[0]; ok({ blob: new Blob(parts, { type: t }), type: t }); };
    const tall = (engine.tall || 168) / 100, full = { h: Math.max(2.15, tall * 1.22), at: new T.Vector3(0, tall * .50, 0) }, near = spot || { at: new T.Vector3(0, tall * .78, 0), h: tall * .62, yaw: .35 }; let t0 = 0, last = 0, ending = false;
    const frame = (now) => {
      if (!out.isConnected && !stopped) { stopped = true; cancel = new DOMException("closed", "AbortError"); }
      if (stopped) { if (rec.state !== "inactive") rec.stop(); return; } if (!t0) { t0 = last = now; rec.start(250); }
      const u = Math.min(1, (now - t0) / 1000 / seconds), close = 1 - smooth(.10, .34, u) + smooth(.72, .93, u), h = Math.exp(lerp(Math.log(full.h), Math.log(near.h), close)); view.at.lerpVectors(full.at, near.at, close); view.h = h; view.yaw = near.yaw + 2 * Math.PI * smooth(.08, .92, u); view.pitch = .05 * (1 - close); goal.at.copy(view.at); Object.assign(goal, { h, yaw: view.yaw, pitch: view.pitch });
      engine.tick(Math.min(.05, (now - last) / 1000)); last = now; g.drawImage(scene, 0, 0); g.drawImage(r.domElement, 0, 0); g.save(); const q = g.createLinearGradient(0, H - 210, 0, H); q.addColorStop(0, style.fade0); q.addColorStop(.55, style.fade); g.fillStyle = q; g.fillRect(0, H - 210, W, 210); g.restore();
      g.fillStyle = style.text; g.textAlign = "left"; g.textBaseline = "middle"; fit(g, title, 800, 34, W - 88); g.fillText(title, 44, H - 112); sign(g, 44, H - 58, 30, style.accent, style.second, style.text, style.name); progress(u);
      if (u >= 1) { if (!ending) { ending = true; setTimeout(() => { if (rec.state !== "inactive") rec.stop(); }, 250); } return; } requestAnimationFrame(frame);
    };
    // the app may be put aside halfway: the recording waits and goes on from the same place
    let left = 0; const away = () => { if (rec.state === "inactive") return document.removeEventListener("visibilitychange", away); if (document.hidden) { left = performance.now(); if (rec.state === "recording") rec.pause(); } else if (left) { if (t0) { t0 += performance.now() - left; last = performance.now(); } left = 0; if (rec.state === "paused") rec.resume(); } };
    document.addEventListener("visibilitychange", away); requestAnimationFrame(frame);
  });
  return { done, stop() { if (!stopped) { stopped = true; cancel = new DOMException("stopped", "AbortError"); } } };
}
