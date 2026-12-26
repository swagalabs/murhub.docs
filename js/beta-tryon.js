/* Morfana beta — Tattoo try-on: the screen around the 3D avatar. The avatar itself loads only when this screen opens. */
(function () {
  var A = window.MFAPP, MF = window.MF, icon = MF.icon, $ = A.$;
  function bar(right) {
    return '<div class="topbar slim"><button class="iconbtn" data-act="back" aria-label="Back">' + icon("back") + '</button><b class="grow tb-title">Tattoo try-on</b>' + (right || '<span style="width:42px"></span>') + "</div>";
  }
  A.SCREENS.tryon = {
    html: function () {
      if (A.age() < 18) return bar() + '<div class="empty"><div class="blob">' + icon("lock") + "</div><h2>Available from 18</h2><p>Tattoo try-on and tattoo booking open when you turn 18. You can still save tattoo work you like.</p></div>";
      return '<div class="av-stage"><canvas tabindex="0" role="img" aria-label="Your avatar. Drag to turn it, pinch or scroll to zoom. Arrow keys turn it too."></canvas>' +
        '<div class="av-load"><div class="blob">' + icon("brush") + "</div><p>Getting your avatar ready…</p></div>" +
        bar('<button class="iconbtn" data-shot aria-label="Take a picture" title="Take a picture">' + icon("camera") + "</button>") + '<div class="av-times" role="group" aria-label="How the tattoo looks over time" hidden></div><div class="av-side"></div></div>' +
        '<div class="av-panel first"><button class="av-grab" aria-label="Show or hide the tools" aria-expanded="true"><i></i></button><div class="av-tabs hscroll" role="tablist"></div><div class="av-body"></div></div>';
    },
    mount: function (el, q) {
      var wish = q && q.design, onPhoto = q && q.photo; if (q) { delete q.design; delete q.photo; }      // only once: coming back must not add it again
      var stage = $(".av-stage", el); if (!stage) return;
      function fail(e) {
        if (e) console.error(e); if (!el.isConnected) return; var gl = false; try { gl = !!document.createElement("canvas").getContext("webgl2"); } catch (x) { gl = false; }
        el.innerHTML = bar() + '<div class="empty"><div class="blob">' + icon("brush") + "</div><h2>" + (gl ? "The avatar didn’t load" : "3D isn’t available here") + "</h2><p>" + (gl ? "Check your connection and try again." : "This browser has 3D graphics turned off. Try another browser or device.") + '</p><div style="height:8px"></div><button class="pill" data-again>Try again</button></div>';
        $("[data-again]", el).addEventListener("click", function () { A.go("tryon", {}, "fade"); });
      }
      el.addEventListener("av-fail", function () { fail(); });
      import("./avatar/screen.js").then(function (m) { return m.mount(el, A, MF, wish, onPhoto); }).then(function (x) { window.MFTRYON = x; }).catch(fail);
    }
  };
})();
