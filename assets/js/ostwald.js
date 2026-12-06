// Interactive Ostwald diagram. Draws the combustion triangle for a fuel given
// by its elemental mass fractions, and reads any (O2, CO2) point back into
// air ratio, excess air and CO by solving the three flue-gas balances.
//
// Every color is written onto the SVG as a presentation attribute, read from
// the site's CSS tokens with fallbacks, so the figure never depends on a
// stylesheet having loaded (or being fresh in the browser cache).
(function () {
  "use strict";

  // The page language picks the strings; English is the default.
  var ES = /^es/i.test(document.documentElement.lang);
  function tr(en, es) { return ES ? es : en; }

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
  var CO_LEVELS = [2, 4, 6, 8, 10, 12, 14, 16, 18];

  // Plot geometry, in viewBox units. The x-axis band is inside the viewBox.
  var W = 600, H = 600, L = 60, R = 18, T = 14, Bm = 48;
  var PW = W - L - R, PH = H - T - Bm, MAX = 21;
  function sx(x) { return L + (x / MAX) * PW; }
  function sy(y) { return T + PH - (y / MAX) * PH; }

  function tokens() {
    var css = getComputedStyle(document.documentElement);
    function get(name, fallback) { return css.getPropertyValue(name).trim() || fallback; }
    return {
      bg: get("--bg", "#0e0e0c"),
      rule: get("--rule", "#23221f"),
      muted: get("--muted", "#7e7a71"),
      text: get("--text", "#d9d5cc"),
      heading: get("--heading", "#ece8df"),
      accent: get("--accent", "#f0a63a"),
      font: get("--font", "IBM Plex Mono, ui-monospace, monospace")
    };
  }

  function el(name, attrs, parent) {
    var node = document.createElementNS(NS, name);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }

  // Moles per 100 g. Every coordinate is a ratio, so no integer formula is needed.
  function fuelOf(f) {
    var m = f.C / MASS.C, p = f.H / MASS.H, r = f.S / MASS.S, q = f.O / MASS.O, t = f.N / MASS.N;
    var B = 4 * m + 4 * r + p - 2 * q;
    var A = 2 * t + 2 * q - p;
    return { m: m, B: B, A: A, V: (1 + PSI) * B };
  }

  // Flue-gas point [O2, CO2, CO] for air ratio n and b moles of CO.
  function point(F, n, b) {
    var D = F.A + 2 * b + n * F.V;
    return [100 * (F.B * (n - 1) + 2 * b) / D, 400 * (F.m - b) / D, 400 * b / D];
  }

  // Inverse, by Cramer: D - 2b - nV = A,  xD - 200b - 100Bn = -100B,  yD + 400b = 400m.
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
    var out = [0, 1, 2].map(function (c) {
      return det(M.map(function (row, i) {
        return row.map(function (val, j) { return j === c ? v[i] : val; });
      })) / d;
    });
    return { D: out[0], b: out[1], n: out[2], z: 400 * out[1] / out[0] };
  }

  function build(root) {
    var C = tokens();
    var svg = root.querySelector("svg");
    var inputs = {};
    root.querySelectorAll("input[data-el]").forEach(function (inp) { inputs[inp.dataset.el] = inp; });
    var buttons = root.querySelectorAll("button[data-preset]");
    var live = root.querySelector(".ostwald-live");
    var tip = root.querySelector(".ostwald-tip");
    var table = root.querySelector(".ostwald-table tbody");
    var F = null;
    var probe = null;

    svg.setAttribute("font-family", C.font);
    svg.setAttribute("tabindex", "0");

    function line(g, a, b, attrs) {
      var base = { x1: sx(a[0]), y1: sy(a[1]), x2: sx(b[0]), y2: sy(b[1]), "stroke-linecap": "round" };
      for (var k in attrs) base[k] = attrs[k];
      return el("line", base, g);
    }

    // Text keeps ~11px on screen however small the plot is drawn (capped).
    var FS = 1;
    function label(g, x, y, str, attrs) {
      var base = { x: x, y: y, "font-size": 11, fill: C.muted };
      for (var k in attrs) base[k] = attrs[k];
      base["font-size"] = (base["font-size"] * FS).toFixed(1);
      var t = el("text", base, g);
      t.textContent = str;
      return t;
    }

    // Halo so labels stay legible where lines cross them.
    var HALO = { stroke: C.bg, "stroke-width": 4, "stroke-linejoin": "round", "paint-order": "stroke" };
    function halo(attrs) {
      var out = {};
      for (var k in HALO) out[k] = HALO[k];
      for (var j in attrs) out[j] = attrs[j];
      return out;
    }

    // Frame: surface, hairline grid, ticks, axis titles.
    el("rect", { x: 0, y: 0, width: W, height: H, fill: C.bg }, svg);
    var gGrid = el("g", {}, svg);
    function drawFrame() {
      clear(gGrid);
      for (var i = 0; i <= MAX; i += 3) {
        line(gGrid, [i, 0], [i, MAX], { stroke: C.rule, "stroke-width": 1, "stroke-linecap": "butt" });
        line(gGrid, [0, i], [MAX, i], { stroke: C.rule, "stroke-width": 1, "stroke-linecap": "butt" });
        label(gGrid, sx(i), H - Bm + 14 + 4 * FS, String(i), { "text-anchor": "middle" });
        label(gGrid, L - 8, sy(i) + 4, String(i), { "text-anchor": "end" });
      }
      label(gGrid, L + PW / 2, H - 4, tr("O₂ in dry flue gas, vol %", "O₂ en humos secos, % vol"), { "text-anchor": "middle", "font-size": 12 });
      label(gGrid, 0, 0, tr("CO₂ in dry flue gas, vol %", "CO₂ en humos secos, % vol"), {
        "text-anchor": "middle", "font-size": 12,
        transform: "translate(" + (4 + 8 * FS) + "," + (T + PH / 2) + ") rotate(-90)"
      });
    }
    var gPlot = el("g", {}, svg);
    var gProbe = el("g", { "pointer-events": "none" }, svg);

    function draw() {
      FS = Math.min(1.7, Math.max(1, W / (svg.getBoundingClientRect().width || W)));
      drawFrame();
      clear(gPlot);
      var top = point(F, 1, 0), lim = point(F, 1, F.m), air = [21, 0];
      el("polygon", {
        points: [top, air, lim].map(function (p) { return sx(p[0]) + "," + sy(p[1]); }).join(" "),
        fill: C.accent, "fill-opacity": 0.06
      }, gPlot);

      // Constant excess air: n fixed, b from 0 to m. Labelled above the amber line.
      EXCESS.forEach(function (e) {
        var n = 1 + e / 100, a = point(F, n, 0), b = point(F, n, F.m);
        if (a[0] > MAX - 0.5) return;
        if (b[0] > MAX) b = [MAX, a[1] + (MAX - a[0]) / (b[0] - a[0]) * (b[1] - a[1])];
        line(gPlot, a, b, { stroke: C.muted, "stroke-width": 1, "stroke-opacity": 0.55 });
        var lx = sx(a[0]) + 5, ly = sy(a[1]) - 5;
        label(gPlot, lx, ly, String(e), { transform: "rotate(-35 " + lx + " " + ly + ")" });
      });

      // Constant CO: a straight line from the stoichiometric side to the x axis.
      // Labelled at mid-length, along the line, with a halo.
      var zmax = lim[2];
      CO_LEVELS.forEach(function (z) {
        if (z >= zmax - 0.3) return;
        var b1 = z * (F.A + F.V) / (400 - 2 * z), p1 = point(F, 1, b1);
        var D2 = 400 * F.m / z, n2 = (D2 - F.A - 2 * F.m) / F.V, p2 = point(F, n2, F.m);
        if (p2[0] > MAX) p2 = [MAX, p1[1] + (MAX - p1[0]) / (p2[0] - p1[0]) * (p2[1] - p1[1])];
        line(gPlot, p1, p2, { stroke: C.accent, "stroke-width": 1, "stroke-dasharray": "5 4", "stroke-opacity": 0.7, "stroke-linecap": "butt" });
        // Every other level gets a horizontal label on one shared baseline.
        if ((z / 2) % 2 === 0) return;
        var yl = top[1] * 0.22, t = (yl - p1[1]) / (p2[1] - p1[1]);
        if (t < 0 || t > 1) return;
        var xl = p1[0] + t * (p2[0] - p1[0]);
        label(gPlot, sx(xl), sy(yl) + 4, z + "%", halo({ "text-anchor": "middle" }));
      });

      // The two bounding sides, 2px, drawn last so they sit on top.
      line(gPlot, top, air, { stroke: C.accent, "stroke-width": 2 });
      line(gPlot, top, lim, { stroke: C.heading, "stroke-width": 2 });
      el("circle", { cx: sx(top[0]), cy: sy(top[1]), r: 4, fill: C.accent, stroke: C.bg, "stroke-width": 2 }, gPlot);
      el("circle", { cx: sx(lim[0]), cy: sy(0), r: 4, fill: C.heading, stroke: C.bg, "stroke-width": 2 }, gPlot);
      label(gPlot, sx(top[0]) + 10, sy(top[1]) - 8, tr("CO₂ max ", "CO₂ máx. ") + top[1].toFixed(1) + " %", halo({ fill: C.heading }));
      label(gPlot, sx(lim[0]) - 8, sy(0) - 8 - 6 * FS, tr("all C → CO, O₂ ", "todo el C → CO, O₂ ") + lim[0].toFixed(1) + " %", halo({ fill: C.heading, "text-anchor": "end" }));

      fillTable(top, lim);
      if (!probe) probe = [4, top[1] * (1 - 4 / 21) * 0.97];
      show();
    }

    function fillTable(top, lim) {
      if (!table) return;
      clear(table);
      [
        [tr("CO₂ max (perfect combustion)", "CO₂ máx. (combustión perfecta)"), top[1].toFixed(2) + " %"],
        [tr("O₂ with all carbon as CO", "O₂ con todo el carbono como CO"), lim[0].toFixed(2) + " %"],
        [tr("CO with all carbon as CO", "CO con todo el carbono como CO"), lim[2].toFixed(2) + " %"],
        ["B = 4m + 4r + p − 2q", F.B.toFixed(3) + " mol / 100 g"],
        ["A = 2t + 2q − p", F.A.toFixed(3) + " mol / 100 g"],
        [tr("stoichiometric air", "aire estequiométrico"), (F.V / 4 * 22.414 / 100).toFixed(2) + " m³N / kg"]
      ].forEach(function (row) {
        var tr = document.createElement("tr");
        row.forEach(function (cell) {
          var td = document.createElement("td");
          td.textContent = cell;
          tr.appendChild(td);
        });
        table.appendChild(tr);
      });
    }

    function describe(x, y) {
      var s = invert(F, x, y);
      if (!s) return { head: "—", rows: [] };
      if (s.b < -1e-9) return { head: tr("impossible", "imposible"), rows: [tr("more CO₂ than complete combustion gives", "más CO₂ del que da la combustión completa"), tr("check the analyser or the fuel", "revisar el analizador o el combustible")] };
      if (s.b > F.m + 1e-9) return { head: tr("outside", "fuera"), rows: [tr("beyond the all-CO limit", "más allá del límite de todo CO")] };
      if (s.n < 1) return { head: "λ " + s.n.toFixed(2), rows: [tr("air deficit, model unreliable", "falta de aire, el modelo no es confiable"), "CO " + s.z.toFixed(2) + " %"] };
      return { head: "λ " + s.n.toFixed(2), rows: [tr("excess air ", "exceso de aire ") + ((s.n - 1) * 100).toFixed(0) + " %", "CO " + s.z.toFixed(2) + " %"] };
    }

    function show() {
      clear(gProbe);
      var x = probe[0], y = probe[1];
      var guide = { stroke: C.muted, "stroke-width": 1, "stroke-opacity": 0.8, "stroke-linecap": "butt" };
      line(gProbe, [x, 0], [x, y], guide);
      line(gProbe, [0, y], [x, y], guide);
      el("circle", { cx: sx(x), cy: sy(y), r: 5, fill: C.accent, stroke: C.bg, "stroke-width": 2 }, gProbe);

      var d = describe(x, y);
      var coords = "O₂ " + x.toFixed(1) + " %  ·  CO₂ " + y.toFixed(1) + " %";
      if (!tip) return;
      clear(tip);
      var strong = document.createElement("strong");
      strong.textContent = d.head;
      tip.appendChild(strong);
      d.rows.concat([coords]).forEach(function (r, i, all) {
        var span = document.createElement("span");
        span.textContent = r;
        if (i === all.length - 1) span.className = "ostwald-tip-coords";
        tip.appendChild(span);
      });
      live.textContent = coords + ": " + d.head + ", " + d.rows.join(", ");

      // Place the tooltip beside the point, flipping to stay inside the figure.
      var box = svg.getBoundingClientRect(), host = svg.parentNode.getBoundingClientRect();
      var k = box.width / W;
      var px = box.left - host.left + sx(x) * k, py = box.top - host.top + sy(y) * k;
      var right = sx(x) < W * 0.62;
      tip.style.left = (right ? px + 14 : px - 14) + "px";
      tip.style.top = Math.max(py - tip.offsetHeight / 2, 0) + "px";
      tip.style.transform = right ? "none" : "translateX(-100%)";
    }

    function toData(ev) {
      var pt = svg.createSVGPoint();
      pt.x = ev.clientX; pt.y = ev.clientY;
      var p = pt.matrixTransform(svg.getScreenCTM().inverse());
      return [(p.x - L) / PW * MAX, (T + PH - p.y) / PH * MAX];
    }

    function onPointer(ev) {
      var d = toData(ev);
      if (d[0] < 0 || d[1] < 0 || d[0] > MAX || d[1] > MAX) return;
      ev.preventDefault();
      probe = d;
      show();
    }

    function onKey(ev) {
      var step = ev.shiftKey ? 1 : 0.1;
      var dx = { ArrowLeft: -step, ArrowRight: step }[ev.key] || 0;
      var dy = { ArrowDown: -step, ArrowUp: step }[ev.key] || 0;
      if (!dx && !dy) return;
      ev.preventDefault();
      probe = [Math.min(MAX, Math.max(0, probe[0] + dx)), Math.min(MAX, Math.max(0, probe[1] + dy))];
      show();
    }

    function setFuel(f, name) {
      Object.keys(inputs).forEach(function (k) { inputs[k].value = f[k]; });
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.preset === name ? "true" : "false"); });
      probe = null;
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

    svg.addEventListener("pointermove", onPointer);
    svg.addEventListener("pointerdown", onPointer);
    svg.addEventListener("keydown", onKey);
    window.addEventListener("resize", function () { if (F) draw(); });
    buttons.forEach(function (b) {
      b.addEventListener("click", function () { setFuel(PRESETS[b.dataset.preset], b.dataset.preset); });
    });
    Object.keys(inputs).forEach(function (k) {
      inputs[k].addEventListener("input", function () {
        buttons.forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
        read();
      });
    });

    var start = root.dataset.fuel || "coal";
    setFuel(PRESETS[start], start);
  }

  document.querySelectorAll(".ostwald").forEach(build);
})();
