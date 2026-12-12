/* Morfana beta — more demo content: 20 fictional masters and studios (some show only an @handle),
   piercing as a full category, more tattoo and hair styles.
   New photos come from Unsplash (free licence) and load over the internet. */
(function () {
  var MF = window.MF, P = MF.PEOPLE, C = window.MFC;
  /* Some hosts (like the Claude artifact page) block outside images: probe once and drop the extra photos there */
  var probe = new Image();
  probe.onerror = function () {
    window.MF_REMOTE_FAIL = true;
    var keep = MF.POSTS.filter(function (p) { return !p.remote; }); MF.POSTS.length = 0; keep.forEach(function (p) { MF.POSTS.push(p); });
    NEW.forEach(function (n) { if (P[n[0]] && /^https:/.test(P[n[0]].av)) P[n[0]].av = grad(n[1].charAt(0) === "@" ? n[1].charAt(1).toUpperCase() : n[1].charAt(0), "#475569", "#1e293b"); });
    MF.CATEGORIES.forEach(function (c) { if (c.key === "Piercing") c.img = "media/face-2.jpg"; });
    document.querySelectorAll('img[data-remote], img[src^="https://images.unsplash.com"]').forEach(function (im) { var card = im.closest(".post"); if (card) card.remove(); else im.style.visibility = "hidden"; });
  };
  probe.src = "https://images.unsplash.com/photo-1723986071829-42d53407ae38?w=8&q=10";
  function U(id, w, h) { return "https://images.unsplash.com/photo-" + id + "?auto=format&q=70&w=" + w + (h ? "&h=" + h + "&fit=crop&crop=entropy" : ""); }
  function grad(t, a, b) {
    return "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient></defs><rect width="40" height="40" fill="url(#g)"/><text x="20" y="26" font-family="Arial" font-weight="700" font-size="15" fill="#fff" text-anchor="middle">' + t + "</text></svg>");
  }

  /* ---------- photos: [unsplash id, category, style] ---------- */
  var PH = [
    ["1560577938-a5ed9b19fe12", "Piercing", "Ear stack"], ["1671644730555-916aa8d8157f", "Piercing", "Lobe"], ["1721103418184-7fee9c713da3", "Piercing", "Lobe"],
    ["1723986071829-42d53407ae38", "Piercing", "Ear stack"], ["1692220361348-70bc089b3e6d", "Piercing", "Ear stack"], ["1708389828558-8a904033f3f2", "Piercing", "Helix"],
    ["1677913841864-bc638310381a", "Piercing", "Helix"], ["1573717008136-5a9f0820e8bf", "Piercing", "Lobe"], ["1603323226047-df6de54ddc13", "Piercing", "Septum"],
    ["1658596223576-102b0634e619", "Piercing", "Septum"], ["1790574340770-bd8d048cdddf", "Piercing", "Nose"], ["1710301443142-b9a3883a8b59", "Piercing", "Nose"],
    ["1785559628246-d1530927c2ab", "Piercing", "Nose"], ["1702034802346-1837090e3b30", "Piercing", "Lip"],
    ["1547754145-ef9ff306e3f3", "Tattoo", "Lettering"], ["1570168983832-8989dae1522e", "Tattoo", "Fine line"], ["1595862645152-2f32bd80ce1d", "Tattoo", "Botanical"],
    ["1651692883249-ed36b3523419", "Tattoo", "Fine line"], ["1542744383-8c330d91f4b1", "Tattoo", "Fine line"], ["1561377455-190afb395ed7", "Tattoo", "Blackwork"],
    ["1561491040-14a86bca9106", "Tattoo", "Blackwork"], ["1557130641-1b14718f096a", "Tattoo", "Blackwork"], ["1789417648388-22111fefb60f", "Tattoo", "Lettering"],
    ["1723242017542-6273e0115435", "Tattoo", "Japanese"], ["1778837224447-8f3b265035eb", "Tattoo", "Japanese"], ["1770112035323-b8da0cdefa00", "Tattoo", "Japanese"],
    ["1792673641738-9d336e9d60dd", "Tattoo", "Japanese"], ["1759247943688-5d47a84dd615", "Tattoo", "Realism"], ["1601848714157-d845bb5c11ff", "Tattoo", "Traditional"],
    ["1543244128-30d70d41e2a9", "Tattoo", "Traditional"], ["1521308452854-e037c0062a1e", "Tattoo", "Traditional"], ["1454329030972-00583f5f051f", "Tattoo", "Colour"],
    ["1759346771288-ac905d1b1abf", "Tattoo", "Minimal"], ["1644436777128-630caff36c4d", "Tattoo", "Lettering"], ["1785100128813-3f1beac15969", "Tattoo", "Minimal"],
    ["1790255052037-dbee52ac379f", "Tattoo", "Minimal"], ["1783916813254-69bb2debb1b7", "Tattoo", "Fine line"], ["1775724861935-e60a977c3e03", "Tattoo", "Minimal"],
    ["1783916812458-2c64a44d74ed", "Tattoo", "Fine line"],
    ["1604654894610-df63bc536371", "Nails", "Art"], ["1769687209448-025548dfca8b", "Nails", "Art"], ["1612887390768-fb02affea7a6", "Nails", "Natural"],
    ["1607779097040-26e80aa78e66", "Nails", "Minimal"], ["1777287216954-2b4b22bb6bf2", "Nails", "Art"], ["1519014816548-bf5fe059798b", "Nails", "Art"],
    ["1754799670312-8e7da8e40ad7", "Nails", "Art"], ["1604654894611-6973b376cbde", "Nails", "Dark"],
    ["1658322558683-2524c9b62d04", "Hair", "Bob"], ["1608877607386-8698047d65a9", "Hair", "Bob"], ["1614283233556-f35b0c801ef1", "Hair", "Bob"],
    ["1586266195531-76cfa365cb43", "Hair", "Colour"], ["1682450285233-1fb10d4a4616", "Hair", "Cut"], ["1499557354967-2b2d8910bcca", "Hair", "Bob"],
    ["1630827020718-3433092696e7", "Hair", "Men's cut"], ["1772442088712-df1780cbb709", "Hair", "Fade"], ["1568339434343-2a640a1a9946", "Hair", "Fade"],
    ["1578390432942-d323db577792", "Hair", "Fade"], ["1562004760-aceed7bb0fe3", "Hair", "Men's cut"], ["1593702275687-f8b402bf1fb5", "Hair", "Fade"],
    ["1674867688577-0ba3be4b7773", "Hair", "Pixie"], ["1485290334039-a3c69043e517", "Hair", "Pixie"], ["1598771326492-f523d7bd3e89", "Hair", "Pixie"],
    ["1604898419914-4d580cf22fea", "Hair", "Colour"], ["1640301133543-41fe25ad6450", "Hair", "Men's cut"],
    ["1594254773847-9fce26e950bc", "Hair", "Braids"], ["1472747624745-ce92d32d3c24", "Hair", "Braids"], ["1592328906746-0a3ca0bde253", "Hair", "Braids"],
    ["1616166183781-0fdd2ef83374", "Hair", "Braids"], ["1648010035195-6b0a56e14667", "Hair", "Braids"], ["1681387744797-4eb711161586", "Hair", "Braids"],
    ["1554519934-e32b1629d9ee", "Hair", "Balayage"], ["1678567535515-e23d231697a1", "Hair", "Balayage"], ["1533661338746-e4e47d30dfd8", "Hair", "Balayage"],
    ["1793328556262-79fab6efd759", "Hair", "Balayage"], ["1785456390070-9960e3997066", "Hair", "Colour"], ["1558265246-e84a824bcd83", "Hair", "Updo"],
    ["1564141696939-9eb6e957ccfc", "Hair", "Curly"], ["1560264641-1b5191cc63e2", "Hair", "Curly"], ["1785456283212-338f5bc44d50", "Hair", "Curly"],
    ["1665923148259-3340e61d3ff2", "Hair", "Curly"], ["1712641966810-611ff1503c6d", "Hair", "Curly"], ["1606752445013-eeb8cc06aabd", "Hair", "Curly"],
    ["1605497788044-5a32c7078486", "Hair", "Men's cut"], ["1599351431202-1e0f0137899a", "Hair", "Fade"], ["1788328155052-e02abe9ba983", "Hair", "Men's cut"],
    ["1567894340315-735d7c361db0", "Hair", "Fade"]
  ];
  var BARBERSHOP = "1585747860715-2ba37e788b70", BARBERSHOP2 = "1759134198561-e2041049419c";

  /* ---------- masters: key, name, kind, cat, area, styles they post, avatar, anon ---------- */
  var NEW = [
    ["needle", "@needle.and.gold", "master", "Piercing", "Old Town", ["Helix", "Ear stack", "Lobe"], U("1708389828558-8a904033f3f2", 160, 160), true],
    ["saule", "Saulė Piercing", "master", "Piercing", "Naujamiestis", ["Nose", "Lobe", "Lip"], grad("S", "#f59e0b", "#ea580c")],
    ["piercelab", "Pierce Lab", "salon", "Piercing", "Užupis", ["Ear stack", "Septum", "Helix", "Nose"], U("1692220361348-70bc089b3e6d", 160, 160)],
    ["septumvln", "@septum.vln", "master", "Piercing", "Šnipiškės", ["Septum", "Nose"], U("1603323226047-df6de54ddc13", 160, 160), true],
    ["inkhaus", "@inkhaus.vln", "master", "Tattoo", "Užupis", ["Blackwork", "Lettering"], U("1561377455-190afb395ed7", 160, 160), true],
    ["dovydas", "Dovydas Tattoo", "master", "Tattoo", "Naujamiestis", ["Traditional", "Colour", "Realism"], grad("D", "#0f766e", "#164e63")],
    ["ugne", "Ugnė Fine Line", "master", "Tattoo", "Žvėrynas", ["Fine line", "Minimal", "Botanical"], grad("U", "#e11d48", "#9f1239")],
    ["irezumi", "@irezumi.lt", "master", "Tattoo", "Antakalnis", ["Japanese"], U("1723242017542-6273e0115435", 160, 160), true],
    ["blackfern", "Black Fern Studio", "salon", "Tattoo", "Old Town", ["Blackwork", "Botanical", "Fine line"], U("1557130641-1b14718f096a", 160, 160)],
    ["tinytattoo", "@tiny.tattoo.vln", "master", "Tattoo", "Šnipiškės", ["Minimal", "Lettering"], U("1785100128813-3f1beac15969", 160, 160), true],
    ["barberclub", "Barber Club Vilnius", "salon", "Hair", "Naujamiestis", ["Men's cut", "Fade"], U(BARBERSHOP, 160, 160)],
    ["fadefactory", "@fade.factory", "master", "Hair", "Šnipiškės", ["Fade", "Men's cut"], U("1568339434343-2a640a1a9946", 160, 160), true],
    ["laura", "Laura Cuts", "master", "Hair", "Old Town", ["Bob", "Pixie", "Cut"], grad("L", "#7c3aed", "#db2777")],
    ["neringa", "Neringa Braids", "master", "Hair", "Žvėrynas", ["Braids"], grad("N", "#b45309", "#78350f")],
    ["blondeema", "@blonde.by.ema", "master", "Hair", "Antakalnis", ["Balayage", "Colour", "Updo"], U("1554519934-e32b1629d9ee", 160, 160), true],
    ["curlroom", "Curl Room", "salon", "Hair", "Užupis", ["Curly"], U("1564141696939-9eb6e957ccfc", 160, 160)],
    ["mantas", "Mantas Barber", "master", "Hair", "Antakalnis", ["Men's cut", "Fade"], grad("M", "#1d4ed8", "#0f172a")],
    ["naileditvln", "@nailedit.vln", "master", "Nails", "Naujamiestis", ["Art", "Dark"], U("1604654894610-df63bc536371", 160, 160), true],
    ["sofia", "Sofia Nails", "master", "Nails", "Naujamiestis", ["Art", "Minimal"], grad("S", "#be185d", "#f472b6")],
    ["vilte", "Viltė Nails", "master", "Nails", "Old Town", ["Natural", "Minimal", "Art"], grad("V", "#059669", "#065f46")]
  ];
  var ONLINE = { needle: 1, piercelab: 1, inkhaus: 1, laura: 1, barberclub: 1, fadefactory: 1, sofia: 1, curlroom: 1 };
  NEW.forEach(function (n) {
    P[n[0]] = { name: n[1], short: n[1], kind: n[2], cat: n[3], area: n[4], av: n[6], online: !!ONLINE[n[0]], anon: !!n[7] };
  });

  /* ---------- services per category: [id, name, min, price, from, auto, type] ---------- */
  var SV = {
    Piercing: [["s1", "Lobe piercing", 20, 25, false, true, "Lobe piercing"], ["s2", "Helix piercing", 30, 35, false, true, "Helix piercing"],
      ["s3", "Nose piercing", 30, 35, false, true, "Nose piercing"], ["s4", "Septum piercing", 30, 40, false, false, "Septum piercing"],
      ["s5", "Ear styling (2–3 pieces)", 45, 70, true, false, "Ear styling"], ["s6", "Jewellery change", 15, 10, false, true, "Jewellery change"]],
    Tattoo: [["s1", "Small tattoo (up to 8 cm)", 90, 90, true, false, "Small tattoo"], ["s2", "Session, 3 hours", 180, 160, true, false, "Tattoo session"],
      ["s3", "Consultation & sketch", 30, 0, false, false, "Consultation"]],
    Hair: {
      cut: [["s1", "Women’s cut & blow-dry", 60, 45, false, true, "Cut & blow-dry"], ["s2", "Bob or pixie cut", 60, 50, false, true, "Bob / pixie"], ["s3", "Fringe trim", 15, 10, false, true, "Fringe trim"]],
      men: [["s1", "Men’s cut", 40, 22, false, true, "Men’s cut"], ["s2", "Skin fade", 45, 25, false, true, "Fade"], ["s3", "Beard trim", 20, 12, false, true, "Beard trim"], ["s4", "Cut + beard", 60, 32, false, true, "Cut + beard"]],
      braids: [["s1", "Box braids", 240, 110, true, false, "Braids"], ["s2", "Two French braids", 45, 30, false, true, "Braids"], ["s3", "Cornrows", 90, 50, true, false, "Braids"]],
      colour: [["s1", "Balayage", 210, 120, true, true, "Balayage"], ["s2", "Colour & tone", 150, 85, true, true, "Colour"], ["s3", "Updo for events", 60, 45, false, true, "Updo"]],
      curly: [["s1", "Curly cut & definition", 90, 55, true, true, "Curly cut"], ["s2", "Curl consultation", 30, 0, false, true, "Consultation"]]
    },
    Nails: [["s1", "Gel manicure", 75, 33, false, true, "Gel manicure"], ["s2", "Gel manicure + art", 110, 42, true, true, "Nail art"], ["s3", "French", 90, 38, false, true, "French"], ["s4", "Removal", 20, 8, false, true, "Removal"]]
  };
  var HAIRSET = { barberclub: "men", fadefactory: "men", mantas: "men", laura: "cut", neringa: "braids", blondeema: "colour", curlroom: "curly" };
  function clone(a) { return a.map(function (x) { return x.slice(); }); }
  NEW.forEach(function (n) {
    var list = n[3] === "Hair" ? clone(SV.Hair[HAIRSET[n[0]]]) : clone(SV[n[3]]);
    var bump = (n[0].length % 4) - 1; /* small price differences between masters */
    list.forEach(function (s) { if (s[3] > 0) s[3] = Math.max(5, s[3] + bump * (s[3] > 60 ? 10 : 2)); });
    MF.SERVICES[n[0]] = list;
  });

  /* ---------- posts ---------- */
  var TITLES = {
    "Helix": ["Tiny helix hoop", "Double helix, titanium", "Forward helix studs"], "Ear stack": ["Curated ear — 4 pieces", "Gold ear stack", "Lobe + helix combo"],
    "Lobe": ["Second lobe, tiny gold", "Lobe studs for sensitive ears"], "Nose": ["Nostril stud, titanium", "Tiny nose ring"], "Septum": ["Septum clicker", "Fresh septum, healed in 6 weeks"],
    "Lip": ["Lip piercing, healed"], "Lettering": ["Script on the collarbone", "Handwritten lettering"], "Fine line": ["Fine-line forearm", "Delicate single-needle piece", "Fine-line wrist"],
    "Botanical": ["Wildflower sprig"], "Blackwork": ["Blackwork back piece", "Bold blackwork sleeve", "Ornamental blackwork"], "Japanese": ["Irezumi sleeve, session 6", "Koi and waves", "Dragon chest piece", "Japanese half sleeve"],
    "Realism": ["Realism sleeve in progress"], "Traditional": ["Old-school roses", "Traditional flash day", "Classic swallow"], "Colour": ["Colour sleeve, healed"],
    "Minimal": ["Tiny wrist symbol", "Minimal mountains", "Little heart", "Micro tattoo behind the ear"], "Art": ["Hand-painted nail art", "Abstract lines", "Chrome tips", "Glitter accents"],
    "Natural": ["Natural strengthening"], "Dark": ["Dark chocolate gel"], "Bob": ["Sharp bob", "Soft blunt bob", "Bob with bangs"],
    "Colour": ["Copper refresh", "Vivid colour"], "Cut": ["Lived-in layers"], "Men's cut": ["Classic men’s cut", "Textured crop", "Scissor cut"], "Fade": ["Skin fade", "Fade with design", "Low taper"],
    "Pixie": ["Silver pixie", "Platinum pixie", "Soft pixie"], "Braids": ["Knotless box braids", "French braid", "Cornrows", "Braids with beads"],
    "Balayage": ["Honey balayage", "Lived-in blonde", "Sun-kissed balayage"], "Updo": ["Low bun for a wedding"], "Curly": ["Curly cut & definition", "Big healthy curls", "Curl refresh"]
  };
  var used = {};
  TITLES["Tattoo:Colour"] = ["Colour sleeve, healed", "Bright colour piece"];
  TITLES["Nails:Minimal"] = ["Clean nude gel", "Milky minimal"];
  TITLES["Hair:Colour"] = ["Copper refresh", "Vivid colour", "Soft rose tone"];
  function title(style, cat) { var key = TITLES[cat + ":" + style] ? cat + ":" + style : style, l = TITLES[key] || ["New work"], i = used[key] || 0; used[key] = i + 1; return l[i % l.length]; }
  function priceFor(k, cat, style) {
    var sv = MF.SERVICES[k] || [];
    var hit = sv.filter(function (s) { return s[6] && style && s[6].toLowerCase().indexOf(style.toLowerCase().split(" ")[0].replace("'s", "")) >= 0; })[0] || sv[0];
    return hit ? (hit[3] ? (hit[4] ? "from €" : "€") + hit[3] : "") : "";
  }
  var byCat = {};
  NEW.forEach(function (n) { (byCat[n[3]] = byCat[n[3]] || []).push(n); });
  var posts = [], seq = 100;
  PH.forEach(function (ph, i) {
    var cands = byCat[ph[1]].filter(function (n) { return n[5].indexOf(ph[2]) >= 0; });
    if (!cands.length) cands = byCat[ph[1]];
    var n = cands[i % cands.length], k = n[0];
    var likes = 40 + ((i * 37) % 900);
    posts.push({ id: "x" + (seq++), type: "work", by: k, cat: ph[1], style: ph[2], img: U(ph[0], 600), title: title(ph[2], ph[1]), price: priceFor(k, ph[1], ph[2]), likes: likes, remote: true });
  });
  /* a few "Want this" posts from clients, using new photos */
  [["ruta", 8, "Want this septum, small and neat — who does it in Vilnius?"], ["greta", 62, "Want this silver pixie, but a bit longer"], ["emilija", 70, "Want knotless braids like this for summer"]].forEach(function (w) {
    var ph = PH[w[1]];
    posts.push({ id: "x" + (seq++), type: "want", by: w[0], cat: ph[1], style: ph[2], img: U(ph[0], 600), title: w[2], likes: 12 + w[1], offers: 2 + (w[1] % 4), remote: true });
  });
  /* interleave with the original posts so the feed mixes everything */
  var orig = MF.POSTS.splice(0, MF.POSTS.length), mixed = [], j = 0;
  for (var i = 0; i < posts.length; i++) {
    if (i % 3 === 0 && j < orig.length) mixed.push(orig[j++]);
    mixed.push(posts[(i * 7) % posts.length]);
  }
  while (j < orig.length) mixed.push(orig[j++]);
  var seen = {};
  mixed.forEach(function (p) { if (!seen[p.id]) { seen[p.id] = 1; MF.POSTS.push(p); } });

  /* ---------- text posts: tips, questions, free slots, updates (no photos — shown everywhere) ---------- */
  var TEXTS = [
    ["kotryna", "Nails", "Question", "Who does the best ear stack in Vilnius? Want 3 new piercings for my birthday 🎂", 18, "Piercing"],
    ["needle", "Piercing", "Aftercare tip", "Saline spray twice a day and don’t twist the jewellery. A helix heals in 6–9 months 🌿", 7],
    ["barberclub", "Hair", "Free slots", "Walk-ins today until 20:00 — fades and beard trims ✂️", 4],
    ["greta", "Tattoo", "Question", "First tattoo — fine line or minimal? Something small on the wrist", 23],
    ["inkhaus", "Tattoo", "Flash day", "Flash day on Saturday — 12 designs, €80 each, first come first served 🖤", 31],
    ["laura", "Hair", "Tip", "Growing out a bob? Trim every 6–8 weeks and it never looks awkward.", 9],
    ["emilija", "Hair", "Review", "Laura cut my hair yesterday — finally a bob that works with my cowlick 😍", 6],
    ["sofia", "Nails", "Free slots", "Cancelled slot tomorrow at 12:00 — gel manicure, 10% off 💅", 3],
    ["ruta", "Piercing", "Question", "Does a septum hurt more than a nose piercing? Be honest 😅", 27],
    ["blondeema", "Hair", "Tip", "Going blonde from dark? Plan 2–3 sessions — your hair will thank you.", 12],
    ["ugne", "Tattoo", "Update", "Books are open for January! Fine-line and small botanical pieces only.", 15],
    ["paulius", "Hair", "Question", "Looking for a barber who does a clean taper near Naujamiestis. Recommendations?", 11],
    ["piercelab", "Piercing", "Update", "New titanium ends in stock — gold-coloured and nickel-free ✨", 5],
    ["curlroom", "Hair", "Tip", "Curly hair: never brush it dry. Detangle in the shower with conditioner.", 14],
    ["irezumi", "Tattoo", "Update", "Consultations for Japanese sleeves every Monday. Bring your references.", 8],
    ["fadefactory", "Hair", "Update", "New chair, same fades. Booking is open in the app 💈", 2]
  ];
  TEXTS.forEach(function (t, i) {
    var cat = t[5] || t[1];
    var tp = { id: "t" + (200 + i), type: "text", by: t[0], cat: cat, color: i % 2 ? "p" : "s", kind: t[2], text: t[3], replies: t[4] };
    MF.POSTS.splice(Math.min(MF.POSTS.length, 2 + i * 6), 0, tp);
  });

  /* ---------- categories and styles ---------- */
  MF.CATEGORIES.forEach(function (c) {
    if (c.key === "Piercing") { c.soon = false; c.img = U("1723986071829-42d53407ae38", 400); c.styles = ["Ear stack", "Helix", "Lobe", "Nose", "Septum", "Lip"]; }
    if (c.key === "Tattoo") c.styles = ["Fine line", "Minimal", "Blackwork", "Japanese", "Traditional", "Botanical", "Lettering", "Realism", "Colour"];
    if (c.key === "Hair") c.styles = ["Cut", "Bob", "Pixie", "Men's cut", "Fade", "Colour", "Balayage", "Curly", "Braids", "Updo"];
    if (c.key === "Nails") c.styles = ["Minimal", "Natural", "Art", "French", "Chrome", "Dark", "Gel"];
  });

  /* ---------- profiles, map, search lists (client screens) ---------- */
  if (C) {
    var DIST = {}; C.MAP.districts.forEach(function (d) { DIST[d[0]] = d; });
    var BIOS = {
      Piercing: "Sterile, single-use needles and implant-grade titanium. Healing check-up included.",
      Tattoo: "Custom designs only. Send me your idea and the placement — I’ll draw it for you.",
      Hair: "Cuts and colour that grow out nicely. Book a consultation if you’re unsure.",
      Nails: "Gel nails that last 3–4 weeks. Hand-painted art on request."
    };
    var CERTS = {
      Piercing: [["Professional piercing & hygiene", "NVSC Lithuania", 2022], ["Implant-grade jewellery course", "APP Europe", 2023]],
      Tattoo: [["Hygiene & safety for tattoo artists", "NVSC Lithuania", 2021]],
      Hair: [["Hairdresser diploma", "Vilnius Beauty School", 2019]],
      Nails: [["Nail technician", "Nail Academy Vilnius", 2021]]
    };
    NEW.forEach(function (n, i) {
      var k = n[0], d = DIST[n[4]] || C.MAP.districts[0], ang = i * 2.4, r = d[3] * 0.55;
      C.MAP.pins[k] = [Math.round(d[1] + Math.cos(ang) * r), Math.round(d[2] + Math.sin(ang) * r)];
      C.INFO[k] = {
        bio: BIOS[n[3]], ig: n[1].charAt(0) === "@" ? n[1].slice(1) : n[1].toLowerCase().replace(/[^a-z]+/g, "."), addr: n[4] + " (exact address after booking)",
        hours: ["Mon–Fri 10:00–19:00", "Tue–Sat 11:00–20:00", "Every day 9:00–21:00", "By appointment"][i % 4], certs: CERTS[n[3]],
        rating: [4.7, 4.8, 4.9, 5.0][i % 4], reviews: 12 + (i * 13) % 120, followers: (0.4 + (i * 0.37) % 4).toFixed(1) + "k", areaOnly: !!n[7] || i % 5 === 0
      };
      C.MASTERS.push(k);
    });
    C.INFO.barberclub.team = ["mantas", "fadefactory"];
    C.INFO.blackfern.team = ["ugne", "tinytattoo"];
    C.INFO.piercelab.team = ["needle", "septumvln"];
    C.INFO.curlroom.team = ["laura"];
    [["mantas", "barberclub"], ["fadefactory", "barberclub"], ["ugne", "blackfern"], ["tinytattoo", "blackfern"], ["needle", "piercelab"], ["septumvln", "piercelab"], ["laura", "curlroom"]].forEach(function (x) { C.INFO[x[0]].salon = x[1]; });
  }
})();
