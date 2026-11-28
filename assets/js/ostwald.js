// Interactive Ostwald diagram. Draws the combustion triangle for a fuel given
// by its elemental mass fractions, and reads any (O2, CO2) point back into
// air ratio, excess air and CO by solving the three flue-gas balances.
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var MASS = { C: 12.011, H: 1.008, S: 32.06, O: 15.999, N: 14.007 };
  var PSI = 3.76; // N2 per O2 in dry air
  var PRESETS = {
    methane: { C: 74.87, H: 25.13, S: 0, O: 0, N: 0 },
    diesel: { C: 86.5, H: 13.3, S: 0.2, O: 0, N: 0 },
    coal: { C: 72.99, H: 3.78, S: 5.18, O: 17.3, N: 0.75 },
    wood: { C: 50, H: 6, S: 0, O: 43.5, N: 0.5 }
  };
  var EXCESS = [10, 20, 35, 50, 75, 100, 150, 200, 300, 500, 1000];
  var CO_LEVELS = [1, 2, 4, 6, 8, 10, 12, 14, 16, 18];

  // Plot geometry, in viewBox units.
  var W = 600, H = 600, L = 54, R = 16, T = 16, Bm = 46;
  var PW = W - L - R, PH = H - T - Bm, MAX = 21;
  function sx(x) { return L + (x / MAX) * PW; }
  function sy(y) { return T + PH - (y / MAX) * PH; }

  function el(name, attrs, parent) {
    var node = document.createElementNS(NS, name);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function line(g, a, b, cls) {
    return el("line", { x1: sx(a[0]), y1: sy(a[1]), x2: sx(b[0]), y2: sy(b[1]), "class": cls }, g);
  }

  function text(g, x, y, str, cls, anchor) {
    var t = el("text", { x: x, y: y, "class": cls, "text-anchor": anchor || "start" }, g);
    t.textContent = str;
    return t;
  }

  // Moles per 100 g. Every coordinate is a ratio, so no integer formula is needed.
  function fuelOf(f) {
    var m = f.C / MASS.C, p = f.H / MASS.H, r = f.S / MASS.S, q = f.O / MASS.O, t = f.N / MASS.N;
    var B = 4 * m + 4 * r + p - 2 * q;
    var A = 2 * t + 2 * q - p;
    return { m: m, B: B, A: A, V: (1 + PSI) * B };
  }

  // Flue-gas point for air ratio n and b moles of CO.
  function point(F, n, b) {
    var D = F.A + 2 * b + n * F.V;
    return [100 * (F.B * (n - 1) + 2 * b) / D, 400 * (F.m - b) / D, 400 * b / D];
  }

  // Inverse: D - 2b - nV = A,  xD - 200b - 100Bn = -100B,  yD + 400b = 400m.
  function invert(F, x, y) {
    var M = [[1, -2, -F.V], [x, -200, -100 * F.B], [y, 400, 0]];
    var v = [F.A, -100 * F.B, 400 * F.m];
    function det(a) {
      return a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1])
        - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0])
        + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
    }
    var d = det(M);
    if (Math.abs(d) < 1e-12) return null;
    var out = [];
    for (var c = 0; c < 3; c++) {
      var Mc = M.map(function (row, i) { return row.map(function (val, j) { return j === c ? v[i] : val; }); });
      out.push(det(Mc) / d);
    }
    return { D: out[0], b: out[1], n: out[2], z: 400 * out[1] / out[0] };
  }

  function build(root) {
    var svg = root.querySelector("svg");
    var inputs = {};
    root.querySelectorAll("input[data-el]").forEach(function (inp) { inputs[inp.dataset.el] = inp; });
    var readout = root.querySelector(".ostwald-readout");
    var specs = root.querySelector(".ostwald-specs");
    var buttons = root.querySelectorAll("button[data-preset]");
    var F = null;
    var probe = [4, null];

    el("rect", { x: 0, y: 0, width: W, height: H, "class": "o-bg" }, svg);
    var gGrid = el("g", {}, svg);
    for (var i = 0; i <= MAX; i += 3) {
      line(gGrid, [i, 0], [i, MAX], "o-grid");
      line(gGrid, [0, i], [MAX, i], "o-grid");
      text(gGrid, sx(i), H - Bm + 18, String(i), "o-tick", "middle");
      text(gGrid, L - 8, sy(i) + 4, String(i), "o-tick", "end");
    }
    text(gGrid, L + PW / 2, H - 8, "O₂ in dry flue gas, vol %", "o-axis", "middle");
    var yl = text(gGrid, 0, 0, "CO₂ in dry flue gas, vol %", "o-axis", "middle");
    yl.setAttribute("transform", "translate(14," + (T + PH / 2) + ") rotate(-90)");
    var gPlot = el("g", {}, svg);
    var gProbe = el("g", {}, svg);

    function draw() {
      while (gPlot.firstChild) gPlot.removeChild(gPlot.firstChild);
      var top = point(F, 1, 0), lim = point(F, 1, F.m), air = [21, 0];
      el("polygon", {
        points: [top, air, lim].map(function (p) { return sx(p[0]) + "," + sy(p[1]); }).join(" "),
        "class": "o-fill"
      }, gPlot);

      EXCESS.forEach(function (e) {
        var n = 1 + e / 100, a = point(F, n, 0), b = point(F, n, F.m);
        if (a[0] > MAX) return;
        line(gPlot, a, b, "o-excess");
        var t = text(gPlot, sx(a[0]) + 4, sy(a[1]) - 4, String(e), "o-label");
        t.setAttribute("transform", "rotate(-35 " + (sx(a[0]) + 4) + " " + (sy(a[1]) - 4) + ")");
      });

      var zmax = point(F, 1, F.m)[2];
      CO_LEVELS.forEach(function (z) {
        if (z >= zmax - 0.3) return;
        var b1 = z * (F.A + F.V) / (400 - 2 * z), p1 = point(F, 1, b1);
        var D2 = 400 * F.m / z, n2 = (D2 - F.A - 2 * F.m) / F.V, p2 = point(F, n2, F.m);
        if (p2[0] > MAX) {
          var k = (MAX - p1[0]) / (p2[0] - p1[0]);
          p2 = [MAX, p1[1] + k * (p2[1] - p1[1])];
        }
        line(gPlot, p1, p2, "o-co");
        text(gPlot, sx(p1[0]) - 6, sy(p1[1]) + 4, "CO " + z, "o-colabel", "end");
      });

      line(gPlot, top, air, "o-complete");
      line(gPlot, top, lim, "o-stoich");
      text(gPlot, sx(top[0]) + 8, sy(top[1]) - 8, "CO₂,max " + top[1].toFixed(1), "o-key");
      text(gPlot, sx(lim[0]), sy(0) - 8, "CO limit " + lim[0].toFixed(1), "o-key", "middle");

      specs.textContent = "B = " + F.B.toFixed(2) + "   A = " + F.A.toFixed(2)
        + "   CO₂,max = " + top[1].toFixed(2) + " %   O₂ at full CO = " + lim[0].toFixed(2) + " %";
      if (probe[1] === null) probe[1] = point(F, 1, 0)[1] * (1 - probe[0] / 21) * 0.97;
      show();
    }

    function show() {
      while (gProbe.firstChild) gProbe.removeChild(gProbe.firstChild);
      var x = probe[0], y = probe[1];
      el("line", { x1: sx(x), y1: sy(0), x2: sx(x), y2: sy(y), "class": "o-guide" }, gProbe);
      el("line", { x1: sx(0), y1: sy(y), x2: sx(x), y2: sy(y), "class": "o-guide" }, gProbe);
      el("circle", { cx: sx(x), cy: sy(y), r: 5, "class": "o-dot" }, gProbe);

      var s = invert(F, x, y);
      var head = "O₂ " + x.toFixed(1) + " %  CO₂ " + y.toFixed(1) + " %";
      if (!s) { readout.textContent = head; return; }
      var tail;
      if (s.b < -1e-9) tail = "above the complete-combustion line: no fuel of this composition gives it, check the analyser";
      else if (s.b > F.m + 1e-9) tail = "outside the diagram";
      else if (s.n < 1) tail = "λ " + s.n.toFixed(2) + ", air deficit: unburnt H₂ and soot appear, the model no longer holds";
      else tail = "λ " + s.n.toFixed(2) + "  excess air " + ((s.n - 1) * 100).toFixed(0) + " %  CO " + s.z.toFixed(2) + " %";
      readout.textContent = head + "  →  " + tail;
    }

    function setFuel(f, name) {
      Object.keys(inputs).forEach(function (k) { inputs[k].value = f[k]; });
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.preset === name ? "true" : "false"); });
      probe[1] = null;
      read();
    }

    function read() {
      var f = {};
      Object.keys(inputs).forEach(function (k) { f[k] = Math.max(0, parseFloat(inputs[k].value) || 0); });
      var G = fuelOf(f);
      if (!(G.m > 0) || !(G.B > 0)) return;
      F = G;
      draw();
    }

    function onPointer(ev) {
      var pt = svg.createSVGPoint();
      pt.x = ev.clientX; pt.y = ev.clientY;
      var p = pt.matrixTransform(svg.getScreenCTM().inverse());
      var x = (p.x - L) / PW * MAX, y = (T + PH - p.y) / PH * MAX;
      if (x < 0 || y < 0 || x > MAX || y > MAX) return;
      probe = [x, y];
      show();
    }

    svg.addEventListener("pointermove", onPointer);
    svg.addEventListener("pointerdown", onPointer);
    buttons.forEach(function (b) {
      b.addEventListener("click", function () { setFuel(PRESETS[b.dataset.preset], b.dataset.preset); });
    });
    Object.keys(inputs).forEach(function (k) {
      inputs[k].addEventListener("input", function () {
        buttons.forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
        read();
      });
    });

    setFuel(PRESETS[root.dataset.fuel || "coal"], root.dataset.fuel || "coal");
  }

  document.querySelectorAll(".ostwald").forEach(build);
})();
