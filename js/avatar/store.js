/* Keeps the avatar on this device only: the look in localStorage, uploaded pictures in IndexedDB. Nothing is sent anywhere.
   Keys of pictures start with a letter: "p" own sketches, "d" designs of artists, "f" the photo of "On my photo". */
const KEY = "morfana-avatar", DB = "morfana-avatar";
export function readLook() { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v === 1 ? d : null; } catch (e) { return null; } }
export function writeLook(d) { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, ...d })); return true; } catch (e) { return false; } }
export function forgetLook() { try { localStorage.removeItem(KEY); } catch (e) { /* private mode */ } }

const memory = new Map(); let opening = null;
function db() { return opening || (opening = new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore("pictures"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch((e) => { opening = null; throw e; })); }
const run = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction("pictures", mode), q = f(t.objectStore("pictures")); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };

/** Pictures live in memory too, so everything still works for one visit when the browser blocks storage. */
export async function putPicture(canvas, kind = "p", type = "image/png") {
  const key = kind + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); memory.set(key, canvas);
  try { const blob = await new Promise((r) => canvas.toBlob(r, type, .92)); await run("readwrite", (s) => s.put(blob, key)); } catch (e) { /* stays in memory */ }
  return key;
}
export async function getPicture(key) {
  if (memory.has(key)) return memory.get(key);
  try { const blob = await run("readonly", (s) => s.get(key)); if (!blob) return null; const b = await createImageBitmap(blob), c = document.createElement("canvas"); c.width = b.width; c.height = b.height; c.getContext("2d", { willReadFrequently: true }).drawImage(b, 0, 0); b.close(); memory.set(key, c); return c; } catch (e) { return null; }
}
export async function dropPictures(keys) { keys.forEach((k) => memory.delete(k)); try { await run("readwrite", (s) => { keys.forEach((k) => s.delete(k)); }); } catch (e) { /* nothing stored */ } }
export async function forgetPictures() { memory.clear(); await run("readwrite", (s) => s.clear()); }
/** Drop uploads no tattoo uses any more. Artists' designs (keys that start with "d") stay. */
export async function keepPictures(keys) { try { const all = await run("readonly", (s) => s.getAllKeys()), gone = all.filter((k) => String(k)[0] === "p" && !keys.includes(k)); if (gone.length) await run("readwrite", (s) => { gone.forEach((k) => s.delete(k)); }); } catch (e) { /* nothing stored */ } }
