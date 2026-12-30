// Uncertainty quantification on a 1-DOF oscillator.
// .uq-mc: Monte Carlo propagation of an uncertain damping ratio into the FRF.
// .uq-id: identification of the damping ratio from noisy FRF measurements
//         with Levenberg-Marquardt, repeated to show the spread of the estimate.
(function () {
  "use strict";

  // The page language picks the strings; English is the default.
  var ES = /^es/i.test(document.documentElement.lang);
  function tr(en, es) { return ES ? es : en; }

  var NS = "http://www.w3.org/2000/svg";
  var M = 1, WN = 8, K = WN * WN * M; // mass, natural frequency, stiffness
  var WMAX = 15;

  // |H(w)| for damping ratio z.
  function frf(z, w) {
    var a = K - M * w * w, b = 2 * z * WN * M * w;
    return 1 / Math.sqrt(a * a + b * b);
  }

  // Seeded uniform and normal generators (mulberry32 + Box-Muller).
  function rng(seed) {
    var s = seed >>> 0;
    function u() {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function n() {
      var a = u() || 1e-12, b = u();
      return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b);
    }
    return { u: u, n: n };
  }

  function el(name, attrs, parent) {
    var node = document.createElementNS(NS, name);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function text(g, x, y, str, cls, anchor) {
    var t = el("text", { x: x, y: y, "class": cls, "text-anchor": anchor || "start" }, g);
    t.textContent = str;
    return t;
  }

  function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }

  // A plot frame: maps data to viewBox units and draws grid, ticks and labels.
  function frame(svg, box, xr, yr, opts) {
    var g = el("g", {}, svg);
    var f = {
      x: function (v) { return box.l + (v - xr[0]) / (xr[1] - xr[0]) * box.w; },
      y: function (v) { return box.t + box.h - (v - yr[0]) / (yr[1] - yr[0]) * box.h; },
      g: g, box: box, xr: xr, yr: yr
    };
    opts.xt.forEach(function (v) {
      el("line", { x1: f.x(v), y1: box.t, x2: f.x(v), y2: box.t + box.h, "class": "u-grid" }, g);
      text(g, f.x(v), box.t + box.h + 16, opts.xf ? opts.xf(v) : String(v), "u-tick", "middle");
    });
    (opts.yt || []).forEach(function (v) {
      el("line", { x1: box.l, y1: f.y(v), x2: box.l + box.w, y2: f.y(v), "class": "u-grid" }, g);
      text(g, box.l - 8, f.y(v) + 4, opts.yf ? opts.yf(v) : String(v), "u-tick", "end");
    });
    if (opts.xl) text(g, box.l + box.w / 2, box.t + box.h + 36, opts.xl, "u-axis", "middle");
    if (opts.yl) {
      var t = text(g, 0, 0, opts.yl, "u-axis", "middle");
      t.setAttribute("transform", "translate(14," + (box.t + box.h / 2) + ") rotate(-90)");
    }
    return f;
  }

  function path(f, xs, ys) {
    var d = "";
    for (var i = 0; i < xs.length; i++) d += (i ? "L" : "M") + f.x(xs[i]).toFixed(1) + "," + f.y(Math.min(ys[i], f.yr[1] * 1.05)).toFixed(1);
    return d;
  }

  function linspace(a, b, n) {
    var out = [];
    for (var i = 0; i < n; i++) out.push(a + (b - a) * i / (n - 1));
    return out;
  }

  function pointerX(svg, ev) {
    var pt = svg.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse()).x;
  }

  // ---------------------------------------------------------------- fig 01
  function buildMC(root) {
    var svg = root.querySelector("svg");
    var readout = root.querySelector(".uq-readout");
    var inMin = root.querySelector("input[data-k=zmin]"), inMax = root.querySelector("input[data-k=zmax]");
    var outMin = root.querySelector("output[data-k=zmin]"), outMax = root.querySelector("output[data-k=zmax]");
    var nButtons = root.querySelectorAll("button[data-n]");
    var again = root.querySelector("button[data-act=resample]");

    var YMAX = 0.17, NW = 301, DRAWN = 150;
    var ws = linspace(0, WMAX, NW);
    el("rect", { x: 0, y: 0, width: 600, height: 420, "class": "u-bg" }, svg);
    var f = frame(svg, { l: 62, t: 14, w: 522, h: 350 }, [0, WMAX], [0, YMAX], {
      xt: [0, 3, 6, 9, 12, 15], yt: [0, 0.04, 0.08, 0.12, 0.16],
      yf: function (v) { return v.toFixed(2); },
      xl: "ω, rad/s", yl: "|H(ω)|, m/N"
    });
    var gPlot = el("g", {}, svg), gProbe = el("g", {}, svg);
    var state = { n: 40, seed: 7, probe: 8 }, res = null;

    function run() {
      var zmin = parseFloat(inMin.value), zmax = parseFloat(inMax.value);
      if (zmax < zmin) { var t = zmin; zmin = zmax; zmax = t; }
      outMin.textContent = zmin.toFixed(2);
      outMax.textContent = zmax.toFixed(2);
      var r = rng(state.seed), zs = [];
      for (var s = 0; s < state.n; s++) zs.push(zmin + (zmax - zmin) * r.u());
      // At any frequency |H| only falls as the damping grows, so sorting the
      // damping ratios once sorts the responses at every frequency.
      var damped = zs.slice().sort(function (a, b) { return b - a; });
      var lo = [], hi = [], mean = [], atMean = [];
      var zbar = zs.reduce(function (a, b) { return a + b; }, 0) / state.n;
      for (var j = 0; j < NW; j++) {
        var sum = 0;
        for (var q = 0; q < state.n; q++) sum += frf(zs[q], ws[j]);
        lo.push(pct(damped, ws[j], 0.01)); hi.push(pct(damped, ws[j], 0.99));
        mean.push(sum / state.n); atMean.push(frf(zbar, ws[j]));
      }
      res = { zs: zs, lo: lo, hi: hi, mean: mean, atMean: atMean, zmin: zmin, zmax: zmax, zbar: zbar };
      draw();
    }

    // Percentile p of |H(w)|, from the damping ratios in descending order.
    function pct(damped, w, p) {
      var x = p * (damped.length - 1), i = Math.floor(x), k = x - i, a = frf(damped[i], w);
      return i + 1 < damped.length ? a * (1 - k) + frf(damped[i + 1], w) * k : a;
    }

    function draw() {
      clear(gPlot);
      var band = path(f, ws, res.hi) + "L" + path(f, ws.slice().reverse(), res.lo.slice().reverse()).slice(1) + "Z";
      el("path", { d: band, "class": "u-band" }, gPlot);
      var step = Math.max(1, Math.floor(res.zs.length / DRAWN));
      for (var s = 0; s < res.zs.length; s += step) {
        var z = res.zs[s], curve = ws.map(function (w) { return frf(z, w); });
        el("path", { d: path(f, ws, curve), "class": "u-sample" }, gPlot);
      }
      el("path", { d: path(f, ws, res.hi), "class": "u-env" }, gPlot);
      el("path", { d: path(f, ws, res.lo), "class": "u-env" }, gPlot);
      el("path", { d: path(f, ws, res.mean), "class": "u-mean" }, gPlot);
      el("path", { d: path(f, ws, res.atMean), "class": "u-atmean" }, gPlot);
      show();
    }

    function show() {
      clear(gProbe);
      var j = Math.round(state.probe / WMAX * (NW - 1)), w = ws[j];
      el("line", { x1: f.x(w), y1: f.y(0), x2: f.x(w), y2: f.y(YMAX), "class": "u-guide" }, gProbe);
      el("circle", { cx: f.x(w), cy: f.y(res.mean[j]), r: 4, "class": "u-dot" }, gProbe);
      var m = res.mean[j], spread = (res.hi[j] - res.lo[j]) / m * 100;
      readout.textContent = "ω " + w.toFixed(2) + tr("   mean |H| ", "   |H| media ") + m.toFixed(4)
        + tr("   98 % band ", "   banda 98 % ") + res.lo[j].toFixed(4) + " – " + res.hi[j].toFixed(4)
        + tr("   width ", "   ancho ") + spread.toFixed(0) + tr(" % of the mean", " % de la media")
        + tr("   |H| at mean ζ (", "   |H| con ζ medio (") + res.zbar.toFixed(3) + ") " + res.atMean[j].toFixed(4);
    }

    function onPointer(ev) {
      var w = (pointerX(svg, ev) - f.box.l) / f.box.w * WMAX;
      if (w < 0 || w > WMAX) return;
      state.probe = w;
      show();
    }

    svg.addEventListener("pointermove", onPointer);
    svg.addEventListener("pointerdown", onPointer);
    inMin.addEventListener("input", run);
    inMax.addEventListener("input", run);
    nButtons.forEach(function (b) {
      b.addEventListener("click", function () {
        state.n = parseInt(b.dataset.n, 10);
        nButtons.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        run();
      });
    });
    again.addEventListener("click", function () { state.seed += 1; run(); });
    run();
  }

  // ---------------------------------------------------------------- fig 02
  // Levenberg-Marquardt for one parameter. Returns the estimate and iterations.
  function identify(ws, data, z0) {
    function cost(z) {
      var s = 0;
      for (var i = 0; i < ws.length; i++) { var r = frf(z, ws[i]) - data[i]; s += r * r; }
      return s;
    }
    var z = z0, lambda = 1e-3, S = cost(z), it = 0;
    for (; it < 200; it++) {
      var g = 0, h = 0;
      for (var i = 0; i < ws.length; i++) {
        var w = ws[i], a = K - M * w * w, b = 2 * WN * M * w, q = a * a + b * b * z * z;
        var r = 1 / Math.sqrt(q) - data[i];
        var J = -b * b * z / (q * Math.sqrt(q)); // d|H|/dz
        g += J * r; h += J * J;
      }
      if (h === 0) break;
      var dz = -g / (h * (1 + lambda)), Sn = cost(z + dz);
      if (Sn < S) {
        z += dz; S = Sn; lambda /= 10;
        if (Math.abs(dz) < 1e-10 * Math.max(1, Math.abs(z))) break;
      } else {
        lambda *= 10;
        if (lambda > 1e12) break;
      }
    }
    return { z: Math.abs(z), it: it + 1 };
  }

  function buildID(root) {
    var svg = root.querySelector("svg");
    var readout = root.querySelector(".uq-readout");
    var stats = root.querySelector(".uq-stats");
    var inNoise = root.querySelector("input[data-k=noise]"), outNoise = root.querySelector("output[data-k=noise]");
    var pButtons = root.querySelectorAll("button[data-pts]");
    var once = root.querySelector("button[data-act=once]"), many = root.querySelector("button[data-act=many]");

    var ZT = 0.125, Z0 = 0.05, YMAX = 0.08, NW = 301, HZ = [0.05, 0.2], BINS = 60;
    var wsLine = linspace(0, WMAX, NW), trueLine = wsLine.map(function (w) { return frf(ZT, w); });
    el("rect", { x: 0, y: 0, width: 600, height: 560, "class": "u-bg" }, svg);
    var f = frame(svg, { l: 62, t: 14, w: 522, h: 300 }, [0, WMAX], [0, YMAX], {
      xt: [0, 3, 6, 9, 12, 15], yt: [0, 0.02, 0.04, 0.06, 0.08],
      yf: function (v) { return v.toFixed(2); },
      xl: "ω, rad/s", yl: "|H(ω)|, m/N"
    });
    var gData = el("g", {}, svg);
    var hf = frame(svg, { l: 62, t: 400, w: 522, h: 110 }, HZ, [0, 1], {
      xt: [0.05, 0.075, 0.1, 0.125, 0.15, 0.175, 0.2],
      xf: function (v) { return v.toFixed(3).replace(/0+$/, ""); },
      xl: tr("identified ζ̂, one bar per experiment", "ζ̂ identificado, una barra por ensayo")
    });
    var gHist = el("g", {}, svg);
    var r = rng(11), pts = 101, est = [], last = null;

    function experiment() {
      var noise = parseFloat(inNoise.value) / 100;
      var ws = linspace(0, WMAX, pts), data = ws.map(function (w) { return frf(ZT, w) * (1 + noise * r.n()); });
      var fit = identify(ws, data, Z0);
      est.push(fit.z);
      return { ws: ws, data: data, fit: fit };
    }

    function drawData() {
      clear(gData);
      el("path", { d: path(f, wsLine, trueLine), "class": "u-true" }, gData);
      last.ws.forEach(function (w, i) {
        var y = last.data[i];
        if (y > YMAX * 1.04 || y < 0) return;
        el("circle", { cx: f.x(w), cy: f.y(y), r: pts > 200 ? 1.6 : 2.6, "class": "u-meas" }, gData);
      });
      var fitLine = wsLine.map(function (w) { return frf(last.fit.z, w); });
      el("path", { d: path(f, wsLine, fitLine), "class": "u-fit" }, gData);
      text(gData, f.x(15) - 4, f.y(YMAX) + 14, tr("dashed: true ζ = ", "trazos: ζ real = ") + ZT, "u-key", "end");
      text(gData, f.x(15) - 4, f.y(YMAX) + 30, tr("amber: identified ζ̂ = ", "ámbar: ζ̂ identificado = ") + last.fit.z.toFixed(4), "u-keyacc", "end");
      readout.textContent = tr("experiment ", "ensayo ") + est.length + ": ζ̂ = " + last.fit.z.toFixed(4)
        + "  (" + last.fit.it + tr(" LM iterations from ζ₀ = ", " iteraciones de LM desde ζ₀ = ") + Z0 + ")";
    }

    function drawHist() {
      clear(gHist);
      var counts = new Array(BINS).fill(0), bw = (HZ[1] - HZ[0]) / BINS, out = 0;
      est.forEach(function (z) {
        var i = Math.floor((z - HZ[0]) / bw);
        if (i < 0 || i >= BINS) { out++; return; }
        counts[i]++;
      });
      var top = Math.max.apply(null, counts) || 1;
      counts.forEach(function (c, i) {
        if (!c) return;
        var x0 = hf.x(HZ[0] + i * bw), x1 = hf.x(HZ[0] + (i + 1) * bw), h = c / top * hf.box.h;
        el("rect", { x: x0 + 0.5, y: hf.box.t + hf.box.h - h, width: Math.max(0.5, x1 - x0 - 1), height: h, "class": "u-bar" }, gHist);
      });
      el("line", { x1: hf.x(ZT), y1: hf.box.t - 6, x2: hf.x(ZT), y2: hf.box.t + hf.box.h, "class": "u-truev" }, gHist);
      var n = est.length, mean = est.reduce(function (a, b) { return a + b; }, 0) / n;
      var sd = n > 1 ? Math.sqrt(est.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / (n - 1)) : 0;
      stats.textContent = n + (n === 1 ? tr(" experiment", " ensayo") : tr(" experiments", " ensayos")) + tr("   mean ζ̂ ", "   ζ̂ medio ") + mean.toFixed(4)
        + (n > 1 ? tr("   std ", "   desvío ") + sd.toFixed(4) + "   (" + (sd / mean * 100).toFixed(1) + " %)" : "")
        + (out ? "   " + out + tr(" outside the axis", " fuera del eje") : "");
    }

    function reset() { est = []; last = experiment(); drawData(); drawHist(); }

    once.addEventListener("click", function () { last = experiment(); drawData(); drawHist(); });
    many.addEventListener("click", function () {
      for (var i = 0; i < 100; i++) last = experiment();
      drawData(); drawHist();
    });
    inNoise.addEventListener("input", function () { outNoise.textContent = inNoise.value + " %"; reset(); });
    pButtons.forEach(function (b) {
      b.addEventListener("click", function () {
        pts = parseInt(b.dataset.pts, 10);
        pButtons.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        reset();
      });
    });
    outNoise.textContent = inNoise.value + " %";
    reset();
  }

  document.querySelectorAll(".uq-mc").forEach(buildMC);
  document.querySelectorAll(".uq-id").forEach(buildID);
})();
