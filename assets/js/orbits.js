// Footer sky: real satellites around the Earth, propagated in the browser
// with SGP4 (satellite.js) from TLEs fetched at build time from CelesTrak.
// Each page highlights one satellite, chosen from its URL, and shows where
// that satellite is right now.
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var RE = 6371; // Earth radius, km
  var AZIMUTH = -0.6; // camera rotation around the Earth's axis, rad
  var ELEVATION = 0.32; // camera height above the equatorial plane, rad

  function hash(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  function el(name, attrs) {
    var node = document.createElementNS(NS, name);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    return node;
  }

  function draw(svg, sats) {
    var box = svg.getBoundingClientRect();
    var W = box.width;
    var H = box.height;
    if (!W || !H) return;

    var css = getComputedStyle(document.documentElement);
    var text = css.getPropertyValue("--text").trim() || "#d9d5cc";
    var accent = css.getPropertyValue("--accent").trim() || "#f0a63a";
    var bg = css.getPropertyValue("--bg").trim() || "#0e0e0c";

    var cx = W * (W < 520 ? 0.62 : 0.7);
    var cy = H * 0.42;
    var k = H * 0.115; // Earth radius on screen, px

    // Camera, kept on the element so a resize redraw keeps the user's view.
    var view = svg._view || (svg._view = { az: AZIMUTH, el: ELEVATION });

    // Altitude is drawn on a square-root scale so low orbits (400 km) and
    // geostationary ones (36 000 km) fit in the same strip; then the point
    // is rotated into the camera frame (screen right, screen up, towards the
    // viewer form a right-handed set, so nothing is mirrored). D > 0 is the
    // near side of the Earth.
    function project(v) {
      var r = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
      var f = (k * (1 + Math.sqrt(Math.max(r - RE, 0) / RE))) / r;
      var x = v.x * f;
      var y = v.y * f;
      var z = v.z * f;
      var x1 = x * Math.cos(view.az) - y * Math.sin(view.az);
      var y1 = x * Math.sin(view.az) + y * Math.cos(view.az);
      return {
        X: cx + x1,
        Y: cy - (z * Math.cos(view.el) + y1 * Math.sin(view.el)),
        D: z * Math.sin(view.el) - y1 * Math.cos(view.el)
      };
    }

    function hidden(p) {
      return p.D < 0 && Math.hypot(p.X - cx, p.Y - cy) < k * 1.02;
    }

    function sphere(lon, lat) {
      return { x: RE * Math.cos(lat) * Math.cos(lon), y: RE * Math.cos(lat) * Math.sin(lon), z: RE * Math.sin(lat) };
    }

    var seed = svg.getAttribute("data-seed") || "/";
    var lit = seed === "/" ? 0 : hash(seed) % sats.length;

    // Inertial positions are computed once; dragging only re-projects them.
    // One full revolution of each orbit from now.
    var now = Date.now();
    var tracks = sats.map(function (sat) {
      var period = (2 * Math.PI) / sat.rec.no; // minutes
      var pts = [];
      for (var s = 0; s <= 200; s++) {
        var pv = satellite.propagate(sat.rec, new Date(now + (s / 200) * period * 60000));
        if (pv.position) pts.push(pv.position);
      }
      return pts;
    });
    var parallels = [];
    for (var lat = -60; lat <= 60; lat += 30) {
      var ring = [];
      for (var lon = 0; lon <= 360; lon += 6) ring.push(sphere((lon * Math.PI) / 180, (lat * Math.PI) / 180));
      parallels.push(ring);
    }
    // Coastlines, turned by sidereal time so they face the satellites as
    // they really are right now.
    var coasts = [];
    if (window.COASTLINES) {
      var gmst = satellite.gstime(new Date(now));
      coasts = window.COASTLINES.map(function (pts) {
        var out = [];
        for (var i = 0; i < pts.length; i += 2) out.push(sphere((pts[i] * Math.PI) / 180 + gmst, (pts[i + 1] * Math.PI) / 180));
        return out;
      });
    }

    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.textContent = "";
    var behind = el("g", {});
    var globe = el("g", {});
    var front = el("g", {});
    var body = el("circle", { r: 2.8, fill: accent });
    svg.appendChild(behind);
    svg.appendChild(el("circle", { cx: cx, cy: cy, r: k, fill: bg, stroke: text, "stroke-opacity": 0.35 }));
    svg.appendChild(globe);
    svg.appendChild(front);
    svg.appendChild(body);

    // Polyline on the visible face; the pen lifts wherever it goes behind.
    function surfacePath(pts) {
      var d = "";
      var pen = false;
      for (var i = 0; i < pts.length; i++) {
        var q = project(pts[i]);
        if (q.D < 0) { pen = false; continue; }
        d += (pen ? "L" : "M") + q.X.toFixed(1) + " " + q.Y.toFixed(1);
        pen = true;
      }
      return d;
    }

    var label = document.querySelector(".orbit-elements");
    var sat = sats[lit];

    function tick() {
      var date = new Date();
      var pv = satellite.propagate(sat.rec, date);
      if (!pv.position) return;
      var p = project(pv.position);
      body.setAttribute("cx", p.X.toFixed(2));
      body.setAttribute("cy", p.Y.toFixed(2));
      body.setAttribute("opacity", hidden(p) ? 0.25 : 1);
      if (!label) return;
      var geo = satellite.eciToGeodetic(pv.position, satellite.gstime(date));
      var v = pv.velocity;
      var la = satellite.degreesLat(geo.latitude);
      var lo = satellite.degreesLong(geo.longitude);
      label.textContent =
        sat.name.toLowerCase() +
        " · " + Math.round(geo.height).toLocaleString("en") + " km" +
        " · " + Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z).toFixed(2) + " km/s" +
        " · " + Math.abs(la).toFixed(1) + "°" + (la < 0 ? "S" : "N") +
        " " + Math.abs(lo).toFixed(1) + "°" + (lo < 0 ? "W" : "E");
    }

    function render() {
      behind.textContent = "";
      globe.textContent = "";
      front.textContent = "";

      // Orbits, split into the parts hidden behind the Earth and the parts in front.
      tracks.forEach(function (pts, n) {
        var back = "";
        var fore = "";
        var prev = null;
        pts.forEach(function (v) {
          var p = project(v);
          if (prev) {
            var seg = "M" + prev.X.toFixed(1) + " " + prev.Y.toFixed(1) + "L" + p.X.toFixed(1) + " " + p.Y.toFixed(1);
            if (hidden(p)) back += seg;
            else fore += seg;
          }
          prev = p;
        });
        var style = {
          fill: "none",
          stroke: n === lit ? accent : text,
          "stroke-opacity": n === lit ? 0.6 : 0.13,
          "stroke-width": 1
        };
        behind.appendChild(el("path", Object.assign({ d: back }, style)));
        front.appendChild(el("path", Object.assign({ d: fore }, style)));
      });

      var grid = parallels.map(surfacePath).join("");
      if (grid) globe.appendChild(el("path", { d: grid, fill: "none", stroke: text, "stroke-opacity": 0.08 }));
      var coast = coasts.map(surfacePath).join("");
      if (coast) globe.appendChild(el("path", { d: coast, fill: "none", stroke: text, "stroke-opacity": 0.5, "stroke-width": 0.9, "stroke-linejoin": "round" }));
      tick();
    }

    render();
    svg._render = render;

    // Drag to turn the Earth: sideways spins it about its axis, up and down
    // tilts the camera. Double-click goes back to the default view.
    if (!svg._dragBound) {
      svg._dragBound = true;
      var drag = null;
      var frame = 0;
      svg.addEventListener("pointerdown", function (ev) {
        drag = { x: ev.clientX, y: ev.clientY, az: svg._view.az, el: svg._view.el };
        svg.setPointerCapture(ev.pointerId);
        svg.classList.add("dragging");
      });
      svg.addEventListener("pointermove", function (ev) {
        if (!drag) return;
        svg._view.az = drag.az + (ev.clientX - drag.x) * 0.008;
        svg._view.el = Math.max(-1.3, Math.min(1.3, drag.el + (ev.clientY - drag.y) * 0.008));
        if (!frame) frame = requestAnimationFrame(function () { frame = 0; svg._render(); });
      });
      var end = function () {
        drag = null;
        svg.classList.remove("dragging");
      };
      svg.addEventListener("pointerup", end);
      svg.addEventListener("pointercancel", end);
      svg.addEventListener("dblclick", function () {
        svg._view.az = AZIMUTH;
        svg._view.el = ELEVATION;
        svg._render();
      });
    }

    // Update once per second, only while the footer is on screen.
    if (svg._observer) svg._observer.disconnect();
    clearInterval(svg._timer);
    svg._observer = new IntersectionObserver(function (entries) {
      clearInterval(svg._timer);
      if (entries[0].isIntersecting) svg._timer = setInterval(tick, 1000);
    });
    svg._observer.observe(svg);
  }

  function init() {
    var data = document.getElementById("tle-data");
    if (!data || !window.satellite) return;
    var sats = JSON.parse(data.textContent || "[]").map(function (s) {
      return { name: s.name, rec: satellite.twoline2satrec(s.line1, s.line2) };
    });
    if (!sats.length) return;
    var svgs = document.querySelectorAll("svg.orbits");
    for (var i = 0; i < svgs.length; i++) draw(svgs[i], sats);
  }

  document.addEventListener("DOMContentLoaded", init);

  // Redraw only when the width changes; mobile toolbars change the height.
  var resizeTimer;
  var lastWidth = window.innerWidth;
  window.addEventListener("resize", function () {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(init, 200);
  });
})();
