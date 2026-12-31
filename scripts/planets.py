"""Draw the flat Earth, Moon and Mars of the speed-of-light figures as SVG.

Same line style as the footer globe. Earth uses assets/js/coastlines.js
(Natural Earth 110m); the Moon's maria and Mars' dark regions sit at their real
coordinates. Orthographic views, a few muted tones, no shading.

    python scripts/planets.py
"""
import json
import re
from math import atan2, cos, hypot, pi, radians, sin
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINE = "#d9d5cc"  # --text
R = 100


def view(lon0, lat0):
    a = radians(lat0)

    def project(lon, lat):
        l, p = radians(lon - lon0), radians(lat)
        x, y, z = cos(p) * sin(l), sin(p), cos(p) * cos(l)
        return x, y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)

    return project


def d(points, close=True):
    out, last = [], None
    for x, y in points:
        q = (round(x * R, 1), round(-y * R, 1))
        if last is None or hypot(q[0] - last[0], q[1] - last[1]) > 1.2:  # finer than a pixel on screen
            out.append(f"{q[0]:g} {q[1]:g}")
            last = q
    return "M" + "L".join(out) + ("Z" if close else "") if len(out) > 2 else ""


def area(ring, project):
    """Filled region: points behind the limb slide onto it and follow its arc."""
    pts = [project(*p) for p in ring]
    if all(z < 0 for *_, z in pts):
        return ""
    out, before = [], None
    for x, y, z in pts + pts[:1]:
        turn = atan2(y, x) if z < 0 else None
        if turn is not None and before is not None:
            step = (turn - before + pi) % (2 * pi) - pi
            n = int(abs(step) / 0.05)
            out += [(cos(before + step * i / (n + 1)), sin(before + step * i / (n + 1))) for i in range(1, n + 1)]
        out.append((x, y) if turn is None else (cos(turn), sin(turn)))
        before = turn
    return d(out)


def outline(ring, project):
    """Only the stretches of a ring on the near side."""
    runs, run = [], []
    for p in ring:
        x, y, z = project(*p)
        if z >= 0:
            run.append((x, y))
        elif run:
            runs.append(run)
            run = []
    return "".join(d(r, False) for r in runs + [run])


def join(lines):
    """Chain open coastline stretches that share an end into whole rings."""
    rings = [l for l in lines if l[0] == l[-1]]
    todo = [l for l in lines if l[0] != l[-1]]
    while todo:
        ring = todo.pop()
        while ring[0] != ring[-1]:
            nxt = next((l for l in todo if ring[-1] in (l[0], l[-1])), None)
            if nxt is None:
                break
            todo.remove(nxt)
            ring = ring + (nxt if nxt[0] == ring[-1] else nxt[::-1])[1:]
        rings.append(ring)
    return rings


def blob(lon, lat, rx, ry, wave=0.08, phase=0.0):
    ring = []
    for i in range(48):
        t = i / 48 * 2 * pi
        k = 1 + wave * sin(3 * t + phase) + wave * 0.6 * sin(5 * t + 2 * phase)
        y = lat + ry * k * sin(t)
        ring.append((lon + rx * k * cos(t) / cos(radians(y)), y))
    return ring


def save(name, base, layers):
    body = "".join(f'<path d="{p}" {style}/>' for p, style in layers if p)
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-102 -102 204 204">'
        f'<clipPath id="c"><circle r="{R}"/></clipPath><circle r="{R}" fill="{base}"/>'
        f'<g clip-path="url(#c)">{body}</g>'
        f'<circle r="{R}" fill="none" stroke="{LINE}" stroke-opacity=".7" stroke-width="3"/></svg>\n'
    )
    path = ROOT / "assets/images" / f"{name}.svg"
    path.write_text(svg, encoding="utf-8", newline="\n")
    print(name, f"{path.stat().st_size / 1024:.1f} KB")


# Earth
js = (ROOT / "assets/js/coastlines.js").read_text(encoding="utf-8")
rings = [list(zip(r[::2], r[1::2])) for r in json.loads(re.search(r"\[.*\]", js, re.S).group(0))]
see = view(-58, -8)
save("earth", "#1a262c", [
    ("".join(area(r, see) for r in join(rings)), 'fill="#56614d"'),
    ("".join(outline(r, see) for r in rings), f'fill="none" stroke="{LINE}" stroke-opacity=".6" stroke-width="2" stroke-linejoin="round"'),
])

# Moon, near side: the big maria
see = view(0, 0)
maria = [(-16, 33, 18, 15), (18, 27, 11, 10), (31, 8, 13, 11), (59, 17, 7, 6), (52, -8, 10, 12), (35, -15, 6, 7),
         (-55, 18, 14, 26), (-38, -2, 17, 12), (-17, -21, 11, 9), (-38, -24, 7, 7), (-22, 7, 14, 10)]
save("moon", "#8b877e", [("".join(area(blob(*m, phase=i), see) for i, m in enumerate(maria)), 'fill="#59564f"')])

# Mars: Syrtis Major, Sinus Sabaeus and Meridiani, Mare Tyrrhenum, Erythraeum, Acidalium, the north cap
see = view(35, 14)
dark = [
    [(50, -8), (54, 0), (57, 7), (62, 12), (65, 18), (69, 21), (72, 17), (73, 11), (77, 6), (79, -1), (86, -5), (97, -8), (110, -14),
     (112, -24), (99, -23), (90, -27), (80, -20), (70, -16), (60, -17), (50, -13), (40, -15), (30, -12), (18, -14), (10, -11), (4, -12),
     (-4, -8), (-7, -3), (-3, 0), (1, -4), (5, 0), (9, -5), (18, -7), (28, -5), (38, -9)],
    blob(-34, -26, 26, 10, 0.16, 1), blob(-28, 46, 17, 11, 0.16, 2), blob(15, -48, 30, 6, 0.2, 0.5), blob(88, 45, 12, 7, 0.18, 3),
]
cap = [(lon, 73 + 2.5 * sin(radians(3 * lon))) for lon in range(-180, 180, 8)]
save("mars", "#8f4d33", [
    ("".join(area(r, see) for r in dark), 'fill="#6b3a29"'),
    (area(cap, see), f'fill="{LINE}"'),
])
