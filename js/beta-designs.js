/* Morfana beta — tattoo designs. Artists upload sketches, clients see them on their own avatar and book that very design. */
(function () {
  var A = window.MFAPP, MF = window.MF, P = MF.PEOPLE, S = A.S, icon = MF.icon, esc = A.esc, $ = A.$, $$ = A.$$, SC = A.SCREENS, go = A.go;
  var KEY = "morfana-designs";

  /* ---------- demo designs, drawn for this prototype: drawing, artist, name, price, size in cm, minutes, style ---------- */
  var DEMO = [
    ["branch", "lukas", "Olive branch", 120, 13, 90, "Botanical"], ["fern", "lukas", "Fern", 140, 15, 120, "Botanical"], ["mandala", "lukas", "Mandala", 180, 12, 180, "Blackwork"], ["moon", "lukas", "Moon and stars", 110, 9, 90, "Fine line"],
    ["lavender", "ugne", "Lavender", 110, 12, 90, "Botanical"], ["lotus", "ugne", "Lotus", 120, 11, 100, "Fine line"], ["butterfly", "ugne", "Butterfly", 100, 10, 80, "Fine line"], ["rose", "ugne", "Rose", 120, 11, 100, "Botanical"],
    ["moth", "inkhaus", "Moth", 80, 13, 90, "Blackwork"], ["dagger", "inkhaus", "Dagger", 80, 14, 90, "Blackwork"], ["snake", "inkhaus", "Snake", 80, 15, 90, "Blackwork"], ["eye", "inkhaus", "Eye", 80, 10, 90, "Blackwork"],
    ["swallow", "dovydas", "Swallow", 130, 10, 110, "Traditional"], ["anchor", "dovydas", "Anchor", 110, 11, 90, "Traditional"], ["heart", "dovydas", "Flaming heart", 100, 9, 80, "Traditional"], ["compass", "dovydas", "Compass", 150, 12, 140, "Traditional"],
    ["wave", "irezumi", "Wave", 140, 10, 120, "Japanese"], ["mountains", "irezumi", "Mountains", 120, 12, 100, "Japanese"], ["sun", "irezumi", "Sun", 120, 9, 100, "Japanese"],
    ["planet", "tinytattoo", "Planet", 60, 7, 45, "Minimal"], ["plane", "tinytattoo", "Paper plane", 50, 6, 40, "Minimal"], ["cat", "tinytattoo", "Line cat", 60, 7, 45, "Minimal"], ["breathe", "tinytattoo", "breathe", 60, 8, 45, "Lettering"]
  ].filter(function (d) { return P[d[1]]; }).map(function (d) { return { id: "d-" + d[0], flash: d[0], by: d[1], name: d[2], price: d[3], cm: d[4], mins: d[5], style: d[6] }; });

  /* ---------- what artists added or switched off on this device ---------- */
  var saved = { own: [], off: {} };
  try { var x = JSON.parse(localStorage.getItem(KEY)); if (x && Array.isArray(x.own)) saved = { own: x.own, off: x.off || {} }; } catch (e) { /* first visit */ }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(saved)); return true; } catch (e) { return false; } }
  function of(k) { return saved.own.concat(DEMO).filter(function (d) { return d.by === k; }); }
  function list(k) { var team = window.MFC && MFC.INFO[k] && MFC.INFO[k].team || []; return [k].concat(team).reduce(function (l, m) { return l.concat(of(m)); }, []).filter(function (d) { return !saved.off[d.id]; }); }
  function get(id) { return saved.own.concat(DEMO).filter(function (d) { return d.id === id; })[0] || null; }
  function all() { return saved.own.concat(DEMO).filter(function (d) { return !saved.off[d.id]; }); }
  function meta(d) { return "€" + d.price + " · " + d.cm + " cm"; }

  /* the drawing itself; code and pictures load only when a design is on the screen */
  var drawn = {};
  function picture(d, px) {
    var id = d.flash + (px || 512); if (d.flash) return drawn[id] || (drawn[id] = import("./avatar/flash.js").then(function (m) { return m.drawFlash(d.flash, px || 512); }));
    return drawn[d.file] || (drawn[d.file] = Promise.all([import("./avatar/store.js"), import("./avatar/tattoo.js")]).then(function (m) { return m[0].getPicture(d.file).then(function (c) { return c && m[1].inkOf(c, { cut: d.cut }); }); }));
  }
  function fill(el) {
    $$("canvas[data-dz]", el).forEach(function (c) {
      var d = get(c.dataset.dz); if (!d) return;
      picture(d, c.width).then(function (p) { if (!p) return; var k = Math.min(c.width / p.width, c.height / p.height), g = c.getContext("2d"); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingQuality = "high"; g.drawImage(p, (c.width - p.width * k) / 2, (c.height - p.height * k) / 2, p.width * k, p.height * k); }).catch(function () { /* the card keeps its name and price */ });
    });
  }
  function canvas(d, px) { return '<canvas data-dz="' + d.id + '" width="' + px + '" height="' + px + '" aria-hidden="true"></canvas>'; }
  function grid(k) {
    return '<p class="small dz-lead">Tap a design to see it on your own body before you book.</p><div class="dz-grid">' + list(k).map(function (d, i) {
      return '<button class="dz" data-act="design" data-d="' + d.id + '" style="animation-delay:' + Math.min(i * 40, 400) + 'ms"><span class="dz-paper">' + canvas(d, 260) + "</span><b>" + esc(d.name) + "</b><small>" + meta(d) + (d.by !== k ? " · " + esc(P[d.by].short) : "") + "</small></button>";
    }).join("") + "</div>";
  }

  function open(id) {
    var d = get(id); if (!d) return; var m = P[d.by];
    A.sheet('<div class="dz-paper big">' + canvas(d, 520) + "</div><h2 style=\"margin:14px 0 2px\">" + esc(d.name) + '</h2><p class="sub" style="margin:0 0 10px">by ' + esc(m.name) + " · " + esc(d.style) + '</p><div class="chips tight"><span class="chip sm price-chip">€' + d.price + '</span><span class="chip sm">about ' + d.cm + ' cm</span><span class="chip sm">' + A.dur(d.mins) + '</span></div><div class="stack"><button class="btn" data-dtry>Try it on my avatar</button><button class="btn ghost" data-dtry="photo">Try it on my photo</button><button class="btn ghost" data-dbook>Book this design</button></div>', function (sh, close) {
      fill(sh);
      sh.addEventListener("click", function (e) {
        var t = e.target.closest("[data-dtry]"); if (t) { close(); setTimeout(function () { go("tryon", { design: d.id, photo: t.dataset.dtry === "photo" }); }, 230); }
        if (e.target.closest("[data-dbook]")) { close(); setTimeout(function () { picture(d, 700).then(function (p) { book(d, { photo: onPaper(p) }); }, function () { book(d); }); }, 230); }
      });
    });
  }
  function onPaper(p) { if (!p) return null; var c = document.createElement("canvas"), g = c.getContext("2d"); c.width = c.height = 720; g.fillStyle = "#fbf6f2"; g.fillRect(0, 0, 720, 720); var k = Math.min(640 / p.width, 640 / p.height); g.drawImage(p, 360 - p.width * k / 2, 360 - p.height * k / 2, p.width * k, p.height * k); return c.toDataURL("image/jpeg", .9); }

  /* The design becomes the service of this booking, with its own price and time. */
  function book(d, o) {
    if (A.needAuth("Sign up to book", function () { book(d, o); })) return;
    var before = S.bk, l = (MF.SERVICES[d.by] || []).filter(function (s) { return s[0].indexOf("d-") !== 0; });
    MF.SERVICES[d.by] = [[d.id, "“" + d.name + "” design", d.mins, d.price, false, false, "Design"]].concat(l);
    A.startBooking(d.by, null, d.id); if (!S.bk || S.bk === before) return;
    o = o || {}; if (o.photo) S.bk.photos.push(o.photo); S.bk.comment = o.note || ""; S.bk.design = d.id;
  }

  /* ======================= ARTIST SIDE: my designs ======================= */
  SC.mdesigns = {
    html: function () {
      var k = window.MFM.me(), l = of(k);
      return '<div class="topbar slim"><button class="iconbtn" data-act="back" aria-label="Back">' + icon("back") + '</button><b class="grow tb-title">Designs for try-on</b><button class="iconbtn" data-act="design-add" aria-label="Add a design">' + icon("plus") + "</button></div>" +
        '<div class="scroll pad"><p class="small" style="margin:0 0 14px">Clients see these on their own avatar and book the exact design. Requests come to you with a picture of the placement.</p>' +
        '<button class="invite" data-act="design-add" style="margin:0 0 14px">' + icon("plus") + "<span><b>Upload a sketch</b>A photo or scan on white paper is fine, we remove the paper</span></button>" +
        l.map(function (d) {
          var on = !saved.off[d.id];
          return '<div class="dz-row"><span class="dz-paper">' + canvas(d, 140) + '</span><span class="grow"><b>' + esc(d.name) + "</b><small>" + meta(d) + " · " + A.dur(d.mins) + "</small></span>" +
            (d.file ? '<button class="iconbtn" data-act="design-remove" data-d="' + d.id + '" aria-label="Delete ' + esc(d.name) + '">' + icon("x") + "</button>" : "") +
            '<button class="dz-tg" role="switch" aria-checked="' + on + '" aria-label="Show ' + esc(d.name) + ' to clients" data-act="design-show" data-d="' + d.id + '"><i class="tg' + (on ? " on" : "") + '"></i></button></div>';
        }).join("") + '<div style="height:40px"></div></div>';
    },
    mount: function (el) { fill(el); }
  };
  function addSheet() {
    var k = window.MFM.me(), pic = null, paper = false;
    A.sheet('<h2>Upload a sketch</h2><p class="sub" style="margin:0 0 12px">PNG, JPEG or WebP, up to 12 MB.</p><label class="dz-paper big dz-drop"><span>' + icon("image") + '<b>Choose a picture</b></span><canvas width="520" height="520" hidden></canvas><input type="file" accept="image/png,image/jpeg,image/webp" hidden></label>' +
      '<div class="dz-form"><label class="wide">Name<input id="dz-name" maxlength="40" autocomplete="off" placeholder="Wild poppy"></label><label>Price, €<input id="dz-price" inputmode="numeric" maxlength="4" value="100"></label><label>Size, cm<input id="dz-cm" inputmode="numeric" maxlength="2" value="10"></label></div><div class="stack"><button class="btn" data-dsave disabled>Add to my designs</button></div>', function (sh, close) {
      var num = function (id, lo, hi, def) { var v = Math.round(parseFloat($(id, sh).value.replace(",", "."))); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def; };
      $("input[type=file]", sh).addEventListener("change", function () {
        var f = this.files[0]; this.value = ""; if (!f) return;
        import("./avatar/tattoo.js").then(function (m) {
          return m.readPicture(f).then(function (c) {
            var cut = !!m.paperOf(c), ink = m.inkOf(c, { cut: cut }); if (!ink) throw new Error("This picture looks empty. Try another one.");
            pic = c; paper = cut; var v = $("canvas", sh), g = v.getContext("2d"), r = Math.min(480 / ink.width, 480 / ink.height); g.clearRect(0, 0, 520, 520); g.imageSmoothingQuality = "high"; g.drawImage(ink, 260 - ink.width * r / 2, 260 - ink.height * r / 2, ink.width * r, ink.height * r); v.hidden = false; $(".dz-drop span", sh).hidden = true; $("[data-dsave]", sh).disabled = false;
          });
        }).catch(function (e) { A.toast(e.message || "This picture can’t be opened.", "x"); });
      });
      sh.addEventListener("click", function (e) {
        var b = e.target.closest("[data-dsave]"); if (!b || !pic) return; b.disabled = true;
        import("./avatar/store.js").then(function (m) { return m.putPicture(pic, "d"); }).then(function (file) {
          var cm = num("#dz-cm", 2, 45, 10); saved.own.unshift({ id: "d-own" + Date.now().toString(36), by: k, file: file, cut: paper, name: $("#dz-name", sh).value.replace(/[<>&"]/g, "").trim() || "New design", price: num("#dz-price", 0, 9999, 100), cm: cm, mins: Math.max(40, Math.round(cm * .9) * 10), style: "Custom" });
          var ok = keep(); close(); setTimeout(function () { go("mdesigns", {}, "fade"); A.toast(ok ? "Clients can try it on now" : "Added for this visit only: the browser blocks saving", ok ? "check" : "shield"); }, 240);
        });
      });
    });
  }

  window.MFD = { list: list, get: get, all: all, grid: grid, fill: fill, picture: picture, book: book, meta: meta, files: function () { return saved.own.map(function (d) { return d.file; }); } };
  Object.assign(window.MFX.act, {
    design: function (t) { open(t.dataset.d); },
    designs: function (t) { go("master", { id: t.dataset.k, tab: "Designs" }); },
    "design-add": addSheet,
    "design-show": function (t) { var id = t.dataset.d; if (saved.off[id]) delete saved.off[id]; else saved.off[id] = 1; keep(); $(".tg", t).classList.toggle("on", !saved.off[id]); t.setAttribute("aria-checked", !saved.off[id]); },
    "design-remove": function (t) {
      var d = get(t.dataset.d); if (!d) return;
      A.sheet("<h2>Delete “" + esc(d.name) + '”?</h2><p class="sub">Clients won’t see it any more.</p><div class="stack"><button class="btn danger-solid" data-ddel>Delete</button><button class="btn ghost" data-close>Keep it</button></div>', function (sh, close) {
        sh.addEventListener("click", function (e) { if (!e.target.closest("[data-ddel]")) return; saved.own = saved.own.filter(function (x) { return x.id !== d.id; }); keep(); close(); setTimeout(function () { go("mdesigns", {}, "fade"); }, 240); });
      });
    }
  });
})();
