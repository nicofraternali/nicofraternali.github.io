// Coalescence gallery: a piece turns from its flat image into an isometric solid when hovered or,
// on a touch screen, while its row crosses the middle of the screen (a tap still opens the piece).
// The solid's top carries the artwork itself, so seen from straight above it IS the image: the
// motion starts and ends on the exact 2D piece. One hidden WebGL2 canvas draws every card.
// On a piece's own page the same solid can be turned, moved and zoomed by hand.
// Pieces opt in with an `iso` entry in their front matter (see scripts/build_gallery.py in the
// coalescence repo). Without WebGL2 the gallery just stays flat.
(function () {
  "use strict";

  // Plate coordinates: the image spans [-1, 1] in x and y (y up); z is the third dimension.
  const VERT = `#version 300 es
precision highp float;
in vec3 aP, aN; in vec4 aC; in vec2 aQ;
uniform vec3 uR, uU, uD; uniform vec2 uPan; uniform float uG, uK, uMid, uSpread, uSide; uniform mat4 uSun;
out vec3 vN; out vec4 vC, vS; out vec2 vUv;
void main(){
  vec2 xy = aP.xy + aQ * uSpread;
  vec3 p = vec3(xy, (aP.z - uMid) * uG);
  gl_Position = vec4(dot(p, uR) * uK + uPan.x, dot(p, uU) * uK + uPan.y, dot(p, uD) * .25, 1);
  vN = aN; vC = aC; vUv = vec2(aP.x + 1., 1. - aP.y) * .5;
  vS = uSun * vec4(vec3(xy, aP.z * uG) + aN * .006 * uSide, 1);
}`;
  // Color, light and shadow all fade in with uT. Alpha 1 in aC means "take the artwork's pixel".
  const FRAG = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN; in vec4 vC, vS; in vec2 vUv;
uniform sampler2D uImg; uniform sampler2DShadow uShadow; uniform float uT, uSheet, uFold, uSoft; uniform vec3 uSunDir, uBg;
out vec4 o;
void main(){
  vec3 art = texture(uImg, vUv, -.5).rgb, n = normalize(vN), c = mix(art, vC.rgb, (1. - vC.a) * smoothstep(0., .3, uT));
  if (uFold > .5 && vC.a > .5) c = mix(art, vC.rgb, uT * (1. - smoothstep(.06, .22, distance(art, uBg))));   // tint the background, keep the drawing
  float s = 0.; for (int i = 0; i < 9; i++) s += texture(uShadow, vS.xyz + vec3(float(i % 3) - 1., float(i / 3) - 1., 0) * vec3(uSoft, uSoft, 0)) / 9.;
  if (uSheet > .5 && !gl_FrontFacing) n = -n;
  float side = 1. - smoothstep(.5, .9, n.z);
  float l = mix(1., .64 + .36 * clamp(dot(n, uSunDir) * 1.35 + .1, 0., 1.), side) * mix(.80, 1., s);
  if (uFold > .5) l = clamp(.97 + 1.15 * (dot(n, uSunDir) - .8), .66, 1.06) * mix(.86, 1., s);
  o = vec4(c * mix(1., l, uT), 1);
}`;

  const PLATE = .05;      // plate thickness
  const A = .84;          // half-side of the tilings' active grid (margin_ratio 0.08)
  const VIEW = 1.3;       // canvas side relative to the card; .gallery canvas in the CSS must match
  const SHADOW = 1536;    // shadow map side
  const HOME = { az: Math.PI / 4, el: Math.atan(Math.SQRT1_2), zoom: 1, x: 0, y: 0 };   // true isometry
  const unit = v => v.map(x => x / Math.hypot(...v));
  const SUN = unit([-.34, -.72, 1.05]), LAMP = unit([-.3, .75, .9]);   // lying pieces; upright ones, lit from above

  // ---- color ----------------------------------------------------------------------------------
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const solid = h => [...hex(h), 0], ART = [255, 255, 255, 255];
  // Palette steps are mixed in OKLab so the ones in between stay clean.
  const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  const gam = v => 255 * Math.min(1, Math.max(0, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));
  function lab(h) {
    const [r, g, b] = hex(h).map(lin);
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
  }
  function unlab([L, a, b]) {
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(gam);
  }
  function walk(stops, t) {
    t *= stops.length - 1;
    const i = Math.min(stops.length - 2, t | 0), a = lab(stops[i]), b = lab(stops[i + 1]);
    return unlab(a.map((v, j) => v + (b[j] - v) * (t - i)));
  }

  // ---- geometry -------------------------------------------------------------------------------
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const minus = (a, b) => a.map((x, i) => x - b[i]);

  function mesh() {
    const P = [], N = [], C = [], I = [];
    const quad = (a, b, c, d, n, col) => {
      const o = P.length / 3; P.push(...a, ...b, ...c, ...d);
      for (let i = 0; i < 4; i++) { N.push(...n); C.push(...col); }
      I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    };
    // Convex quadrilateral [[x, y] x 4], counterclockwise, raised from z0 to z1.
    const prism = (q, z0, z1, top, side) => {
      quad(...q.map(p => [...p, z1]), [0, 0, 1], top);
      q.forEach(([x, y], i) => {
        const [X, Y] = q[(i + 1) % 4], l = Math.hypot(X - x, Y - y);
        quad([x, y, z0], [X, Y, z0], [X, Y, z1], [x, y, z1], [(Y - y) / l, (x - X) / l, 0], side);
      });
    };
    const plate = (z, top, side) => { under(z - PLATE, side); prism([[-1, -1], [1, -1], [1, 1], [-1, 1]], z - PLATE, z, top, side); };
    const under = (z, col) => quad([-1, 1, z], [1, 1, z], [1, -1, z], [-1, -1, z], [0, 0, -1], col);
    return { P, N, C, I, quad, prism, plate, under };
  }

  // The tiling's 0/1 grid and its closed diamonds ("rooms", the 1001 pattern), as lattice corners.
  function maze(p) {
    const n = Math.sqrt(p.grid.length), s = 2 * A / n, bit = (r, c) => +p.grid[r * n + c], rooms = [];
    for (let r = 1; r < n; r++) for (let c = 1; c < n; c++) if (bit(r - 1, c - 1) && !bit(r - 1, c) && !bit(r, c - 1) && bit(r, c)) rooms.push([r, c]);
    return { n, s, bit, rooms, xy: (r, c) => [-A + c * s, A - r * s] };
  }

  // Extruded: every line runs straight down to a base in the background's color; so do the holes.
  // Neighboring holes share one trench: like the artwork, there is no wall between them.
  function extruded(p) {
    const g = mesh(), { n, s, bit, rooms, xy } = maze(p), D = p.depth, line = solid(p.line), bg = solid(p.bg), w = p.width * s / 2, q = w * Math.SQRT1_2;
    const taken = new Set(rooms.map(String)), room = (r, c) => taken.has(r + "," + c);
    g.plate(-D, bg, bg);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const [x, y] = xy(r, c), up = bit(r, c), d = up ? 1 : -1;
      if (up ? room(r, c) && room(r + 1, c + 1) : room(r, c + 1) && room(r + 1, c)) continue;
      const [ax, ay, bx, by] = up ? [x, y - s, x + s, y] : [x, y, x + s, y - s];
      g.prism([[ax - q + d * q, ay - d * q - q], [bx + q + d * q, by + d * q - q], [bx + q - d * q, by + d * q + q], [ax - q - d * q, ay - d * q + q]], -D, 0, ART, line);
    }
    const [mouth, deep] = p.bore.map(solid), k = s - w * Math.SQRT2 - .002;       // just inside the walls
    for (const [r, c] of rooms) {
      const [x, y] = xy(r, c), t = [[x, y - k], [x + k, y], [x, y + k], [x - k, y]], next = [room(r + 1, c + 1), room(r - 1, c + 1), room(r - 1, c - 1), room(r + 1, c - 1)];
      t.forEach((u, i) => {
        if (next[i]) return;
        let v = t[(i + 1) % 4]; const e = (v[0] - u[0]) * w / k, f = (v[1] - u[1]) * w / k;   // reach the middle of a shared side
        if (next[(i + 3) % 4]) u = [u[0] - e, u[1] - f];
        if (next[(i + 1) % 4]) v = [v[0] + e, v[1] + f];
        const N = [-f / w * Math.SQRT1_2, e / w * Math.SQRT1_2, 0];
        const o = g.C.length; g.quad([...u, 0], [...v, 0], [...v, -p.fade], [...u, -p.fade], N, mouth);
        for (let j = 8; j < 16; j++) g.C[o + j] = deep[j % 4];
        g.quad([...u, -p.fade], [...v, -p.fade], [...v, -D], [...u, -D], N, deep);
      });
    }
    g.mid = -D / 2; return g;
  }

  // Folded: an elevation map. The sheet is creased so that every closed room is a summit; valleys are
  // where two territories meet. Distance is |dr| + |dc| in tiles, so contours run along the maze's
  // own diagonals, and the slope stays gentle enough that no line of the drawing is ever hidden.
  function folded(p) {
    const g = mesh(), { n, s, rooms, xy } = maze(p), lo = n / 2 - 1 / s, hi = n / 2 + 1 / s, B = p.bands, D = p.depth;
    const dist = (r, c) => Math.min(...rooms.map(q => Math.abs(q[0] - r) + Math.abs(q[1] - c)));
    const at = (r, c) => [...xy(r, c), D * (1 - Math.max(0, Math.min(p.reach, dist(r, c)) - 1) / (p.reach - 1))];
    const cut = [lo]; for (let k = Math.ceil(lo * 2) / 2; k < hi; k += .5) if (k > lo + 1e-6) cut.push(k); cut.push(hi);
    const tri = (a, b, c) => {
      const N = cross(minus(b, a), minus(c, a)), l = Math.hypot(...N) * Math.sign(N[2]) || 1, e = (a[2] + b[2] + c[2]) / 3 / D, o = g.P.length / 3;
      const col = [...walk(p.tint, e < 1e-6 ? 0 : e > 1 - 1e-6 ? 1 : (Math.floor(e * B) + 1) / (B + 1)), 255];
      g.P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { g.N.push(...N.map(x => x / l)); g.C.push(...col); } g.I.push(o, o + 1, o + 2);
    };
    for (let i = 0; i + 1 < cut.length; i++) for (let j = 0; j + 1 < cut.length; j++) {
      const [r0, r1, c0, c1] = [cut[i], cut[i + 1], cut[j], cut[j + 1]], m = at((r0 + r1) / 2, (c0 + c1) / 2), q = [at(r0, c0), at(r0, c1), at(r1, c1), at(r1, c0)];
      for (let k = 0; k < 4; k++) tri(q[k], q[(k + 1) % 4], m);
    }
    const bg = solid(p.bg), skirt = (a, b, N) => { const u = at(...a), v = at(...b); g.quad([u[0], u[1], -PLATE], [v[0], v[1], -PLATE], v, u, N, bg); };
    for (let i = 0; i + 1 < cut.length; i++) {
      const a = cut[i], b = cut[i + 1];
      skirt([hi, a], [hi, b], [0, -1, 0]); skirt([lo, a], [lo, b], [0, 1, 0]); skirt([a, lo], [b, lo], [-1, 0, 0]); skirt([a, hi], [b, hi], [1, 0, 0]);
    }
    g.under(-PLATE, bg); g.mid = D / 2; g.fold = true; return g;
  }

  // Same Lagrangian and RK4 step as projects/pendulum/pendulum_physics.py. Next to the piece's own
  // trajectory it carries an infinitesimal nudge, renormalized at every step (Benettin's method):
  // D = where the nudge has pushed the bob, S = log of how much it has been amplified.
  function simulate(p) {
    const frames = "max_points" in p, eps = 1e-6;                  // pieces from before the SI rewrite: pixels, one step per frame
    const [m1, m2, l1, l2, n] = frames ? [p.m1, p.m2, p.r1 * p.res_scale, p.r2 * p.res_scale, p.max_points - 1] : [p.m1_kg, p.m2_kg, p.l1_m, p.l2_m, Math.round(p.duration_s / p.dt_s)];
    const { damping: c, dt_s: h, g: G } = p;
    const X = new Float64Array(2 * n + 2), D = new Float64Array(2 * n + 2), S = new Float64Array(n + 1);
    const der = ([a, b, u, v]) => {
      const C = Math.cos(a - b), s = Math.sin(a - b), M = (m1 + m2) * l1 * l1, B = m2 * l1 * l2 * C, E = m2 * l2 * l2, Q = M * E - B * B;
      const f1 = -m2 * l1 * l2 * v * v * s - (m1 + m2) * G * l1 * Math.sin(a) - c * u + c * (v - u), f2 = m2 * l1 * l2 * u * u * s - m2 * G * l2 * Math.sin(b) - c * (v - u);
      return [u, v, (f1 * E - B * f2) / Q, (M * f2 - B * f1) / Q];
    };
    const add = (s, k, h) => s.map((v, i) => v + h * k[i]);
    const euler = ([a, b, u, v]) => {
      const d = a - b, C = Math.cos(d), s = Math.sin(d), Q = 2 * m1 + m2 - m2 * Math.cos(2 * d);
      const du = (-G * (2 * m1 + m2) * Math.sin(a) - m2 * G * Math.sin(a - 2 * b) - 2 * s * m2 * (v * v * l2 + u * u * l1 * C)) / (l1 * Q);
      const dv = 2 * s * (u * u * l1 * (m1 + m2) + G * (m1 + m2) * Math.cos(a) + v * v * l2 * m2 * C) / (l2 * Q);
      return [a + u + du, b + v + dv, (u + du) * c, (v + dv) * c];
    };
    const step = frames ? euler : s => { const a = der(s), b = der(add(s, a, h / 2)), c = der(add(s, b, h / 2)), d = der(add(s, c, h)); return s.map((v, j) => v + h / 6 * (a[j] + 2 * b[j] + 2 * c[j] + d[j])); };
    let s = [p.a1_init, p.a2_init, 0, 0], u = [Math.SQRT1_2, Math.SQRT1_2, 0, 0], L = 0;
    for (let i = 0; i <= n; i++) {
      const [s1, c1, s2, c2] = [Math.sin(s[0]), Math.cos(s[0]), Math.sin(s[1]), Math.cos(s[1])], w = Math.hypot(u[0], u[1]) || 1;
      X[2 * i] = l1 * s1 + l2 * s2; X[2 * i + 1] = l1 * c1 + l2 * c2; S[i] = L;
      D[2 * i] = (l1 * c1 * u[0] + l2 * c2 * u[1]) / w; D[2 * i + 1] = -(l1 * s1 * u[0] + l2 * s2 * u[1]) / w;
      const t = step(add(s, u, eps)); s = step(s); u = t.map((v, j) => (v - s[j]) / eps);
      const k = Math.hypot(...u); L += Math.log(k); u = u.map(v => v / k);
    }
    return { X, D, S, k: (frames ? 1 : p.pixels_per_meter) / 900, every: frames ? 1 : 5 };
  }

  // Ribbon: the artwork is one trajectory and time lifts it off the page. The ribbon around it is its
  // sensitivity: it turns with the nudge and widens as chaos accumulates.
  function ribbon(p) {
    const g = mesh(), { X, D, S, k, every } = simulate(p.physics), M = Math.floor((S.length - 1) / every), top = Math.max(...S), B = p.bands.length;
    g.plate(0, ART, solid(p.bg)); g.Q = new Array(g.P.length / 3 * 2).fill(0);
    let run = 0; const wide = S.map(v => run = Math.max(run * .9995, v / top));   // growth so far, never negative
    const at = (e, i) => { const j = i * every, w = p.width * wide[j] * e; return [(X[2 * j] + w * D[2 * j]) * k, .15 - (X[2 * j + 1] + w * D[2 * j + 1]) * k, .01 + p.depth * i / M]; };
    for (let b = 0; b < B; b++) for (let i = 0; i <= M; i++) {
      const o = g.P.length / 3, c = at(0, i), across = minus(at(1, i), at(-1, i));
      for (const e of [2 * b / B - 1, 2 * (b + 1) / B - 1]) {
        const v = at(e, i), N = cross(across, minus(at(e, Math.min(M, i + 1)), at(e, Math.max(0, i - 1)))), l = Math.hypot(...N) || 1;
        g.P.push(c[0], c[1], v[2]); g.Q.push(v[0] - c[0], v[1] - c[1]); g.N.push(...N.map(x => x / l)); g.C.push(...solid(p.bands[b]));   // Q: opens with the motion
      }
      if (i < M) g.I.push(o, o + 1, o + 3, o, o + 3, o + 2);
    }
    g.mid = p.depth / 2; g.sheet = true; return g;
  }

  // Timeline: the artwork stands upright and the solve runs away from it, left to right. Every cell
  // floats at the step that solved it; a cause always comes before its effect, so all edges run forward.
  function timeline(p) {
    const g = mesh(), n = 9, s = 2 * A / n, cells = p.cells.split(" "), last = cells.length - 1, causes = p.causes.split(";").map(c => c ? c.split(",").map(Number) : []), starts = new Set(p.starts);
    const pos = i => [-A + (+cells[i][1] + .5) * s, A - (+cells[i][0] + .5) * s, .06 + (p.depth - .06) * i / last];
    const tone = i => { const t = i / last * (p.steps.length - 1), k = Math.min(p.steps.length - 2, t | 0), a = hex(p.steps[k]), b = hex(p.steps[k + 1]); return [...a.map((v, j) => v + (b[j] - v) * (t - k)), 0]; };
    // Same node size as the sketch: how many cells eventually depended on this one.
    const after = cells.map(() => new Set());
    for (let i = last; i >= 0; i--) for (const c of causes[i]) { after[c].add(i); after[i].forEach(j => after[c].add(j)); }
    const most = Math.max(...after.map(a => a.size)) || 1, radius = i => .16 * s * (1 + .5 * Math.sqrt(after[i].size / most));
    g.plate(0, [...hex(p.bg), p.print], solid(p.bg));             // the drawing stays behind as a faint print
    g.Q = []; const grow = (from, x, y) => { for (let i = from * 3; i < g.P.length; i += 3) g.Q.push((g.P[i] - x) * p.grow, (g.P[i + 1] - y) * p.grow); };   // nodes swell as they leave the page
    for (let i = 0; i < g.P.length / 3; i++) g.Q.push(0, 0);
    cells.forEach((_, i) => {
      const [x, y, z] = pos(i), r = radius(i), half = r * Math.sqrt(Math.PI) / 2, c = half * .75, col = tone(i), ring = [], T = .012;
      for (let k = 0; k < 28; k++) {                              // a circle, or a rounded square of the same area where the solve started
        const a = (k + .5) / 28 * 2 * Math.PI, C = Math.cos(a), S = Math.sin(a);
        ring.push(starts.has(i) ? [x + Math.sign(C) * c + C * half * .25, y + Math.sign(S) * c + S * half * .25] : [x + r * C, y + r * S]);
      }
      const o = g.P.length / 3; for (const q of ring) { g.P.push(...q, z + T); g.N.push(0, 0, 1); g.C.push(...ART); }
      for (let k = 2; k < ring.length; k++) g.I.push(o, o + k - 1, o + k);
      ring.forEach((a, k) => { const b = ring[(k + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; g.quad([...a, z - T], [...b, z - T], [...b, z + T], [...a, z + T], [(b[1] - a[1]) / l, (a[0] - b[0]) / l, 0], col); });
      grow(o, x, y);
      for (const j of causes[i]) {                                // edges take the color of the moment they leave from
        const o = pos(j), l = Math.hypot(x - o[0], y - o[1]), along = (t, z) => [o[0] + (x - o[0]) * t, o[1] + (y - o[1]) * t, z];
        const a = along(radius(j) * (1 + p.grow) * .86 / l, o[2]), b = along(1 - r / l, z), d = minus(b, a);   // from rim to rim, so no edge crosses its own digit
        const w = p.width / 2, u = [-(y - a[1]) / l * w, (x - a[0]) / l * w, 0], v = cross(d, u).map(q => q / Math.hypot(...d)), from = tone(j);
        const e = [[u, v], [v, u.map(q => -q)], [u.map(q => -q), v.map(q => -q)], [v.map(q => -q), u]], add = (q, t) => q.map((m, h) => m + t[h]);
        for (const [m, h] of e) g.quad(add(a, m), add(b, m), add(b, h), add(a, h), add(m, h).map(q => q / w * Math.SQRT1_2), from);
      }
      while (g.Q.length < g.P.length / 3 * 2) g.Q.push(0, 0);
    });
    g.mid = p.depth / 2; g.upright = true; return g;
  }

  const FORMS = { extruded, folded, ribbon, timeline };

  // ---- renderer -------------------------------------------------------------------------------
  function renderer() {
    const cv = document.createElement("canvas"), gl = cv.getContext("webgl2", { alpha: true, antialias: true, preserveDrawingBuffer: true });
    if (!gl) return null;
    const pr = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const h = gl.createShader(type); gl.shaderSource(h, src); gl.compileShader(h); gl.attachShader(pr, h); }
    ["aP", "aN", "aC", "aQ"].forEach((n, i) => gl.bindAttribLocation(pr, i, n)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return null; }
    gl.useProgram(pr);
    const loc = {}, U = n => loc[n] ??= gl.getUniformLocation(pr, n), f = (n, v) => gl.uniform1f(U(n), v);
    gl.uniform1i(U("uImg"), 0); gl.uniform1i(U("uShadow"), 1); gl.enable(gl.DEPTH_TEST);
    const camera = (r, u, d, k, g, mid, x = 0, y = 0) => { gl.uniform2f(U("uPan"), x, y); gl.uniform3fv(U("uR"), r); gl.uniform3fv(U("uU"), u); gl.uniform3fv(U("uD"), d); f("uK", k); f("uG", g); f("uMid", mid); };

    // A light's own camera (right, up, forward) and the matrix from plate to shadow-map coordinates.
    function light(dir, reach) {
      const D = dir.map(v => -v), rl = Math.hypot(D[0], D[1]), R = [D[1] / rl, -D[0] / rl, 0], Up = cross(R, D);
      const row = (v, k) => v.map(x => x * k * .5), a = row(R, reach), b = row(Up, reach), d = row(D, .25);
      return { dir, reach, R, Up, D, map: [a[0], b[0], d[0], 0, a[1], b[1], d[1], 0, a[2], b[2], d[2], 0, .5, .5, .5, 1] };
    }
    const sun = light(SUN, .55), lamp = light(LAMP, .38);
    const depthTexture = n => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); return t;
    };
    gl.activeTexture(gl.TEXTURE1);
    let fine;                                                      // a finer shadow map, for the piece that can be zoomed
    const none = depthTexture(1), shadow = depthTexture(SHADOW), shadowLow = depthTexture(SHADOW / 2), fb = gl.createFramebuffer();

    // The solid's outermost points, one per direction: enough to know its outline from any side.
    function rim(g) {
      const n = g.P.length / 3, out = new Set();
      for (let i = 0; i < 160; i++) {
        const z = 1 - (2 * i + 1) / 160, r = Math.sqrt(1 - z * z), a = i * 2.399963, x = r * Math.cos(a), y = r * Math.sin(a); let best = -1e9, at = 0;
        for (let j = 0; j < n; j++) { const d = x * (g.P[3 * j] + (g.Q ? g.Q[2 * j] : 0)) + y * (g.P[3 * j + 1] + (g.Q ? g.Q[2 * j + 1] : 0)) + z * g.P[3 * j + 2]; if (d > best) { best = d; at = j; } }
        out.add(at);
      }
      return Array.from(out, j => [g.P[3 * j] + (g.Q ? g.Q[2 * j] : 0), g.P[3 * j + 1] + (g.Q ? g.Q[2 * j + 1] : 0), g.P[3 * j + 2] - g.mid]);
    }
    const midway = (pts, v) => { let lo = 1e9, hi = -1e9; for (const p of pts) { const d = p[0] * v[0] + p[1] * v[1] + p[2] * v[2]; if (d < lo) lo = d; if (d > hi) hi = d; } return (lo + hi) / 2; };

    // The artwork, and later its larger version when somebody zooms in.
    function paint(c, image) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D);
    }

    function load(c) {
      const g = FORMS[c.piece.form](c.piece);
      Object.assign(c, { count: g.I.length, mid: g.mid, sheet: +!!g.sheet, fold: +!!g.fold, upright: !!g.upright, vao: gl.createVertexArray(), tex: gl.createTexture() });
      if (c.cam) c.rim = rim(g);
      gl.bindVertexArray(c.vao);
      [[g.P, Float32Array, gl.FLOAT, 3], [g.N, Float32Array, gl.FLOAT, 3], [g.C, Uint8Array, gl.UNSIGNED_BYTE, 4], [g.Q, Float32Array, gl.FLOAT, 2]].forEach(([data, T, type, size], i) => {
        if (!data) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new T(data), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, type, T === Uint8Array, 0, 0);
      });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(g.I), gl.STATIC_DRAW);
      paint(c, c.img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      const an = gl.getExtension("EXT_texture_filter_anisotropic"); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }

    const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;

    // s: 0 = the flat image, 1 = isometric. Frames in motion are lighter; the resting one is supersampled.
    function draw(c, s, moving) {
      const px = Math.round(c.img.clientWidth * c.room * Math.min(devicePixelRatio || 1, 2) / 2) * 2, big = px * (px < 300 || (px < (c.cam ? 850 : 700) && !moving) ? 2 : 1);
      if (!px) return;
      if (cv.width !== big) cv.width = cv.height = big;
      if (c.out.width !== px) c.out.width = c.out.height = px;
      // Both views end in true isometry: lying pieces turn on the table, upright ones like a door, so that
      // their third dimension points to the right.
      const to = c.cam || HOME, az = mix(0, to.az, s), el = mix(c.upright ? 0 : Math.PI / 2, to.el, s), [ca, sa, ce, se] = [Math.cos(az), Math.sin(az), Math.cos(el), Math.sin(el)];
      const eye = c.upright ? [[ca, 0, sa], [sa * se, ce, -ca * se], [sa * ce, -se, -ca * ce]] : [[ca, sa, 0], [-sa * se, ca * se, ce], [-sa * ce, ca * ce, -se]], lit = c.upright ? lamp : sun;
      gl.uniform3fv(U("uSunDir"), lit.dir); gl.uniformMatrix4fv(U("uSun"), false, lit.map);
      const g = Math.max(.02, smooth(.05, 1, s)), close = c.cam && !moving && to.zoom > 1.2, side = close ? (touch ? 2048 : 3072) : moving && !(c.cam && to.zoom > 1.2) ? SHADOW / 2 : SHADOW;
      if (close && !fine) { gl.activeTexture(gl.TEXTURE1); fine = depthTexture(side); }
      const map = close ? fine : side === SHADOW ? shadow : shadowLow;
      gl.bindVertexArray(c.vao); gl.uniform3fv(U("uBg"), hex(c.piece.bg).map(v => v / 255));
      f("uSpread", smooth(.1, 1, s)); f("uSheet", c.sheet); f("uFold", c.fold); f("uSoft", .0011 / Math.sqrt(Math.max(1, to.zoom))); f("uSide", 1 - c.sheet);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, none);
      // Shadows are redrawn with every frame, so they grow together with the solid.
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
      gl.viewport(0, 0, side, side); gl.clear(gl.DEPTH_BUFFER_BIT); camera(lit.R, lit.Up, lit.D, lit.reach, g, 0);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.drawElements(gl.TRIANGLES, c.count, gl.UNSIGNED_INT, 0); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, map);
      gl.viewport(0, 0, big, big); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // By hand, the solid stays centered in its square whichever way it is turned.
      const k = mix(1 / c.room, c.piece.fit / VIEW * to.zoom, s), [cx, cy] = c.rim ? [midway(c.rim, eye[0]), midway(c.rim, eye[1])] : [0, 0];
      camera(...eye, k, g, c.mid, (to.x - cx * k) * s, (to.y - cy * k) * s); f("uT", smooth(0, .75, s));
      gl.drawElements(gl.TRIANGLES, c.count, gl.UNSIGNED_INT, 0);
      const x = c.out.getContext("2d"); x.clearRect(0, 0, px, px); x.imageSmoothingQuality = "high"; x.drawImage(cv, 0, 0, px, px);
      if (c.cam) c.out.style.setProperty("--fade", 7 * smooth(.6, 1, s) + "%");   // zoomed in, it dissolves at the edges
    }
    return { cv, gl, load, paint, draw };
  }

  // ---- motion ---------------------------------------------------------------------------------
  let view, losses = 0;                                                      // created when the first solid is needed
  const cards = [], still = matchMedia("(prefers-reduced-motion: reduce)"), touch = matchMedia("(hover: none), (pointer: coarse)").matches, W = 6.2;
  const card = (el, rest) => { const c = { el, img: el.querySelector("img"), piece: JSON.parse(el.dataset.iso), room: VIEW, s: 0, v: 0, goal: 0, ...rest }; cards.push(c); return c; };

  // Critically damped spring: leaves and arrives at rest, and can be reversed at any moment.
  let raf = 0, last = 0;
  function tick(now) {
    const h = Math.min(.04, Math.max(.001, (now - last) / 1000)) / 4; last = now; let busy = false;
    for (const c of cards) {
      if (!c.ready || (c.s === c.goal && !c.v && !c.turning)) continue;
      if (still.matches) { c.s = c.goal; c.v = 0; }
      else for (let i = 0; i < 4; i++) { c.v += (W * W * (c.goal - c.s) - 2 * W * c.v) * h; c.s += c.v * h; }
      if (Math.abs(c.s - c.goal) < .0008 && Math.abs(c.v) < .004) { c.s = c.goal; c.v = 0; } else busy = true;
      if (c.turning) { c.turning = follow(c, still.matches ? 1 : 1 - Math.exp(-h * 4 * 16)); busy ||= c.turning; }
      if (c.s > 0) view.draw(c, c.s, c.s !== c.goal || c.turning);
      c.el.classList.toggle("is-solid", c.s > 0);
    }
    raf = busy ? requestAnimationFrame(tick) : 0;
  }
  function wake() { if (!raf) { last = performance.now() - 16; raf = requestAnimationFrame(tick); } }
  function go(c, goal) { c.goal = goal; if (c.ready) wake(); }

  let turn = Promise.resolve();                                   // one card at a time, so the page never stalls
  async function prepare(c) {
    if (!c.img.complete) await new Promise(r => c.img.addEventListener("load", r, { once: true }));
    await c.img.decode();
    await (turn = turn.then(() => new Promise(r => setTimeout(r, 30))));
    if (view === undefined) {
      view = renderer();
      // If the GPU drops the context (phones do it to pages in the background), every card goes back to
      // its plain image and is prepared again, unless it keeps happening.
      if (view) view.cv.addEventListener("webglcontextlost", () => {
        view = ++losses < 4 ? undefined : null;
        for (const c of cards) { if (c.out) c.out.remove(); c.ready = false; c.s = c.v = 0; c.el.classList.remove("is-solid"); c.lost(); }
      });
    }
    if (!view) return;
    c.out = document.createElement("canvas"); c.out.setAttribute("aria-hidden", "true"); c.el.append(c.out);
    if (c.cam) orbit(c);
    view.load(c); c.ready = true; if (c.goal) go(c, 1);
  }

  // ---- gallery --------------------------------------------------------------------------------
  const near = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { near.unobserve(e.target); prepare(cards.find(c => c.el === e.target)).catch(console.warn); }
  }, { rootMargin: "300px" });

  // Touch screens: a line across the middle of the screen. The short wait lets a fast scroll pass by.
  const middle = new IntersectionObserver(entries => {
    for (const e of entries) {
      const c = cards.find(c => c.el === e.target); clearTimeout(c.wait);
      if (e.isIntersecting) c.wait = setTimeout(go, 140, c, 1); else go(c, 0);
    }
  }, { rootMargin: "-50% 0px -49% 0px" });

  for (const el of document.querySelectorAll(".gallery a[data-iso]")) {
    const c = card(el, { lost() { near.unobserve(el); if (view === undefined) near.observe(el); } });
    if (touch) middle.observe(el);
    el.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") go(c, 1); });
    el.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") go(c, 0); });
    el.addEventListener("focus", () => { if (el.matches(":focus-visible")) go(c, 1); });
    el.addEventListener("blur", () => go(c, 0));
    near.observe(el);
  }

  // ---- piece page -----------------------------------------------------------------------------
  // Same solid, but it can be turned, moved and zoomed: hover with a mouse, tap on a touch screen.
  // `aim` is where the visitor wants the camera, `cam` is where it is, always catching up.
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  function follow(c, k) {
    let far = false;
    for (const q in c.aim) { const d = c.aim[q] - c.cam[q]; if (Math.abs(d) < .0004) c.cam[q] = c.aim[q]; else { c.cam[q] += d * k; far = true; } }
    return far && k < 1;
  }
  function steer(c, change) {
    if (!c.goal) return;
    const a = Object.assign(c.aim, change); a.el = clamp(a.el, -Math.PI / 2, Math.PI / 2); a.zoom = clamp(a.zoom, .5, 8);
    const far = .9 * Math.max(1, a.zoom); a.x = clamp(a.x, -far, far); a.y = clamp(a.y, -far, far);
    c.turning = true; if (c.ready) wake();
  }
  const spin = (c, dx, dy) => steer(c, { az: c.aim.az + (c.piece.form === "timeline" ? dx : -dx) * Math.PI / 2, el: c.aim.el - dy * Math.PI / 2 });
  const zoom = (c, k) => { k = clamp(c.aim.zoom * k, .5, 8) / c.aim.zoom; steer(c, { zoom: c.aim.zoom * k, x: c.aim.x * k, y: c.aim.y * k }); if (c.aim.zoom > 1.15) sharpen(c); };   // around the center
  // Swap in the 4096 px artwork the first time someone zooms in.
  async function sharpen(c) {
    if (!c.piece.zoom || c.sharp || !c.ready) return;
    c.sharp = true;
    const tex = c.tex, n = Math.min(touch ? 3072 : 4096, view.gl.getParameter(view.gl.MAX_TEXTURE_SIZE));
    try {
      const reply = await fetch(c.piece.zoom); if (!reply.ok) throw new Error(c.piece.zoom + " " + reply.status);
      const image = await createImageBitmap(await reply.blob(), { resizeWidth: n, resizeHeight: n, resizeQuality: "high" });
      if (c.ready && c.tex === tex) { view.paint(c, image); c.turning = true; wake(); }
      image.close();
    } catch (e) { console.warn(e); }                             // the normal image stays
  }
  // Opening starts from the isometric view; closing takes the shortest way back to the flat image.
  function open(c) { if (c.goal) return; if (!c.s) Object.assign(c.cam, HOME); go(c, 1); steer(c, { ...HOME }); }
  function close(c) { c.cam.az -= Math.round(c.cam.az / (2 * Math.PI)) * 2 * Math.PI; Object.assign(c.aim, c.cam); c.held = false; go(c, 0); }

  function orbit(c) {
    const { el, out } = c, down = new Map();
    const at = e => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };   // the view spans [-1, 1]
    let speed = [0, 0], then = 0, path = 0;
    out.addEventListener("pointerdown", e => { out.setPointerCapture(e.pointerId); if (!down.size) path = 0; down.set(e.pointerId, at(e)); c.held = true; speed = [0, 0]; then = e.timeStamp; });
    out.addEventListener("pointermove", e => {
      const was = down.get(e.pointerId); if (!was) return;
      const p = at(e), dx = p[0] - was[0], dy = p[1] - was[1]; down.set(e.pointerId, p); path += Math.hypot(dx, dy);
      if (down.size > 1) {
        const o = [...down].find(([id]) => id !== e.pointerId)[1], gap = q => Math.max(.05, Math.hypot(q[0] - o[0], q[1] - o[1]));
        steer(c, { x: c.aim.x + dx / 2, y: c.aim.y + dy / 2 }); zoom(c, gap(p) / gap(was)); speed = [0, 0]; path = 9;
      } else if (e.shiftKey || e.buttons & 6) steer(c, { x: c.aim.x + dx, y: c.aim.y + dy });
      else {
        spin(c, dx, dy);
        const t = Math.max(4, e.timeStamp - then), k = Math.min(1, t / 40); speed = [dx, dy].map((d, i) => speed[i] + (d / t - speed[i]) * k);
      }
      then = e.timeStamp;
    });
    const up = e => {
      if (!down.delete(e.pointerId) || down.size) return;
      const p = at(e);
      if (e.type === "pointerup" && e.pointerType === "touch" && path < .03) close(c);                                   // a second tap flattens it
      else if (e.pointerType !== "touch" && Math.max(Math.abs(p[0]), Math.abs(p[1])) > 1) close(c);                      // dropped outside
      else if (e.type === "pointerup" && !still.matches && e.timeStamp - then < 60) spin(c, ...speed.map(v => clamp(v * 80, -.3, .3)));   // a flick keeps turning a little
      speed = [0, 0];
    };
    for (const n of ["pointerup", "pointercancel"]) out.addEventListener(n, up);
    out.addEventListener("contextmenu", e => e.preventDefault());
    c.dragging = () => down.size > 0;
  }

  const stage = document.querySelector(".piece-stage[data-iso]");
  if (stage) {
    const c = card(stage, { room: 1, cam: { ...HOME }, aim: { ...HOME }, lost() { c.goal = 0; c.sharp = false; near.unobserve(stage); if (view === undefined) near.observe(stage); } });
    let finger = false;
    stage.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") open(c); });
    stage.addEventListener("pointerleave", e => { if (e.pointerType !== "touch" && !(c.ready && c.dragging())) close(c); });
    stage.addEventListener("pointerdown", e => { finger = e.pointerType === "touch"; }, true);
    stage.addEventListener("click", e => { if (finger && view !== null) { e.preventDefault(); if (e.target !== c.out) open(c); } });
    // The wheel keeps scrolling the page until the solid has been grabbed once, so nobody gets stuck on it.
    stage.addEventListener("wheel", e => {
      if (!c.goal || !c.ready || !(c.held || e.ctrlKey)) return;
      e.preventDefault(); zoom(c, Math.exp(-clamp(e.deltaY * (e.deltaMode ? 33 : 1), -150, 150) * (e.ctrlKey ? .01 : .0018)));
    }, { passive: false });
    stage.addEventListener("focusin", e => { if (e.target.matches(":focus-visible")) open(c); });
    stage.addEventListener("focusout", () => close(c));
    stage.addEventListener("keydown", e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!c.goal || e.ctrlKey || e.metaKey || e.altKey) return;
      if (d && e.shiftKey) steer(c, { x: c.aim.x + d[0] * .12, y: c.aim.y + d[1] * .12 }); else if (d) spin(c, d[0] * .13, d[1] * .13);
      else if (e.key === "+" || e.key === "=") zoom(c, 1.2); else if (e.key === "-") zoom(c, 1 / 1.2); else return;
      e.preventDefault();
    });
    near.observe(stage);
  }
})();
