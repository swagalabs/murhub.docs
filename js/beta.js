/* Morfana beta — clickable prototype. Build 1: foundation, onboarding, guest feed. */
(function () {
  var MF = window.MF, icon = MF.icon, P = MF.PEOPLE;
  var MARKS = window.MORFANA_MARKS, mix = MARKS.mix;
  var NAME = "morfana";

  /* ---------- persisted settings ---------- */
  function get(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  var S = {
    palette: get("morfana-palette", "coral"),
    mode: get("morfana-mode", "light"),
    mark: get("morfana-mark", "lens"),
    role: null, birth: { d: 14, m: 5, y: 2003 }, gender: null, cats: [], styles: [],
    user: null, guestCard: true, feedTab: "For you", liked: {},
    myPosts: [], saved: {}, bookings: [], chats: {}, bk: null, draft: null, find: null
  };

  /* ---------- theme ---------- */
  function palette() { return window.MURR_PALETTES.filter(function (p) { return p.key === S.palette; })[0]; }
  function applyTheme() {
    var p = palette(), v = p[S.mode], dark = S.mode === "dark", r = document.documentElement;
    var vars = {
      "--bg": v.bg, "--card": dark ? v.card : "#ffffff", "--text": v.text, "--muted": v.muted,
      "--p": v.accent, "--pd": mix(v.accent, "#000000", dark ? .38 : .22),
      "--s": p.secondary, "--sd": mix(p.secondary, "#000000", .3), "--s2": dark ? mix(p.secondary, "#ffffff", .45) : p.secondary,
      "--soft": dark ? mix(v.accent, v.bg, .82) : mix(v.accent, "#ffffff", .88),
      "--line": dark ? "rgba(255,255,255,.09)" : "rgba(40,20,10,.08)",
      "--line2": dark ? "rgba(255,255,255,.16)" : "rgba(40,20,10,.14)",
      "--stage": dark ? "#1a1a1a" : mix(v.bg, "#d9d4cf", .55), "--stage-card": dark ? "#2a2a2a" : "#ffffff",
      "--stage-text": dark ? "#f2f2f2" : "#1c1917", "--stage-muted": dark ? "#a3a3a3" : "#6b625e"
    };
    Object.keys(vars).forEach(function (k) { r.style.setProperty(k, vars[k]); });
    r.dataset.mode = S.mode;
    document.querySelectorAll(".deck [data-set]").forEach(function (b) {
      b.classList.toggle("on", S[b.dataset.set] === b.dataset.v);
    });
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = v.bg;
    document.getElementById("deck-mark").innerHTML = mark(22);
    if (current) refreshMarks();
  }
  function mark(size, opts) { return MARKS.render(S.mark, palette(), S.mode, Object.assign({ size: size }, opts || {})); }
  function refreshMarks() {
    document.querySelectorAll("[data-mark]").forEach(function (el) {
      var o = el.dataset.mark.split(","); el.innerHTML = mark(+o[0], { tile: o[1] === "tile" });
    });
  }

  /* ---------- helpers ---------- */
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function age() {
    var now = new Date(2026, 11, 12), b = S.birth, a = now.getFullYear() - b.y;
    if (now.getMonth() + 1 < b.m || (now.getMonth() + 1 === b.m && now.getDate() < b.d)) a--;
    return a;
  }
  P.me = { name: "You", short: "You", kind: "client", av: "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#1e4b5f"/><text x="20" y="26" font-family="Arial" font-weight="700" font-size="17" fill="#fff" text-anchor="middle">D</text></svg>') };
  var root, current = null, stack = [];

  /* ---------- router ---------- */
  var SCREENS = {};
  function go(name, params, how) {
    how = how || "push";
    var def = SCREENS[name]; if (!def) return;
    var el = document.createElement("section");
    el.className = "screen";
    el.dataset.screen = name;
    el.innerHTML = def.html(params || {});
    var prev = current;
    if (how === "push") stack.push({ name: name, params: params });
    else if (how === "replace" || how === "fade") { stack.pop(); stack.push({ name: name, params: params }); }
    else if (how === "root") stack = [{ name: name, params: params }];
    root.appendChild(el);
    var anim = { push: ["enter", "leave"], back: ["enter-back", "leave-back"], replace: ["enter", "leave"], root: ["fade", null], fade: ["fade", null] }[how];
    if (anim[0]) el.classList.add(anim[0]);
    if (prev) {
      if (anim[1]) { prev.classList.add(anim[1]); setTimeout(function () { prev.remove(); }, 340); }
      else { setTimeout(function () { prev.remove(); }, 300); }
    }
    current = el;
    setStatus(def.darkStatus);
    refreshMarks();
    if (def.mount) def.mount(el, params || {});
    lazyScan(el);
    location.hash = name;
    $("#jump").value = name;
  }
  /* lazy images: load when the card comes near the visible part of its scroll area */
  var ios = new WeakMap();
  function ioFor(rootEl) {
    var io = ios.get(rootEl || document);
    if (!io) {
      io = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) {
          if (!en.isIntersecting) return;
          var im = en.target; io.unobserve(im);
          if (im.dataset.src) { im.src = im.dataset.src; im.removeAttribute("data-src"); }
        });
      }, { root: rootEl || null, rootMargin: "700px 0px" });
      ios.set(rootEl || document, io);
    }
    return io;
  }
  function layoutMasonry(scope) {
    var list = scope.matches && scope.matches(".masonry") ? [scope] : Array.prototype.slice.call(scope.querySelectorAll(".masonry"));
    list.forEach(function (m) {
      if (m.dataset.laid) return; m.dataset.laid = "1";
      var cols = [document.createElement("div"), document.createElement("div")], h = [0, 0];
      cols.forEach(function (c) { c.className = "mcol"; });
      Array.prototype.slice.call(m.children).forEach(function (card) {
        var k = h[0] <= h[1] ? 0 : 1; cols[k].appendChild(card); h[k] += parseFloat(card.dataset.h || "1");
      });
      m.appendChild(cols[0]); m.appendChild(cols[1]);
    });
  }
  function settle(sel, el) {
    var box = el.querySelector(sel); if (!box) return;
    if (box.dataset.r) box.classList.add("settled"); box.dataset.r = "1";
  }
  window.MF_SETTLE = settle;
  function lazyScan(scope) {
    if (!scope || !scope.querySelectorAll) return;
    layoutMasonry(scope);
    var list = scope.matches && scope.matches("img[data-src]") ? [scope] : Array.prototype.slice.call(scope.querySelectorAll("img[data-src]"));
    list.forEach(function (im) {
      if (window.MF_REMOTE_FAIL && im.dataset.remote) { var card = im.closest(".post"); if (card) card.remove(); return; }
      ioFor(im.closest(".scroll, .hscroll")).observe(im);
    });
  }
  window.MF_LAZY = lazyScan;
  var PRESS = ".choice, .tile, .chip, .svc, .slot, .fchip, .day, .stype > button, .offer2, .mcard, .bgcard, .board, .seg-tabs button, .mini-seg button, .catcard, .thread, .teamcard, .req .btn";
  var pressed = null;
  document.addEventListener("pointerdown", function (e) {
    var t = e.target.closest(PRESS); if (!t || !t.animate) return;
    pressed = t; t.animate([{ transform: "scale(1)" }, { transform: "scale(.965)" }], { duration: 110, easing: "ease-out", fill: "forwards" });
  }, true);
  function release() {
    if (!pressed) return; var t = pressed; pressed = null;
    t.animate([{ transform: "scale(.965)" }, { transform: "scale(1.02)", offset: 0.6 }, { transform: "scale(1)" }], { duration: 340, easing: "cubic-bezier(.2,.8,.3,1)", fill: "forwards" })
      .onfinish = function () { t.getAnimations().forEach(function (a) { a.cancel(); }); };
  }
  document.addEventListener("pointerup", release, true);
  document.addEventListener("pointercancel", release, true);
  document.addEventListener("error", function (e) {
    var im = e.target; if (!im || im.tagName !== "IMG" || !im.dataset.remote) return;
    window.MF_REMOTE_FAIL = true; var card = im.closest(".post"); if (card) card.remove();
  }, true);
  function back() {
    if (stack.length < 2) return;
    stack.pop();
    var t = stack.pop();
    go(t.name, t.params, "back");
    stack.push(t);
  }
  function setStatus(dark) { $(".status").classList.toggle("on-dark", !!dark); }

  /* ---------- small UI pieces ---------- */
  function topbar(step, opts) {
    opts = opts || {};
    var dots = "";
    for (var i = 1; i <= 4; i++) dots += '<i class="' + (i <= step ? "on" : "") + '"></i>';
    return '<div class="topbar"><button class="iconbtn" data-act="back" aria-label="Back">' + icon("back") + "</button>" +
      '<div class="progress">' + dots + "</div>" +
      (opts.noSkip ? '<span style="width:42px"></span>' : '<button class="textbtn" data-act="skip">Skip</button>') + "</div>";
  }
  function toast(text, ic) {
    var t = document.createElement("div");
    t.className = "toast"; t.innerHTML = icon(ic || "sparkle") + "<span>" + esc(text) + "</span>";
    root.appendChild(t);
    setTimeout(function () { t.classList.add("out"); setTimeout(function () { t.remove(); }, 260); }, 2200);
  }
  function sheet(html, onMount) {
    var scrim = document.createElement("div"), sh = document.createElement("div");
    scrim.className = "scrim"; sh.className = "sheet";
    sh.innerHTML = '<div class="grab"></div>' + html;
    root.appendChild(scrim); root.appendChild(sh);
    function close() {
      scrim.classList.add("out"); sh.classList.add("out");
      setTimeout(function () { scrim.remove(); sh.remove(); }, 260);
    }
    scrim.addEventListener("click", close);
    sh.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) close(); });
    if (onMount) onMount(sh, close);
    return close;
  }
  function authSheet(reason, then) {
    sheet(
      "<h2>" + (reason || "Join " + cap(NAME)) + "</h2>" +
      '<p class="sub" style="margin:0">Save looks, message masters and book in a few taps. It takes 20 seconds.</p>' +
      '<div class="stack">' +
      '<button class="btn apple" data-auth="Apple">' + MF.GLYPH.apple + "Continue with Apple</button>" +
      '<button class="btn google" data-auth="Google">' + MF.GLYPH.google + "Continue with Google</button>" +
      '<button class="btn ghost" data-auth="phone">' + icon("phone") + "Continue with phone</button>" +
      '<button class="btn ghost" data-auth="email">' + icon("mail") + "Continue with email</button>" +
      "</div>" +
      '<p class="legal">By continuing you agree to the Terms and Privacy Policy.<br>Morfana is for people aged 14 and over.</p>',
      function (sh, close) {
        sh.addEventListener("click", function (e) {
          var b = e.target.closest("[data-auth]"); if (!b) return;
          S.user = { name: "Denys", via: b.dataset.auth };
          close();
          setTimeout(function () {
            toast("Welcome! You're signed in with " + (b.dataset.auth === "phone" ? "your phone" : b.dataset.auth === "email" ? "email" : b.dataset.auth), "check");
            if (then) then(); else if (current && current.dataset.screen === "feed") go("feed", {}, "fade");
          }, 280);
        });
      });
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function tabbar(active) {
    if (S.as && S.as !== "client" && window.MFM) return MFM.tabbar(active);
    var tabs = [["feed", "home", "Feed"], ["search", "search", "Search"], ["plus", "plus", ""], ["bookings", "calendar", "Bookings"], ["profile", "user", "Profile"]];
    return '<nav class="tabbar">' + tabs.map(function (t) {
      if (t[0] === "plus") return '<button data-tab="plus" aria-label="Create"><span class="plus">' + icon("plus", ' stroke-width="2.6"') + "</span></button>";
      return '<button data-tab="' + t[0] + '" class="' + (active === t[0] ? "on" : "") + '">' + icon(t[1], active === t[0] ? ' stroke-width="2.4"' : "") + t[2] +
        (t[0] === "bookings" && S.user && S.bookings.length ? '<span class="badge">' + S.bookings.filter(function (b) { return b.status !== "cancelled"; }).length + "</span>" : "") + "</button>";
    }).join("") + "</nav>";
  }

  /* ---------- screens: onboarding ---------- */
  SCREENS.splash = {
    darkStatus: true,
    html: function () {
      var pal = palette(), hi = mix(pal.primary, "#ffffff", 0.6);
      var letters = NAME.split("").map(function (ch, i) { return '<i style="animation-delay:' + (520 + i * 45) + 'ms">' + ch + "</i>"; }).join("");
      return '<div class="screen splash" style="position:absolute;inset:0"><div class="lock">' +
        '<span class="splash-tile intro"><svg viewBox="0 0 64 64" width="76" height="76" aria-hidden="true">' +
        '<circle class="c1" cx="24" cy="32" r="17" fill="' + pal.primary + '"/><circle class="c2" cx="40" cy="32" r="17" fill="' + pal.secondary + '"/>' +
        '<path class="lensx" d="M32 17.8a17 17 0 0 1 0 28.4a17 17 0 0 1 0-28.4z" fill="' + hi + '"/></svg></span>' +
        '<div class="word">' + letters + '</div><div class="tagline">Beauty inspiration &amp; booking</div></div></div>';
    },
    mount: function (el) {
      setTimeout(function () { if (current === el) el.classList.add("out"); }, 1450);
      setTimeout(function () { if (current === el) go("welcome", {}, "fade"); }, 1700);
    }
  };

  SCREENS.welcome = {
    html: function () {
      var imgs = MF.POSTS.filter(function (p) { return p.img; }).map(function (p) { return p.img; });
      var cols = [0, 1, 2].map(function (c) {
        var list = imgs.filter(function (_, i) { return i % 3 === c; });
        list = list.concat(list);
        return '<div class="col">' + list.map(function (src, i) {
          return '<img src="' + src + '" alt="" style="height:' + [170, 210, 150, 190][(i + c) % 4] + 'px">';
        }).join("") + "</div>";
      }).join("");
      return '<div class="collage">' + cols + "</div>" +
        '<div class="welcome-copy"><div class="lockup"><span data-mark="30"></span>' + NAME + "</div>" +
        '<h1 class="title">Find your look.<br>Book the hands behind it.</h1>' +
        '<p class="sub">Hair, nails and tattoo from masters in Vilnius — straight from their real work.</p></div>' +
        '<div class="grow" style="flex:1"></div>' +
        '<div class="footer"><button class="btn" data-go="role">Get started</button>' +
        '<button class="link" data-act="login">I already have an account</button></div>';
    }
  };

  SCREENS.role = {
    html: function () {
      var opts = [
        ["client", "sparkle", "I want a new look", "Discover work, save ideas, book a master"],
        ["master", "brush", "I'm a beauty master", "Show your work and get new clients"],
        ["salon", "store", "We're a salon", "Team calendar, bookings and one profile"]
      ];
      return topbar(1, { noSkip: false }) +
        '<div class="scroll pad"><h1 class="title">How will you use ' + cap(NAME) + "?</h1>" +
        '<p class="sub">You can switch between client and master later in your profile.</p>' +
        '<div class="choices">' + opts.map(function (o, i) {
          return '<button class="choice' + (S.role === o[0] ? " on" : "") + '" data-role="' + o[0] + '" style="animation-delay:' + (i * 60) + 'ms">' +
            '<span class="ic">' + icon(o[1]) + "</span><span><b>" + o[2] + "</b><span>" + o[3] + "</span></span></button>";
        }).join("") + "</div></div>" +
        '<div class="footer"><button class="btn" data-go="birthday"' + (S.role ? "" : " disabled") + ">Continue</button>" +
        '<button class="link" data-act="login">Log in instead</button></div>';
    },
    mount: function (el) {
      el.addEventListener("click", function (e) {
        var b = e.target.closest("[data-role]"); if (!b) return;
        S.role = b.dataset.role;
        $$("[data-role]", el).forEach(function (x) { x.classList.toggle("on", x === b); });
        $("[data-go=birthday]", el).disabled = false;
      });
    }
  };

  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  SCREENS.birthday = {
    html: function () {
      function col(name, items) {
        return '<div class="wheel" data-wheel="' + name + '"><div class="sp"></div>' +
          items.map(function (it) { return '<div data-v="' + it[0] + '">' + it[1] + "</div>"; }).join("") + '<div class="sp"></div></div>';
      }
      var days = [], years = [];
      for (var d = 1; d <= 31; d++) days.push([d, d]);
      for (var y = 2026; y >= 1940; y--) years.push([y, y]);
      return topbar(2, { noSkip: true }) +
        '<div class="scroll pad"><h1 class="title">When’s your birthday?</h1>' +
        '<p class="sub">It keeps ' + cap(NAME) + " safe and age-appropriate. We never show it on your profile.</p>" +
        '<div class="wheels">' + col("d", days) + col("m", MONTHS.map(function (m, i) { return [i + 1, m]; })) + col("y", years) + "</div>" +
        '<div class="note" id="age-note">' + icon("shield") + '<span>You need to be 14 or older to use ' + cap(NAME) + ".</span></div></div>" +
        '<div class="footer"><button class="btn" data-act="birth-next">Continue</button></div>';
    },
    mount: function (el) {
      $$(".wheel", el).forEach(function (w) {
        var key = w.dataset.wheel, items = $$("[data-v]", w);
        var idx = items.findIndex(function (it) { return +it.dataset.v === S.birth[key]; });
        w.scrollTop = Math.max(0, idx) * 40;
        function mark() {
          var i = Math.round(w.scrollTop / 40);
          items.forEach(function (it, j) { it.classList.toggle("sel", j === i); });
          if (items[i]) S.birth[key] = +items[i].dataset.v;
          updateNote();
        }
        var t; w.addEventListener("scroll", function () { clearTimeout(t); t = setTimeout(mark, 60); });
        w.addEventListener("click", function (e) {
          var it = e.target.closest("[data-v]"); if (!it) return;
          w.scrollTo({ top: items.indexOf(it) * 40, behavior: "smooth" });
        });
        mark();
      });
      function updateNote() {
        var a = age(), n = $("#age-note span", el);
        if (!n) return;
        n.textContent = a < 14 ? "You need to be 14 or older to use " + cap(NAME) + "." :
          a < 18 ? "You're " + a + ". Some things, like booking a tattoo, open at 18." :
          "You're " + a + ". All set.";
      }
    }
  };

  SCREENS.blocked = {
    html: function () {
      return '<div class="topbar"><span class="grow"></span></div><div class="empty"><div class="blob">' + icon("cake") + "</div>" +
        "<h2>See you a bit later</h2><p>" + cap(NAME) + " is for people aged 14 and over. We can’t create an account for you yet.</p></div>" +
        '<div class="footer"><button class="btn ghost" data-act="restart">Back to start</button></div>';
    }
  };

  SCREENS.gender = {
    html: function () {
      var g = ["Woman", "Man", "Non-binary", "Prefer not to say"];
      return topbar(3) +
        '<div class="scroll pad"><h1 class="title">How do you describe yourself?</h1>' +
        '<p class="sub">It helps us tune your feed. Morfana is for everyone — you can change this anytime.</p>' +
        '<div class="choices">' + g.map(function (x, i) {
          return '<button class="choice slim' + (S.gender === x ? " on" : "") + '" data-gender="' + x + '" style="animation-delay:' + (i * 50) + 'ms"><span><b>' + x + "</b></span></button>";
        }).join("") + "</div></div>" +
        '<div class="footer"><button class="btn" data-go="categories"' + (S.gender ? "" : " disabled") + ">Continue</button></div>";
    },
    mount: function (el) {
      el.addEventListener("click", function (e) {
        var b = e.target.closest("[data-gender]"); if (!b) return;
        S.gender = b.dataset.gender;
        $$("[data-gender]", el).forEach(function (x) { x.classList.toggle("on", x === b); });
        $("[data-go=categories]", el).disabled = false;
      });
    }
  };

  SCREENS.categories = {
    html: function () {
      var minor = age() < 18;
      return topbar(4) +
        '<div class="scroll pad"><h1 class="title">What are you into?</h1>' +
        '<p class="sub">Pick a few. We’ll fill your feed with work from Vilnius masters.</p>' +
        '<div class="tiles">' + MF.CATEGORIES.map(function (c, i) {
          var on = S.cats.indexOf(c.key) >= 0;
          return '<button class="tile iconly' + (on ? " on" : "") + '" data-cat="' + c.key + '" style="animation-delay:' + (i * 50) + 'ms">' +
            '<span class="tbig">' + (window.MF_CATICON ? MF_CATICON(c.key, 46, "line") : "") + "</span>" + (c.soon ? '<span class="soon">Soon</span>' : "") +
            (c.key === "Tattoo" && minor ? "<small>Look now · book at 18</small>" : "") +
            "<b>" + c.key + '</b><span class="tick">' + icon("check", ' stroke-width="3"') + "</span></button>";
        }).join("") + '</div><div style="height:16px"></div></div>' +
        '<div class="footer"><button class="btn" data-act="cats-next"' + (S.cats.length ? "" : " disabled") + ">" + catsLabel() + "</button></div>";
    },
    mount: function (el) {
      el.addEventListener("click", function (e) {
        var b = e.target.closest("[data-cat]"); if (!b) return;
        var k = b.dataset.cat, i = S.cats.indexOf(k);
        if (i >= 0) S.cats.splice(i, 1); else S.cats.push(k);
        b.classList.toggle("on", i < 0);
        var btn = $("[data-act=cats-next]", el); btn.disabled = !S.cats.length; btn.textContent = catsLabel();
      });
    }
  };
  function catsLabel() { return S.cats.length === 1 ? "Next: pick styles" : S.cats.length ? "Show my feed" : "Pick at least one"; }

  SCREENS.styles = {
    html: function () {
      var c = MF.CATEGORIES.filter(function (x) { return x.key === S.cats[0]; })[0] || MF.CATEGORIES[0];
      return topbar(4) +
        '<div class="scroll pad"><h1 class="title">Which ' + c.key.toLowerCase() + " styles?</h1>" +
        '<p class="sub">Optional. Pick what catches your eye.</p>' +
        '<div class="chips">' + c.styles.map(function (s, i) {
          return '<button class="chip' + (S.styles.indexOf(s) >= 0 ? " on" : "") + '" data-style="' + s + '" style="animation-delay:' + (i * 35) + 'ms">' + s + "</button>";
        }).join("") + "</div></div>" +
        '<div class="footer"><button class="btn" data-act="to-feed">Show my feed</button></div>';
    },
    mount: function (el) {
      el.addEventListener("click", function (e) {
        var b = e.target.closest("[data-style]"); if (!b) return;
        var k = b.dataset.style, i = S.styles.indexOf(k);
        if (i >= 0) S.styles.splice(i, 1); else S.styles.push(k);
        b.classList.toggle("on", i < 0);
      });
    }
  };

  /* ---------- screens: app ---------- */
  function ratio(id) { var r = ["3/4", "4/5", "2/3", "1/1", "3/4", "5/7"], n = 0; for (var k = 0; k < id.length; k++) n += id.charCodeAt(k); return r[n % r.length]; }
  function estH(p) {
    if (p.type === "text") return 0.62 + String(p.text || "").length * 0.0062 + 0.18;
    if (p.type === "ba") return 0.83 + 0.18;
    var r = ratio(p.id).split("/"); return (+r[1]) / (+r[0]) + 0.18;
  }
  function postCard(p, i) {
    var by = P[p.by], delay = ' data-h="' + estH(p).toFixed(3) + '" style="animation-delay:' + Math.min(i * 45, 500) + 'ms"';
    var avClass = "av" + (by.kind === "salon" ? " salon" : "");
    var meta = '<div class="meta"' + (p.by !== "me" ? ' data-profile="' + p.by + '"' : "") + '><img class="' + avClass + '" src="' + by.av + '" alt=""><b' + (by.anon ? ' class="handle"' : "") + ">" + esc(by.name) + "</b>" +
      (p.likes ? '<button class="like' + (S.liked[p.id] ? " on" : "") + '" data-like="' + p.id + '">' + icon("heart") + "<span>" + (p.likes + (S.liked[p.id] ? 1 : 0)) + "</span></button>" : "") + "</div>";
    if (p.type === "text") {
      var bg = p.color === "p" ? "var(--p)" : "var(--s)";
      return '<article class="post"' + delay + '><div class="textpost" style="background:' + bg + '" data-open="' + p.id + '">' +
        '<span class="kind">' + (p.kind || (by.kind === "client" ? "Question" : "Update")) + "</span><q>" + esc(p.text) + "</q>" +
        '<div class="rep">' + icon("chat") + p.replies + " replies</div></div>" + meta + "</article>";
    }
    var media;
    if (p.type === "ba") {
      media = '<div class="ba"><img src="' + p.before + '" alt=""><img src="' + p.after + '" alt=""></div>' +
        '<span class="ba-lbl" style="left:8px">Before</span><span class="ba-lbl" style="left:calc(50% + 6px)">After</span>';
    } else media = p.remote ? '<img data-src="' + p.img + '" data-remote="1" alt="" style="aspect-ratio:' + ratio(p.id) + '">' : '<img src="' + p.img + '" alt="" style="aspect-ratio:' + ratio(p.id) + '">';
    var tag = p.type === "want" ? '<span class="tag want">' + icon("sparkle") + "Want this</span>" :
      p.type === "result" ? '<span class="tag">' + icon("star") + "My result</span>" : "";
    var pseed = 0; for (var q = 0; q < p.id.length; q++) pseed = (pseed * 31 + p.id.charCodeAt(q)) % 1000;
    var price = p.price && p.type !== "ba" && pseed % 10 < 3 ? '<span class="price">' + p.price + "</span>" : "";
    return '<article class="post"' + delay + '><div class="media" data-open="' + p.id + '">' + media + tag + price + "</div>" + meta + "</article>";
  }

  function feedPosts() {
    var list = S.myPosts.concat(MF.POSTS).filter(function (p) { return !(p.remote && window.MF_REMOTE_FAIL); });
    if (S.feedTab === "For you" && S.cats.length) {
      list.sort(function (a, b) { return (S.cats.indexOf(b.cat) >= 0) - (S.cats.indexOf(a.cat) >= 0); });
    } else if (S.feedTab === "Nearby") {
      list = list.filter(function (p) { return P[p.by].kind !== "client"; }).reverse();
    } else if (S.feedTab === "Following") {
      list = S.user ? list.filter(function (p) { return p.by === "ieva" || p.by === "lukas"; }) : [];
    }
    return list;
  }

  SCREENS.feed = {
    html: function () {
      var list = feedPosts();
      var guest = !S.user && S.guestCard ?
        '<div class="guestcard"><span data-mark="34"></span><span style="flex:1"><b>You’re browsing as a guest</b><span>Sign up to save looks and book.</span></span>' +
        '<button class="x" data-act="hide-guest" aria-label="Hide">' + icon("x") + "</button></div>" : "";
      var body = list.length ? '<div class="masonry">' + list.map(postCard).join("") + "</div>" :
        '<div class="empty" style="padding-bottom:140px"><div class="blob">' + icon("heart") + "</div><h2>Follow masters you love</h2><p>Their new work will show up here.</p>" +
        '<div style="height:10px"></div><button class="pill" data-act="auth">Sign up to follow</button></div>';
      return '<div class="apphead"><div class="lockup"><span data-mark="28"></span>' + NAME + '</div><span class="grow"></span>' +
        (S.user ? '<button class="iconbtn has-dot" data-act="notifs" aria-label="Notifications">' + icon("bell") + "</button>" +
          '<button class="iconbtn" data-act="chats" aria-label="Chats">' + icon("chat") + "</button>" :
          '<button class="pill" data-act="auth">Sign up</button>') + "</div>" +
        '<div class="feedtabs">' + ["For you", "Nearby", "Following"].map(function (t) {
          return '<button class="' + (S.feedTab === t ? "on" : "") + '" data-feedtab="' + t + '">' + t + "</button>";
        }).join("") + "</div>" +
        '<div class="scroll">' + guest + body + "</div>" + tabbar("feed");
    }
  };

  function placeholder(tab, ic, title, text) {
    return {
      html: function () {
        return '<div class="apphead"><h1 class="title" style="margin:0;font-size:28px">' + title + "</h1></div>" +
          '<div class="empty" style="padding-bottom:120px"><div class="blob">' + icon(ic) + "</div><h2>Coming in the next build</h2><p>" + text + "</p></div>" + tabbar(tab);
      }
    };
  }
  SCREENS.search = placeholder("search", "search", "Search", "Categories, styles, filters and the map of Vilnius with masters and salons.");
  SCREENS.bookings = {
    html: function () {
      if (!S.bookings.length) return placeholder("bookings", "calendar", "Bookings", "Your calendar, upcoming visits and chats with masters.").html();
      return '<div class="apphead"><h1 class="title" style="margin:0;font-size:28px">Bookings</h1><span class="grow"></span><button class="iconbtn" data-act="soon" aria-label="Chats">' + icon("chat") + "</button></div>" +
        '<div class="scroll pad"><h3 class="lbl">Upcoming</h3>' + S.bookings.map(function (b, i) {
          var m = P[b.master];
          return '<div class="sumcard left" style="animation:rise .4s ' + i * 60 + 'ms both"><div class="bk-who" style="margin:0"><img class="av" src="' + m.av + '" alt=""><span><b>' + esc(m.name) + "</b>" + esc(m.area) + "</span>" +
            '<em class="state ' + (b.auto ? "ok" : "wait") + '">' + (b.auto ? "Confirmed" : "Waiting") + "</em></div><div><span class=\"small\">When</span><b>" + b.when + "</b></div><div><span class=\"small\">Services</span><b>" + esc(b.services) + "</b></div>" +
            '<div class="row-btns"><button class="btn ghost" data-chat="' + b.master + '">' + icon("chat") + 'Message</button></div></div>';
        }).join("") + '<p class="small" style="text-align:center;margin:20px">Full calendar comes in the next build.</p><div style="height:100px"></div></div>' + tabbar("bookings");
    }
  };
  SCREENS.profile = {
    html: function () {
      return '<div class="apphead"><h1 class="title" style="margin:0;font-size:28px">Profile</h1></div>' +
        '<div class="empty" style="padding-bottom:120px"><div class="blob">' + icon("user") + "</div>" +
        (S.user ? "<h2>Hi, " + S.user.name + "!</h2><p>Saved boards, Tools (tattoo try-on) and settings arrive in the next build.</p>" :
          "<h2>You’re a guest</h2><p>Create an account to save looks into boards, book masters and chat.</p>" +
          '<div style="height:10px"></div><button class="pill" data-act="auth">Create account</button>') +
        "</div>" + tabbar("profile");
    }
  };

  /* ======================= build 2: post, booking, chat, "+" ======================= */
  function postById(id) { return MF.POSTS.concat(S.myPosts).filter(function (x) { return x.id === id; })[0]; }
  function bookableOf(p) { return P[p.by].kind !== "client" ? p.by : (p.tag || null); }
  function money(n, from) { return n === 0 ? "Free" : (from ? "from " : "") + "€" + n; }
  function dur(m) { var h = Math.floor(m / 60), r = m % 60; return (h ? h + " h" : "") + (h && r ? " " : "") + (r ? r + " min" : ""); }
  var TODAY = new Date(2026, 11, 12);
  var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function dayAt(i) { var d = new Date(TODAY); d.setDate(d.getDate() + i); return d; }
  function dayLabel(i) { var d = dayAt(i); return i === 0 ? "Today" : i === 1 ? "Tomorrow" : DOW[d.getDay()] + ", " + d.getDate() + " " + MON[d.getMonth()]; }
  function slots(master, i) {
    var d = dayAt(i); if (d.getDay() === 0) return [];
    var all = ["10:00", "11:00", "12:30", "13:30", "14:00", "15:30", "16:30", "17:00", "18:30"], seed = master.length * 7 + i * 13;
    return all.filter(function (t, k) { return ((seed + k * 5) % 7) < (i === 0 ? 2 : 4) && !(window.MFM && MFM.taken && MFM.taken(master, i, t)); });
  }
  function nextSlot(master) {
    for (var i = 0; i < 14; i++) { var s = slots(master, i); if (s.length) return dayLabel(i) + " · " + s[0]; }
    return "No slots";
  }
  function needAuth(reason, then) { if (!S.user) { authSheet(reason, then); return true; } return false; }
  function unwindTo(name) {
    var i = -1; stack.forEach(function (x, k) { if (x.name === name) i = k; });
    if (i <= 0) return go("feed", {}, "root");
    var t = stack[i - 1]; stack = stack.slice(0, i - 1);
    go(t.name, t.params, "back"); stack.push(t);
  }
  function saveSheet(btn) {
    if (needAuth("Sign up to save looks")) return;
    var id = stack[stack.length - 1].params && stack[stack.length - 1].params.id;
    var boards = S.boards || [];
    function cover(bd, i) { var c = bd.posts[0] ? postById(bd.posts[0]) : null; return c ? c.img || c.after : ["media/nails-soft.jpg", "media/hair-waves.jpg", "media/tattoo-flower.jpg"][i % 3]; }
    sheet('<h2>Save</h2><p class="sub" style="margin:0">Everything you save goes to Saved. Add it to a board too, if you like.</p><div class="boards">' + boards.map(function (bd, i) {
      return '<button class="board' + (bd.saved ? " savedb" : "") + '" data-board="' + i + '"><span class="bimg"><img src="' + cover(bd, i) + '" alt="">' + (bd.saved ? '<i class="bmark">' + icon("bookmark") + "</i>" : "") + "</span><b>" + esc(bd.name) + "</b></button>";
    }).join("") + '<button class="board new" data-board="new"><span>' + icon("plus") + "</span><b>New board</b></button></div>",
    function (sh, close) {
      sh.addEventListener("click", function (e) {
        var b = e.target.closest("[data-board]"); if (!b) return;
        S.saved[id] = true; close();
        var bd = b.dataset.board === "new" ? null : boards[+b.dataset.board];
        if (!bd) { bd = { name: "New board", posts: [] }; boards.push(bd); }
        if (boards[0] && boards[0].saved && boards[0].posts.indexOf(id) < 0) boards[0].posts.unshift(id);
        if (bd.posts.indexOf(id) < 0) bd.posts.unshift(id);
        var sv = $(".stats [data-act=save]", current); if (sv) { sv.classList.add("on"); $("span", sv).textContent = "Saved"; }
        toast(bd.saved ? "Saved" : "Saved to " + bd.name, "bookmark");
      });
    });
  }
  function startBooking(master, post, svcId, day) {
    if (needAuth("Sign up to book", function () { startBooking(master, post, svcId, day); })) return;
    var svc = MF.SERVICES[master] || [];
    if (P[master].cat.indexOf("Tattoo") >= 0 && age() < 18) {
      return sheet('<h2>Tattoo booking is 18+</h2><p class="sub">You can save tattoo work and follow artists now. Booking opens when you turn 18.</p>' +
        '<button class="btn" data-close>Got it</button>');
    }
    var title = (post && post.title || "").toLowerCase();
    var match = svc[0], best = 0;
    svc.forEach(function (sv) {
      var sc = sv[1].toLowerCase().split(/[ &()+,]+/).filter(function (w) { return w.length > 3 && title.indexOf(w) >= 0; }).length;
      if (sc > best) { best = sc; match = sv; }
    });
    var pre = svcId ? [svcId] : match ? [match[0]] : [];
    var ref = post ? (post.img || post.after) : null;
    S.bk = { master: master, post: post ? post.id : null, services: pre, day: day === undefined ? null : day, time: null, comment: "", photos: ref ? [ref] : [] };
    go("bookService");
  }

  /* ---------- post screen ---------- */
  SCREENS.post = {
    darkStatus: true,
    html: function (q) {
      var p = postById(q.id), by = P[p.by], target = bookableOf(p);
      var hero;
      if (p.type === "text") {
        hero = '<div class="post-hero text" style="background:' + (p.color === "p" ? "var(--p)" : "var(--s)") + '"><q>' + esc(p.text) + "</q></div>";
      } else if (p.type === "ba") {
        hero = '<div class="post-hero ba-compare" style="--cut:50%"><img src="' + p.before + '" alt="Before"><div class="after"><img src="' + p.after + '" alt="After"></div>' +
          '<div class="handle"><span>' + icon("back") + icon("next") + '</span></div><span class="ba-lbl l">Before</span><span class="ba-lbl r">After</span>' +
          '<input type="range" min="0" max="100" value="50" aria-label="Compare before and after"></div>';
      } else hero = '<div class="post-hero"><img src="' + p.img + '" alt=""></div>';
      var more = MF.POSTS.filter(function (x) { return x.by === p.by && x.id !== p.id && x.img; }).slice(0, 6);
      var tagLine = p.type === "want" ? '<span class="chip sm on" style="background:var(--s);border-color:var(--s)">Want this</span>' :
        p.type === "result" ? '<span class="chip sm">My result · by ' + esc(P[p.tag].name) + "</span>" : "";
      var actions, asPro = S.as && S.as !== "client";
      if (asPro && (p.by === "ieva" || p.by === "gija" || p.by === S.mk)) {
        actions = '<div class="actionbar"><button class="btn ghost" data-act="toast" data-msg="Edit caption, photos, linked service and tags">' + icon("edit") + "Edit</button>" +
          '<button class="btn" data-act="toast" data-msg="Promotion is part of Pro — free during the beta">' + icon("sparkle") + "Promote</button></div>";
      } else if (asPro) {
        actions = '<div class="actionbar"><button class="btn ghost" data-act="share">' + icon("share") + "Share</button>" +
          '<button class="btn sec" data-act="save">' + icon("bookmark") + "Save</button></div>";
      } else if (target) {
        var tm = P[target];
        actions = '<div class="actionbar"><button class="btn ghost msg" data-chat="' + target + '">' + icon("chat") + "Message" +
          (tm.online ? '<i class="dot"></i>' : "") + '</button><button class="btn" data-startbook="' + target + '">' +
          (p.type === "result" ? "Book " + esc(tm.short) : "Book this") + '<span class="arr">' + icon("arrow", ' stroke-width="2.6"') + "</span></button></div>";
      } else {
        actions = '<div class="actionbar"><button class="btn ghost" data-act="comment">' + icon("chat") + "Reply</button>" +
          '<button class="btn sec" data-act="save">' + icon("bookmark") + "Save</button></div>";
      }
      return hero +
        '<div class="hero-top"><button class="iconbtn glass" data-act="back" aria-label="Back">' + icon("back") + '</button><span class="grow"></span>' +
        '<button class="iconbtn glass" data-act="share" aria-label="Share">' + icon("share") + "</button>" +
        '<button class="iconbtn glass" data-act="more" aria-label="More">' + icon("more") + "</button></div>" +
        '<div class="scroll post-scroll' + (p.type === "ba" ? " pass" : "") + '"><div class="post-spacer' + (p.type === "text" ? " short" : "") + '"></div><div class="post-body">' +
        '<div class="who"' + (p.by !== "me" ? ' data-profile="' + p.by + '"' : "") + '><img class="av' + (by.kind === "salon" ? " salon" : "") + '" src="' + by.av + '" alt=""><div class="grow"><b' + (by.anon ? ' class="handle"' : "") + ">" + esc(by.name) + "</b><span>" +
        (by.kind === "client" ? "Client" : esc(by.cat) + " · " + esc(by.area)) + (by.online ? ' · <em class="on">online</em>' : "") + "</span></div>" +
        (by.kind !== "client" ? '<button class="pill ghost" data-act="follow">Follow</button>' : "") + "</div>" +
        (p.title ? "<h2>" + esc(p.title) + "</h2>" : "") +
        '<div class="chips tight">' + tagLine + '<span class="chip sm withic">' + (window.MF_CATICON ? MF_CATICON(p.cat, 16) : "") + p.cat + "</span>" + (p.style ? '<span class="chip sm">' + p.style + "</span>" : "") +
        (p.price ? '<span class="chip sm price-chip">' + p.price + "</span>" : "") + "</div>" +
        (!asPro && p.cat === "Tattoo" && window.MFD && MFD.list(p.by).length ? '<button class="dz-more" data-act="designs" data-k="' + p.by + '">' + icon("brush") + "<span><b>Try a tattoo by " + esc(by.short) + "</b>" + MFD.list(p.by).length + " designs you can see on your own avatar</span>" + icon("next") + "</button>" : "") +
        '<div class="stats"><button data-like="' + p.id + '" class="like' + (S.liked[p.id] ? " on" : "") + '">' + icon("heart") + "<span>" + ((p.likes || 0) + (S.liked[p.id] ? 1 : 0)) + "</span></button>" +
        '<button data-act="comment">' + icon("chat") + "<span>" + (p.replies || 3) + "</span></button>" +
        '<button data-act="save" class="' + (S.saved[p.id] ? "on" : "") + '">' + icon("bookmark") + "<span>" + (S.saved[p.id] ? "Saved" : "Save") + "</span></button></div>" +
        (p.type === "want" ? '<div class="offers"><b>' + (p.offers ? p.offers + " masters offered to do this" : "Masters nearby will see your post") + '</b><div class="avs">' +
          ["ieva", "mei", "gija"].map(function (k) { return '<img class="av" src="' + P[k].av + '" alt="">'; }).join("") + "</div></div>" : "") +
        '<h3>Comments</h3><div class="comments">' + MF.COMMENTS.map(function (c) {
          return '<div class="cm"><img class="av" src="' + P[c[0]].av + '" alt=""><p><b>' + P[c[0]].name + "</b> " + esc(c[1]) + "</p></div>";
        }).join("") + '</div><div class="cm-input"><input placeholder="Add a comment…" aria-label="Add a comment"><button data-act="send-comment" aria-label="Send">' + icon("send") + "</button></div>" +
        (more.length ? "<h3>More from " + esc(by.short) + '</h3><div class="hscroll">' + more.map(function (m) {
          return '<button class="mini" data-open="' + m.id + '"><img src="' + m.img + '" alt=""></button>';
        }).join("") + "</div>" : "") +
        '<div style="height:120px"></div></div></div>' + actions;
    },
    mount: function (el) {
      var cmp = $(".ba-compare", el);
      if (cmp) $("input", cmp).addEventListener("input", function () { cmp.style.setProperty("--cut", this.value + "%"); });
      var sc = $(".post-scroll", el), top = $(".hero-top", el), hero = $(".post-hero", el);
      sc.addEventListener("scroll", function () {
        var y = sc.scrollTop;
        hero.style.transform = "translateY(" + (-y * 0.35) + "px) scale(" + (1 + Math.max(0, -y) / 600) + ")";
        top.classList.toggle("solid", y > 300);
      });
    }
  };

  /* ---------- booking: services ---------- */
  function bkHead(step, title) {
    var m = P[S.bk.master], dots = "";
    for (var i = 1; i <= 3; i++) dots += '<i class="' + (i <= step ? "on" : "") + '"></i>';
    return '<div class="topbar"><button class="iconbtn" data-act="back" aria-label="Back">' + icon("back") + '</button><div class="progress">' + dots + "</div>" +
      '<button class="iconbtn" data-act="cancel-bk" aria-label="Close">' + icon("x") + "</button></div>" +
      '<div class="pad"><div class="bk-who"><img class="av' + (m.kind === "salon" ? " salon" : "") + '" src="' + m.av + '" alt=""><span><b>' + esc(m.name) + "</b>" +
      esc(m.area) + "</span></div><h1 class=\"title\" style=\"font-size:26px\">" + title + "</h1></div>";
  }
  function bkTotals() {
    var svc = (MF.SERVICES[S.bk.master] || []).filter(function (s) { return S.bk.services.indexOf(s[0]) >= 0; });
    var min = 0, sum = 0, from = false;
    svc.forEach(function (s) { min += s[2]; sum += s[3]; from = from || s[4]; });
    return { list: svc, min: min, sum: sum, from: from, auto: svc.every(function (s) { return s[5]; }) };
  }
  SCREENS.bookService = {
    html: function () {
      var svc = MF.SERVICES[S.bk.master] || [];
      return bkHead(1, "What would you like?") +
        '<div class="scroll pad"><div class="svc-list">' + svc.map(function (s, i) {
          var on = S.bk.services.indexOf(s[0]) >= 0;
          return '<button class="svc' + (on ? " on" : "") + '" data-svc="' + s[0] + '" style="animation-delay:' + i * 50 + 'ms"><span><b>' + s[1] + "</b><small>" +
            icon("clock") + dur(s[2]) + (s[5] ? "" : " · confirmed by master") + '</small></span><em>' + money(s[3], s[4]) + '</em><i class="box">' + icon("check", ' stroke-width="3"') + "</i></button>";
        }).join("") + '</div><p class="small" style="margin:14px 2px">You can pick more than one service for the same visit.</p></div>' +
        '<div class="footer bk-foot"><div class="sum" id="bk-sum"></div><button class="btn" data-go="bookTime">Choose time</button></div>';
    },
    mount: function (el) {
      function upd() {
        var t = bkTotals();
        $("#bk-sum", el).innerHTML = t.list.length ? "<b>" + money(t.sum, t.from) + "</b><span>" + t.list.length + " service" + (t.list.length > 1 ? "s" : "") + " · " + dur(t.min) + "</span>" : "<span>Pick a service</span>";
        $("[data-go=bookTime]", el).disabled = !t.list.length;
      }
      el.addEventListener("click", function (e) {
        var b = e.target.closest("[data-svc]"); if (!b) return;
        var k = b.dataset.svc, i = S.bk.services.indexOf(k);
        if (i >= 0) S.bk.services.splice(i, 1); else S.bk.services.push(k);
        b.classList.toggle("on", i < 0); upd();
      });
      upd();
    }
  };

  /* ---------- booking: time ---------- */
  SCREENS.bookTime = {
    html: function () {
      if (S.bk.day === null) { for (var i = 0; i < 14; i++) if (slots(S.bk.master, i).length) { S.bk.day = i; break; } }
      var days = "";
      for (var j = 0; j < 14; j++) {
        var d = dayAt(j), n = slots(S.bk.master, j).length;
        days += '<button class="day' + (j === S.bk.day ? " on" : "") + (n ? "" : " none") + '" data-day="' + j + '"><small>' + (j === 0 ? "Today" : DOW[d.getDay()]) + "</small><b>" + d.getDate() + "</b><i></i></button>";
      }
      return bkHead(2, "When suits you?") +
        '<div class="days hscroll">' + days + '</div><div class="scroll pad"><div id="slots"></div></div>' +
        '<div class="footer bk-foot"><div class="sum" id="bk-when"></div><button class="btn" data-go="bookDetails" disabled>Continue</button></div>';
    },
    mount: function (el) {
      function render() {
        var list = slots(S.bk.master, S.bk.day), m = P[S.bk.master];
        settle("#slots", el);
        $("#slots", el).innerHTML = "<h3 class=\"lbl\">" + dayLabel(S.bk.day) + "</h3>" + (list.length ?
          '<div class="slots">' + list.map(function (t, i) {
            return '<button class="slot' + (S.bk.time === t ? " on" : "") + '" data-time="' + t + '" style="animation-delay:' + i * 35 + 'ms">' + t + "</button>";
          }).join("") + "</div>" :
          '<div class="note">' + icon("calendar") + "<span>No free time this day. Pick another day or message " + esc(m.short) + ".</span></div>") +
          '<button class="nobook" data-chat="' + S.bk.master + '">' + icon("chat") + "<span><b>Can’t find a time?</b>Message " + esc(m.short) +
          (m.online ? ' — <em class="on">online now</em>' : " — usually replies within an hour") + "</span>" + icon("next") + "</button>";
        $("#bk-when", el).innerHTML = S.bk.time ? "<b>" + dayLabel(S.bk.day) + "</b><span>at " + S.bk.time + " · " + dur(bkTotals().min) + "</span>" : "<span>Pick a time</span>";
        $("[data-go=bookDetails]", el).disabled = !S.bk.time;
      }
      el.addEventListener("click", function (e) {
        var d = e.target.closest("[data-day]");
        if (d) { S.bk.day = +d.dataset.day; S.bk.time = null; $$(".day", el).forEach(function (x) { x.classList.toggle("on", x === d); }); render(); }
        var t = e.target.closest("[data-time]");
        if (t) { S.bk.time = t.dataset.time; render(); }
      });
      render();
      var on = $(".day.on", el); if (on) on.scrollIntoView({ inline: "center", block: "nearest" });
    }
  };

  /* ---------- booking: details & deposit ---------- */
  SCREENS.bookDetails = {
    html: function () {
      var t = bkTotals(), m = P[S.bk.master], dep = t.sum >= 100 ? 30 : 10;
      S.bk.deposit = dep;
      return bkHead(3, "Almost done") +
        '<div class="scroll pad">' +
        '<div class="sumcard"><div><span class="small">When</span><b>' + dayLabel(S.bk.day) + ", " + S.bk.time + "</b></div>" +
        '<div><span class="small">Services</span><b>' + t.list.map(function (s) { return s[1]; }).join(", ") + "</b></div>" +
        '<div class="row2"><span class="small">Total</span><b>' + money(t.sum, t.from) + " · " + dur(t.min) + "</b></div></div>" +
        '<h3 class="lbl">Note for ' + esc(m.short) + '</h3><textarea id="bk-note" rows="3" placeholder="Length, shape, colour, allergies — anything that helps">' + esc(S.bk.comment) + "</textarea>" +
        '<h3 class="lbl">Reference photos</h3><div class="refs" id="refs"></div>' +
        '<div class="deposit"><span class="ic">' + icon("card") + "</span><span><b>€" + dep + " deposit now</b>The rest you pay " + esc(m.short) + " on the day. " +
        (t.auto ? "" : "Charged only after " + esc(m.short) + " confirms.") + '</span></div>' +
        '<div class="note">' + icon("shield") + "<span>Free cancellation up to 24 hours before the visit. Later, the deposit stays with the master.</span></div>" +
        '<div style="height:20px"></div></div>' +
        '<div class="footer"><button class="btn" data-act="confirm-bk">' + (t.auto ? "Pay €" + dep + " & book" : "Send request") + "</button></div>";
    },
    mount: function (el) {
      function refs() {
        $("#refs", el).innerHTML = S.bk.photos.map(function (src, i) {
          return '<div class="ref"><img src="' + src + '" alt=""><button data-rmref="' + i + '" aria-label="Remove">' + icon("x", ' stroke-width="3"') + "</button></div>";
        }).join("") + '<label class="ref add">' + icon("camera") + '<span>Add</span><input type="file" accept="image/*" hidden></label>';
        $("input[type=file]", el).addEventListener("change", function () {
          if (this.files[0]) { S.bk.photos.push(URL.createObjectURL(this.files[0])); refs(); }
        });
      }
      el.addEventListener("click", function (e) {
        var r = e.target.closest("[data-rmref]"); if (r) { S.bk.photos.splice(+r.dataset.rmref, 1); refs(); }
      });
      $("#bk-note", el).addEventListener("input", function () { S.bk.comment = this.value; });
      refs();
    }
  };

  SCREENS.bookDone = {
    html: function () {
      var b = S.bookings[0], m = P[b.master];
      var conf = "";
      for (var i = 0; i < 18; i++) conf += '<i style="--x:' + (Math.cos(i / 18 * 6.28) * (90 + (i % 3) * 30)).toFixed(0) + "px;--y:" + (Math.sin(i / 18 * 6.28) * (90 + (i % 3) * 30)).toFixed(0) + "px;background:" + (i % 2 ? "var(--p)" : "var(--s2)") + '"></i>';
      return '<div class="done"><div class="burst">' + conf + '<span class="okc">' + icon("check", ' stroke-width="3"') + "</span></div>" +
        "<h1 class=\"title\">" + (b.auto ? "You’re booked!" : "Request sent!") + "</h1>" +
        '<p class="sub">' + (b.auto ? esc(m.short) + " is expecting you. We’ll remind you 24 h and 2 h before." :
          esc(m.short) + " will confirm soon — usually within an hour. The deposit is charged after that.") + "</p>" +
        '<div class="sumcard left"><div class="bk-who" style="margin:0"><img class="av" src="' + m.av + '" alt=""><span><b>' + esc(m.name) + "</b>" + esc(m.area) + "</span></div>" +
        "<div><span class=\"small\">When</span><b>" + b.when + "</b></div><div><span class=\"small\">Services</span><b>" + b.services + "</b></div></div></div>" +
        '<div class="footer"><button class="btn ghost" data-act="calendar">' + icon("calendar") + "Add to calendar</button>" +
        '<button class="btn" data-act="bk-finish">Done</button></div>';
    }
  };

  /* ---------- chat ---------- */
  SCREENS.chat = {
    html: function (q) {
      var m = P[q.who], th = S.chats[q.who] || (S.chats[q.who] = { msgs: [], step: 0 });
      if (q.svc) th.pending = { type: "svc", names: q.svc.names, day: q.svc.day, price: q.svc.price, photo: q.svc.photo };
      else if (q.post) th.pending = { type: "post", id: q.post };
      return '<div class="topbar chat-top"><button class="iconbtn" data-act="back" aria-label="Back">' + icon("back") + "</button>" +
        '<img class="av" src="' + m.av + '" alt="" style="width:40px;height:40px"><div class="grow"><b>' + esc(m.name) + "</b><span>" +
        (S.as && S.as !== "client" ? "Client" + (m.minor ? " · 14–17" : "") : m.online ? '<em class="on">online</em>' : "usually replies within an hour") + '</span></div>' + (S.as && S.as !== "client" ? '<button class="iconbtn" data-act="m-offer" data-who="' + q.who + '" aria-label="Create booking">' : '<button class="iconbtn" data-startbook="' + q.who + '" aria-label="Book">') + icon("calendar") + "</button></div>" +
        '<div class="scroll chat-body" id="msgs"><div class="daychip">Today</div></div>' +
        '<div class="composer"><div class="attach" id="att"></div><div class="crow"><button class="iconbtn cplus" data-cplus aria-label="Attach">' + icon("plus", ' stroke-width="2.4"') + '</button><input type="file" accept="image/*" hidden id="cfile">' +
        '<textarea id="msg" rows="1" placeholder="Message ' + esc(m.short) + '…"></textarea><button class="iconbtn send" data-act="send" aria-label="Send">' + icon("mic") + "</button></div></div>";
    },
    mount: function (el, q) {
      var th = S.chats[q.who], box = $("#msgs", el), inp = $("#msg", el), sendBtn = $("[data-act=send]", el), m = P[q.who], att = $("#att", el);
      function ctxCard(c, removable) {
        if (c.type === "svc") return '<div class="ctx"><span class="cic">' + icon("calendar") + '</span><span class="grow"><small>Booking request</small><b>' + esc(c.names) + "</b><small>" +
          esc(c.day) + " · " + c.price + (c.photo ? " · " + c.photo + " photo" + (c.photo > 1 ? "s" : "") : "") + "</small></span>" + (removable ? '<button class="rm" data-rmatt aria-label="Remove">' + icon("x") + "</button>" : "") + "</div>";
        var p = postById(c.id); if (!p) return "";
        return '<div class="ctx">' + (p.img || p.after ? '<img src="' + (p.img || p.after) + '" alt="">' : '<span class="cic">' + icon("chat") + "</span>") +
          '<span class="grow"><small>Post</small><b>' + esc(p.title || p.text || "") + "</b><small>" + esc(P[p.by].name) + "</small></span>" + (removable ? '<button class="rm" data-rmatt aria-label="Remove">' + icon("x") + "</button>" : "") + "</div>";
      }
      function renderAtt() {
        att.innerHTML = th.pending ? '<div class="lbl2">' + icon("image") + "Attached to your message</div>" + ctxCard(th.pending, true) : "";
      }
      function bubble(msg, anim) {
        var div = document.createElement("div");
        div.className = "msg " + msg.from + (anim ? " pop" : "");
        if (msg.kind === "ctx") { div.className += " ctxmsg"; div.innerHTML = ctxCard(msg.c, false); }
        else if (msg.kind === "voice") div.innerHTML = '<span class="voice">' + icon("mic") + '<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><small>0:0' + msg.sec + "</small></span>";
        else if (msg.kind === "img") div.innerHTML = '<img src="' + msg.src + '" alt="">';
        else if (msg.kind === "board") {
          div.className += " boardmsg";
          div.innerHTML = '<button class="bcard" data-openboard="' + (msg.i === undefined ? "" : msg.i) + '"><span class="bthumbs">' + msg.imgs.map(function (s) { return '<img src="' + s + '" alt="">'; }).join("") +
            '</span><span class="bmeta">' + (msg.saved ? icon("bookmark") : icon("image")) + "<b>" + esc(msg.name) + "</b><small>" + msg.count + " looks</small></span></button>";
        }
        else if (msg.kind === "offer" && msg.from === "me") {
          div.className = "msg them offer mine" + (anim ? " pop" : "");
          div.innerHTML = "<b>" + icon("calendar") + "Booking sent</b><p>" + msg.text + '</p><em class="state ' + (msg.done ? "ok" : "wait") + '">' + (msg.done ? "Confirmed by client" : "Waiting for client") + "</em>";
        }
        else if (msg.kind === "offer") {
          div.className += " offer";
          div.innerHTML = '<b>' + icon("calendar") + "Booking for you</b><p>" + msg.text + '</p><button class="btn" data-act="accept-offer"' + (msg.done ? " disabled" : "") + ">" + (msg.done ? "Confirmed" : "Confirm booking") + "</button>";
        } else div.textContent = msg.text;
        box.appendChild(div); box.scrollTop = box.scrollHeight;
      }
      th.msgs.forEach(function (x) { bubble(x); });
      function push(msg) { th.msgs.push(msg); bubble(msg, true); }
      function reply() {
        var typing = document.createElement("div"); typing.className = "msg them typing"; typing.innerHTML = "<i></i><i></i><i></i>";
        setTimeout(function () { box.appendChild(typing); box.scrollTop = box.scrollHeight; }, 500);
        setTimeout(function () {
          typing.remove();
          if (S.as && S.as !== "client") {
            var cr = ["Hi! Yes please 🙂 Is Friday possible?", "Perfect, thank you! See you then 💛", "👍"];
            push({ from: "them", text: cr[Math.min(th.step, 2)] }); th.step++; return;
          }
          if (th.step === 0) push({ from: "them", text: MF.SUGGEST.hello });
          else if (th.step === 1) {
            push({ from: "them", text: MF.SUGGEST.later });
            var svc = (MF.SERVICES[q.who] || [])[0];
            push({ from: "them", kind: "offer", text: dayLabel(1) + " at " + slots(q.who, 1).concat(["15:30"])[0] + " · " + (svc ? svc[1] + " · " + money(svc[3], svc[4]) : "") });
          }
          th.step++;
        }, 1700);
      }
      function grow() { inp.style.height = "auto"; inp.style.height = Math.min(inp.scrollHeight + 3, 120) + "px"; }
      function syncBtn() { var on = !!inp.value.trim() || !!th.pending; sendBtn.innerHTML = on ? icon("send") : icon("mic"); sendBtn.classList.toggle("go", on); }
      inp.addEventListener("input", function () { grow(); syncBtn(); });
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
      function send() {
        var v = inp.value.trim();
        if (!v && !th.pending) { push({ from: "me", kind: "voice", sec: 4 }); reply(); return; }
        if (th.pending) { push({ from: "me", kind: "ctx", c: th.pending }); th.pending = null; renderAtt(); }
        if (v) push({ from: "me", text: v });
        inp.value = ""; grow(); syncBtn(); reply();
      }
      sendBtn.addEventListener("click", function (e) { e.stopPropagation(); send(); });
      $("input[type=file]", el).addEventListener("change", function () {
        if (this.files[0]) { push({ from: "me", kind: "img", src: URL.createObjectURL(this.files[0]) }); reply(); }
      });
      el.addEventListener("click", function (e) {
        if (e.target.closest("[data-rmatt]")) { th.pending = null; renderAtt(); syncBtn(); return; }
        var ob = e.target.closest("[data-openboard]");
        if (ob) { if (ob.dataset.openboard !== "" && msgFromMe(ob)) return go("board", { i: +ob.dataset.openboard }); return toast("Opens their board", "image"); }
        if (e.target.closest("[data-cplus]")) return plusMenu();
        if (!e.target.closest("[data-act=accept-offer]")) return;
        var o = th.msgs.filter(function (x) { return x.kind === "offer"; }).pop(); o.done = true;
        var svc = (MF.SERVICES[q.who] || [])[0];
        var tm1 = slots(q.who, 1).concat(["15:30"])[0];
        S.bookings.unshift({ master: q.who, when: dayLabel(1) + ", " + tm1, day: 1, time: tm1, services: svc ? svc[1] : "", auto: true, sum: svc ? money(svc[3], svc[4]) : "", deposit: 10, mins: svc ? svc[2] : 60, status: "confirmed" });
        e.target.closest("button").disabled = true; e.target.closest("button").textContent = "Confirmed";
        toast("Booked with " + m.short + " — see it in Bookings", "check");
      });
      function msgFromMe(el2) { var m2 = el2.closest(".msg"); return m2 && m2.classList.contains("me"); }
      function plusMenu() {
        var pro = S.as && S.as !== "client";
        sheet('<h2>Send</h2><div class="choices" style="margin-top:12px">' +
          '<button class="choice slim" data-cp="photo"><span class="ic">' + icon("image") + "</span><span><b>Photo</b><span>From your gallery</span></span></button>" +
          (!pro ? '<button class="choice slim" data-cp="board"><span class="ic">' + icon("bookmark") + "</span><span><b>Board</b><span>Send one of your boards — " + esc(m.short) + " sees all the looks</span></span></button>" : "") +
          (pro ? '<button class="choice slim" data-cp="offer"><span class="ic">' + icon("calendar") + "</span><span><b>Booking</b><span>Send a booking card to confirm</span></span></button>" : "") +
          "</div>", function (sh, close) {
            sh.addEventListener("click", function (e2) {
              var b = e2.target.closest("[data-cp]"); if (!b) return; close();
              if (b.dataset.cp === "photo") return $("#cfile", el).click();
              if (b.dataset.cp === "offer") return setTimeout(function () { window.MFX.act["m-offer"]({ dataset: { who: q.who } }); }, 220);
              setTimeout(boardPicker, 220);
            });
          });
      }
      function boardPicker() {
        var bs = S.boards || [];
        sheet('<h2>Send a board</h2><div class="boards">' + bs.map(function (bd, i) {
          var c = bd.posts[0] ? postById(bd.posts[0]) : null;
          return '<button class="board' + (bd.saved ? " savedb" : "") + '" data-sendb="' + i + '"><span class="bimg"><img src="' + (c ? c.img || c.after : "media/nails-soft.jpg") + '" alt="">' +
            (bd.saved ? '<i class="bmark">' + icon("bookmark") + "</i>" : "") + "</span><b>" + esc(bd.name) + "</b><small>" + bd.posts.length + " looks</small></button>";
        }).join("") + "</div>", function (sh, close) {
          sh.addEventListener("click", function (e2) {
            var b = e2.target.closest("[data-sendb]"); if (!b) return; close();
            var bd = bs[+b.dataset.sendb], imgs = bd.posts.slice(0, 3).map(function (id) { var pp = postById(id); return pp ? pp.img || pp.after : ""; }).filter(Boolean);
            push({ from: "me", kind: "board", i: +b.dataset.sendb, name: bd.name, imgs: imgs, count: bd.posts.length, saved: !!bd.saved }); reply();
          });
        });
      }
      renderAtt();
      if (th.pending) {
        inp.value = th.pending.type === "svc" ? "Hi! I’d like " + th.pending.names + ". " + th.pending.day + " has no free time — could you fit me in?" : "Hi! Can you do this look for me?";
      }
      setTimeout(function () { grow(); syncBtn(); }, 0);
    }
  };

  /* ---------- "+" : post or booking ---------- */
  function plusSheet() {
    sheet('<h2>What would you like to do?</h2><div class="choices" style="margin-top:14px">' +
      '<button class="choice big" data-plus="find"><span class="ic">' + icon("calendar") + "</span><span><b>Book something</b><span>Haircut, nails, tattoo, piercing — pick what and when, see free masters</span></span></button>" +
      '<p class="small" style="margin:6px 4px 0">Or share something</p>' +
      '<button class="choice slim" data-plus="post"><span class="ic">' + icon("image") + "</span><span><b>New post</b><span>Want this, my result or a question</span></span></button></div>",
      function (sh, close) {
        sh.addEventListener("click", function (e) {
          var b = e.target.closest("[data-plus]"); if (!b) return;
          close(); setTimeout(function () { go(b.dataset.plus === "post" ? "compose" : "find"); }, 200);
        });
      });
  }

  SCREENS.compose = {
    html: function () {
      var types = [["want", "Want this"], ["result", "My result"], ["text", "Question"]];
      var pics = ["nails-chrome.jpg", "hair-waves.jpg", "nails-soft.jpg", "tattoo-flower.jpg", "hair-red.jpg", "nails-french.jpg", "hair-portrait.jpg", "nails-hands.jpg"];
      S.draft = S.draft || { type: "want", img: "media/" + pics[0], text: "", cat: "Nails", tag: null };
      return '<div class="topbar"><button class="iconbtn" data-act="back" aria-label="Close">' + icon("x") + '</button><b class="grow" style="text-align:center;font-family:Nunito;font-size:17px">New post</b>' +
        '<button class="pill" data-act="publish">Post</button></div>' +
        '<div class="scroll pad"><div class="seg-tabs">' + types.map(function (t) {
          return '<button data-ptype="' + t[0] + '" class="' + (S.draft.type === t[0] ? "on" : "") + '">' + t[1] + "</button>";
        }).join("") + '</div><div id="cmp"></div><div style="height:30px"></div></div>';
    },
    mount: function (el) {
      var pics = ["nails-chrome.jpg", "hair-waves.jpg", "nails-soft.jpg", "tattoo-flower.jpg", "hair-red.jpg", "nails-french.jpg", "hair-portrait.jpg", "nails-hands.jpg"];
      function render() {
        var d = S.draft, isText = d.type === "text";
        var hint = { want: "Show the look you want. Masters nearby can reply with an offer.", result: "Show your new look and tag the master who did it.", text: "Ask the community — recommendations, ideas, anything beauty." }[d.type];
        settle("#cmp", el);
        $("#cmp", el).innerHTML = '<p class="small" style="margin:10px 2px 14px">' + hint + "</p>" +
          (isText ? '<div class="textpost big" style="background:var(--s)"><textarea id="d-text" rows="4" placeholder="Type your question…">' + esc(d.text) + "</textarea></div>" :
            '<div class="cmp-preview"><img src="' + d.img + '" alt=""></div><div class="gallery hscroll"><label class="gpick add">' + icon("camera") + '<input type="file" accept="image/*" hidden></label>' +
            pics.map(function (f) { return '<button class="gpick' + (d.img === "media/" + f ? " on" : "") + '" data-pic="media/' + f + '"><img src="media/' + f + '" alt=""></button>'; }).join("") + "</div>" +
            '<textarea id="d-text" rows="2" placeholder="' + (d.type === "want" ? "Describe it — e.g. this, but shorter, for Friday" : "Say something about it") + '">' + esc(d.text) + "</textarea>") +
          '<h3 class="lbl">Category</h3><div class="chips">' + ["Hair", "Nails", "Tattoo"].map(function (c) {
            return '<button class="chip sm' + (d.cat === c ? " on" : "") + '" data-dcat="' + c + '">' + c + "</button>";
          }).join("") + "</div>" +
          (d.type === "result" ? '<h3 class="lbl">Who did it?</h3><div class="chips">' + ["ieva", "mei", "gabija", "lukas", "amara", "gija"].map(function (k) {
            return '<button class="chip sm tagm' + (d.tag === k ? " on" : "") + '" data-dtag="' + k + '"><img class="av" src="' + P[k].av + '" alt="">' + P[k].name + "</button>";
          }).join("") + "</div>" : "");
        var t = $("#d-text", el); t.addEventListener("input", function () { S.draft.text = t.value; });
        var f = $("input[type=file]", el);
        if (f) f.addEventListener("change", function () { if (this.files[0]) { S.draft.img = URL.createObjectURL(this.files[0]); render(); } });
      }
      el.addEventListener("click", function (e) {
        var b = e.target.closest("[data-ptype],[data-pic],[data-dcat],[data-dtag]"); if (!b) return;
        if (b.dataset.ptype) { S.draft.type = b.dataset.ptype; $$("[data-ptype]", el).forEach(function (x) { x.classList.toggle("on", x === b); }); }
        if (b.dataset.pic) S.draft.img = b.dataset.pic;
        if (b.dataset.dcat) S.draft.cat = b.dataset.dcat;
        if (b.dataset.dtag) S.draft.tag = b.dataset.dtag;
        render();
      });
      render();
    }
  };
  function publish() {
    var d = S.draft;
    if (d.type === "text" && !d.text.trim()) return toast("Write your question first", "chat");
    if (d.type === "result" && !d.tag) return toast("Tag the master who did it", "user");
    var post = { id: "u" + Date.now(), by: "me", type: d.type, cat: d.cat, likes: 0 };
    if (d.type === "text") { post.text = d.text; post.color = "s"; post.replies = 0; }
    else { post.img = d.img; post.title = d.text || (d.type === "want" ? "Want this" : "My new look"); post.tag = d.tag; post.offers = 0; }
    S.myPosts.unshift(post); S.draft = null; S.feedTab = "For you";
    go("feed", {}, "root");
    setTimeout(function () { toast(d.type === "want" ? "Posted! Masters nearby will see it" : "Posted!", "check"); }, 350);
  }

  SCREENS.find = {
    html: function () {
      S.find = S.find || { cat: S.cats[0] && ["Hair", "Nails", "Tattoo", "Piercing"].indexOf(S.cats[0]) >= 0 ? S.cats[0] : "Hair", when: "This week", price: "Any" };
      return '<div class="topbar"><button class="iconbtn" data-act="back" aria-label="Back">' + icon("back") + '</button><b class="grow" style="text-align:center;font-family:Nunito;font-size:17px">Book something</b><span style="width:42px"></span></div>' +
        '<div class="scroll pad"><div id="fnd"></div><div style="height:40px"></div></div>';
    },
    mount: function (el) {
      function row(label, key, opts) {
        return '<h3 class="lbl">' + label + '</h3><div class="chips">' + opts.map(function (o) {
          return '<button class="chip sm' + (key === "cat" ? " withic" : "") + (S.find[key] === o ? " on" : "") + '" data-f="' + key + '" data-v="' + o + '">' + (key === "cat" && window.MF_CATICON ? MF_CATICON(o, 18) : "") + o + "</button>";
        }).join("") + "</div>";
      }
      function render() {
        var f = S.find, cap = { "Up to €40": 40, "Up to €80": 80, "Any": 1e9 }[f.price];
        var range = { "Today": [0, 0], "Tomorrow": [1, 1], "This week": [0, 6], "Any time": [0, 13] }[f.when];
        var groups = {}, order = [];
        Object.keys(MF.SERVICES).forEach(function (k) {
          if (P[k].cat.indexOf(f.cat) < 0) return;
          var first = null;
          for (var i = range[0]; i <= range[1] && !first; i++) { var sl = slots(k, i); if (sl.length) first = { day: i, time: sl[0] }; }
          if (!first) return;
          MF.SERVICES[k].forEach(function (sv) {
            if (!(sv[3] > 0 && sv[3] <= cap)) return;
            var t = sv[6] || sv[1];
            if (!groups[t]) { groups[t] = []; order.push(t); }
            groups[t].push({ m: k, sv: sv, first: first });
          });
        });
        function soon(a, b) { return (a.first.day - b.first.day) || a.first.time.localeCompare(b.first.time) || a.sv[3] - b.sv[3]; }
        function cheap(a, b) { return a.sv[3] - b.sv[3] || soon(a, b); }
        order.forEach(function (t) { groups[t].sort(f.sort === "Cheapest" ? cheap : soon); });
        order.sort(function (a, b) { return groups[b].length - groups[a].length || a.localeCompare(b); });
        var total = 0; order.forEach(function (t) { total += groups[t].length; });
        settle("#fnd", el);
        $("#fnd", el).innerHTML = row("What", "cat", ["Hair", "Nails", "Tattoo", "Piercing"]) + row("When", "when", ["Today", "Tomorrow", "This week", "Any time"]) +
          row("Budget", "price", ["Up to €40", "Up to €80", "Any"]) +
          '<div class="res-head"><h3 class="lbl">Pick a service</h3>' +
          '<div class="mini-seg">' + ["Soonest", "Cheapest"].map(function (o) {
            return '<button data-f="sort" data-v="' + o + '" class="' + ((f.sort || "Soonest") === o ? "on" : "") + '">' + o + "</button>";
          }).join("") + "</div></div>" +
          (order.length ? order.map(function (t, gi) {
            var g = groups[t], min = Math.min.apply(null, g.map(function (x) { return x.sv[3]; })), best = g.slice().sort(soon)[0];
            var open = f.open === t;
            return '<div class="stype' + (open ? " open" : "") + '" style="animation-delay:' + gi * 45 + 'ms"><button data-stype="' + esc(t) + '">' +
              '<span class="grow"><b>' + esc(t) + "</b><small>" + g.length + (g.length === 1 ? " master" : " masters") + " · earliest " + dayLabel(best.first.day) + " " + best.first.time + "</small></span>" +
              '<span class="avs">' + g.slice(0, 3).map(function (x) { return '<img class="av" src="' + P[x.m].av + '" alt="">'; }).join("") + "</span>" +
              "<em>from €" + min + "</em>" + icon("next", ' class="chev"') + "</button>" +
              '<div class="offers2">' + g.map(function (x, i) {
                var mm = P[x.m];
                return '<button class="offer2" data-findbook="' + x.m + "|" + x.sv[0] + "|" + x.first.day + '" style="animation-delay:' + i * 40 + 'ms"><img class="av' + (mm.kind === "salon" ? " salon" : "") + '" src="' + mm.av + '" alt="" style="width:40px;height:40px">' +
                  '<span class="grow"><b>' + esc(mm.name) + "</b><small>" + esc(x.sv[1]) + " · " + dur(x.sv[2]) + " · " + esc(mm.area) + "</small></span>" +
                  '<span class="rt"><em>' + money(x.sv[3], x.sv[4]) + '</em><i class="slotchip">' + dayLabel(x.first.day) + " " + x.first.time + "</i></span></button>";
              }).join("") + "</div></div>";
          }).join("") : '<div class="note">' + icon("search") + "<span>Nothing free with these filters. Try another day or budget.</span></div>");
      }
      el.addEventListener("click", function (e) {
        var b = e.target.closest("[data-f]"); if (!b) return;
        S.find[b.dataset.f] = b.dataset.v; if (b.dataset.f !== "sort") S.find.open = null; render();
      });
      el.addEventListener("click", function (e) {
        var t = e.target.closest("[data-stype]"); if (!t) return;
        S.find.open = S.find.open === t.dataset.stype ? null : t.dataset.stype; render();
        var o = $(".stype.open", el); if (o) setTimeout(function () { o.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 50);
      });
      el.addEventListener("click", function (e) {
        var b = e.target.closest("[data-findbook]"); if (!b) return;
        var x = b.dataset.findbook.split("|"); startBooking(x[0], null, x[1], +x[2]);
      });
      render();
    }
  };

  /* ---------- global clicks ---------- */
  function onClick(e) {
    var t = e.target.closest("[data-go],[data-act],[data-tab],[data-feedtab],[data-like],[data-open],[data-startbook],[data-chat]");
    if (!t || !current || !current.contains(t)) return;
    var d = t.dataset;
    if (d.go) return go(d.go);
    if (d.tab) {
      if (d.tab === "plus") {
        if (S.as && S.as !== "client" && window.MFM) return MFM.plus();
        if (!S.user) return authSheet("Sign up to post or book");
        return plusSheet();
      }
      return go(d.tab, {}, "root");
    }
    if (d.feedtab) { S.feedTab = d.feedtab; return go("feed", {}, "fade"); }
    if (d.like) {
      if (!S.user) return authSheet("Sign up to save what you love");
      S.liked[d.like] = !S.liked[d.like];
      var p = MF.POSTS.filter(function (x) { return x.id === d.like; })[0];
      t.classList.toggle("on", S.liked[d.like]); $("span", t).textContent = p.likes + (S.liked[d.like] ? 1 : 0);
      return;
    }
    if (d.open) return go("post", { id: d.open });
    if (d.startbook) { var cp = current.dataset.screen === "post" ? postById(stack[stack.length - 1].params.id) : null; return startBooking(d.startbook, cp); }
    if (d.chat) {
      if (needAuth("Sign up to message masters")) return;
      var scr = current.dataset.screen;
      if (/^book(Time|Service|Details)$/.test(scr) && S.bk) {
        var tt0 = bkTotals();
        return go("chat", { who: d.chat, svc: { names: tt0.list.map(function (x) { return x[1]; }).join(" + ") || "a visit", day: S.bk.day !== null ? dayLabel(S.bk.day) : "Any day", price: money(tt0.sum, tt0.from), photo: S.bk.photos.length } });
      }
      return go("chat", { who: d.chat, post: scr === "post" ? stack[stack.length - 1].params.id : null });
    }
    if (d.act && window.MFX && MFX.act[d.act]) return MFX.act[d.act](t, d);
    switch (d.act) {
      case "back": return back();
      case "login": return authSheet("Welcome back");
      case "auth": return authSheet();
      case "soon": return toast("Comes in the next build");
      case "share": return toast("Link copied", "share");
      case "more": return sheet('<h2>Post</h2><div class="stack"><button class="btn ghost" data-close>Not interested</button><button class="btn ghost" data-close>Report</button></div>');
      case "follow": if (needAuth("Sign up to follow masters")) return; t.classList.toggle("on"); t.textContent = t.classList.contains("on") ? "Following" : "Follow"; return;
      case "comment": if (needAuth("Sign up to comment")) return; var ci = $(".cm-input input", current); if (ci) { ci.scrollIntoView({ behavior: "smooth", block: "center" }); ci.focus(); } return;
      case "send-comment":
        var inp = $(".cm-input input", current); if (!inp || !inp.value.trim()) return;
        if (needAuth("Sign up to comment")) return;
        var div = document.createElement("div"); div.className = "cm pop"; div.innerHTML = '<img class="av" src="' + P.me.av + '" alt=""><p><b>You</b> ' + esc(inp.value) + "</p>";
        $(".comments", current).appendChild(div); inp.value = ""; return;
      case "save": return saveSheet(t);
      case "cancel-bk": return unwindTo("bookService");
      case "confirm-bk":
        var tt = bkTotals();
        var nb = { master: S.bk.master, when: dayLabel(S.bk.day) + ", " + S.bk.time, day: S.bk.day, time: S.bk.time, services: tt.list.map(function (x) { return x[1]; }).join(", "), auto: tt.auto, sum: money(tt.sum, tt.from), deposit: S.bk.deposit, mins: tt.min, status: tt.auto ? "confirmed" : "waiting" };
        if (S.bk.resched !== undefined) { S.bookings.splice(S.bk.resched, 1); }
        S.bookings.unshift(nb);
        if (window.MFM && MFM.receive) MFM.receive(S.bk, nb, tt);
        return go("bookDone", {}, "replace");
      case "calendar": return toast("Added to your calendar", "calendar");
      case "bk-finish": return go("bookings", {}, "root");
      case "publish": return publish();
      case "skip": return skipFrom(current.dataset.screen);
      case "restart": return restart();
      case "hide-guest": S.guestCard = false; var g = $(".guestcard", current); if (g) g.remove(); return;
      case "birth-next":
        if (age() < 14) return go("blocked", {}, "replace");
        return go("gender");
      case "cats-next": return S.cats.length === 1 ? go("styles") : toFeed();
      case "to-feed": return toFeed();
    }
  }
  function skipFrom(name) {
    if (name === "role") { S.role = S.role || "client"; return go("birthday"); }
    if (name === "gender") return go("categories");
    return toFeed();
  }
  function toFeed() {
    if (S.role === "master" || S.role === "salon") setTimeout(function () { toast("Master mode comes in a later build — showing the client feed", "brush"); }, 500);
    go("feed", {}, "root");
  }
  function restart() {
    S.as = "client"; $$(".deck [data-set=as]").forEach(function (b) { b.classList.toggle("on", b.dataset.v === "client"); });
    S.role = null; S.gender = null; S.cats = []; S.styles = []; S.user = null; S.guestCard = true; S.liked = {}; S.feedTab = "For you";
    go("splash", {}, "root");
  }

  /* ---------- presenter bar ---------- */
  function deck() {
    $(".deck").addEventListener("click", function (e) {
      var b = e.target.closest("[data-set]");
      if (b) { S[b.dataset.set] = b.dataset.v; set("morfana-" + b.dataset.set, b.dataset.v); applyTheme(); }
      if (e.target.closest("[data-deck=restart]")) restart();
    });
    $("#jump").addEventListener("change", function () {
      var v = this.value, needUser = ["chats", "notifs", "tryon", "master", "bookings", "settings"].indexOf(v) >= 0;
      if (!S.cats.length) S.cats = ["Nails"];
      if (needUser && !S.user) S.user = { name: "Denys", via: "demo" };
      if (v === "post") { go("feed", {}, "root"); return setTimeout(function () { go("post", { id: "p6" }); }, 350); }
      if (v === "master") { go("feed", {}, "root"); return setTimeout(function () { go("master", { id: "ieva" }); }, 350); }
      if (["chats", "notifs", "settings", "tryon"].indexOf(v) >= 0) { go("profile", {}, "root"); return setTimeout(function () { go(v); }, 350); }
      go(v, {}, "root");
    });
  }

  window.MFAPP = {
    S: S, SCREENS: SCREENS, go: go, back: back, sheet: sheet, toast: toast, authSheet: authSheet, needAuth: needAuth, tabbar: tabbar,
    startBooking: startBooking, needAuth: needAuth, slots: slots, dayLabel: dayLabel, dayAt: dayAt, money: money, dur: dur, postById: postById, postCard: postCard,
    age: age, esc: esc, $: $, $$: $$, applyTheme: applyTheme, set: set, mark: mark, bkTotals: bkTotals, NAME: NAME, MONTHS: MONTHS, DOW: DOW, MON: MON,
    current: function () { return current; }, stack: function () { return stack; }, root: function () { return root; }
  };
  document.addEventListener("DOMContentLoaded", function () {
    root = $(".screen-wrap");
    new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) lazyScan(n); }); }); }).observe(root, { childList: true, subtree: true });
    root.addEventListener("click", onClick);
    deck();
    applyTheme();
    var start = (location.hash || "").slice(1);
    go(SCREENS[start] && start !== "blocked" ? start : window.MFKEEP && MFKEEP.begun ? "feed" : "splash", {}, "root");
  });
})();
