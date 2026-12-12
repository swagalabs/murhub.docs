/* Morfana — category icons in three styles: "line", "duo" (duotone) and "tile" (glyph on a coloured tile).
   MF_CATICON(cat, size, style?) returns an <svg>. The chosen style is kept in localStorage "morfana-icons". */
(function () {
  var G = {
    Hair: { s: '<circle cx="6.5" cy="17.5" r="3"/><circle cx="17.5" cy="17.5" r="3"/><path d="M8.7 15.3 18.5 3.5M15.3 15.3 5.5 3.5"/>', f: '<circle cx="6.5" cy="17.5" r="3"/><circle cx="17.5" cy="17.5" r="3"/>', c: "var(--p, #ff6a4d)" },
    Nails: { s: '<rect x="9" y="2.5" width="6" height="5.5" rx="1.6"/><path d="M10.2 8v2.4M13.8 8v2.4"/><rect x="6" y="10.4" width="12" height="11" rx="3.6"/><path d="M9 14.5v3"/>', f: '<rect x="6" y="10.4" width="12" height="11" rx="3.6"/>', c: "#e6a100" },
    Tattoo: { s: '<path d="M19.5 4.5 16 8"/><rect x="11.2" y="4.6" width="5" height="11.5" rx="2.5" transform="rotate(45 13.7 10.35)"/><path d="M9.6 14.4 4 20"/><path d="M6.2 3.5S4 6.1 4 7.5a2.2 2.2 0 0 0 4.4 0c0-1.4-2.2-4-2.2-4z"/>',
      f: '<rect x="11.2" y="4.6" width="5" height="11.5" rx="2.5" transform="rotate(45 13.7 10.35)"/><path d="M6.2 3.5S4 6.1 4 7.5a2.2 2.2 0 0 0 4.4 0c0-1.4-2.2-4-2.2-4z"/>', c: "#2b2321" },
    Piercing: { s: '<path d="M9.4 6.6a7.2 7.2 0 1 0 5.2 0"/><circle cx="12" cy="5.4" r="2.5"/>', f: '<circle cx="12" cy="5.4" r="2.5"/>', c: "var(--s, #1e4b5f)" },
    Brows: { s: '<path d="M3 10c4.2-4.2 12-4.8 18-.8"/><path d="M3.5 16.5c4.2 4.2 12.8 4.2 17 0-4.2-4.2-12.8-4.2-17 0z"/><circle cx="12" cy="16.5" r="2"/>', f: '<path d="M3.5 16.5c4.2 4.2 12.8 4.2 17 0-4.2-4.2-12.8-4.2-17 0z"/>', c: "#9a5b2e" },
    Lashes: { s: '<path d="M3 11c4.5 5.5 13.5 5.5 18 0"/><path d="M5.5 13.6 3.8 16.4M9.3 15.4l-.7 3.1M14.7 15.4l.7 3.1M18.5 13.6l1.7 2.8"/>', f: "", c: "#0e7490" }
  };
  function get(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
  window.MF_CATICON = function (cat, size, style) {
    var g = G[cat]; if (!g) return "";
    style = style || get("morfana-icons", "line"); size = size || 20;
    var a = ' viewBox="0 0 24 24" width="' + size + '" height="' + size + '" class="caticon ' + style + '" aria-hidden="true"';
    if (style === "tile") {
      return "<svg" + a + '><rect width="24" height="24" rx="7" style="fill:' + g.c + '"/><g transform="translate(4.2 4.2) scale(.65)" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
        (g.f ? '<g fill="#fff" fill-opacity=".35" stroke="none">' + g.f + "</g>" : "") + g.s + "</g></svg>";
    }
    var fill = style === "duo" && g.f ? '<g fill="currentColor" fill-opacity=".22" stroke="none">' + g.f + "</g>" : "";
    return "<svg" + a + ' fill="none" stroke="currentColor" stroke-width="' + (style === "duo" ? 2 : 1.9) + '" stroke-linecap="round" stroke-linejoin="round">' + fill + g.s + "</svg>";
  };
  window.MF_CATICON.cats = Object.keys(G);
})();
