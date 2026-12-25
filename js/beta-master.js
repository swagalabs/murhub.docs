/* Morfana beta — build 4: master and salon mode.
   Master: Feed (client requests + inspiration) · Search · + · Calendar · Profile.
   Salon:  Team (in place of Feed) · Search · + · Calendar · Profile. Chats sit in the header. */
(function () {
  var A = window.MFAPP, MF = window.MF, P = MF.PEOPLE, S = A.S, icon = MF.icon, esc = A.esc, $ = A.$, $$ = A.$$;
  var SC = A.SCREENS, go = A.go;

  function initials(name, bg) {
    return "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="' + bg + '"/><text x="20" y="26" font-family="Arial" font-weight="700" font-size="16" fill="#fff" text-anchor="middle">' + name + "</text></svg>");
  }
  /* extra fictional clients and salon staff */
  P.austeja = { name: "Austėja", short: "Austėja", kind: "client", av: initials("A", "#c2410c"), minor: true };
  P.denys = { name: "Denys", short: "Denys", kind: "client", av: P.me.av };
  P.greta = { name: "Greta", short: "Greta", kind: "client", av: initials("G", "#0f766e") };
  P.paulius = { name: "Paulius", short: "Paulius", kind: "client", av: initials("P", "#334155") };
  P.rasa = { name: "Rasa", short: "Rasa", kind: "master", cat: "Hair", area: "Antakalnis", av: initials("R", "#9a3412") };
  P.tomas = { name: "Tomas", short: "Tomas", kind: "master", cat: "Hair", area: "Antakalnis", av: initials("T", "#1e3a8a") };

  /* ---------- master-side demo data ---------- */
  var M = {
    day: 0,
    agenda: {
      ieva: [
        { id: "a1", t: "10:00", d: 75, c: "kotryna", svc: "Gel manicure", st: "confirmed", price: 35, note: "Same shape as last time, a little shorter.", visits: 6 },
        { id: "a2", t: "11:30", d: 60, c: "ruta", svc: "Gel strengthening", st: "confirmed", price: 30, note: "", visits: 0, isNew: true },
        { id: "b1", t: "13:00", d: 30, brk: "Lunch" },
        { id: "a3", t: "14:00", d: 75, c: "emilija", svc: "Gel manicure", st: "pending", price: 35, note: "Dark & glossy, like my post 🖤", visits: 2, ref: "media/nails-french.jpg" },
        { id: "a4", t: "16:30", d: 30, c: "paulius", svc: "Removal", st: "confirmed", price: 8, note: "", visits: 3 },
        { id: "a5", t: "18:00", d: 75, c: "greta", svc: "Gel manicure", st: "pending", price: 35, note: "First time — chrome if possible", visits: 0, isNew: true, ref: "media/nails-chrome.jpg" }
      ],
      gabija: [
        { id: "g1", t: "09:30", d: 150, c: "greta", svc: "Colour & tone", st: "confirmed", price: 90, visits: 1 },
        { id: "g2", t: "13:00", d: 60, c: "kotryna", svc: "Cut & blow-dry", st: "confirmed", price: 45, visits: 4 },
        { id: "g3", t: "15:00", d: 210, c: "ruta", svc: "Balayage", st: "pending", price: 110, visits: 0, isNew: true }
      ],
      rasa: [
        { id: "r1", t: "10:00", d: 60, c: "paulius", svc: "Men’s cut", st: "confirmed", price: 25, visits: 7 },
        { id: "r2", t: "12:00", d: 40, c: "emilija", svc: "Blow-dry", st: "confirmed", price: 25, visits: 1 },
        { id: "r3", t: "16:00", d: 60, c: "austeja", svc: "Cut & blow-dry", st: "confirmed", price: 45, visits: 1 }
      ],
      tomas: [],
      lukas: [
        { id: "l1", t: "10:30", d: 90, c: "ruta", svc: "Small tattoo", st: "confirmed", price: 120, note: "Inner wrist, as thin as possible.", visits: 1 },
        { id: "l2", t: "14:00", d: 180, c: "paulius", svc: "Session, 3 hours", st: "confirmed", price: 150, note: "", visits: 4 }
      ]
    },
    requests: [
      { id: "q1", c: "emilija", img: "media/nails-french.jpg", text: "Want this for Friday — dark & glossy", cat: "Nails", when: "Fri", dist: "1.2 km", offers: 5 },
      { id: "q2", c: "greta", img: "media/nails-chrome.jpg", text: "Chrome nails, short almond, this week", cat: "Nails", when: "This week", dist: "0.8 km", offers: 2 },
      { id: "q3", c: "austeja", img: "media/nails-soft.jpg", text: "Soft lilac for my prom 💜", cat: "Nails", when: "Sat", dist: "2.4 km", offers: 1 },
      { id: "q4", c: "greta", img: "media/tattoo-flower.jpg", text: "Fine-line peony on the shoulder, about 10 cm", cat: "Tattoo", when: "January", dist: "1.6 km", offers: 2 }
    ],
    clients: [["kotryna", 6, "Today", 0], ["emilija", 2, "3 Nov", 0], ["paulius", 3, "14 Nov", 1], ["ruta", 0, "New", 0], ["greta", 0, "New", 0], ["austeja", 1, "28 Oct", 0]],
    stats: { bookings: 38, newClients: 9, earned: 1240, views: "1.8k", months: [["Jul", 620], ["Aug", 780], ["Sep", 910], ["Oct", 1060], ["Nov", 1180], ["Dec", 1240]] },
    hours: [["Mon", "10:00–19:00"], ["Tue", "10:00–19:00"], ["Wed", "10:00–19:00"], ["Thu", "10:00–19:00"], ["Fri", "10:00–18:00"], ["Sat", "10:00–16:00"], ["Sun", "Day off"]],
    offered: {}
  };
  S.m = M;
  S.as = S.as || "client";
  function me() { return S.as === "salon" ? "gija" : S.mk || "ieva"; }
  function mine() { return S.as === "salon" ? "ieva" : me(); }
  function staff() { return S.as === "salon" ? ["ieva", "gabija", "rasa", "tomas"] : [me()]; }
  function on(a) { return a.day ? A.dayLabel(a.day) : "Today"; }
  function toMin(t) { var p = t.split(":"); return +p[0] * 60 + +p[1]; }
  function fromMin(m) { return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
  function avHtml(k, size) { var m = P[k]; return '<img class="av' + (m.kind === "salon" ? " salon" : "") + '" src="' + m.av + '" alt="" style="width:' + size + "px;height:" + size + 'px">'; }
  function bar(title, right) {
    return '<div class="topbar slim"><button class="iconbtn" data-act="back" aria-label="Back">' + icon("back") + '</button><b class="grow tb-title">' + title + "</b>" + (right || '<span style="width:42px"></span>') + "</div>";
  }
  function headBtns() {
    return '<button class="iconbtn has-dot" data-act="m-notifs" aria-label="Notifications">' + icon("bell") + '</button><button class="iconbtn" data-go="mchats" aria-label="Chats">' + icon("chat") + "</button>";
  }
  function pending() { var n = 0; staff().forEach(function (k) { (M.agenda[k] || []).forEach(function (a) { if (a.st === "pending") n++; }); }); return n; }

  /* ---------- tab bar & "+" ---------- */
  window.MFM = {
    tabbar: function (active) {
      var tabs = S.as === "salon" ?
        [["team", "users", "Team"], ["search", "search", "Search"], ["plus"], ["mcal", "calendar", "Calendar"], ["mprofile", "store", "Profile"]] :
        [["mfeed", "home", "Feed"], ["search", "search", "Search"], ["plus"], ["mcal", "calendar", "Calendar"], ["mprofile", "user", "Profile"]];
      return '<nav class="tabbar">' + tabs.map(function (t) {
        if (t[0] === "plus") return '<button data-tab="plus" aria-label="Create"><span class="plus">' + icon("plus", ' stroke-width="2.6"') + "</span></button>";
        var badge = t[0] === "mcal" && pending() ? '<span class="badge">' + pending() + "</span>" : "";
        return '<button data-tab="' + t[0] + '" class="' + (active === t[0] ? "on" : "") + '">' + icon(t[1], active === t[0] ? ' stroke-width="2.4"' : "") + t[2] + badge + "</button>";
      }).join("") + "</nav>";
    },
    plus: function () {
      A.sheet("<h2>Create</h2>" + '<div class="choices" style="margin-top:14px">' +
        '<button class="choice" data-mplus="work"><span class="ic">' + icon("image") + "</span><span><b>New work</b><span>Photo, before & after or an update</span></span></button>" +
        '<button class="choice" data-mplus="booking"><span class="ic">' + icon("calendar") + "</span><span><b>Add a booking</b><span>A client called or wrote on Instagram</span></span></button>" +
        '<button class="choice" data-mplus="slots"><span class="ic">' + icon("clock") + "</span><span><b>Post free slots</b><span>Tell followers you have time today</span></span></button></div>",
        function (sh, close) {
          sh.addEventListener("click", function (e) {
            var b = e.target.closest("[data-mplus]"); if (!b) return; close();
            setTimeout(function () {
              if (b.dataset.mplus === "work") go("mwork");
              if (b.dataset.mplus === "booking") addBookingSheet();
              if (b.dataset.mplus === "slots") postSlots();
            }, 220);
          });
        });
    }
  };

  /* ---------- mode switch ---------- */
  function switchTo(as, who) {
    S.as = as; S.mk = who || null; M.day = 0; S.mdraft = null;
    if (!S.user) S.user = { name: "Denys", via: "demo" };
    document.querySelectorAll(".deck [data-set=as]").forEach(function (b) { b.classList.toggle("on", b.dataset.v === as); });
    if (as === "client") { go("profile", {}, "root"); A.toast("Client mode", "user"); return; }
    go(as === "salon" ? "team" : "mcal", {}, "root");
    A.toast(as === "salon" ? "Salon mode · Studio Gija" : "Master mode · " + P[me()].name, "swap");
  }
  window.MFM.switchTo = switchTo; window.MFM.me = me;
  /* tattoo sessions are long: clients are not offered an hour that is already in the artist's calendar */
  window.MFM.taken = function (k, day, t) {
    if (!window.MFD || !MFD.list(k).length) return false; var at = function (x) { x = x.split(":"); return x[0] * 60 + +x[1]; }, a = at(t);
    return (M.agenda[k] || []).some(function (x) { var b = at(x.t); return x.st !== "declined" && x.st !== "cancelled" && (x.day || 0) === day && a < b + x.d && a + 90 > b; });
  };
  /* a client's booking arrives in the artist's calendar as a request */
  window.MFM.receive = function (bk, nb, tt) {
    var l = M.agenda[bk.master]; if (!l) return;
    l.push({ id: "c" + Date.now(), day: bk.day || 0, t: bk.time, d: tt.min || 60, c: "denys", svc: nb.services, st: tt.auto ? "confirmed" : "pending", price: tt.sum, note: bk.comment, visits: 0, isNew: true, ref: bk.photos[0], booking: nb });
  };
  function switchSheet() {
    A.sheet('<h2>Switch account</h2><p class="sub" style="margin:0">One login, different roles.</p><div class="choices" style="margin-top:14px">' +
      [["client", P.me.av, "Denys", "Client — feed, bookings, boards"], ["master", P.ieva.av, "Ieva Nails", "Master — calendar, requests, clients"], ["ink", P.lukas.av, "Lukas Ink", "Tattoo artist — designs for try-on, requests"], ["salon", P.gija.av, "Studio Gija", "Salon — team calendar and bookings"]].map(function (x) {
        return '<button class="choice slim' + ((S.mk ? "ink" : S.as || "client") === x[0] ? " on" : "") + '" data-as="' + x[0] + '"><img class="av" src="' + x[1] + '" alt="" style="width:44px;height:44px' + (x[0] === "salon" ? ";box-shadow:0 0 0 2px var(--bg),0 0 0 4px var(--s2)" : "") + '"><span><b>' + x[2] + "</b><span>" + x[3] + "</span></span></button>";
      }).join("") + '<button class="choice slim" data-as="new"><span class="ic">' + icon("plus") + "</span><span><b>Become a master</b><span>Set up a profile in 3 minutes</span></span></button></div>",
      function (sh, close) {
        sh.addEventListener("click", function (e) {
          var b = e.target.closest("[data-as]"); if (!b) return; close();
          setTimeout(function () { if (b.dataset.as === "new") go("msetup"); else if (b.dataset.as === "ink") switchTo("master", "lukas"); else switchTo(b.dataset.as); }, 230);
        });
      });
  }

  /* ======================= MASTER FEED: requests ======================= */
  S.mfTab = S.mfTab || "Requests";
  SC.mfeed = {
    html: function () {
      var body;
      if (S.mfTab === "Requests") {
        body = '<div class="pad"><p class="small" style="margin:0 0 12px">Clients near you who posted “Want this” in ' + P[mine()].cat.toLowerCase() + '. Make an offer with a price and a free slot.</p>' +
          M.requests.filter(function (r) { return r.cat === P[mine()].cat; }).map(function (r, i) {
            var c = P[r.c], sent = M.offered[r.id];
            return '<div class="req" style="animation-delay:' + i * 60 + 'ms"><img class="rimg" src="' + r.img + '" alt="" data-open="' + (r.id === "q1" ? "p5" : "") + '">' +
              '<div class="rb"><div class="rh">' + avHtml(r.c, 26) + "<b>" + esc(c.name) + "</b>" + (c.minor ? '<em class="state off">14–17</em>' : "") + "<small>" + r.dist + "</small></div>" +
              "<p>" + esc(r.text) + '</p><div class="rmeta"><span>' + icon("calendar") + r.when + "</span><span>" + icon("users") + r.offers + " offers</span></div>" +
              (sent ? '<button class="btn sec slim" disabled>' + icon("check") + "Offer sent · €" + sent + "</button>" :
                c.minor ? '<div class="note mini">' + icon("lock") + "<span>Under 18: you can reply when they message you first.</span></div>" :
                '<button class="btn slim" data-act="m-offer-req" data-r="' + r.id + '">Make an offer</button>') + "</div></div>";
          }).join("") + "</div>";
      } else {
        var list = MF.POSTS.filter(function (p) { return S.mfTab === "For you" ? p.cat === P[mine()].cat || p.by === me() : (S.mk ? ["ugne", "inkhaus"] : ["mei", "gabija"]).indexOf(p.by) >= 0; });
        body = '<div class="masonry">' + list.map(A.postCard).join("") + "</div>";
      }
      return '<div class="apphead"><div class="lockup"><span data-mark="28"></span>' + A.NAME + '</div><span class="grow"></span>' + headBtns() + "</div>" +
        '<div class="feedtabs">' + ["Requests", "For you", "Following"].map(function (t) {
          return '<button class="' + (S.mfTab === t ? "on" : "") + '" data-mft="' + t + '">' + t + (t === "Requests" ? ' <i class="cnt">' + M.requests.length + "</i>" : "") + "</button>";
        }).join("") + '</div><div class="scroll">' + body + '<div style="height:110px"></div></div>' + A.tabbar("mfeed");
    },
    mount: function (el) {
      el.addEventListener("click", function (e) { var t = e.target.closest("[data-mft]"); if (t) { S.mfTab = t.dataset.mft; go("mfeed", {}, "fade"); } });
    }
  };
  function freeSlots(k, day) {
    var list = M.agenda[k] || [], out = [];
    for (var m = 10 * 60; m <= 18 * 60; m += 30) {
      var busy = list.some(function (a) { var s = toMin(a.t); return m >= s - 30 && m < s + a.d; });
      if (!busy || day > 0) out.push(fromMin(m));
    }
    return day > 0 ? ["10:00", "11:30", "14:00", "16:00", "17:30"] : out.slice(0, 6);
  }
  function offerSheet(title, sub, onSend, preset) {
    var svc = MF.SERVICES[me()], st = { s: preset && preset.s || svc[0][0], day: preset && preset.day !== undefined ? preset.day : 1, t: null };
    function render(sh) {
      var sv = svc.filter(function (x) { return x[0] === st.s; })[0];
      $(".osheet", sh).innerHTML = '<h3 class="lbl">Service</h3><div class="chips">' + svc.map(function (x) {
        return '<button class="chip sm' + (x[0] === st.s ? " on" : "") + '" data-os="' + x[0] + '">' + x[1] + "</button>";
      }).join("") + '</div><h3 class="lbl">Day</h3><div class="chips">' + [0, 1, 2, 3, 4, 5].map(function (i) {
        return '<button class="chip sm' + (i === st.day ? " on" : "") + '" data-od="' + i + '">' + A.dayLabel(i) + "</button>";
      }).join("") + '</div><h3 class="lbl">Free time</h3><div class="slots">' + freeSlots(mine(), st.day).map(function (t) {
        return '<button class="slot' + (st.t === t ? " on" : "") + '" data-ot="' + t + '">' + t + "</button>";
      }).join("") + '</div><div class="sumcard" style="margin-top:14px"><div class="row2" style="border:0;padding:0"><span class="small">Price</span><b>' + A.money(sv[3], sv[4]) + " · " + A.dur(sv[2]) + "</b></div></div>" +
        '<div style="height:14px"></div><button class="btn" data-osend' + (st.t ? "" : " disabled") + ">Send offer</button>";
    }
    A.sheet("<h2>" + title + '</h2><p class="sub" style="margin:0">' + sub + '</p><div class="osheet"></div>', function (sh, close) {
      render(sh);
      sh.addEventListener("click", function (e) {
        var b = e.target.closest("[data-os],[data-od],[data-ot],[data-osend]"); if (!b) return;
        if (b.dataset.os) st.s = b.dataset.os;
        if (b.dataset.od !== undefined) { st.day = +b.dataset.od; st.t = null; }
        if (b.dataset.ot) st.t = b.dataset.ot;
        if (b.dataset.osend !== undefined) {
          var sv = svc.filter(function (x) { return x[0] === st.s; })[0]; close();
          return setTimeout(function () { onSend(sv, st.day, st.t); }, 230);
        }
        render(sh);
      });
    });
  }

  /* ======================= CALENDAR ======================= */
  S.calView = S.calView || "Day";
  SC.mcal = {
    html: function () {
      var who = staff(), day = M.day, items = [];
      who.forEach(function (k) { (M.agenda[k] || []).forEach(function (a) { if ((a.day || 0) === day) items.push(a); }); });
      var visits = items.filter(function (a) { return !a.brk && a.st !== "cancelled"; });
      var sum = visits.reduce(function (s, a) { return s + (a.st === "confirmed" || a.st === "done" ? a.price : 0); }, 0);
      var strip = "";
      for (var i = 0; i < 7; i++) {
        var d = A.dayAt(i);
        strip += '<button class="day' + (i === day ? " on" : "") + '" data-mday="' + i + '"><small>' + (i === 0 ? "Today" : A.DOW[d.getDay()]) + "</small><b>" + d.getDate() + "</b><i></i></button>";
      }
      var pend = pending();
      var timeline = S.as === "salon" ? salonGrid(day) : dayTimeline(mine(), day);
      return '<div class="apphead"><h1 class="title" style="margin:0;font-size:28px">' + (day === 0 ? "Today" : A.dayLabel(day)) + '</h1><span class="grow"></span>' + headBtns() + "</div>" +
        '<div class="days hscroll">' + strip + "</div>" +
        '<div class="scroll">' +
        '<div class="pad"><div class="kpis"><span><b>' + visits.length + "</b>visits</span><span><b>€" + sum + "</b>confirmed</span><span><b>" + (day === 0 ? "2" : "5") + "</b>free slots</span></div>" +
        (pend ? '<button class="pendbar" data-go="mrequests">' + icon("bell") + "<span><b>" + pend + " booking" + (pend > 1 ? "s" : "") + " to confirm</b>Manual confirmation services</span>" + icon("next") + "</button>" : "") + "</div>" +
        timeline + '<div style="height:120px"></div></div>' + A.tabbar("mcal");
    },
    mount: function (el) {
      el.addEventListener("click", function (e) {
        var d = e.target.closest("[data-mday]"); if (d) { M.day = +d.dataset.mday; return go("mcal", {}, "fade"); }
        var a = e.target.closest("[data-appt]"); if (a) return go("mappt", { id: a.dataset.appt });
        var f = e.target.closest("[data-free]"); if (f) return addBookingSheet(f.dataset.free);
      });
      var now = $(".nowline", el); if (now) setTimeout(function () { now.scrollIntoView({ block: "center" }); }, 60);
    }
  };
  var PX = 1.3; /* pixels per minute */
  function dayTimeline(k, day) {
    var start = 9 * 60, end = 20 * 60, list = (M.agenda[k] || []).filter(function (a) { return (a.day || 0) === day; });
    var hours = "", blocks = "";
    for (var h = 9; h <= 20; h++) hours += '<div class="hr" style="top:' + (h * 60 - start) * PX + 'px"><small>' + String(h).padStart(2, "0") + ":00</small></div>";
    list.forEach(function (a) { blocks += apptBlock(a, (toMin(a.t) - start) * PX, a.d * PX); });
    /* free gaps */
    var busy = list.map(function (a) { return [toMin(a.t), toMin(a.t) + a.d]; }).sort(function (x, y) { return x[0] - y[0]; }), cur = 10 * 60;
    if (day > 0) busy = busy.concat([[13 * 60, 13 * 60 + 30]]).sort(function (x, y) { return x[0] - y[0]; });
    busy.concat([[19 * 60, 19 * 60]]).forEach(function (b) {
      if (b[0] - cur >= 30) blocks += '<button class="free" data-free="' + fromMin(cur) + '" style="top:' + ((cur - start) * PX + 3) + "px;height:" + ((b[0] - cur) * PX - 6) + 'px">' + icon("plus") + "Free " + fromMin(cur) + "–" + fromMin(b[0]) + "</button>";
      cur = Math.max(cur, b[1]);
    });
    var nowTop = day === 0 ? ((15 * 60 + 12) - start) * PX : -1;
    return '<div class="timeline" style="height:' + (end - start) * PX + 'px">' + hours + blocks + (nowTop > 0 ? '<div class="nowline" style="top:' + nowTop + 'px"><i></i></div>' : "") + "</div>";
  }
  function apptBlock(a, top, h, narrow) {
    if (a.brk) return '<div class="appt brk" style="top:' + top + "px;height:" + h + 'px"><b>' + a.brk + "</b></div>";
    var c = P[a.c];
    return '<button class="appt ' + a.st + (narrow ? " narrow" : "") + '" data-appt="' + a.id + '" style="top:' + top + "px;height:" + Math.max(h, 36) + 'px">' +
      '<span class="at">' + a.t + "–" + fromMin(toMin(a.t) + a.d) + (a.st === "pending" ? " · to confirm" : "") + "</span>" +
      '<span class="ab">' + (narrow ? "" : '<img class="av" src="' + c.av + '" alt="">') + "<b>" + esc(c.name) + "</b>" + (a.isNew && !narrow ? '<em class="newc">New</em>' : "") + "</span>" +
      (h > 60 ? "<small>" + esc(a.svc) + "</small>" : "") + "</button>";
  }
  function salonGrid(day) {
    var start = 9 * 60, end = 20 * 60, who = staff(), hours = "";
    for (var h = 9; h <= 20; h++) hours += '<div class="hr" style="top:' + (h * 60 - start) * PX + 'px"><small>' + String(h).padStart(2, "0") + "</small></div>";
    return '<div class="sg-head">' + who.map(function (k) { return '<span>' + avHtml(k, 28) + "<b>" + esc(P[k].short.split(" ")[0]) + "</b></span>"; }).join("") + "</div>" +
      '<div class="timeline salon" style="height:' + (end - start) * PX + 'px">' + hours + '<div class="cols">' + who.map(function (k) {
        var list = day === 0 ? M.agenda[k] || [] : [];
        return '<div class="col">' + (k === "tomas" ? '<div class="off">Day off</div>' : "") + list.map(function (a) { return apptBlock(a, (toMin(a.t) - start) * PX, a.d * PX, true); }).join("") + "</div>";
      }).join("") + "</div>" + (day === 0 ? '<div class="nowline" style="top:' + ((15 * 60 + 12) - start) * PX + 'px"><i></i></div>' : "") + "</div>";
  }
  function findAppt(id) { var r = null; Object.keys(M.agenda).forEach(function (k) { M.agenda[k].forEach(function (a) { if (a.id === id) r = { a: a, k: k }; }); }); return r; }

  SC.mrequests = {
    html: function () {
      var list = [];
      staff().forEach(function (k) { (M.agenda[k] || []).forEach(function (a) { if (a.st === "pending") list.push({ a: a, k: k }); }); });
      return bar("To confirm") + '<div class="scroll pad">' + (list.length ? list.map(function (x, i) {
        var a = x.a, c = P[a.c];
        return '<div class="sumcard left" style="animation:rise .35s ' + i * 60 + 'ms both"><div class="bk-who" style="margin:0">' + avHtml(a.c, 40) + "<span><b>" + esc(c.name) + "</b>" + (a.isNew ? "New client" : a.visits + " visits") + "</span>" +
          (S.as === "salon" ? '<em class="state off">' + esc(P[x.k].short) + "</em>" : "") + "</div>" +
          "<div><span class=\"small\">When</span><b>" + on(a) + ", " + a.t + " · " + A.dur(a.d) + "</b></div><div><span class=\"small\">Service</span><b>" + esc(a.svc) + " · €" + a.price + "</b></div>" +
          (a.note ? '<div><span class="small">Note</span><b>' + esc(a.note) + "</b></div>" : "") + (a.ref ? '<img class="refimg" src="' + a.ref + '" alt="">' : "") +
          '<div class="grid2" style="margin:0"><button class="btn ghost" data-act="m-decline" data-id="' + a.id + '">Decline</button><button class="btn" data-act="m-accept" data-id="' + a.id + '">Confirm</button></div></div>';
      }).join("") : '<div class="empty"><div class="blob">' + icon("check") + "</div><h2>All confirmed</h2><p>New requests will appear here and in notifications.</p></div>") + "</div>";
    }
  };

  SC.mappt = {
    html: function (q) {
      var x = findAppt(q.id), a = x.a, c = P[a.c];
      var st = { confirmed: ["ok", "Confirmed"], pending: ["wait", "To confirm"], cancelled: ["off", "Cancelled"], noshow: ["off", "No-show"], done: ["ok", "Done"] }[a.st];
      return bar("Visit") + '<div class="scroll pad">' +
        '<div class="bk-hero"><em class="state ' + st[0] + '">' + st[1] + "</em><h1 class=\"title\" style=\"font-size:28px;margin:10px 0 2px\">" + on(a) + ", " + a.t + '</h1><p class="sub" style="margin:0">' + esc(a.svc) + " · " + A.dur(a.d) + (S.as === "salon" ? " · " + esc(P[x.k].name) : "") + "</p></div>" +
        '<div class="mcard" style="cursor:default">' + avHtml(a.c, 48) + '<span class="grow"><b>' + esc(c.name) + (c.minor ? ' <em class="state off" style="vertical-align:middle">14–17</em>' : "") + "</b><small>" +
        (a.isNew ? "New client via " + A.NAME + " · 10% fee on this visit" : a.visits + " visits · last on 14 Nov") + "</small></span></div>" +
        (a.note ? '<h3 class="lbl">Client’s note</h3><div class="cm"><p style="border-radius:16px">' + esc(a.note) + "</p></div>" : "") +
        (a.ref ? '<h3 class="lbl">Reference</h3><img class="refimg big" src="' + a.ref + '" alt="">' : "") +
        '<div class="sumcard" style="margin-top:14px"><div><span class="small">Price</span><b>€' + a.price + "</b></div><div><span class=\"small\">Deposit</span><b>" + (a.st === "pending" ? "€10 — charged when you confirm" : "€10 paid in the app") + "</b></div>" +
        '<div><span class="small">To collect on the day</span><b>€' + (a.price - 10 > 0 ? a.price - 10 : 0) + "</b></div></div>" +
        (a.st === "pending" ? '<div class="grid2"><button class="btn ghost" data-act="m-decline" data-id="' + a.id + '">Decline</button><button class="btn" data-act="m-accept" data-id="' + a.id + '">Confirm</button></div>' :
          a.st === "confirmed" ? '<div class="grid2"><button class="btn ghost" data-act="m-chat" data-c="' + a.c + '">' + icon("chat") + "Message</button>" +
            '<button class="btn ghost" data-act="toast" data-msg="Pick a new time — the client confirms it">' + icon("clock") + "Reschedule</button>" +
            '<button class="btn ghost danger" data-act="m-noshow" data-id="' + a.id + '">No-show</button><button class="btn sec" data-act="m-done" data-id="' + a.id + '">' + icon("check") + "Done</button></div>" : "") +
        '<div style="height:40px"></div></div>';
    }
  };

  function addBookingSheet(time) {
    var svc = MF.SERVICES[mine()], st = { c: "kotryna", s: svc[0][0], t: time || "15:30" };
    function render(sh) {
      $(".ab-body", sh).innerHTML = '<h3 class="lbl">Client</h3><div class="chips">' + M.clients.map(function (x) {
        return '<button class="chip sm tagm' + (st.c === x[0] ? " on" : "") + '" data-abc="' + x[0] + '"><img class="av" src="' + P[x[0]].av + '" alt="">' + esc(P[x[0]].name) + "</button>";
      }).join("") + '<button class="chip sm" data-act2="newc">+ New client</button></div>' +
        '<h3 class="lbl">Service</h3><div class="chips">' + svc.map(function (x) { return '<button class="chip sm' + (st.s === x[0] ? " on" : "") + '" data-abs="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div>" +
        '<h3 class="lbl">Time today</h3><div class="slots">' + ["15:30", "16:00", "17:00", "19:00"].map(function (t) { return '<button class="slot' + (st.t === t ? " on" : "") + '" data-abt="' + t + '">' + t + "</button>"; }).join("") + "</div>" +
        '<p class="small" style="margin:12px 2px">The client gets a booking card in chat and confirms it. Clients you add yourself carry no ' + A.NAME + " fee.</p>" +
        '<button class="btn" data-abgo>Send to ' + esc(P[st.c].short) + "</button>";
    }
    A.sheet('<h2>Add a booking</h2><div class="ab-body"></div>', function (sh, close) {
      render(sh);
      sh.addEventListener("click", function (e) {
        var b = e.target.closest("[data-abc],[data-abs],[data-abt],[data-abgo],[data-act2]"); if (!b) return;
        if (b.dataset.abc) st.c = b.dataset.abc;
        if (b.dataset.abs) st.s = b.dataset.abs;
        if (b.dataset.abt) st.t = b.dataset.abt;
        if (b.dataset.act2) return A.toast("New client: name + phone — they get an invite link", "user");
        if (b.dataset.abgo !== undefined) {
          var sv = svc.filter(function (x) { return x[0] === st.s; })[0]; close();
          var id = "n" + Date.now();
          M.agenda[mine()].push({ id: id, t: st.t, d: sv[2], c: st.c, svc: sv[1], st: "pending", price: sv[3], note: "Added by you", visits: 1 });
          sendOffer(st.c, sv, 0, st.t, id);
          return setTimeout(function () { M.day = 0; go("mcal", {}, "root"); A.toast("Sent to " + P[st.c].short + " — waiting for confirmation", "send"); }, 250);
        }
        render(sh);
      });
    });
  }
  function sendOffer(c, sv, day, t, apptId) {
    var th = S.chats[c] || (S.chats[c] = { msgs: [], step: 1 });
    var msg = { from: "me", kind: "offer", text: A.dayLabel(day) + " at " + t + " · " + sv[1] + " · " + A.money(sv[3], sv[4]) };
    th.msgs.push(msg); th.time = "now";
    setTimeout(function () {
      msg.done = true; th.msgs.push({ from: "them", text: "Confirmed, thank you! 💛" });
      var x = apptId && findAppt(apptId); if (x) x.a.st = "confirmed";
      A.toast(P[c].short + " confirmed the booking", "check");
      var cur = A.current(); if (cur && cur.dataset.screen === "chat") go("chat", { who: c }, "fade");
    }, 4500);
  }
  function postSlots() {
    var p = { id: "u" + Date.now(), by: mine(), type: "text", cat: P[mine()].cat, color: "p", kind: "Free slots", text: "Free today: 15:30 and 19:00 ✨ Tap to book", replies: 0 };
    MF.POSTS.unshift(p); S.mfTab = "For you"; go(S.as === "salon" ? "team" : "mfeed", {}, "root");
    setTimeout(function () { A.toast("Posted to your followers and Nearby", "check"); }, 300);
  }

  /* ---------- new work ---------- */
  SC.mwork = {
    html: function () {
      S.mdraft = S.mdraft || { type: "Work", img: S.mk ? "media/tattoo-flower.jpg" : "media/nails-soft.jpg", text: "", svc: "s1", promote: false };
      return '<div class="topbar"><button class="iconbtn" data-act="back" aria-label="Close">' + icon("x") + '</button><b class="grow tb-title">New work</b><button class="pill" data-act="m-publish">Post</button></div>' +
        '<div class="scroll pad"><div class="seg-tabs">' + (S.mk ? ["Work", "Update"] : ["Work", "Before & after", "Update"]).map(function (t) { return '<button data-mt="' + t + '" class="' + (S.mdraft.type === t ? "on" : "") + '">' + t + "</button>"; }).join("") +
        '</div><div id="mw"></div><div style="height:30px"></div></div>';
    },
    mount: function (el) {
      var pics = S.mk ? ["tattoo-flower.jpg", "tattoo-arm.jpg", "tattoo-black.jpg", "tattoo-back.jpg"] : ["nails-soft.jpg", "nails-red.jpg", "nails-detail.jpg", "nails-hands.jpg", "nails-french.jpg", "nails-chrome.jpg"];
      function render() {
        var d = S.mdraft;
        if (window.MF_SETTLE) MF_SETTLE("#mw", el);
        $("#mw", el).innerHTML = (d.type === "Update" ? '<div class="textpost big" style="background:var(--p);margin-top:14px"><textarea id="mwt" rows="4" placeholder="e.g. Two free slots tomorrow — 14:00 and 16:30">' + esc(d.text) + "</textarea></div>" :
          (d.type === "Before & after" ? '<div class="ba2"><img src="media/nails-before.jpg" alt=""><img src="media/nails-after.jpg" alt=""><span class="ba-lbl" style="left:8px">Before</span><span class="ba-lbl" style="left:calc(50% + 6px)">After</span></div>' :
            '<div class="cmp-preview" style="margin-top:14px"><img src="' + d.img + '" alt=""></div><div class="gallery hscroll"><label class="gpick add">' + icon("camera") + '<input type="file" accept="image/*" hidden></label>' +
            pics.map(function (f) { return '<button class="gpick' + (d.img === "media/" + f ? " on" : "") + '" data-mpic="media/' + f + '"><img src="media/' + f + '" alt=""></button>'; }).join("") + "</div>") +
          '<textarea id="mwt" rows="2" placeholder="Describe the work — shape, colour, technique">' + esc(d.text) + "</textarea>") +
          '<h3 class="lbl">Link to a service</h3><p class="small" style="margin:-4px 2px 10px">Clients tap Book on this post and land right on this service.</p><div class="chips">' +
          MF.SERVICES[mine()].map(function (s) { return '<button class="chip sm' + (d.svc === s[0] ? " on" : "") + '" data-msvc="' + s[0] + '">' + s[1] + " · " + A.money(s[3], s[4]) + "</button>"; }).join("") + "</div>" +
          '<div class="sgroup" style="margin-top:18px"><button class="srow" data-mpromo><span class="grow"><b>Promote this post</b><small>Shown higher in Nearby for 3 days · Pro</small></span><i class="tg' + (d.promote ? " on" : "") + '"></i></button></div>' +
          '<div class="note" style="margin-top:12px">' + icon("sparkle") + "<span>AI suggests tags automatically: " + (S.mk ? "Tattoo · Fine line · Botanical" : "Nails · Minimal · Gel") + ". You can edit them later.</span></div>";
        var t = $("#mwt", el); t.addEventListener("input", function () { S.mdraft.text = t.value; });
        var f = $("input[type=file]", el); if (f) f.addEventListener("change", function () { if (this.files[0]) { S.mdraft.img = URL.createObjectURL(this.files[0]); render(); } });
      }
      el.addEventListener("click", function (e) {
        var b = e.target.closest("[data-mt],[data-mpic],[data-msvc],[data-mpromo]"); if (!b) return;
        if (b.dataset.mt) { S.mdraft.type = b.dataset.mt; $$("[data-mt]", el).forEach(function (x) { x.classList.toggle("on", x === b); }); }
        if (b.dataset.mpic) S.mdraft.img = b.dataset.mpic;
        if (b.dataset.msvc) S.mdraft.svc = b.dataset.msvc;
        if (b.dataset.mpromo !== undefined) { if (!S.mdraft.promote) A.toast("Promotion is part of Pro — free during the beta", "sparkle"); S.mdraft.promote = !S.mdraft.promote; }
        render();
      });
      render();
    }
  };

  /* ======================= TEAM (salon) ======================= */
  SC.team = {
    html: function () {
      var who = ["ieva", "gabija", "rasa", "tomas"];
      return '<div class="apphead"><div class="lockup">' + avHtml("gija", 30) + "Studio Gija</div><span class=\"grow\"></span>" + headBtns() + "</div>" +
        '<div class="scroll pad"><div class="kpis"><span><b>4</b>masters</span><span><b>' + who.reduce(function (s, k) { return s + (M.agenda[k] || []).length; }, 0) + "</b>visits today</span><span><b>" + pending() + "</b>to confirm</span></div>" +
        '<h3 class="lbl">Today</h3>' + who.map(function (k, i) {
          var list = (M.agenda[k] || []).filter(function (a) { return !a.brk; }), next = list.filter(function (a) { return toMin(a.t) >= 15 * 60; })[0];
          var load = Math.min(100, Math.round(list.reduce(function (s, a) { return s + a.d; }, 0) / 540 * 100));
          return '<button class="teamcard" data-tm="' + k + '" style="animation-delay:' + i * 60 + 'ms">' + avHtml(k, 50) + '<span class="grow"><b>' + esc(P[k].name) + "</b><small>" + esc(P[k].cat) +
            (k === "tomas" ? " · day off" : " · " + list.length + " visits") + "</small>" +
            '<span class="load"><i style="width:' + load + '%"></i></span>' + (next ? "<small>Next: " + next.t + " · " + esc(P[next.c].name) + "</small>" : "<small>No more visits today</small>") + "</span>" + icon("next") + "</button>";
        }).join("") +
        '<button class="invite" data-act="m-invite">' + icon("plus") + "<span><b>Add a master</b>Send an invite link — they join with their own profile</span></button>" +
        '<div class="note" style="margin-top:12px">' + icon("shield") + "<span>One salon account, no roles yet. Masters’ own private clients follow your salon settings (later).</span></div>" +
        '<div style="height:120px"></div></div>' + A.tabbar("team");
    },
    mount: function (el) {
      el.addEventListener("click", function (e) {
        var t = e.target.closest("[data-tm]"); if (!t) return;
        if (t.dataset.tm === "rasa" || t.dataset.tm === "tomas") { M.day = 0; return go("mcal", {}, "root"); }
        go("master", { id: t.dataset.tm });
      });
    }
  };

  /* ======================= MASTER PROFILE (own) ======================= */
  SC.mprofile = {
    html: function () {
      var k = me(), m = P[k], st = M.stats, max = Math.max.apply(null, st.months.map(function (x) { return x[1]; }));
      var menu = [["mservices", "scissors", "Services & prices", MF.SERVICES[k].length + " services"], ["mschedule", "clock", "Schedule", "Mon–Sat · breaks · days off"],
        ["mclients", "users", "Clients", M.clients.length + " clients"], ["mimport", "insta", "Import from Instagram", "Bring your best work in"]];
      if (S.as === "salon") menu.splice(2, 0, ["team", "users", "Team", "4 masters"]);
      if (S.mk) { menu.pop(); menu.unshift(["mdesigns", "brush", "Designs for try-on", MFD.list(k).length + " designs clients can try on their avatar"]); }
      return '<div class="apphead"><h1 class="title" style="margin:0;font-size:28px">Profile</h1><span class="grow"></span><button class="iconbtn" data-act="share" aria-label="Share profile">' + icon("share") + '</button><button class="iconbtn" data-go="settings" aria-label="Settings">' + icon("sliders") + "</button></div>" +
        '<div class="scroll pad"><div class="me-card">' + avHtml(k, 72) + '<span class="grow"><b>' + esc(m.name) + ' <i class="verif">' + icon("check", ' stroke-width="3"') + "</i></b><small>" + esc(m.cat) + " · " + esc(m.area) + "</small>" +
        '<span class="pst">Verified by the ' + A.NAME + " team</span></span></div>" +
        '<button class="btn ghost slim" style="margin-top:12px" data-profile="' + k + '">View public profile</button>' +
        '<div class="statcard"><div class="sh"><b>December</b><small>' + st.views + " profile views</small></div>" +
        '<div class="kpis inner"><span><b>' + st.bookings + "</b>bookings</span><span><b>" + st.newClients + "</b>new clients</span><span><b>€" + st.earned.toLocaleString("en") + "</b>earned</span></div>" +
        '<div class="bars">' + st.months.map(function (x, i) { return '<span><i style="height:' + Math.round(x[1] / max * 100) + "%;animation-delay:" + i * 60 + 'ms" class="' + (i === st.months.length - 1 ? "now" : "") + '"></i><small>' + x[0] + "</small></span>"; }).join("") + "</div>" +
        '<p class="small" style="margin:8px 0 0">' + (S.as === "salon" ? "Free period for the first 100 masters." : "Free until February — you’re one of the first 100 masters.") + " After that: 10% of a new client’s first visit, max €15.</p></div>" +
        '<div class="sgroup">' + menu.map(function (x) {
          return '<button class="srow" data-go="' + x[0] + '"><span class="mic">' + icon(x[1]) + '</span><span class="grow"><b>' + x[2] + "</b><small>" + x[3] + "</small></span>" + icon("next") + "</button>";
        }).join("") + "</div>" +
        '<button class="switch-card" data-act="m-switch">' + icon("swap") + "<span><b>Switch account</b>Client · Master · Salon</span>" + icon("next") + "</button>" +
        '<div style="height:120px"></div></div>' + A.tabbar("mprofile");
    }
  };
  SC.mservices = {
    html: function () {
      var k = me();
      return bar("Services & prices", '<button class="iconbtn" data-act="m-addsvc" aria-label="Add service">' + icon("plus") + "</button>") + '<div class="scroll pad">' +
        '<p class="small" style="margin:0 0 10px">Instant booking — the client books a free slot straight away. Otherwise you confirm each request.</p>' +
        MF.SERVICES[k].map(function (s, i) {
          return '<div class="svced" style="animation-delay:' + i * 50 + 'ms"><div class="se1"><b>' + s[1] + "</b><em>" + A.money(s[3], s[4]) + "</em></div><small>" + A.dur(s[2]) + " · " + (s[6] || "") + "</small>" +
            '<div class="se2"><button class="srow" data-auto="' + i + '"><span class="grow"><b>Instant booking</b></span><i class="tg' + (s[5] ? " on" : "") + '"></i></button>' +
            '<button class="pill ghost" data-act="toast" data-msg="Edit name, duration, price, “from” price and photos">' + icon("edit") + "Edit</button></div></div>";
        }).join("") + '<div style="height:40px"></div></div>';
    },
    mount: function (el) {
      el.addEventListener("click", function (e) {
        var t = e.target.closest("[data-auto]"); if (!t) return;
        var s = MF.SERVICES[me()][+t.dataset.auto]; s[5] = !s[5]; $(".tg", t).classList.toggle("on", s[5]);
      });
    }
  };
  SC.mschedule = {
    html: function () {
      return bar("Schedule") + '<div class="scroll pad"><h3 class="lbl">Working hours</h3><div class="sgroup">' + M.hours.map(function (h) {
        return '<button class="srow" data-act="toast" data-msg="Pick start and end time for ' + h[0] + '"><span class="grow"><b>' + h[0] + '</b></span><small class="val">' + h[1] + "</small>" + icon("next") + "</button>";
      }).join("") + '</div><h3 class="lbl">Breaks</h3><div class="sgroup"><div class="srow"><span class="grow"><b>Lunch</b><small>Every working day</small></span><small class="val">13:00–13:30</small></div>' +
        '<button class="srow" data-act="toast" data-msg="Add a break"><span class="grow"><b style="color:var(--p)">+ Add break</b></span></button></div>' +
        '<h3 class="lbl">Days off & exceptions</h3><div class="sgroup"><div class="srow"><span class="grow"><b>24–26 December</b><small>Holidays</small></span><em class="state off">Off</em></div>' +
        '<div class="srow"><span class="grow"><b>Sun, 20 December</b><small>Extra working day</small></span><small class="val">11:00–15:00</small></div>' +
        '<button class="srow" data-act="toast" data-msg="Pick dates for a day off or special hours"><span class="grow"><b style="color:var(--p)">+ Add exception</b></span></button></div>' +
        '<h3 class="lbl">Rules</h3><div class="sgroup"><div class="srow"><span class="grow"><b>Free cancellation</b></span><small class="val">24 h before</small></div>' +
        '<div class="srow"><span class="grow"><b>Deposit</b><small>Kept if the client cancels late or doesn’t come</small></span><small class="val">€10</small></div>' +
        '<div class="srow"><span class="grow"><b>Gap between visits</b></span><small class="val">15 min</small></div></div><div style="height:40px"></div></div>';
    }
  };
  SC.mclients = {
    html: function () {
      return bar("Clients") + '<div class="pad"><div class="searchbox">' + icon("search") + '<input placeholder="Search clients" aria-label="Search clients"></div></div><div class="scroll">' +
        M.clients.map(function (x, i) {
          var c = P[x[0]];
          return '<button class="thread" data-act="m-chat" data-c="' + x[0] + '" style="animation-delay:' + i * 45 + 'ms">' + avHtml(x[0], 48) + '<span class="grow"><b>' + esc(c.name) +
            (c.minor ? ' <em class="state off">14–17</em>' : "") + "</b><small>" + (x[1] ? x[1] + " visits · last " + x[2] : "New client · first visit today") + (x[3] ? " · " + x[3] + " no-show" : "") + "</small></span>" + icon("chat") + "</button>";
        }).join("") + "</div>";
    }
  };
  SC.mimport = {
    html: function () {
      var pics = ["nails-soft.jpg", "nails-red.jpg", "nails-detail.jpg", "nails-hands.jpg", "nails-french.jpg", "nails-chrome.jpg", "nails-after.jpg", "hair-waves.jpg", "tattoo-flower.jpg"];
      var tags = ["Nails · Minimal", "Nails · Art", "Nails · Natural", "Nails · Gel", "Nails · Dark", "Nails · Chrome", "Nails · Natural", "Hair · not yours?", "Tattoo · not yours?"];
      return bar("Import from Instagram") + '<div class="scroll pad"><div class="igbox">' + icon("insta") + "<span><b>@ieva.nails.vln</b>Connected · 214 posts</span></div>" +
        '<p class="small" style="margin:12px 2px">AI picked your best work and tagged it. Untick what you don’t want to import.</p><div class="igrid">' +
        pics.map(function (f, i) {
          var off = i >= 7;
          return '<button class="igp' + (off ? "" : " on") + '" data-igp style="animation-delay:' + i * 40 + 'ms"><img src="media/' + f + '" alt=""><i>' + icon("check", ' stroke-width="3"') + "</i><small>" + tags[i] + "</small></button>";
        }).join("") + '</div><div style="height:16px"></div><button class="btn" data-act="m-doimport">Import 7 works</button><div style="height:40px"></div></div>';
    },
    mount: function (el) {
      el.addEventListener("click", function (e) {
        var t = e.target.closest("[data-igp]"); if (!t) return; t.classList.toggle("on");
        var n = $$(".igp.on", el).length; $("[data-act=m-doimport]", el).textContent = "Import " + n + " work" + (n === 1 ? "" : "s");
      });
    }
  };
  SC.msetup = {
    html: function () {
      var steps = [["Name & photo", true], ["Category & district", true], ["3 works (or import from Instagram)", true], ["At least 1 service with a price", false], ["Review by the team", false]];
      return bar("Become a master") + '<div class="scroll pad"><h1 class="title" style="font-size:26px">Get found by clients in Vilnius</h1>' +
        '<p class="sub">Free for 2 months for the first 100 masters. Then 10% of a new client’s first visit, max €15. Your own clients — no fee.</p>' +
        '<div class="sgroup">' + steps.map(function (s, i) {
          return '<div class="srow"><span class="stepn' + (s[1] ? " ok" : "") + '">' + (s[1] ? icon("check", ' stroke-width="3"') : i + 1) + '</span><span class="grow"><b>' + s[0] + "</b></span></div>";
        }).join("") + '</div><div style="height:16px"></div><button class="btn" data-go="mservices">Add a service</button>' +
        '<p class="small" style="text-align:center;margin:14px 0">After review your profile shows in search and on the map.</p></div>';
    }
  };
  SC.mchats = {
    html: function () {
      ["emilija", "kotryna", "greta"].forEach(function (k, i) {
        if (!S.chats[k]) S.chats[k] = { msgs: [{ from: "them", text: ["Hi! Do you have anything on Friday?", "See you at 10 🙂", "Is chrome possible on short nails?"][i] }], step: 0, time: ["14:02", "09:15", "Yesterday"][i], unread: i === 1 ? 0 : 1 };
      });
      var keys = Object.keys(S.chats).filter(function (k) { return P[k].kind === "client"; });
      return bar("Messages") + '<div class="scroll">' + keys.map(function (k, i) {
        var th = S.chats[k], c = P[k], last = th.msgs[th.msgs.length - 1] || {};
        var txt = last.kind === "offer" ? "📅 Booking" : last.kind === "ctx" ? "📎 Booking request" : last.kind === "voice" ? "🎤 Voice message" : last.text || "";
        return '<button class="thread" data-act="m-chat" data-c="' + k + '" style="animation-delay:' + i * 50 + 'ms">' + avHtml(k, 54) + '<span class="grow"><b>' + esc(c.name) + (c.minor ? ' <em class="state off">14–17</em>' : "") + "</b><small>" + (last.from === "me" ? "You: " : "") + esc(txt) + "</small></span>" +
          '<span class="tm"><small>' + (th.time || "now") + "</small>" + (th.unread ? "<em>" + th.unread + "</em>" : "") + "</span></button>";
      }).join("") + '<p class="small pad" style="text-align:center;margin-top:16px">Templates for quick replies come with Pro.</p></div>';
    }
  };

  /* ---------- actions ---------- */
  Object.assign(window.MFX.act, {
    "m-switch": switchSheet,
    "m-notifs": function () { A.toast(pending() + " bookings to confirm · 3 new requests nearby", "bell"); },
    "m-chat": function (t) { var c = t.dataset.c; if (S.chats[c]) S.chats[c].unread = 0; go("chat", { who: c }); },
    "m-offer": function (t) {
      var c = t.dataset.who;
      if (P[c].minor && !(S.chats[c] && S.chats[c].msgs.some(function (x) { return x.from === "them"; }))) return A.toast("Clients under 18 must message you first", "lock");
      offerSheet("Booking for " + P[c].short, "They’ll get a card in this chat and confirm it.", function (sv, day, tm) { sendOffer(c, sv, day, tm); go("chat", { who: c }, "fade"); });
    },
    "m-offer-req": function (t) {
      var r = M.requests.filter(function (x) { return x.id === t.dataset.r; })[0], c = P[r.c];
      offerSheet("Offer to " + c.short, "“" + r.text + "”", function (sv, day, tm) {
        M.offered[r.id] = sv[3];
        var th = S.chats[r.c] || (S.chats[r.c] = { msgs: [], step: 0 });
        th.msgs.push({ from: "me", kind: "ctx", c: { type: "post", id: r.id === "q1" ? "p5" : "p1" } });
        th.msgs.push({ from: "me", text: "Hi " + c.short + "! I can do this on " + A.dayLabel(day) + " at " + tm + " — " + sv[1] + ", " + A.money(sv[3], sv[4]) + "." });
        th.time = "now";
        go("mfeed", {}, "fade"); A.toast("Offer sent to " + c.short, "send");
      }, { day: 4 });
    },
    "m-accept": function (t) { var x = findAppt(t.dataset.id); x.a.st = "confirmed"; if (x.a.booking) x.a.booking.status = "confirmed"; A.toast("Confirmed — " + P[x.a.c].short + " gets a notification", "check"); A.back(); },
    "m-decline": function (t) {
      var x = findAppt(t.dataset.id);
      A.sheet("<h2>Decline this booking?</h2><p class=\"sub\">" + esc(P[x.a.c].name) + " · " + x.a.t + '</p><div class="chips">' + ["Fully booked", "Can’t do this style", "I’m off that day"].map(function (r, i) {
        return '<button class="chip sm' + (i === 0 ? " on" : "") + '" data-rsn>' + r + "</button>";
      }).join("") + '</div><p class="small" style="margin:12px 2px">The deposit isn’t charged. We’ll suggest them other masters.</p><div class="stack"><button class="btn danger-solid" data-dodecl>Decline</button></div>', function (sh, close) {
        sh.addEventListener("click", function (e) {
          var r = e.target.closest("[data-rsn]"); if (r) $$("[data-rsn]", sh).forEach(function (z) { z.classList.toggle("on", z === r); });
          if (e.target.closest("[data-dodecl]")) { x.a.st = "cancelled"; close(); setTimeout(function () { A.back(); A.toast("Declined", "x"); }, 260); }
        });
      });
    },
    "m-noshow": function (t) { var x = findAppt(t.dataset.id); x.a.st = "noshow"; A.toast("Marked as no-show · €10 deposit is yours", "x"); go("mappt", { id: x.a.id }, "fade"); },
    "m-done": function (t) { var x = findAppt(t.dataset.id); x.a.st = "done"; A.toast("Done! " + P[x.a.c].short + " will be asked for a review", "star"); go("mappt", { id: x.a.id }, "fade"); },
    "m-publish": function () {
      var d = S.mdraft, k = me();
      var p = d.type === "Update" ? { id: "u" + Date.now(), by: k, type: "text", cat: P[mine()].cat, color: "p", kind: "Update", text: d.text || "New slots this week ✨", replies: 0 } :
        d.type === "Before & after" ? { id: "u" + Date.now(), by: k, type: "ba", cat: "Nails", style: "Natural", before: "media/nails-before.jpg", after: "media/nails-after.jpg", title: d.text || "Before & after", price: "€30", likes: 0 } :
        { id: "u" + Date.now(), by: k, type: "work", cat: P[mine()].cat, style: S.mk ? "Fine line" : "Minimal", img: d.img, title: d.text || "New work", price: S.mk ? "from €120" : "from €35", likes: 0 };
      MF.POSTS.unshift(p); S.mdraft = null; S.mfTab = "For you";
      go(S.as === "salon" ? "team" : "mfeed", {}, "root"); setTimeout(function () { A.toast(d.promote ? "Posted and promoted for 3 days" : "Posted!", "check"); }, 300);
    },
    "m-addsvc": function () { A.toast("New service: name, duration, price, instant booking", "plus"); },
    "m-invite": function () { A.toast("Invite link copied — send it to your master", "share"); },
    "m-doimport": function () { go("mprofile", {}, "root"); setTimeout(function () { A.toast("Imported — tagged by AI, check the tags in your works", "insta"); }, 300); }
  });

  /* client profile: "Are you a master?" → switch sheet; deck mode switch */
  var oldToast = window.MFX.act.toast;
  window.MFX.act.toast = function (t) { if (/Master mode/.test(t.dataset.msg || "")) return switchSheet(); oldToast(t); };
  document.addEventListener("DOMContentLoaded", function () {
    var deck = document.querySelector(".deck");
    if (!deck) return;
    deck.addEventListener("click", function (e) {
      var b = e.target.closest("[data-set=as]"); if (!b) return;
      e.stopImmediatePropagation(); switchTo(b.dataset.v);
    }, true);
  });
})();
