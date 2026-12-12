/* Morfana logo marks. Each mark is drawn in a 64x64 box from two colours:
   c.p (main), c.s (secondary), c.hi (light tint used inside the mark).
   Shared by marks.html and beta.html. */
(function () {
  function mix(a, b, t) {
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    var r = Math.round(((x >> 16) & 255) * (1 - t) + ((y >> 16) & 255) * t);
    var g = Math.round(((x >> 8) & 255) * (1 - t) + ((y >> 8) & 255) * t);
    var bl = Math.round((x & 255) * (1 - t) + (y & 255) * t);
    return "#" + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
  }
  var uid = 0;
  var MARKS = [
    {
      key: "lens", name: "До и после",
      idea: "Два круга — «до» и «после», в пересечении — само превращение. Прямо про смысл слова morph. Минус: напоминает логотип Mastercard.",
      svg: function (c) {
        var id = "mk" + (++uid);
        return '<defs><clipPath id="' + id + '"><circle cx="24" cy="32" r="17"/></clipPath></defs>' +
          '<circle cx="24" cy="32" r="17" fill="' + c.p + '"/><circle cx="40" cy="32" r="17" fill="' + c.s + '"/>' +
          '<circle cx="40" cy="32" r="17" fill="' + c.hi + '" clip-path="url(#' + id + ')"/>';
      }
    },
    {
      key: "lens-tilt", name: "До и после · наискосок",
      idea: "Тот же смысл, но круги стоят по диагонали — «шаг вверх», рост. Дальше от Mastercard, у которого круги строго в ряд.",
      svg: function (c) {
        var id = "mk" + (++uid);
        return '<defs><clipPath id="' + id + '"><circle cx="25" cy="38" r="16"/></clipPath></defs>' +
          '<circle cx="25" cy="38" r="16" fill="' + c.p + '"/><circle cx="39" cy="25" r="16" fill="' + c.s + '"/>' +
          '<circle cx="39" cy="25" r="16" fill="' + c.hi + '" clip-path="url(#' + id + ')"/>';
      }
    },
    {
      key: "lens-ring", name: "До и после · контур",
      idea: "«До» — сплошной круг, «после» — контур, пересечение залито. Читается как превращение и почти не похоже на Mastercard.",
      svg: function (c) {
        var id = "mk" + (++uid);
        return '<defs><clipPath id="' + id + '"><circle cx="24" cy="32" r="17"/></clipPath></defs>' +
          '<circle cx="24" cy="32" r="17" fill="' + c.p + '"/>' +
          '<circle cx="40" cy="32" r="17" fill="' + c.hi + '" clip-path="url(#' + id + ')"/>' +
          '<circle cx="40" cy="32" r="15" fill="none" stroke="' + c.s + '" stroke-width="4"/>';
      }
    },
    {
      key: "arches", name: "Арки",
      idea: "Буква m из двух мягких арок и точка-искра. Самый простой и узнаваемый в маленьком размере.",
      svg: function (c) {
        return '<path d="M14 48V30a9 9 0 0 1 18 0v18M32 30a9 9 0 0 1 18 0v18" fill="none" stroke="' + c.p +
          '" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="51" cy="13" r="5.5" fill="' + c.s + '"/>';
      }
    },
    {
      key: "curl", name: "Локон",
      idea: "Буква m, хвост которой закручивается в локон. Тёплый, «волосяной», чуть игривый.",
      svg: function (c) {
        return '<path d="M9 47V30a8.5 8.5 0 0 1 17 0v17M26 30a8.5 8.5 0 0 1 17 0v9a8 8 0 0 0 8 8 4.5 4.5 0 0 0 0-9" fill="none" stroke="' +
          c.p + '" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>';
      }
    },
    {
      key: "drop", name: "Капля",
      idea: "Мягкая капля с бликом и точкой — уход, сияние, «капля красоты». Спокойная и дорогая по ощущению. В Томате читается как капля крови — только для Коралла.",
      svg: function (c) {
        return '<path d="M32 7C44 21 50 31 50 39a18 18 0 0 1-36 0c0-8 6-18 18-32z" fill="' + c.p + '"/>' +
          '<path d="M23 40a9 9 0 0 0 7 8" fill="none" stroke="' + c.hi + '" stroke-width="4" stroke-linecap="round"/>' +
          '<circle cx="50" cy="12" r="5" fill="' + c.s + '"/>';
      }
    }
  ];

  function colours(pal, mode, onTile) {
    var p = pal.primary, s = pal.secondary;
    if (onTile) return { p: "#ffffff", s: mix(p, "#000000", 0.35), hi: mix(p, "#ffffff", 0.15) };
    if (mode === "dark") s = mix(s, "#ffffff", 0.35);
    return { p: p, s: s, hi: mix(p, "#ffffff", 0.6) };
  }

  /* Returns an <svg> string. opts: {size, tile} — tile draws the app-icon squircle. */
  function render(key, pal, mode, opts) {
    opts = opts || {};
    var m = MARKS.filter(function (x) { return x.key === key; })[0] || MARKS[0];
    var size = opts.size || 64;
    var inner = m.svg(colours(pal, mode, opts.tile));
    if (opts.tile) {
      inner = '<rect width="64" height="64" rx="15" fill="' + pal.primary + '"/>' +
        '<g transform="translate(9 9) scale(.72)">' + inner + "</g>";
    }
    return '<svg viewBox="0 0 64 64" width="' + size + '" height="' + size + '" aria-hidden="true">' + inner + "</svg>";
  }

  window.MORFANA_MARKS = { list: MARKS, render: render, mix: mix };
})();
