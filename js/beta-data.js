/* Morfana beta — icons and demo content. All masters, salons and clients are fictional. */
(function () {
  var I = {
    home: '<path d="M3.5 10.5 12 3.5l8.5 7V19a1.5 1.5 0 0 1-1.5 1.5h-4.5v-6h-5v6H5A1.5 1.5 0 0 1 3.5 19z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.2-4.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="16" rx="3.5"/><path d="M8 3v4M16 3v4M3.5 10.5h17"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
    heart: '<path d="M12 20.3s-7.6-4.6-9.3-9.4A5 5 0 0 1 12 6.6a5 5 0 0 1 9.3 4.3c-1.7 4.8-9.3 9.4-9.3 9.4z"/>',
    bookmark: '<path d="M6.5 3.5h11v17l-5.5-3.8-5.5 3.8z"/>',
    chat: '<path d="M20.5 11.6a8.4 8.4 0 0 1-12.2 7.5L3.5 20.5l1.4-4.6a8.4 8.4 0 1 1 15.6-4.3z"/>',
    arrow: '<path d="M7 17 17 7M8.5 7H17v8.5"/>',
    pin: '<path d="M12 21s-6.8-5.8-6.8-11a6.8 6.8 0 0 1 13.6 0c0 5.2-6.8 11-6.8 11z"/><circle cx="12" cy="10" r="2.4"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 21h4"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    back: '<path d="M15 18.5 8.5 12 15 5.5"/>',
    next: '<path d="M9 5.5 15.5 12 9 18.5"/>',
    check: '<path d="M5 12.5 10 17.5 19.5 7"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    sparkle: '<path d="M12 3.5c.7 4.4 2.2 6 6.5 6.6-4.3.7-5.8 2.2-6.5 6.6-.7-4.4-2.2-5.9-6.5-6.6 4.3-.6 5.8-2.2 6.5-6.6zM18.5 16l.6 2.4 2.4.6-2.4.6-.6 2.4-.6-2.4-2.4-.6 2.4-.6z"/>',
    phone: '<path d="M6 3.5h3.2l1.8 4.6-2.3 1.4a11 11 0 0 0 5.8 5.8l1.4-2.3 4.6 1.8V18a2.5 2.5 0 0 1-2.5 2.5A15 15 0 0 1 3.5 6 2.5 2.5 0 0 1 6 3.5z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
    scissors: '<circle cx="6" cy="6" r="2.8"/><circle cx="6" cy="18" r="2.8"/><path d="M8.2 7.8 20 18M8.2 16.2 20 6"/>',
    brush: '<path d="M14.5 4.5 19.5 9.5 11 18l-5-5zM6 13l-2 6 6-2"/>',
    store: '<path d="M4 9.5 5.5 4h13L20 9.5M4 9.5h16M4 9.5v10.5h16V9.5M9.5 20v-5h5v5M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.5 5.3 3.5 8.5s-1.1 6-3.5 8.5c-2.4-2.5-3.5-5.3-3.5-8.5s1.1-6 3.5-8.5z"/>',
    cake: '<path d="M4 20.5h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2zM4 16c2.7 0 2.7-1.5 5.3-1.5s2.7 1.5 5.4 1.5 2.6-1.5 5.3-1.5M12 11.5V8M12 5.5v-.2"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3.5"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17.5 5-4.5 4 3.5 2.5-2 4.5 3.5"/>',
    share: '<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8"/><path d="M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    send: '<path d="M20.5 3.5 10 14M20.5 3.5l-6.5 17-4-6.5-6.5-4z"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    card: '<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="M3 10h18M7 15h3"/>',
    more: '<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/>',
    camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2.5h6L16.5 7h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="12.5" r="3.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M15.5 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
    insta: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r=".8"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    swap: '<path d="M7 4 3.5 7.5 7 11M3.5 7.5H17M17 13l3.5 3.5L17 20M20.5 16.5H7"/>',
    star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>'
  };
  var GLYPH = {
    apple: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 12.7c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.7-1.3-.1-2.5.8-3.1.8-.7 0-1.6-.8-2.7-.7a4 4 0 0 0-3.4 2.1c-1.5 2.5-.4 6.2 1 8.2.7 1 1.5 2.1 2.6 2.1s1.4-.7 2.7-.7 1.6.7 2.7.7 1.8-1 2.5-2c.8-1.2 1.1-2.3 1.1-2.4a3.5 3.5 0 0 1-2.2-3.2zm-2-6.2c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6 1 .1 1.9-.5 2.5-1.2z"/></svg>',
    google: '<svg viewBox="0 0 24 24"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10c.8-2.4 3-4.1 5.6-4.1z"/></svg>'
  };
  function icon(name, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' +
      (extra || "") + ">" + (I[name] || "") + "</svg>";
  }

  var M = "media/";
  var PEOPLE = {
    ieva:   { name: "Ieva Nails", short: "Ieva", kind: "master", cat: "Nails", area: "Žvėrynas", av: M + "face-2.jpg", online: true },
    lukas:  { name: "Lukas Ink", short: "Lukas", kind: "master", cat: "Tattoo", area: "Užupis", av: M + "face-7.jpg", online: false },
    gabija: { name: "Gabija Hair", short: "Gabija", kind: "master", cat: "Hair", area: "Old Town", av: M + "face-4.jpg", online: true },
    mei:    { name: "Mei Nail Art", short: "Mei", kind: "master", cat: "Nails", area: "Naujamiestis", av: M + "face-1.jpg", online: false },
    amara:  { name: "Amara Curls", short: "Amara", kind: "master", cat: "Hair", area: "Šnipiškės", av: M + "portrait-woman.jpg", online: true },
    gija:   { name: "Studio Gija", short: "Studio Gija", kind: "salon", cat: "Hair · Nails", area: "Antakalnis", av: M + "hair-salon.jpg", online: true },
    ruta:   { name: "Rūta", short: "Rūta", kind: "client", av: M + "face-5.jpg" },
    emilija:{ name: "Emilija", short: "Emilija", kind: "client", av: M + "face-6.jpg" },
    kotryna:{ name: "Kotryna", short: "Kotryna", kind: "client", av: M + "face-8.jpg" }
  };

  /* type: work | ba (before/after) | want ("Want this") | result ("My result") | text */
  var POSTS = [
    { id: "p1", type: "work", by: "ieva", cat: "Nails", style: "Minimal", img: M + "nails-soft.jpg", title: "Soft lilac & milk", price: "from €35", likes: 214 },
    { id: "p2", type: "work", by: "lukas", cat: "Tattoo", style: "Fine line", img: M + "tattoo-flower.jpg", title: "Fine-line peony, shoulder", price: "from €120", likes: 532 },
    { id: "p3", type: "text", by: "ruta", cat: "Hair", color: "s", text: "Looking for someone in Vilnius who does natural curly cuts 🌿 Any tips?", replies: 12 },
    { id: "p4", type: "work", by: "gabija", cat: "Hair", style: "Colour", img: M + "hair-waves.jpg", title: "Lavender waves", price: "from €90", likes: 389 },
    { id: "p5", type: "want", by: "emilija", cat: "Nails", style: "Dark", img: M + "nails-french.jpg", title: "Want this for Friday — dark & glossy", likes: 41, offers: 5 },
    { id: "p6", type: "ba", by: "ieva", cat: "Nails", style: "Natural", before: M + "nails-before.jpg", after: M + "nails-after.jpg", title: "Gel strengthening", price: "€30", likes: 167 },
    { id: "p7", type: "work", by: "mei", cat: "Nails", style: "Art", img: M + "nails-red.jpg", title: "Red hearts, almond", price: "from €40", likes: 276 },
    { id: "p8", type: "text", by: "mei", cat: "Nails", color: "p", kind: "Free slots", text: "Two free slots tomorrow — 14:00 and 16:30 ✨", replies: 3 },
    { id: "p9", type: "work", by: "amara", cat: "Hair", style: "Curly", img: M + "hair-portrait.jpg", title: "Curly cut & definition", price: "from €55", likes: 441 },
    { id: "p10", type: "work", by: "lukas", cat: "Tattoo", style: "Japanese", img: M + "tattoo-back.jpg", title: "Japanese back piece, session 4", price: "from €150", likes: 801 },
    { id: "p11", type: "result", by: "kotryna", tag: "mei", cat: "Nails", style: "Minimal", img: M + "nails-hands.jpg", title: "So happy with my nails by @Mei", likes: 58 },
    { id: "p12", type: "work", by: "gija", cat: "Hair", style: "Cut", img: M + "hair-color.jpg", title: "Blow-dry & cut", price: "from €45", likes: 120 },
    { id: "p13", type: "work", by: "gabija", cat: "Hair", style: "Colour", img: M + "hair-red.jpg", title: "Honey balayage", price: "from €110", likes: 305 },
    { id: "p14", type: "work", by: "lukas", cat: "Tattoo", style: "Blackwork", img: M + "tattoo-arm.jpg", title: "Blackwork sleeve in progress", price: "from €150", likes: 610 },
    { id: "p15", type: "work", by: "gija", cat: "Nails", style: "Minimal", img: M + "nails-detail.jpg", title: "Nude gel, short", price: "€28", likes: 96 },
    { id: "p16", type: "work", by: "lukas", cat: "Tattoo", style: "Botanical", img: M + "tattoo-black.jpg", title: "Botanical forearm", price: "from €130", likes: 344 }
  ];

  var CATEGORIES = [
    { key: "Hair", img: M + "hair-waves.jpg", styles: ["Cut", "Colour", "Balayage", "Curly", "Braids", "Blow-dry", "Men's cut", "Extensions"] },
    { key: "Nails", img: M + "nails-red.jpg", styles: ["Minimal", "French", "Chrome", "Art", "Gel", "Natural", "Long", "Pedicure"] },
    { key: "Tattoo", img: M + "tattoo-flower.jpg", styles: ["Fine line", "Blackwork", "Japanese", "Botanical", "Lettering", "Colour", "Minimal", "Cover-up"] },
    { key: "Piercing", img: M + "face-2.jpg", soon: true, styles: ["Ear", "Nose", "Helix", "Septum"] },
    { key: "Brows", img: M + "makeup-face.jpg", soon: true, styles: ["Lamination", "Shaping", "Tint"] },
    { key: "Lashes", img: M + "face-6.jpg", soon: true, styles: ["Lift", "Extensions", "Tint"] }
  ];


  /* Services per master: [id, name, minutes, price, priceFrom, autoConfirm] */
  var SERVICES = {
    ieva: [["s1", "Gel manicure", 75, 35, false, true, "Gel manicure"], ["s2", "Gel strengthening", 60, 30, false, true, "Strengthening"], ["s3", "Nail art (per hand)", 30, 10, true, true, "Nail art"], ["s4", "Removal", 20, 8, false, true, "Removal"]],
    mei: [["s1", "Gel manicure + art", 120, 40, true, false, "Nail art"], ["s4", "Gel manicure", 80, 32, false, false, "Gel manicure"], ["s2", "French", 90, 38, false, false, "French"], ["s3", "Removal", 20, 8, false, false, "Removal"]],
    lukas: [["s1", "Small tattoo (up to 8 cm)", 90, 120, true, false, "Small tattoo"], ["s2", "Session, 3 hours", 180, 150, true, false, "Tattoo session"], ["s3", "Consultation & sketch", 30, 0, false, false, "Consultation"]],
    gabija: [["s1", "Colour & tone", 150, 90, true, true, "Colour"], ["s2", "Balayage", 210, 110, true, true, "Balayage"], ["s3", "Cut & blow-dry", 60, 45, false, true, "Cut & blow-dry"]],
    amara: [["s1", "Curly cut & definition", 90, 55, true, true, "Curly cut"], ["s3", "Cut & blow-dry", 75, 50, false, true, "Cut & blow-dry"], ["s2", "Curl consultation", 30, 0, false, true, "Consultation"]],
    gija: [["s1", "Cut & blow-dry", 60, 45, true, true, "Cut & blow-dry"], ["s2", "Nude gel, short", 60, 28, false, true, "Gel manicure"], ["s4", "Colour & tone", 120, 85, true, true, "Colour"], ["s3", "Blow-dry", 40, 25, false, true, "Blow-dry"]]
  };

  var COMMENTS = [
    ["ruta", "This colour is everything 😍"],
    ["kotryna", "Booked for Friday, can’t wait!"],
    ["emilija", "How long does it usually last?"]
  ];
  var SUGGEST = { hello: "Hi! Yes, I can do this. Do you want the same shape and length?", later: "Great — I’ll send you a booking for a free slot, just confirm it 🙂" };

  window.MF = { icon: icon, GLYPH: GLYPH, PEOPLE: PEOPLE, POSTS: POSTS, CATEGORIES: CATEGORIES, SERVICES: SERVICES, COMMENTS: COMMENTS, SUGGEST: SUGGEST };
})();
