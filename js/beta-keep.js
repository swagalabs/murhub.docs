/* Morfana beta — the prototype remembers itself: login, bookings, chats, likes and the artist's calendar stay on this device after the app is closed.
   Nothing is sent anywhere. Settings → "Start the demo again" clears it. Loaded last, before the first screen opens. */
(function () {
  var A = window.MFAPP, MF = window.MF, S = A.S, icon = MF.icon, KEY = "morfana-demo", INTRO = ["splash", "welcome", "role", "birthday", "blocked", "gender", "categories", "styles"];
  var FIELDS = ["role", "birth", "gender", "cats", "styles", "user", "guestCard", "feedTab", "liked", "saved", "bookings", "chats", "chatsSeeded", "boards", "following", "settings", "as", "mk"];
  var last = "", begun = false, off = false, small = {};

  /* ---------- reading ---------- */
  try {
    var d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.v === 1) {
      FIELDS.forEach(function (k) { if (d.S[k] !== undefined) S[k] = d.S[k]; }); begun = !!d.begun;
      (d.posts || []).forEach(function (p) { if (!A.postById(p.id)) S.myPosts.push(p); }); (d.work || []).forEach(function (p) { if (!A.postById(p.id)) MF.POSTS.unshift(p); });
      Object.keys(d.agenda || {}).forEach(function (k) { S.m.agenda[k] = d.agenda[k].map(function (a) { if (a.booking >= 0) a.booking = S.bookings[a.booking]; else delete a.booking; return a; }); });      // one booking, seen from both sides
    }
  } catch (e) { /* first visit */ }

  /* ---------- writing ---------- */
  function lost(k, v) { return typeof v === "string" && v.slice(0, 5) === "blob:" ? undefined : v; }      // pictures picked from the phone live until the app closes
  function whole(p) { return JSON.stringify(p).indexOf('"blob:') < 0; }
  function state() {
    var s = {}, agenda = {}; FIELDS.forEach(function (k) { if (S[k] !== undefined) s[k] = S[k]; });
    Object.keys(S.m.agenda).forEach(function (k) { agenda[k] = S.m.agenda[k].map(function (a) { var c = Object.assign({}, a); if (a.booking) c.booking = S.bookings.indexOf(a.booking); if (a.ref && a.ref.length > 90000) { c.ref = small[a.id]; if (!c.ref) shrink(a); } return c; }); });
    return { v: 1, begun: begun, S: s, agenda: agenda, posts: S.myPosts.filter(whole), work: MF.POSTS.filter(function (p) { return /^u\d{10}/.test(p.id) && whole(p); }) };
  }
  /* the picture of a booking is kept smaller than the one on the screen */
  function shrink(a) {
    small[a.id] = null; var i = new Image(); i.onload = function () { var k = Math.min(1, 720 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * k; c.height = i.height * k; c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); small[a.id] = c.toDataURL("image/jpeg", .82); save(); }; i.src = a.ref;
  }
  function save() {
    if (off) return; var c = A.current(); if (c) begun = INTRO.indexOf(c.dataset.screen) < 0;
    var s; try { s = JSON.stringify(state(), lost); if (s === last) return; localStorage.setItem(KEY, s); last = s; } catch (e) { try { localStorage.setItem(KEY, JSON.stringify(state(), function (k, v) { return k === "ref" ? undefined : lost(k, v); })); } catch (x) { /* private mode or a full disk: the demo still works, it just forgets */ } }
  }
  var wait = 0; function later() { clearTimeout(wait); wait = setTimeout(save, 500); }
  ["click", "change", "input"].forEach(function (n) { document.addEventListener(n, later, true); });
  setInterval(save, 4000);                                        // replies in chats arrive on their own
  document.addEventListener("visibilitychange", function () { if (document.hidden) save(); }); window.addEventListener("pagehide", save);

  /* ---------- the demo from the beginning ---------- */
  function again(all) {
    off = true; localStorage.removeItem(KEY); if (!all) return location.replace(location.pathname);
    ["morfana-avatar", "morfana-designs", "morfana-photo"].forEach(function (k) { localStorage.removeItem(k); }); var done = function () { location.replace(location.pathname); }, t = setTimeout(done, 1500);
    try { if (window.MFTRYON) MFTRYON.engine.stop(); import("./avatar/store.js").then(function (m) { return m.forgetPictures(); }).then(function () { clearTimeout(t); done(); }, done); } catch (e) { done(); }
  }
  window.MFKEEP = {
    begun: begun, save: save,
    ask: function () {
      A.sheet('<h2>Start the demo again?</h2><p class="sub">The app goes back to the first screen, as if it was just installed. The login, bookings and chats on this phone are cleared, and with the first button also the avatar, the designs and the photo.</p><div class="stack"><button class="btn" data-again="1">Clear everything</button><button class="btn ghost" data-again="0">Keep my avatar and designs</button><button class="btn ghost" data-close>Cancel</button></div>', function (sh, close) {
        sh.addEventListener("click", function (e) { var b = e.target.closest("[data-again]"); if (!b) return; close(); again(b.dataset.again === "1"); });
      });
    }
  };
})();
