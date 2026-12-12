/* Morfana beta — build 3: the rest of the client side.
   Search + map, bookings calendar and details, chats list, notifications,
   master / salon profiles, own profile with boards, tools and settings. */
(function () {
  var A = window.MFAPP, MF = window.MF, P = MF.PEOPLE, S = A.S, icon = MF.icon, esc = A.esc, $ = A.$, $$ = A.$$;
  var SC = A.SCREENS, go = A.go;

  /* ---------- extra demo data (all fictional) ---------- */
  var INFO = {
    ieva: { bio: "Soft, clean gel nails. Russian manicure, strengthening, minimal art. 6 years behind the desk.", ig: "ieva.nails.vln", addr: "Vytauto g. 12, Žvėrynas", hours: "Mon–Sat 10:00–19:00", salon: "gija",
      certs: [["Russian manicure — master level", "Nail Academy Vilnius", 2022], ["Gel strengthening & repair", "Kodi Professional", 2023]], rating: 4.9, reviews: 38, followers: "1.2k" },
    mei: { bio: "Nail art you can’t stop looking at. Hand-painted details, chrome, almond shapes.", ig: "mei.nailart", addr: "Naujamiestis (exact address after booking)", hours: "Tue–Sat 11:00–20:00",
      certs: [["Nail art & design", "Luxio Academy", 2021]], rating: 4.8, reviews: 52, followers: "2.4k", areaOnly: true },
    lukas: { bio: "Fine line, botanical and blackwork. Custom designs only — message me with your idea.", ig: "lukas.ink", addr: "Užupis (studio address after booking)", hours: "By appointment",
      certs: [["Hygiene & safety for tattoo artists", "NVSC Lithuania", 2020], ["Fine-line masterclass", "Inkbound Berlin", 2023]], rating: 5.0, reviews: 64, followers: "4.8k", areaOnly: true },
    gabija: { bio: "Colour specialist: balayage, lived-in blondes and soft pastel tones.", ig: "gabija.hair", addr: "Pilies g. 8, Old Town", hours: "Mon–Fri 9:00–18:00", salon: "gija",
      certs: [["Colour expert", "L’Oréal Professionnel", 2022], ["Balayage advanced", "Wella Studio Riga", 2024]], rating: 4.9, reviews: 41, followers: "3.1k" },
    amara: { bio: "Curly hair only. Dry cuts, definition and routines that actually work for your curls.", ig: "amara.curls", addr: "Konstitucijos pr. 7, Šnipiškės", hours: "Wed–Sun 10:00–18:00",
      certs: [["Curly cut specialist", "DevaCurl Academy", 2021]], rating: 5.0, reviews: 27, followers: "1.9k" },
    gija: { bio: "Hair and nails studio in Antakalnis. Six masters, one calm place.", ig: "studio.gija", addr: "Antakalnio g. 40, Antakalnis", hours: "Every day 9:00–21:00",
      certs: [["Licensed beauty salon", "Vilnius City", 2019]], rating: 4.8, reviews: 112, followers: "5.6k", team: ["ieva", "gabija"] }
  };
  var REVIEWS = [
    ["kotryna", 5, "Exactly what I showed in the photo. Super calm and careful.", "2 weeks ago", "Thank you, Kotryna! See you next month 💛"],
    ["ruta", 5, "Best in Vilnius, honestly. Booking was easy too.", "1 month ago", null],
    ["emilija", 4, "Lovely result, started 10 minutes late.", "2 months ago", "Sorry for the wait — next time it’s on me!"]
  ];
  /* map: x, y in a 400 x 640 plan of central Vilnius */
  var MAP = {
    districts: [
      ["Žvėrynas", 92, 262, 70], ["Šnipiškės", 214, 140, 74], ["Old Town", 262, 330, 64],
      ["Užupis", 338, 338, 46], ["Naujamiestis", 150, 400, 72], ["Antakalnis", 330, 160, 70]
    ],
    pins: { ieva: [84, 280], gabija: [252, 318], amara: [206, 150], gija: [326, 178], lukas: [338, 338], mei: [150, 400] },
    me: [236, 372]
  };
  if (!S.boards) S.boards = [
    { name: "Saved", saved: true, posts: ["p4", "p2", "p9", "p1", "p13", "p7", "p16", "p15", "p11", "p14"] },
    { name: "Nails ideas", posts: ["p1", "p7", "p15", "p11"] },
    { name: "Summer hair", posts: ["p4", "p13", "p9"] },
    { name: "Tattoo someday", posts: ["p2", "p16", "p14"] }
  ];
  S.past = S.past || [{ master: "gija", when: "Fri, 20 Nov, 14:00", services: "Cut & blow-dry", sum: "€45", reviewed: false }];
  S.settings = S.settings || { lang: "English", dm: "Everyone", priv: false, n1: true, n2: true, n3: true, n4: false };
  S.following = S.following || {};

  var MASTERS = ["ieva", "mei", "lukas", "gabija", "amara", "gija"];
  window.MFC = { INFO: INFO, MAP: MAP, MASTERS: MASTERS, REVIEWS: REVIEWS };
  function avHtml(k, size) {
    var m = P[k];
    return '<img class="av' + (m.kind === "salon" ? " salon" : "") + '" src="' + m.av + '" alt="" style="width:' + size + "px;height:" + size + 'px">';
  }
  function head(title, right) {
    return '<div class="apphead"><h1 class="title" style="margin:0;font-size:28px">' + title + '</h1><span class="grow"></span>' + (right || "") + "</div>";
  }
  function bar(title, right) {
    return '<div class="topbar slim"><button class="iconbtn" data-act="back" aria-label="Back">' + icon("back") + '</button><b class="grow tb-title">' + title + "</b>" + (right || '<span style="width:42px"></span>') + "</div>";
  }
  function stars(n) { var s = ""; for (var i = 1; i <= 5; i++) s += '<i class="st' + (i <= n ? " on" : "") + '">' + icon("star") + "</i>"; return '<span class="stars">' + s + "</span>"; }
  function seg(name, opts, val) {
    return '<div class="mini-seg wide">' + opts.map(function (o) { return '<button data-seg="' + name + '" data-v="' + o + '" class="' + (val === o ? "on" : "") + '">' + o + "</button>"; }).join("") + "</div>";
  }

  /* ======================= SEARCH ======================= */
  S.sr = S.sr || { q: "", cat: null, style: null, view: "List", near: false, who: "All", today: false, price: "Any", pick: null };
  function searchResults() {
    var r = S.sr, q = r.q.trim().toLowerCase(), cap = { "Up to €40": 40, "Up to €80": 80, "Any": 1e9 }[r.price];
    return MF.POSTS.filter(function (p) {
      var by = P[p.by];
      if (r.cat && p.cat !== r.cat) return false;
      if (r.style && p.style !== r.style) return false;
      if (r.who === "Masters" && by.kind !== "master") return false;
      if (r.who === "Salons" && by.kind !== "salon") return false;
      if ((r.near || r.today || r.who !== "All" || r.price !== "Any") && by.kind === "client") return false;
      if (r.today && !A.slots(p.by, 0).length) return false;
      if (r.near && ["Old Town", "Užupis", "Naujamiestis", "Žvėrynas"].indexOf(by.area) < 0) return false;
      if (r.price !== "Any") { var n = parseInt(String(p.price || "").replace(/\D/g, ""), 10); if (!n || n > cap) return false; }
      if (q && (p.title + " " + p.cat + " " + (p.style || "") + " " + by.name + " " + (p.text || "")).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function filterChips() {
    var r = S.sr;
    return '<div class="fchips hscroll">' +
      '<button class="fchip' + (r.near ? " on" : "") + '" data-sf="near">' + icon("pin") + "Nearby</button>" +
      '<button class="fchip' + (r.today ? " on" : "") + '" data-sf="today">' + icon("clock") + "Free today</button>" +
      '<button class="fchip' + (r.who !== "All" ? " on" : "") + '" data-sf="who">' + (r.who === "All" ? "Masters & salons" : r.who) + "</button>" +
      '<button class="fchip' + (r.price !== "Any" ? " on" : "") + '" data-sf="price">' + (r.price === "Any" ? "Price" : r.price) + "</button>" +
      '<button class="fchip' + (r.pick ? " on" : "") + '" data-sf="date">' + icon("calendar") + (r.pick !== null ? A.dayLabel(r.pick) : "Date") + "</button></div>";
  }
  SC.search = {
    html: function () {
      var r = S.sr;
      return '<div class="apphead"><h1 class="title" style="margin:0;font-size:28px">Search</h1><span class="grow"></span>' +
        '<div class="mini-seg">' + ["List", "Map"].map(function (v) { return '<button data-view="' + v + '" class="' + (r.view === v ? "on" : "") + '">' + v + "</button>"; }).join("") + "</div></div>" +
        '<div class="pad"><div class="searchbox">' + icon("search") + '<input id="sq" placeholder="Styles, masters, “french nails”…" value="' + esc(r.q) + '" autocomplete="off">' +
        '<button data-act="sr-clear" id="sclr" aria-label="Clear">' + icon("x") + "</button></div></div>" +
        '<div id="sbody" class="sbody"></div>' + A.tabbar("search");
    },
    mount: function (el) {
      var body = $("#sbody", el);
      function render() {
        var r = S.sr;
        $("#sclr", el).style.display = r.q || r.cat ? "" : "none";
        if (r.view === "Map") { body.className = "sbody map-mode"; body.innerHTML = filterChips() + mapHtml(); mountMap(body); return; }
        if (window.MF_SETTLE) MF_SETTLE("#sbody", el);
        body.className = "sbody scroll" + (body.dataset.r ? " settled" : "");
        if (!r.cat && !r.q) {
          body.innerHTML = '<div class="pad"><h3 class="lbl">Categories</h3></div><div class="cats hscroll">' + MF.CATEGORIES.map(function (c, i) {
            return '<button class="catcard" data-scat="' + c.key + '" style="animation-delay:' + i * 40 + 'ms"' + (c.soon ? " disabled" : "") + '><img src="' + c.img + '" alt=""><span class="catic">' + (window.MF_CATICON ? '<i class="catglass">' + MF_CATICON(c.key, 20) + "</i>" : "") + "</span><b>" + c.key + "</b>" + (c.soon ? '<span class="soon">Soon</span>' : "") + "</button>";
          }).join("") + "</div>" +
            '<div class="pad"><h3 class="lbl">Trending in Vilnius</h3><div class="chips">' + [["Nails", "Chrome"], ["Hair", "Balayage"], ["Tattoo", "Fine line"], ["Nails", "French"], ["Hair", "Curly"], ["Tattoo", "Botanical"]].map(function (x) {
              return '<button class="chip sm" data-scat="' + x[0] + '" data-sstyle="' + x[1] + '">' + x[1] + "</button>";
            }).join("") + '</div><h3 class="lbl">Masters near you</h3></div><div class="hscroll people">' + MASTERS.map(function (k) {
              return '<button class="person" data-profile="' + k + '">' + avHtml(k, 64) + "<b>" + esc(P[k].short) + "</b><small>" + esc(P[k].area) + "</small></button>";
            }).join("") + '</div><div style="height:120px"></div>';
          return;
        }
        var list = searchResults();
        var cat = MF.CATEGORIES.filter(function (c) { return c.key === r.cat; })[0];
        body.innerHTML = (cat ? '<div class="stylerow hscroll"><button class="chip sm withic' + (!r.style ? " on" : "") + '" data-sstyle="">' + (window.MF_CATICON ? MF_CATICON(cat.key, 16) : "") + "All " + cat.key.toLowerCase() + "</button>" +
          cat.styles.map(function (s) { return '<button class="chip sm' + (r.style === s ? " on" : "") + '" data-sstyle="' + s + '">' + s + "</button>"; }).join("") + "</div>" : "") +
          filterChips() +
          '<div class="pad"><h3 class="lbl" style="margin-top:8px">' + list.length + " result" + (list.length === 1 ? "" : "s") + "</h3></div>" +
          (list.length ? '<div class="masonry">' + list.map(A.postCard).join("") + "</div>" :
            '<div class="empty" style="padding-bottom:140px"><div class="blob">' + icon("search") + "</div><h2>Nothing here yet</h2><p>Try fewer filters or another style.</p></div>");
      }
      el.addEventListener("click", function (e) {
        var mc = e.target.closest("[data-mapcat]");
        if (mc) { S.sr.cat = mc.dataset.mapcat === "All" ? null : mc.dataset.mapcat; S.sr.style = null; return render(); }
        var b = e.target.closest("[data-view],[data-scat],[data-sstyle],[data-sf]"); if (!b) return;
        var r = S.sr;
        if (b.dataset.view) { r.view = b.dataset.view; $$("[data-view]", el).forEach(function (x) { x.classList.toggle("on", x === b); }); }
        if (b.dataset.scat) { r.cat = b.dataset.scat; r.style = b.dataset.sstyle || null; }
        else if (b.dataset.sstyle !== undefined) r.style = b.dataset.sstyle || null;
        if (b.dataset.sf === "near") r.near = !r.near;
        if (b.dataset.sf === "today") { r.today = !r.today; r.pick = null; }
        if (b.dataset.sf === "who") r.who = { "All": "Masters", "Masters": "Salons", "Salons": "All" }[r.who];
        if (b.dataset.sf === "price") return pickSheet("Price", ["Up to €40", "Up to €80", "Any"], r.price, function (v) { r.price = v; render(); });
        if (b.dataset.sf === "date") {
          var opts = [], i; for (i = 0; i < 7; i++) opts.push(A.dayLabel(i));
          return pickSheet("Free on", opts.concat(["Any day"]), r.pick === null ? "Any day" : A.dayLabel(r.pick), function (v) { r.pick = v === "Any day" ? null : opts.indexOf(v); r.today = r.pick === 0; render(); });
        }
        render();
      });
      var sq = $("#sq", el), tmr;
      sq.addEventListener("input", function () { clearTimeout(tmr); tmr = setTimeout(function () { S.sr.q = sq.value; if (S.sr.view === "Map") S.sr.view = "List"; render(); }, 180); });
      render();
    }
  };
  function pickSheet(title, opts, val, cb) {
    A.sheet("<h2>" + title + '</h2><div class="picklist">' + opts.map(function (o) {
      return '<button data-pick="' + esc(o) + '" class="' + (o === val ? "on" : "") + '"><span>' + esc(o) + "</span>" + icon("check", ' stroke-width="3"') + "</button>";
    }).join("") + "</div>", function (sh, close) {
      sh.addEventListener("click", function (e) { var b = e.target.closest("[data-pick]"); if (!b) return; close(); setTimeout(function () { cb(b.dataset.pick); }, 120); });
    });
  }

  /* ---------- map of Vilnius (schematic) ---------- */
  function mapList() { var c = S.sr.cat; return MASTERS.filter(function (k) { return !c || P[k].cat.indexOf(c) >= 0; }); }
  function mapHtml() {
    var LIST = mapList();
    var d = MAP.districts.map(function (x) {
      return '<g class="dist"><circle cx="' + x[1] + '" cy="' + x[2] + '" r="' + x[3] + '"/><text x="' + x[1] + '" y="' + (x[2] - x[3] + 22) + '">' + x[0] + "</text></g>";
    }).join("");
    var areaOnly = LIST.filter(function (k) { return INFO[k].areaOnly; }).map(function (k) {
      var p = MAP.pins[k]; return '<circle class="zone" cx="' + p[0] + '" cy="' + p[1] + '" r="40"/>';
    }).join("");
    var pins = LIST.map(function (k, i) {
      var p = MAP.pins[k], m = P[k], zone = INFO[k].areaOnly;
      return '<button class="pin' + (m.kind === "salon" ? " salon" : "") + (zone ? " zone-pin" : "") + '" data-pin="' + k + '" style="left:' + (p[0] / 4) + "%;top:" + (p[1] / 6.4) + "%;animation-delay:" + i * 70 + 'ms"><img src="' + m.av + '" alt=""><i></i></button>';
    }).join("");
    return '<div class="map"><div class="map-layer"><svg viewBox="0 0 400 640" preserveAspectRatio="xMidYMid slice">' +
      '<rect width="400" height="640" class="land"/>' +
      '<path class="park" d="M-10 330c40-30 80-10 90 30s-30 70-70 60-60-60-20-90z"/><path class="park" d="M300 240c30-10 70 10 70 40s-40 40-60 30-40-60-10-70z"/>' +
      '<path class="road" d="M0 470 L400 430 M120 0 L170 640 M0 300 L400 260 M260 0 L240 640 M60 640 L360 0"/>' +
      d + areaOnly +
      '<path class="river" d="M-20 190 C 50 160, 110 250, 170 225 S 250 150, 300 205 S 370 280, 420 245"/>' +
      '<path class="river thin" d="M300 640 C 320 520, 360 450, 350 360 S 300 290, 290 230"/>' +
      '<text class="rv" x="40" y="186">Neris</text></svg>' +
      '<span class="medot" style="left:' + MAP.me[0] / 4 + "%;top:" + MAP.me[1] / 6.4 + '%"></span>' + pins + "</div>" +
      '<div class="map-tools"><button class="iconbtn" data-act="map-me" aria-label="My location">' + icon("pin") + "</button></div>" +
      '<div class="map-cats">' + ["All", "Hair", "Nails", "Tattoo", "Piercing"].map(function (c) {
        return '<button class="fchip' + ((S.sr.cat || "All") === c ? " on" : "") + '" data-mapcat="' + c + '">' + (c !== "All" && window.MF_CATICON ? MF_CATICON(c, 16) : "") + c + "</button>";
      }).join("") + "</div>" +
      '<div class="map-cards hscroll">' + LIST.map(function (k) {
        var m = P[k], sv = MF.SERVICES[k][0];
        return '<button class="mapcard" data-profile="' + k + '" data-mc="' + k + '">' + avHtml(k, 46) + '<span class="grow"><b>' + esc(m.name) + "</b><small>" + esc(m.cat) + " · " + esc(m.area) +
          (INFO[k].areaOnly ? " (area)" : "") + "</small><em>" + icon("clock") + nextFree(k) + "</em></span></button>";
      }).join("") + "</div></div>";
  }
  function nextFree(k) { for (var i = 0; i < 14; i++) { var s = A.slots(k, i); if (s.length) return A.dayLabel(i) + " · " + s[0]; } return "—"; }
  function mountMap(body) {
    var layer = $(".map-layer", body), sx = 0, sy = 0, ox = 0, oy = 0, down = false, moved = false;
    layer.style.transform = "translate(" + S.sr.mx + "px," + S.sr.my + "px)";
    ox = S.sr.mx || 0; oy = S.sr.my || 0;
    layer.addEventListener("pointerdown", function (e) { down = true; moved = false; sx = e.clientX; sy = e.clientY; layer.setPointerCapture(e.pointerId); });
    layer.addEventListener("pointermove", function (e) {
      if (!down) return; var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      var nx = Math.max(-140, Math.min(140, ox + dx)), ny = Math.max(-220, Math.min(120, oy + dy));
      layer.style.transform = "translate(" + nx + "px," + ny + "px)"; S.sr.mx = nx; S.sr.my = ny;
    });
    layer.addEventListener("pointerup", function (e) {
      down = false; ox = S.sr.mx || 0; oy = S.sr.my || 0;
      if (!moved) { var pin = document.elementFromPoint(e.clientX, e.clientY); pin = pin && pin.closest("[data-pin]"); if (pin) selectPin(pin.dataset.pin); }
    });
    function selectPin(k) {
      $$(".pin", body).forEach(function (p) { p.classList.toggle("sel", p.dataset.pin === k); });
      $$(".mapcard", body).forEach(function (c) { c.classList.toggle("sel", c.dataset.mc === k); });
      var c = $('.mapcard[data-mc="' + k + '"]', body); if (c) c.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
    $(".map-cards", body).addEventListener("scroll", function () {
      var cs = $$(".mapcard", body), box = this.getBoundingClientRect(), best = null, bd = 1e9;
      cs.forEach(function (c) { var r = c.getBoundingClientRect(), dd = Math.abs(r.left + r.width / 2 - box.left - box.width / 2); if (dd < bd) { bd = dd; best = c; } });
      if (best) $$(".pin", body).forEach(function (p) { p.classList.toggle("sel", p.dataset.pin === best.dataset.mc); });
    });
  }

  /* ======================= BOOKINGS ======================= */
  S.bkView = S.bkView || "Upcoming";
  SC.bookings = {
    html: function () {
      var dots = {};
      S.bookings.forEach(function (b) { if (b.status !== "cancelled" && b.day !== undefined) dots[A.dayAt(b.day).getDate()] = 1; });
      var first = new Date(2026, 11, 1), off = (first.getDay() + 6) % 7, cells = "";
      for (var i = 0; i < off; i++) cells += "<i></i>";
      for (var d = 1; d <= 31; d++) cells += '<span class="' + (d === 12 ? "today " : "") + (d < 12 ? "past " : "") + (dots[d] ? "has" : "") + '">' + d + "</span>";
      var list = S.bkView === "Upcoming" ? S.bookings : S.past;
      var cards = list.map(function (b, i) {
        var m = P[b.master], st = b.status || "done";
        return '<button class="bkcard' + (st === "cancelled" ? " cancelled" : "") + '" data-' + (S.bkView === "Upcoming" ? "bk" : "past") + '="' + i + '" style="animation-delay:' + i * 60 + 'ms">' +
          '<span class="when"><b>' + esc(b.when.split(",")[0]) + "</b><small>" + esc(b.when.split(",").slice(1).join(",")) + "</small></span>" +
          '<span class="grow"><span class="who2">' + avHtml(b.master, 24) + esc(m.name) + "</span><small>" + esc(b.services) + "</small>" +
          (S.bkView === "Past" ? (b.reviewed ? '<em class="state ok">Reviewed</em>' : '<em class="state wait">Leave a review</em>') :
            '<em class="state ' + (st === "confirmed" ? "ok" : st === "cancelled" ? "off" : "wait") + '">' + { confirmed: "Confirmed", waiting: "Waiting for master", cancelled: "Cancelled" }[st] + "</em>") +
          "</span>" + icon("next") + "</button>";
      }).join("");
      return head("Bookings", '<button class="iconbtn" data-act="chats" aria-label="Chats">' + icon("chat") + "</button>") +
        '<div class="scroll pad">' +
        '<div class="cal"><div class="cal-h"><b>December 2026</b><span class="small">' + S.bookings.filter(function (b) { return b.status !== "cancelled"; }).length + " upcoming</span></div>" +
        '<div class="cal-g">' + ["M", "T", "W", "T", "F", "S", "S"].map(function (x) { return "<small>" + x + "</small>"; }).join("") + cells + "</div></div>" +
        seg("bkv", ["Upcoming", "Past"], S.bkView) +
        (cards || '<div class="empty" style="padding:30px 10px"><div class="blob">' + icon("calendar") + "</div><h2>No bookings yet</h2><p>Find a look you love and tap Book on it.</p>" +
          '<div style="height:8px"></div><button class="pill" data-go="find">Book a service</button></div>') +
        '<div style="height:120px"></div></div>' + A.tabbar("bookings");
    },
    mount: function (el) {
      el.addEventListener("click", function (e) {
        var s = e.target.closest("[data-seg=bkv]"); if (s) { S.bkView = s.dataset.v; return go("bookings", {}, "fade"); }
        var b = e.target.closest("[data-bk]"); if (b) return go("bkDetail", { i: +b.dataset.bk });
        var p = e.target.closest("[data-past]"); if (p) return reviewSheet(+p.dataset.past);
      });
    }
  };

  SC.bkDetail = {
    html: function (q) {
      var b = S.bookings[q.i], m = P[b.master], inf = INFO[b.master], st = b.status;
      return bar("Booking") + '<div class="scroll pad">' +
        '<div class="bk-hero"><em class="state ' + (st === "confirmed" ? "ok" : st === "cancelled" ? "off" : "wait") + '">' + { confirmed: "Confirmed", waiting: "Waiting for " + esc(m.short), cancelled: "Cancelled" }[st] + "</em>" +
        "<h1 class=\"title\" style=\"font-size:28px;margin:10px 0 2px\">" + esc(b.when) + '</h1><p class="sub" style="margin:0">' + A.dur(b.mins || 60) + " · " + esc(b.services) + "</p></div>" +
        '<button class="mcard" data-profile="' + b.master + '">' + avHtml(b.master, 48) + '<span class="grow"><b>' + esc(m.name) + "</b><small>" + esc(inf.addr) + "</small></span>" + icon("next") + "</button>" +
        '<div class="minimap"><svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice"><rect width="400" height="160" class="land"/><path class="road" d="M0 120 L400 90 M150 0 L180 160 M0 40 L400 70"/>' +
        '<path class="river" d="M-20 60 C 80 20, 160 110, 260 70 S 380 30, 420 60"/></svg><span class="pin big" style="left:50%;top:52%"><img src="' + m.av + '" alt=""><i></i></span>' +
        '<button class="pill ghost" data-act="toast" data-msg="Opening directions in Maps">' + icon("pin") + "Directions</button></div>" +
        '<div class="sumcard"><div class="row2" style="border:0;padding:0"><span class="small">Total</span><b>' + esc(b.sum || "") + "</b></div>" +
        '<div><span class="small">Deposit</span><b>€' + (b.deposit || 10) + (st === "waiting" ? " — charged after confirmation" : st === "cancelled" ? " — refunded" : " paid") + "</b></div>" +
        '<div><span class="small">Cancellation</span><b>Free until 24 h before the visit</b></div></div>' +
        (st !== "cancelled" ? '<div class="grid2"><button class="btn ghost" data-chat="' + b.master + '">' + icon("chat") + "Message</button>" +
          '<button class="btn ghost" data-act="calendar">' + icon("calendar") + "To calendar</button>" +
          '<button class="btn ghost" data-act="resched" data-i="' + q.i + '">' + icon("clock") + "Reschedule</button>" +
          '<button class="btn ghost danger" data-act="cancel-booking" data-i="' + q.i + '">' + icon("x") + "Cancel</button></div>" : "") +
        '<div style="height:40px"></div></div>';
    }
  };
  function reviewSheet(i) {
    var b = S.past[i], m = P[b.master], val = 0;
    if (b.reviewed) return A.toast("You already reviewed this visit", "star");
    A.sheet("<h2>How was " + esc(m.name) + '?</h2><p class="sub" style="margin:0">' + esc(b.services) + " · " + esc(b.when) + "</p>" +
      '<div class="rate">' + [1, 2, 3, 4, 5].map(function (n) { return '<button data-rate="' + n + '" aria-label="' + n + ' stars">' + icon("star") + "</button>"; }).join("") + "</div>" +
      '<textarea rows="3" placeholder="What did you like? Anything to improve?"></textarea>' +
      '<p class="small" style="margin:8px 2px 14px">Reviews are only possible after a real visit. ' + esc(m.short) + " can reply publicly.</p>" +
      '<button class="btn" data-sendrev disabled>Post review</button>', function (sh, close) {
        sh.addEventListener("click", function (e) {
          var r = e.target.closest("[data-rate]");
          if (r) { val = +r.dataset.rate; $$("[data-rate]", sh).forEach(function (x) { x.classList.toggle("on", +x.dataset.rate <= val); }); $("[data-sendrev]", sh).disabled = false; }
          if (e.target.closest("[data-sendrev]")) {
            b.reviewed = true; close();
            setTimeout(function () {
              A.sheet('<div class="center"><span class="okc sm">' + icon("check", ' stroke-width="3"') + "</span><h2>Thanks for your review!</h2>" +
                '<p class="sub">Show off your new look? Post it as “My result” and tag ' + esc(m.short) + ".</p></div>" +
                '<div class="stack"><button class="btn" data-close data-mkresult="' + b.master + '">Share my result</button><button class="btn ghost" data-close>Not now</button></div>',
                function (sh2) {
                  sh2.addEventListener("click", function (e2) {
                    var mk = e2.target.closest("[data-mkresult]"); if (!mk) return;
                    S.draft = { type: "result", img: "media/hair-portrait.jpg", text: "", cat: "Hair", tag: mk.dataset.mkresult };
                    setTimeout(function () { go("compose"); }, 250);
                  });
                });
              if (A.current().dataset.screen === "bookings") go("bookings", {}, "fade");
            }, 300);
          }
        });
      });
  }

  /* ======================= CHATS & NOTIFICATIONS ======================= */
  function seedChats() {
    if (S.chatsSeeded) return; S.chatsSeeded = true;
    if (!S.chats.ieva) S.chats.ieva = { msgs: [{ from: "me", text: "Is gel strengthening ok for very thin nails?" }, { from: "them", text: "Yes, it’s made exactly for that. See you soon! 💅" }], step: 2, time: "18:20", unread: 1 };
    if (!S.chats.gija) S.chats.gija = { msgs: [{ from: "them", text: "Thanks for visiting Studio Gija! How do you like the cut?" }], step: 2, time: "Mon" };
  }
  SC.chats = {
    html: function () {
      seedChats();
      var keys = Object.keys(S.chats);
      return bar("Messages", '<button class="iconbtn" data-act="toast" data-msg="Message settings live in Profile → Settings" aria-label="Settings">' + icon("sliders") + "</button>") +
        '<div class="pad"><div class="searchbox">' + icon("search") + '<input placeholder="Search messages" aria-label="Search messages"></div></div>' +
        '<div class="scroll">' + keys.map(function (k, i) {
          var th = S.chats[k], m = P[k], last = th.msgs[th.msgs.length - 1] || { text: "" };
          var txt = last.kind === "voice" ? "🎤 Voice message" : last.kind === "img" ? "📷 Photo" : last.kind === "offer" ? "📅 Booking offer" : last.text;
          return '<button class="thread" data-thread="' + k + '" style="animation-delay:' + i * 50 + 'ms">' + '<span class="avw">' + avHtml(k, 54) + (m.online ? "<i></i>" : "") + "</span>" +
            '<span class="grow"><b>' + esc(m.name) + "</b><small>" + (last.from === "me" ? "You: " : "") + esc(txt || "") + "</small></span>" +
            '<span class="tm"><small>' + (th.time || "now") + "</small>" + (th.unread ? "<em>" + th.unread + "</em>" : "") + "</span></button>";
        }).join("") + "</div>";
    },
    mount: function (el) {
      el.addEventListener("click", function (e) { var t = e.target.closest("[data-thread]"); if (!t) return; S.chats[t.dataset.thread].unread = 0; go("chat", { who: t.dataset.thread }); });
    }
  };
  SC.notifs = {
    html: function () {
      var items = [];
      if (S.bookings[0]) items.push(["ok", S.bookings[0].master, (S.bookings[0].status === "confirmed" ? "confirmed your booking for " : "got your request for ") + S.bookings[0].when, "now", { bk: 0 }]);
      if (S.myPosts.some(function (p) { return p.type === "want"; })) items.push(["want", "mei", "and 2 other masters replied to your “Want this”", "5 min", { chat: "mei" }]);
      items = items.concat([
        ["remind", "gija", "Reminder: rate your visit on 20 Nov", "2 h", { past: 0 }],
        ["post", "lukas", "posted new work", "3 h", { post: "p16" }],
        ["post", "gabija", "posted new work", "Yesterday", { post: "p13" }],
        ["follow", "amara", "started following you", "2 days", { profile: "amara" }]
      ]);
      return bar("Notifications") + '<div class="scroll">' + items.map(function (n, i) {
        var m = P[n[1]], post = n[4].post ? A.postById(n[4].post) : null;
        return '<button class="notif" data-ntf=\'' + JSON.stringify(n[4]) + '\' style="animation-delay:' + i * 45 + 'ms">' + avHtml(n[1], 46) +
          '<span class="grow"><span><b>' + esc(m.name) + "</b> " + esc(n[2]) + "</span><small>" + n[3] + "</small></span>" +
          (post ? '<img class="thumb" src="' + post.img + '" alt="">' : "") + "</button>";
      }).join("") + "</div>";
    },
    mount: function (el) {
      el.addEventListener("click", function (e) {
        var b = e.target.closest("[data-ntf]"); if (!b) return; var t = JSON.parse(b.dataset.ntf);
        if (t.bk !== undefined) return go("bkDetail", { i: t.bk });
        if (t.chat) return go("chat", { who: t.chat });
        if (t.post) return go("post", { id: t.post });
        if (t.profile) return go("master", { id: t.profile });
        if (t.past !== undefined) return reviewSheet(t.past);
      });
    }
  };

  /* ======================= MASTER / SALON PROFILE ======================= */
  SC.master = {
    html: function (q) {
      var k = q.id, m = P[k], inf = INFO[k], works = MF.POSTS.filter(function (p) { return (p.by === k || (inf.team && inf.team.indexOf(p.by) >= 0)) && (p.img || p.after); });
      var tab = q.tab || "Works", tabs = ["Works", "Services", "Reviews", "About"];
      if (inf.team) tabs.splice(1, 0, "Team");
      var cover = works[0] ? works[0].img || works[0].after : m.av;
      var content = "";
      if (tab === "Works") content = '<div class="grid3">' + works.map(function (p, i) { return '<button data-open="' + p.id + '" style="animation-delay:' + Math.min(i * 30, 400) + 'ms"><img src="' + (p.img || p.after) + '" alt="" loading="lazy">' + (p.type === "ba" ? '<i class="gtag">Before / after</i>' : "") + "</button>"; }).join("") + "</div>";
      if (tab === "Team") content = inf.team.map(function (t) {
        return '<button class="mcard" data-profile="' + t + '">' + avHtml(t, 48) + '<span class="grow"><b>' + esc(P[t].name) + "</b><small>" + esc(P[t].cat) + "</small><em>" + icon("clock") + nextFree(t) + "</em></span>" + icon("next") + "</button>";
      }).join("");
      if (tab === "Services") content = (MF.SERVICES[k] || []).map(function (s) {
        return '<div class="svcrow"><span class="grow"><b>' + s[1] + "</b><small>" + A.dur(s[2]) + (s[5] ? " · instant booking" : " · master confirms") + "</small></span><em>" + A.money(s[3], s[4]) +
          '</em><button class="pill" data-svcbook="' + k + "|" + s[0] + '">Book</button></div>';
      }).join("");
      if (tab === "Reviews") content = '<div class="revsum"><b>' + inf.rating.toFixed(1) + "</b>" + stars(Math.round(inf.rating)) + "<small>" + inf.reviews + " reviews · only after a real visit</small></div>" +
        REVIEWS.map(function (r) {
          return '<div class="review"><div class="rh">' + avHtml(r[0], 32) + "<b>" + P[r[0]].name + "</b>" + stars(r[1]) + "<small>" + r[3] + "</small></div><p>" + esc(r[2]) + "</p>" +
            (r[4] ? '<div class="reply"><b>' + esc(m.short) + "</b> " + esc(r[4]) + "</div>" : "") + "</div>";
        }).join("");
      if (tab === "About") content = '<p class="bio">' + esc(inf.bio) + "</p>" +
        '<h3 class="lbl">Certificates</h3>' + inf.certs.map(function (c) {
          return '<div class="cert"><span class="ic">' + icon("shield") + "</span><span><b>" + c[0] + "</b><small>" + c[1] + " · " + c[2] + "</small></span></div>";
        }).join("") +
        '<h3 class="lbl">Details</h3><div class="sumcard"><div><span class="small">Where</span><b>' + esc(inf.addr) + "</b></div><div><span class=\"small\">Hours</span><b>" + inf.hours + "</b></div>" +
        '<div><span class="small">Instagram</span><b class="iglink">@' + inf.ig + "</b></div></div>";
      var salonOf = inf.salon ? '<button class="worksat" data-profile="' + inf.salon + '">' + avHtml(inf.salon, 20) + "Works at " + esc(P[inf.salon].name) + "</button>" : "";
      return '<div class="topbar slim"><button class="iconbtn" data-act="back" aria-label="Back">' + icon("back") + '</button><b class="grow tb-title' + (m.anon ? " handle" : "") + '">' + esc(m.name) + "</b>" +
        '<button class="iconbtn" data-act="share" aria-label="Share">' + icon("share") + "</button></div>" +
        '<div class="scroll prof-scroll"><div class="prof2">' +
        '<div class="ph"><span class="pav2">' + avHtml(k, 74) + (m.online ? '<i class="onl"></i>' : "") + '</span><span class="grow"><b' + (m.anon ? ' class="handle"' : "") + ">" + esc(m.name) + "</b>" +
        (m.kind === "salon" ? '<span class="kind">Studio</span>' : "") + "<small>" + esc(m.cat) + " · " + esc(m.area) + (m.online ? ' · <em class="on">online</em>' : "") + "</small>" +
        '<small class="pst2"><b>' + works.length + "</b> works · <b>" + inf.followers + "</b> followers · <b>" + inf.rating.toFixed(1) + "★</b> " + inf.reviews + "</small></span></div>" +
        (m.anon ? '<p class="anonnote">' + icon("lock") + "Name hidden by the master — bookings and payments are still verified by " + A.NAME + ".</p>" : "") + salonOf +
        '<div class="pbtns"><button class="btn ghost' + (S.following[k] ? " on" : "") + '" data-act="follow-p" data-k="' + k + '">' + (S.following[k] ? "Following" : "Follow") + '</button>' +
        '<button class="btn ghost" data-chat="' + k + '" aria-label="Message">' + icon("chat") + '</button><button class="btn" data-startbook="' + k + '">Book</button></div></div>' +
        '<div class="ptabs sticky">' + tabs.map(function (t) { return '<button data-ptab="' + t + '" class="' + (t === tab ? "on" : "") + '">' + t + "</button>"; }).join("") + "</div>" +
        '<div class="pcontent pad2">' + content + '</div><div style="height:60px"></div></div>';
    },
    mount: function (el, q) {
      el.addEventListener("click", function (e) {
        var t = e.target.closest("[data-ptab]"); if (t) { var nq = { id: q.id, tab: t.dataset.ptab }, y = $(".prof-scroll", el).scrollTop; go("master", nq, "fade"); var n = $(".prof-scroll", A.current()); if (n) n.scrollTop = Math.min(y, 190); }
        var sb = e.target.closest("[data-svcbook]"); if (sb) { var x = sb.dataset.svcbook.split("|"); A.startBooking(x[0], null, x[1]); }
      });

    }
  };

  /* ---------- a client's public profile ---------- */
  SC.person = {
    html: function (q) {
      var k = q.id, m = P[k], posts = MF.POSTS.filter(function (p) { return p.by === k; });
      return '<div class="topbar slim"><button class="iconbtn" data-act="back" aria-label="Back">' + icon("back") + '</button><b class="grow tb-title">' + esc(m.name) + '</b><span style="width:42px"></span></div>' +
        '<div class="scroll"><div class="prof2"><div class="ph"><span class="pav2">' + avHtml(k, 74) + '</span><span class="grow"><b>' + esc(m.name) + "</b><small>Client · Vilnius</small>" +
        '<small class="pst2"><b>' + posts.length + "</b> posts</small></span></div>" +
        (m.minor ? '<p class="anonnote">' + icon("shield") + "Under 18 — masters can reply only after they write first.</p>" : "") +
        '<div class="pbtns two"><button class="btn ghost" data-act="follow-p" data-k="' + k + '">' + (S.following[k] ? "Following" : "Follow") + "</button>" +
        (m.minor ? "" : '<button class="btn ghost" data-chat="' + k + '">' + icon("chat") + "Message</button>") + "</div></div>" +
        '<div class="ptabs"><button class="on">Posts</button></div>' +
        (posts.length ? '<div class="masonry" style="padding-top:10px">' + posts.map(A.postCard).join("") + "</div>" :
          '<div class="empty"><div class="blob">' + icon("image") + "</div><h2>No posts yet</h2></div>") + "</div>";
    }
  };

  /* ======================= OWN PROFILE ======================= */
  S.profTab = S.profTab || "Boards";
  SC.profile = {
    html: function () {
      if (!S.user) {
        return head("Profile") + '<div class="empty" style="padding-bottom:120px"><div class="blob">' + icon("user") + "</div><h2>You’re a guest</h2>" +
          "<p>Create an account to save looks into boards, book masters and chat.</p>" +
          '<div style="height:10px"></div><button class="pill" data-act="auth">Create account</button>' +
          '<button class="link" style="margin-top:8px" data-go="settings">Settings</button></div>' + A.tabbar("profile");
      }
      var tab = S.profTab, content;
      if (tab === "Boards") content = '<div class="boardgrid">' + S.boards.map(function (b, i) {
        var imgs = b.posts.slice(0, 3).map(function (id) { var p = A.postById(id); return p ? p.img || p.after : ""; });
        return '<button class="bgcard' + (b.saved ? " savedb" : "") + '" data-boardi="' + i + '" style="animation-delay:' + i * 50 + 'ms"><span class="col3">' + imgs.map(function (s) { return '<img src="' + s + '" alt="" loading="lazy">'; }).join("") +
          (b.saved ? '<i class="bmark">' + icon("bookmark") + "</i>" : "") + "</span><b>" + esc(b.name) + "</b><small>" + (b.saved ? "Everything you saved · " : "") + b.posts.length + " looks</small></button>";
      }).join("") + '<button class="bgcard new" data-act="new-board"><span class="col3">' + icon("plus") + "</span><b>New board</b><small>Collect ideas</small></button></div>";
      else content = S.myPosts.length ? '<div class="masonry" style="padding:0 0 20px">' + S.myPosts.map(A.postCard).join("") + "</div>" :
        '<div class="empty" style="padding:30px 0"><div class="blob">' + icon("image") + "</div><h2>No posts yet</h2><p>Share a “Want this” and let masters come to you.</p>" +
        '<div style="height:8px"></div><button class="pill" data-tab="plus">Create a post</button></div>';
      return head("Profile", '<button class="iconbtn" data-act="share" aria-label="Share profile">' + icon("share") + '</button><button class="iconbtn" data-go="settings" aria-label="Settings">' + icon("sliders") + "</button>") +
        '<div class="scroll pad"><div class="me-card"><img class="av" src="' + P.me.av + '" alt="" style="width:72px;height:72px"><span class="grow"><b>' + esc(S.user.name) + "</b><small>@denys · Vilnius</small>" +
        '<span class="pst"><b>' + S.myPosts.length + "</b> posts · <b>" + Object.keys(S.following).length + "</b> following</span></span>" +
        '<button class="pill ghost editp" data-act="toast" data-msg="Edit profile: photo, name, bio">' + icon("edit") + "Edit</button></div>" +
        '<h3 class="lbl">Tools</h3><div class="tools hscroll">' +
        '<button class="toolcard" data-go="tryon"><span class="ic">' + icon("brush") + "</span><b>Tattoo try-on</b><small>See a design on your skin</small><em>18+</em></button>" +
        '<button class="toolcard soon" data-act="toast" data-msg="Nail try-on is planned after the MVP"><span class="ic">' + icon("sparkle") + "</span><b>Nail try-on</b><small>Colours on your hand</small><em>Soon</em></button>" +
        '<button class="toolcard soon" data-act="toast" data-msg="Piercing try-on is planned after the MVP"><span class="ic">' + icon("star") + "</span><b>Piercing try-on</b><small>Pick type and spot</small><em>Soon</em></button></div>" +
        '<button class="switch-card" data-act="toast" data-msg="Master mode comes in the next build">' + icon("brush") + "<span><b>Are you a master?</b>Switch to a master account — same login</span>" + icon("next") + "</button>" +
        seg("ptab", ["Boards", "My posts"], tab) + content + '<div style="height:120px"></div></div>' + A.tabbar("profile");
    },
    mount: function (el) {
      el.addEventListener("click", function (e) {
        var s = e.target.closest("[data-seg=ptab]"); if (s) { S.profTab = s.dataset.v; return go("profile", {}, "fade"); }
        var b = e.target.closest("[data-boardi]"); if (b) return go("board", { i: +b.dataset.boardi });
      });
    }
  };
  SC.board = {
    html: function (q) {
      var b = S.boards[q.i], posts = b.posts.map(A.postById).filter(Boolean);
      return bar(esc(b.name), '<button class="iconbtn" data-act="share" aria-label="Share">' + icon("share") + "</button>") +
        '<div class="scroll"><p class="small pad" style="margin:0 0 12px">' + posts.length + " looks · only you can see this board</p>" +
        (posts.length ? '<div class="masonry">' + posts.map(A.postCard).join("") + "</div>" : '<div class="empty"><div class="blob">' + icon("bookmark") + "</div><h2>Empty board</h2><p>Tap Save on any post to add it here.</p></div>") + "</div>";
    }
  };

  /* ---------- tattoo try-on (beta: photo upload only) ---------- */
  SC.tryon = {
    html: function () {
      if (A.age() < 18) return bar("Tattoo try-on") + '<div class="empty"><div class="blob">' + icon("lock") + "</div><h2>Available from 18</h2><p>Tattoo try-on and tattoo booking open when you turn 18. You can still save tattoo work you like.</p></div>";
      return bar("Tattoo try-on") + '<div class="scroll pad"><p class="sub">Upload a clear photo of the spot — arm, shoulder, ankle. Good light, no filters.</p>' +
        '<label class="upload" id="up">' + icon("camera") + "<b>Upload a photo</b><small>JPG or PNG · stays private to you</small>" +
        '<input type="file" accept="image/*" hidden></label><div id="upres"></div>' +
        '<div class="note" style="margin-top:14px">' + icon("sparkle") + "<span>In this beta we only collect the photo. Placing a design on your skin with AI is being built by the team and will appear here.</span></div></div>";
    },
    mount: function (el) {
      var f = $("input[type=file]", el);
      if (!f) return;
      f.addEventListener("change", function () {
        if (!this.files[0]) return;
        var url = URL.createObjectURL(this.files[0]);
        $("#up", el).outerHTML = '<div class="upimg"><img src="' + url + '" alt=""><span class="scan"></span></div>';
        $("#upres", el).innerHTML = '<div class="sumcard" style="margin-top:12px"><div><span class="small">Status</span><b>Photo saved ✓ — we’ll notify you when try-on is ready</b></div></div>' +
          '<div style="height:12px"></div><button class="btn ghost" data-act="back">Done</button>';
      });
    }
  };

  /* ======================= SETTINGS ======================= */
  function toggle(key, label, sub) {
    return '<button class="srow" data-tg="' + key + '"><span class="grow"><b>' + label + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + '</span><i class="tg' + (S.settings[key] ? " on" : "") + '"></i></button>';
  }
  function link(act, label, value, extra) {
    return '<button class="srow" data-act="' + act + '"' + (extra || "") + '><span class="grow"><b>' + label + "</b></span>" + (value ? "<small class=\"val\">" + value + "</small>" : "") + icon("next") + "</button>";
  }
  SC.settings = {
    html: function () {
      var st = S.settings;
      return bar("Settings") + '<div class="scroll pad settings">' +
        '<h3 class="lbl">Account</h3><div class="sgroup">' + (S.user ? link("toast", "Edit profile", "", ' data-msg="Edit profile: photo, name, bio"') + (S.as && S.as !== "client" ? link("m-switch", "Switch account", S.as === "salon" ? "Salon" : "Master") : link("toast", "Switch to master account", "", ' data-msg="Master mode comes in the next build"')) :
          link("auth", "Sign up or log in")) + link("set-lang", "Language", st.lang) + "</div>" +
        '<h3 class="lbl">Appearance</h3><div class="sgroup"><div class="srow"><span class="grow"><b>Colour</b><small>Beta: compare the two palettes</small></span>' + seg("pal", ["Coral", "Tomato"], S.palette === "tomato" ? "Tomato" : "Coral") + "</div>" +
        '<div class="srow"><span class="grow"><b>Theme</b></span>' + seg("theme", ["Light", "Dark"], S.mode === "dark" ? "Dark" : "Light") + "</div></div>" +
        '<h3 class="lbl">Notifications</h3><div class="sgroup">' + toggle("n1", "Bookings & reminders", "24 h and 2 h before a visit") + toggle("n2", "Messages") +
        toggle("n3", "New work from people I follow") + toggle("n4", "Offers & promotions") + "</div>" +
        '<h3 class="lbl">Privacy & safety</h3><div class="sgroup">' + link("set-dm", "Who can message me", st.dm) + toggle("priv", "Private account", "Only approved people see your posts") +
        link("toast", "Blocked accounts", "0", ' data-msg="You haven’t blocked anyone"') + "</div>" +
        '<h3 class="lbl">Support</h3><div class="sgroup">' + link("toast", "Help centre", "", ' data-msg="Help centre opens in the browser"') + link("toast", "Terms of use", "", ' data-msg="Terms open in the browser"') +
        link("toast", "Privacy policy", "", ' data-msg="Privacy policy opens in the browser"') + "</div>" +
        (S.user ? '<div class="sgroup" style="margin-top:22px"><button class="srow" data-act="logout"><span class="grow"><b>Log out</b></span></button>' +
          '<button class="srow danger" data-act="delete-acc"><span class="grow"><b>Delete account</b></span></button></div>' : "") +
        '<p class="small" style="text-align:center;margin:22px 0 40px">' + A.NAME + " beta · build 6.3</p></div>";
    },
    mount: function (el) {
      el.addEventListener("click", function (e) {
        var t = e.target.closest("[data-tg]");
        if (t) { var k = t.dataset.tg; S.settings[k] = !S.settings[k]; $(".tg", t).classList.toggle("on", S.settings[k]); return; }
        var pl = e.target.closest("[data-seg=pal]");
        if (pl) { S.palette = pl.dataset.v.toLowerCase(); A.set("morfana-palette", S.palette); A.applyTheme(); $$("[data-seg=pal]", el).forEach(function (x) { x.classList.toggle("on", x === pl); }); return; }
        var s = e.target.closest("[data-seg=theme]");
        if (s) { S.mode = s.dataset.v === "Dark" ? "dark" : "light"; A.set("morfana-mode", S.mode); A.applyTheme(); $$("[data-seg=theme]", el).forEach(function (x) { x.classList.toggle("on", x === s); }); }
      });
    }
  };

  /* ======================= actions & clicks ======================= */
  window.MFX = {
    act: {
      notifs: function () { if (!A.needAuth()) go("notifs"); },
      chats: function () { if (!A.needAuth("Sign up to message masters")) go("chats"); },
      toast: function (t) { A.toast(t.dataset.msg || "Done"); },
      "sr-clear": function () { S.sr.q = ""; S.sr.cat = null; S.sr.style = null; go("search", {}, "fade"); },
      "map-me": function () { S.sr.mx = 0; S.sr.my = 0; var l = $(".map-layer", A.current()); if (l) { l.style.transition = "transform .4s"; l.style.transform = "translate(0,0)"; setTimeout(function () { l.style.transition = ""; }, 420); } },
      "follow-p": function (t) {
        if (A.needAuth("Sign up to follow masters")) return;
        var k = t.dataset.k; S.following[k] = !S.following[k]; t.classList.toggle("on", S.following[k]); t.textContent = S.following[k] ? "Following" : "Follow";
        if (S.following[k]) A.toast("You’ll see " + P[k].short + "’s new work in Following", "heart");
      },
      "cancel-booking": function (t) {
        var i = +t.dataset.i, b = S.bookings[i], late = b.day === 0;
        A.sheet("<h2>Cancel this booking?</h2><p class=\"sub\">" + esc(P[b.master].name) + " · " + esc(b.when) + "</p>" +
          '<div class="note">' + icon(late ? "lock" : "shield") + "<span>" + (late ? "Less than 24 h left — the €" + (b.deposit || 10) + " deposit stays with the master." : "More than 24 h left — your €" + (b.deposit || 10) + " deposit will be refunded.") + "</span></div>" +
          '<div class="stack"><button class="btn danger-solid" data-docancel>Cancel booking</button><button class="btn ghost" data-close>Keep it</button></div>', function (sh, close) {
            sh.addEventListener("click", function (e) {
              if (!e.target.closest("[data-docancel]")) return;
              b.status = "cancelled"; close(); setTimeout(function () { go("bkDetail", { i: i }, "fade"); A.toast("Booking cancelled", "x"); }, 260);
            });
          });
      },
      resched: function (t) {
        var i = +t.dataset.i, b = S.bookings[i], svc = MF.SERVICES[b.master] || [];
        var ids = svc.filter(function (s) { return b.services.indexOf(s[1]) >= 0; }).map(function (s) { return s[0]; });
        S.bk = { master: b.master, post: null, services: ids.length ? ids : [svc[0][0]], day: b.day, time: null, comment: "", photos: [], resched: i };
        go("bookTime");
      },
      "set-lang": function () {
        pickSheet("Language", ["English", "Lietuvių", "Русский", "Українська"], S.settings.lang, function (v) {
          S.settings.lang = v; go("settings", {}, "fade");
          if (v !== "English") A.toast("In the beta the app stays in English", "globe");
        });
      },
      "set-dm": function () {
        pickSheet("Who can message me", ["Everyone", "Masters I’ve booked", "Nobody"], S.settings.dm, function (v) {
          S.settings.dm = v; go("settings", {}, "fade");
        });
      },
      logout: function () { S.user = null; go("feed", {}, "root"); A.toast("Logged out", "user"); },
      "delete-acc": function () {
        A.sheet('<h2>Delete your account?</h2><p class="sub">Your posts, boards, messages and bookings history will be deleted within 30 days. Upcoming bookings are cancelled.</p>' +
          '<div class="stack"><button class="btn danger-solid" data-del>Delete account</button><button class="btn ghost" data-close>Cancel</button></div>', function (sh, close) {
            sh.addEventListener("click", function (e) { if (!e.target.closest("[data-del]")) return; close(); S.user = null; setTimeout(function () { go("splash", {}, "root"); }, 280); });
          });
      },
      "new-board": function () {
        A.sheet('<h2>New board</h2><div class="cm-input" style="margin-top:12px"><input id="bname" placeholder="e.g. Wedding hair" aria-label="Board name"></div><div style="height:14px"></div><button class="btn" data-mkboard>Create</button>',
          function (sh, close) {
            sh.addEventListener("click", function (e) {
              if (!e.target.closest("[data-mkboard]")) return;
              var n = $("#bname", sh).value.trim() || "New board"; S.boards.push({ name: n, posts: [] }); close(); setTimeout(function () { go("profile", {}, "fade"); }, 260);
            });
          });
      }
    }
  };
  document.addEventListener("click", function (e) {
    var cur = A.current(); if (!cur || !cur.contains(e.target)) return;
    var t = e.target.closest("[data-profile],[data-like],[data-open],[data-chat],[data-startbook]");
    if (!t || !t.dataset.profile) return;
    var who = t.dataset.profile, pp = P[who];
    if (!pp || who === "me") return;
    go(pp.kind === "client" ? "person" : "master", { id: who });
  });
})();
