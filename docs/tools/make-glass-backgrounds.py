"""Draws 5 illustrated travel backgrounds for Payana's Liquid Glass mode as SVG.
Vector art stays sharp at any screen size (4K and beyond). Usage: python3 make_bgs.py OUT_DIR"""
import math, random, sys, os

W, H = 1920, 1080
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)


def ridge(base, amp, seed, freqs=(1.3, 2.9, 6.1, 13.7), step=12, bottom=H):
    """Smooth hill line built from layered sine waves, closed down to the bottom."""
    r = random.Random(seed)
    ph = [r.uniform(0, 6.28) for _ in freqs]
    pts = []
    for x in range(-20, W + 21, step):
        t = x / W
        y = base
        for i, f in enumerate(freqs):
            y -= amp / (i + 1) ** 1.3 * math.sin(t * f * math.pi + ph[i])
        pts.append((x, y))
    d = f"M{pts[0][0]},{bottom} " + " ".join(f"L{x:.0f},{y:.1f}" for x, y in pts) + f" L{pts[-1][0]},{bottom} Z"
    return d, pts


def y_at(pts, x):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if x0 <= x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return pts[-1][1]


def pine(x, y, h, fill):
    w = h * 0.34
    tiers = []
    for i in range(4):
        top = y - h + i * h * 0.2
        bw = w * (0.45 + i * 0.2)
        tiers.append(f"M{x:.1f},{top:.1f} L{x - bw:.1f},{top + h * 0.34:.1f} L{x + bw:.1f},{top + h * 0.34:.1f} Z")
    return f'<path d="{" ".join(tiers)} M{x - h * .03:.1f},{y - h * .1:.1f} h{h * .06:.1f} v{h * .12:.1f} h{-h * .06:.1f} Z" fill="{fill}"/>'


def palm(x, y, h, fill, lean=0.0, seed=0):
    r = random.Random(seed)
    tx, ty = x + lean * h, y - h
    trunk = f'<path d="M{x - 7:.1f},{y} Q{x + lean * h * .3:.1f},{y - h * .5:.1f} {tx - 3:.1f},{ty:.1f} L{tx + 3:.1f},{ty:.1f} Q{x + lean * h * .3 + 10:.1f},{y - h * .5:.1f} {x + 7:.1f},{y} Z" fill="{fill}"/>'
    fronds = []
    for i in range(9):
        a = -math.pi / 2 + (i - 4) * 0.42 + r.uniform(-.08, .08)
        L = h * r.uniform(0.38, 0.5)
        ex, ey = tx + math.cos(a) * L, ty + math.sin(a) * L * 0.55 + L * 0.35
        mx, my = tx + math.cos(a) * L * .55, ty + math.sin(a) * L * .55 - L * .12
        nx, ny = -(ey - ty), (ex - tx)
        n = math.hypot(nx, ny) or 1
        nx, ny = nx / n * L * .09, ny / n * L * .09
        fronds.append(f"M{tx:.1f},{ty:.1f} Q{mx + nx:.1f},{my + ny:.1f} {ex:.1f},{ey:.1f} Q{mx - nx:.1f},{my - ny:.1f} {tx:.1f},{ty:.1f} Z")
    return trunk + f'<path d="{" ".join(fronds)}" fill="{fill}"/>'


def stars(n, seed, ymax, big=0.06):
    r = random.Random(seed)
    out = []
    for _ in range(n):
        x, y = r.uniform(0, W), r.uniform(0, ymax) ** 1.0
        s = r.uniform(0.6, 1.6) if r.random() > big else r.uniform(1.8, 2.6)
        o = r.uniform(0.35, 1)
        out.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{s:.2f}" fill="#fff" opacity="{o:.2f}"/>')
    return "".join(out)


def birds(items, fill):
    return "".join(f'<path d="M{x},{y} q{s * .5},{-s * .45} {s},0 q{s * .5},{-s * .45} {s},0" fill="none" stroke="{fill}" stroke-width="{max(1.5, s * .12):.1f}" stroke-linecap="round"/>' for x, y, s in items)


def svg(title, defs, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="{title}">'
            f'<title>{title}</title><defs>{defs}</defs>{body}</svg>')


def lg(id_, stops, x2=0, y2=1):
    s = "".join(f'<stop offset="{o}" stop-color="{c}"{f" stop-opacity=\"{a}\"" if a is not None else ""}/>' for o, c, a in stops)
    return f'<linearGradient id="{id_}" x1="0" y1="0" x2="{x2}" y2="{y2}">{s}</linearGradient>'


def rg(id_, cx, cy, r, stops):
    s = "".join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops)
    return f'<radialGradient id="{id_}" cx="{cx}" cy="{cy}" r="{r}" gradientUnits="userSpaceOnUse">{s}</radialGradient>'


# 1. Coorg hills at sunrise -------------------------------------------------
def hills():
    defs = (lg("sky", [(0, "#F6C9A2", None), (.45, "#F9DDB6", None), (.75, "#FBEBD0", None)])
            + rg("sun", 1180, 430, 520, [(0, "#FFF6DC", 1), (.18, "#FFE3A8", .9), (.5, "#FBC98C", .35), (1, "#F6C9A2", 0)])
            + lg("mist", [(0, "#FFF4E2", 0), (.5, "#FFF4E2", .8), (1, "#FFF4E2", 0)]))
    body = ['<rect width="1920" height="1080" fill="url(#sky)"/>', '<rect width="1920" height="1080" fill="url(#sun)"/>',
            '<circle cx="1180" cy="430" r="62" fill="#FFF8E6"/>']
    layers = [(560, 70, 11, "#C9B7A6"), (610, 80, 12, "#A9A58F"), (680, 90, 13, "#7E9473"), (770, 95, 14, "#5C8160"), (870, 100, 15, "#3F6A4B"), (980, 80, 16, "#26503A")]
    for i, (b, a, s, c) in enumerate(layers):
        d, pts = ridge(b, a, s)
        body.append(f'<path d="{d}" fill="{c}"/>')
        if i < 4:
            body.append(f'<rect x="0" y="{b - 70}" width="1920" height="160" fill="url(#mist)" opacity="{.8 - i * .15:.2f}"/>')
        if i == 4:  # tea-garden rows
            rows = []
            for k in range(14):
                yy = b + 40 + k * 16
                _, rp = ridge(yy, 14, s + k, freqs=(1.3, 2.9), step=24)
                line = "M" + " L".join(f"{x:.0f},{y:.1f}" for x, y in rp)
                rows.append(f'<path d="{line}" fill="none" stroke="#5F8E5E" stroke-width="3" opacity=".55"/>')
            body.append("".join(rows))
        if i == 5:
            r = random.Random(7)
            trees = [pine(x, y_at(pts, x) + 6, r.uniform(70, 130), "#1C3E2D") for x in list(range(20, 420, 38)) + list(range(1500, 1920, 34))]
            body.append("".join(trees))
    body.append(birds([(820, 300, 22), (860, 320, 16), (900, 290, 18), (1420, 260, 14), (1450, 275, 11)], "#6B4F3F"))
    return svg("Misty hills at sunrise", defs, "".join(body))


# 2. Beach at sunset ---------------------------------------------------------
def beach():
    defs = (lg("sky", [(0, "#3B2C6B", None), (.35, "#A2456E", None), (.6, "#F07A55", None), (.72, "#FFB86B", None)])
            + rg("sun", 960, 640, 620, [(0, "#FFE9B0", 1), (.15, "#FFC77A", .85), (.5, "#F48A5C", .35), (1, "#F07A55", 0)])
            + lg("sea", [(0, "#F2A06B", None), (.25, "#B9567A", None), (1, "#2D2552", None)])
            + lg("sand", [(0, "#E8B489", None), (1, "#B9785A", None)]))
    body = ['<rect width="1920" height="1080" fill="url(#sky)"/>', '<rect width="1920" height="1080" fill="url(#sun)"/>']
    r = random.Random(3)
    clouds = "".join(f'<ellipse cx="{r.uniform(0, 1920):.0f}" cy="{r.uniform(150, 460):.0f}" rx="{r.uniform(120, 300):.0f}" ry="{r.uniform(8, 18):.0f}" fill="#FFD2A6" opacity="{r.uniform(.25, .55):.2f}"/>' for _ in range(14))
    body.append(clouds)
    body.append('<circle cx="960" cy="650" r="92" fill="#FFF1CF"/>')
    body.append('<rect x="0" y="650" width="1920" height="430" fill="url(#sea)"/>')
    glints = "".join(f'<rect x="{960 - w / 2 + r.uniform(-30, 30):.0f}" y="{y}" width="{w:.0f}" height="4" rx="2" fill="#FFE2B0" opacity="{max(.15, .9 - (y - 660) / 260):.2f}"/>'
                     for y in range(660, 900, 11) for w in [r.uniform(60, 260) * (1 - (y - 660) / 420)])
    body.append(glints)
    body.append('<path d="M0,900 C320,860 640,880 960,905 C1280,930 1600,890 1920,880 L1920,1080 L0,1080 Z" fill="url(#sand)"/>')
    body.append('<path d="M0,900 C320,860 640,880 960,905 C1280,930 1600,890 1920,880" fill="none" stroke="#FFF1DE" stroke-width="5" opacity=".55"/>')
    body.append('<path d="M1280,650 C1400,610 1560,600 1700,625 C1800,640 1880,630 1920,620 L1920,660 L1280,660 Z" fill="#4A2F55" opacity=".85"/>')
    p = "#2A1630"
    body.append(palm(150, 1010, 520, p, .18, 1) + palm(300, 1040, 420, p, .32, 2) + palm(1760, 1020, 560, p, -.22, 3) + palm(1620, 1050, 380, p, -.12, 4))
    body.append('<path d="M0,1000 C200,960 380,990 520,1080 L0,1080 Z M1920,990 C1720,960 1540,1000 1420,1080 L1920,1080 Z" fill="#2A1630"/>')
    body.append(birds([(700, 380, 20), (735, 395, 15), (1210, 330, 17)], "#3B2245"))
    return svg("Beach with palm trees at sunset", defs, "".join(body))


# 3. Snow mountains at blue hour ---------------------------------------------
def peak(x0, x1, px, py, yb, seed, rock, snow, shade):
    r = random.Random(seed)
    def slope(ax, ay, bx, by, n):
        pts = []
        for i in range(n + 1):
            t = i / n
            j = 0 if i in (0, n) else r.uniform(-1, 1) * 26 * math.sin(t * math.pi)
            pts.append((ax + (bx - ax) * t + j, ay + (by - ay) * t + r.uniform(-1, 1) * 10 * math.sin(t * math.pi)))
        return pts
    left = slope(x0, yb, px, py, 9)
    right = slope(px, py, x1, yb, 9)
    outline = left + right[1:]
    d = "M" + " L".join(f"{x:.0f},{y:.0f}" for x, y in outline) + " Z"
    out = [f'<path d="{d}" fill="{rock}"/>']
    sl = py + (yb - py) * r.uniform(.36, .46)
    cap = []
    for (xa, ya), (xb, yb2) in zip(outline, outline[1:]):
        if ya <= sl:
            cap.append((xa, ya))
        if (ya - sl) * (yb2 - sl) < 0:
            t = (sl - ya) / (yb2 - ya)
            cap.append((xa + (xb - xa) * t, sl))
    if len(cap) >= 2:
        lx, rx = cap[0][0], cap[-1][0]
        edge, n = [], 10
        for i in range(n + 1):
            x = rx - (rx - lx) * i / n
            edge.append((x, sl + (0 if i in (0, n) else (r.uniform(14, 48) if i % 2 else r.uniform(-4, 8)))))
        d2 = "M" + " L".join(f"{x:.0f},{y:.0f}" for x, y in cap + edge) + " Z"
        out.append(f'<path d="{d2}" fill="{snow}"/>')
    # shadow side: right of a jagged line falling from the summit
    gully, n = [(px, py)], 8
    for i in range(1, n + 1):
        t = i / n
        gully.append((px + (x1 - px) * .12 * t + r.uniform(-18, 18), py + (yb - py) * t))
    sh = right + gully[::-1]
    d3 = "M" + " L".join(f"{x:.0f},{y:.0f}" for x, y in sh) + " Z"
    out.append(f'<path d="{d3}" fill="{shade}" opacity=".42"/>')
    return "".join(out)


def mountains():
    defs = (lg("sky", [(0, "#0E1A3A", None), (.5, "#2C4A7E", None), (.8, "#E7A58E", None), (1, "#F4C7A0", None)])
            + lg("snow", [(0, "#FFFFFF", None), (1, "#DCE5F5", None)]) + lg("rock", [(0, "#6C7FA8", None), (1, "#3D4C72", None)])
            + lg("rockB", [(0, "#4D5F8A", None), (1, "#2D3A5E", None)])
            + lg("mist", [(0, "#E9B9A2", 0), (.6, "#E9B9A2", .5), (1, "#E9B9A2", 0)]))
    body = ['<rect width="1920" height="1080" fill="url(#sky)"/>', stars(170, 11, 420)]
    body.append(peak(-260, 700, 180, 380, 800, 1, "url(#rockB)", "#C9D4EA", "#1B2546"))
    body.append(peak(1250, 2200, 1700, 360, 800, 2, "url(#rockB)", "#C9D4EA", "#1B2546"))
    body.append(peak(180, 1250, 700, 220, 820, 3, "url(#rock)", "url(#snow)", "#1B2546"))
    body.append(peak(900, 1820, 1360, 290, 820, 4, "url(#rock)", "url(#snow)", "#1B2546"))
    body.append('<rect x="0" y="790" width="1920" height="200" fill="#3A4870"/>')
    body.append('<rect x="0" y="640" width="1920" height="260" fill="url(#mist)"/>')
    d, pts = ridge(830, 60, 21)
    body.append(f'<path d="{d}" fill="#2F3F63"/>')
    d2, pts2 = ridge(935, 50, 22)
    body.append(f'<path d="{d2}" fill="#1B2744"/>')
    r = random.Random(5)
    body.append("".join(pine(x, y_at(pts, x) + 10, r.uniform(40, 70), "#25324F") for x in range(0, 1920, 22)))
    body.append("".join(pine(x, y_at(pts2, x) + 12, r.uniform(90, 170), "#111A30") for x in range(-10, 1940, 30)))
    return svg("Snow mountains at blue hour", defs, "".join(body))


# 4. Backwaters at golden hour -----------------------------------------------
def backwaters():
    defs = (lg("sky", [(0, "#F3B562", None), (.5, "#F8D38A", None), (.62, "#FBE3B0", None)])
            + rg("sun", 560, 560, 520, [(0, "#FFF7DD", 1), (.2, "#FFE3A0", .8), (1, "#F8D38A", 0)])
            + lg("water", [(0, "#F6CF8E", None), (.4, "#C99A63", None), (1, "#5E5039", None)]))
    body = ['<rect width="1920" height="1080" fill="url(#sky)"/>', '<rect width="1920" height="1080" fill="url(#sun)"/>',
            '<circle cx="560" cy="580" r="70" fill="#FFF6DA"/>']
    body.append('<rect x="0" y="640" width="1920" height="440" fill="url(#water)"/>')
    r = random.Random(9)
    body.append("".join(f'<rect x="{560 - w / 2 + r.uniform(-20, 20):.0f}" y="{y}" width="{w:.0f}" height="3" rx="1.5" fill="#FFF3D2" opacity="{max(.1, .8 - (y - 650) / 300):.2f}"/>'
                        for y in range(650, 900, 10) for w in [r.uniform(50, 200) * (1 - (y - 650) / 400)]))
    shore = "#3C3A23"
    body.append('<path d="M0,655 C200,610 420,600 640,640 C760,630 1100,600 1400,630 C1600,600 1800,610 1920,625 L1920,660 L0,660 Z" fill="#7A6A3E" opacity=".55"/>')
    body.append(f'<path d="M0,650 C300,630 700,640 1000,648 C1300,656 1600,636 1920,642 L1920,660 L0,660 Z" fill="{shore}"/>')
    palms, refl = [], []
    xs = [-10, 40, 110, 190, 300, 760, 840, 930, 1010, 1420, 1500, 1590, 1690, 1780, 1870, 1930]
    for k, x in enumerate(xs):
        h = r.uniform(190, 320) * (1.25 if x > 1400 else 1)
        lean = r.uniform(-.28, .28)
        palms.append(palm(x, 655, h, shore, lean, 50 + k))
        refl.append(palm(x, 655, h, shore, lean, 50 + k))
    body.append("".join(palms))
    body.append(f'<g transform="translate(0,1310) scale(1,-1)" opacity=".28">{"".join(refl)}</g>')
    body.append('<rect x="0" y="655" width="1920" height="425" fill="url(#water)" opacity=".35"/>')
    boat = ('<g transform="translate(1180,760)"><path d="M-170,0 L170,0 L135,34 L-140,34 Z" fill="#2B2418"/>'
            '<path d="M-130,0 C-120,-70 -40,-92 0,-92 C40,-92 120,-70 130,0 Z" fill="#4A3B22"/>'
            '<path d="M-110,-6 C-100,-60 -40,-78 0,-78 C40,-78 100,-60 110,-6 Z" fill="none" stroke="#7A6337" stroke-width="5"/>'
            '<rect x="-60" y="-40" width="26" height="22" rx="4" fill="#F7CF7E" opacity=".85"/><rect x="-10" y="-44" width="26" height="24" rx="4" fill="#F7CF7E" opacity=".85"/><rect x="40" y="-40" width="26" height="22" rx="4" fill="#F7CF7E" opacity=".85"/>'
            '<path d="M-170,40 L170,40" stroke="#FFF1CF" stroke-width="3" opacity=".35"/></g>')
    body.append(boat)
    body.append(birds([(880, 360, 18), (915, 372, 13), (1500, 300, 16)], "#7A5A30"))
    return svg("Backwaters with palms and a houseboat at golden hour", defs, "".join(body))


# 5. Starry night over boulder hills ------------------------------------------
def night():
    defs = (lg("sky", [(0, "#070B1F", None), (.55, "#1A1F4A", None), (.85, "#3D2F5E", None), (1, "#6A4468", None)])
            + rg("band", 900, 380, 760, [(0, "#B9A8E6", .35), (.4, "#7E6EC2", .18), (1, "#1A1F4A", 0)])
            + '<filter id="soft" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="40"/></filter>'
            + rg("moon", 1500, 230, 160, [(0, "#FFF6DE", .55), (1, "#FFF6DE", 0)]))
    body = ['<rect width="1920" height="1080" fill="url(#sky)"/>',
            '<ellipse cx="900" cy="380" rx="1100" ry="170" transform="rotate(-24 900 380)" fill="url(#band)" filter="url(#soft)"/>',
            stars(520, 31, 820, big=.04), '<circle cx="1500" cy="230" r="160" fill="url(#moon)"/>', '<circle cx="1500" cy="230" r="38" fill="#FFF4D6"/>']
    r = random.Random(13)
    d, pts = ridge(800, 50, 41)
    body.append(f'<path d="{d}" fill="#2A2245"/>')
    rocks = []
    for x in range(-40, 1960, 70):
        y = y_at(pts, max(0, min(1920, x))) + 20
        for _ in range(2):
            rx, ry = r.uniform(40, 110), r.uniform(30, 80)
            rocks.append(f'<ellipse cx="{x + r.uniform(-30, 30):.0f}" cy="{y - ry * .6:.0f}" rx="{rx:.0f}" ry="{ry:.0f}" fill="#1E1834"/>')
    body.append("".join(rocks))
    temple = ('<g transform="translate(1180,760)" fill="#120E22"><rect x="-90" y="-40" width="180" height="60"/>'
              '<path d="M-60,-40 L-50,-80 L50,-80 L60,-40 Z"/><path d="M-40,-80 L-32,-118 L32,-118 L40,-80 Z"/><path d="M-24,-118 L-18,-150 L18,-150 L24,-118 Z"/>'
              '<path d="M-10,-150 L0,-176 L10,-150 Z"/><rect x="-150" y="-10" width="60" height="30"/><rect x="90" y="-10" width="60" height="30"/></g>')
    body.append(temple)
    d2, pts2 = ridge(930, 45, 42)
    body.append(f'<path d="{d2}" fill="#120E22"/>')
    body.append('<g transform="translate(420,900)"><path d="M-60,0 L0,-70 L60,0 Z" fill="#2A1A10"/><path d="M-18,0 L0,-40 L18,0 Z" fill="#F7B65C"/>'
                '<ellipse cx="0" cy="4" rx="140" ry="22" fill="#F7B65C" opacity=".18"/></g>')
    return svg("Starry night over boulder hills and a temple", defs, "".join(body))


for name, fn in [("hills", hills), ("beach", beach), ("mountains", mountains), ("backwaters", backwaters), ("night", night)]:
    s = fn()
    open(os.path.join(OUT, f"glass-{name}.svg"), "w").write(s)
    print(name, len(s) // 1024, "KB")
