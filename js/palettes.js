/* 10 candidate palettes for the beta. Each has a primary (actions: arrow, Book, likes),
   a secondary (badges, "Want this", tags), and a light + dark variant.
   Rows feed themes.js: [id, name, bg, card, text, muted, accent, alt, err]. */
(function () {
  var P = [
    {
      key: "terracotta", n: "01", name: "Терракота", idea: "Тёплая глина и глубокий зелёный. Самая близкая к нынешнему «Шоколаду», но светлее и чище.",
      primary: "#e06a3b", secondary: "#2f6d5a", darkKind: "тёплая тёмная",
      light: { bg: "#faf6f1", card: "#ffffff", text: "#2a1f1a", muted: "#7c6a5e", accent: "#e06a3b" },
      dark:  { bg: "#15110e", card: "#241d18", text: "#f6f0e9", muted: "#b8a799", accent: "#f07a48" }
    },
    {
      key: "coral", n: "02", name: "Коралл", idea: "Сочный коралл и морской синий. Энергия как у Duolingo, но без детскости.",
      primary: "#ff6a4d", secondary: "#1e4b5f", darkKind: "чисто чёрная",
      light: { bg: "#fff9f6", card: "#ffffff", text: "#2b2321", muted: "#85736e", accent: "#ff6a4d" },
      dark:  { bg: "#0a0a0a", card: "#1a1a1a", text: "#f5f5f5", muted: "#a3a3a3", accent: "#ff7a5e" }
    },
    {
      key: "caramel", n: "03", name: "Карамель", idea: "Карамель и бутылочный зелёный. Спокойно, «дорого», хорошо смотрится с фото волос и кожи.",
      primary: "#c47a3a", secondary: "#26594e", darkKind: "тёплая тёмная",
      light: { bg: "#f8f3ec", card: "#ffffff", text: "#2c2117", muted: "#7d6b59", accent: "#b8702f" },
      dark:  { bg: "#17120d", card: "#261e16", text: "#f3ebe1", muted: "#b5a390", accent: "#db9152" }
    },
    {
      key: "sage", n: "04", name: "Шалфей", idea: "Природный зелёный и персик. Мягко и унисекс, как Things 3.",
      primary: "#4f8a5b", secondary: "#e08a5a", darkKind: "тёплая тёмная",
      light: { bg: "#f6f6f1", card: "#ffffff", text: "#1f2620", muted: "#6b746c", accent: "#4f8a5b" },
      dark:  { bg: "#0f1310", card: "#1b211c", text: "#eef2ec", muted: "#a2aca3", accent: "#6fb07c" }
    },
    {
      key: "emerald", n: "05", name: "Изумруд", idea: "Яркий изумруд на чёрном и тёплый оранжевый. Вайб Spotify и Apple Fitness.",
      primary: "#10b37c", secondary: "#ff9f43", darkKind: "чисто чёрная",
      light: { bg: "#f7faf8", card: "#ffffff", text: "#14201b", muted: "#64736c", accent: "#0e9f6e" },
      dark:  { bg: "#000000", card: "#141414", text: "#ffffff", muted: "#a0a0a0", accent: "#1fd08f" }
    },
    {
      key: "teal", n: "06", name: "Бирюза", idea: "Бирюза и мандарин. Свежо, «чисто», ассоциация с салоном и уходом.",
      primary: "#0e9aa7", secondary: "#f2784b", darkKind: "холодная тёмная",
      light: { bg: "#f3f9f9", card: "#ffffff", text: "#12292b", muted: "#5f7476", accent: "#0e8f9b" },
      dark:  { bg: "#0a1314", card: "#142123", text: "#e9f4f5", muted: "#9db1b3", accent: "#2bc0cc" }
    },
    {
      key: "ocean", n: "07", name: "Океан", idea: "Уверенный синий и солнечный жёлтый. Самая «технологичная», ближе к Things 3.",
      primary: "#2d7ff9", secondary: "#ffb547", darkKind: "сине-чёрная",
      light: { bg: "#f5f7fb", card: "#ffffff", text: "#151b26", muted: "#667085", accent: "#2d7ff9" },
      dark:  { bg: "#0b0e14", card: "#161b24", text: "#eef2f8", muted: "#9aa4b5", accent: "#4c93ff" }
    },
    {
      key: "amber", n: "08", name: "Янтарь", idea: "Солнечный янтарь и глубокий петроль. Тепло и заметно, тёмный текст на кнопках.",
      primary: "#f2a900", secondary: "#2b5f75", darkKind: "тёплая тёмная",
      light: { bg: "#fbf8f0", card: "#ffffff", text: "#231e12", muted: "#76705f", accent: "#f2a900" },
      dark:  { bg: "#121110", card: "#1f1d1a", text: "#f7f3ea", muted: "#ada693", accent: "#ffb81c" }
    },
    {
      key: "tomato", n: "09", name: "Томат", idea: "Смелый красный и бутылочный зелёный. Контент-первый, как Pinterest, но со своим оттенком.",
      primary: "#e5483a", secondary: "#2e6f57", darkKind: "чисто чёрная",
      light: { bg: "#fbfaf8", card: "#ffffff", text: "#1e1a19", muted: "#77706d", accent: "#e5483a" },
      dark:  { bg: "#0d0c0c", card: "#1b1919", text: "#f7f4f3", muted: "#a9a2a0", accent: "#f2594b" }
    },
    {
      key: "lime", n: "10", name: "Лайм", idea: "Неоновый лайм на чёрном и огненный оранжевый. Самая смелая, как кольца Apple Fitness.",
      primary: "#b6f02a", secondary: "#ff5a36", darkKind: "чисто чёрная",
      light: { bg: "#f4f5f0", card: "#ffffff", text: "#161814", muted: "#6a6e65", accent: "#6fa800" },
      dark:  { bg: "#000000", card: "#151515", text: "#ffffff", muted: "#9e9e9e", accent: "#b6f02a" }
    }
  ];

  var FAV = { coral: 1, tomato: 1 };
  P.sort(function (a, b) { return (FAV[b.key] || 0) - (FAV[a.key] || 0); });
  var rows = [];
  P.forEach(function (p) {
    ["light", "dark"].forEach(function (mode) {
      var v = p[mode];
      rows.push([
        p.key + "-" + mode,
        p.n + " " + p.name + (mode === "light" ? " · светлая" : " · тёмная"),
        v.bg, v.card, v.text, v.muted, v.accent, p.secondary, "#d64545"
      ]);
    });
  });

  window.MURR_PALETTES = P;
  window.MURR_PALETTE_ROWS = rows;
})();
