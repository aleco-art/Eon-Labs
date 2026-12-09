"""Genera el arte 8-bit (SVG) de Pinomar: logo, favicon y escena del hero.
Uso: python3 tools/make_art.py   (desde products/pinomar)"""
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "assets")

PAL = {
    "D": "#0a2a6b",  # azul marino (contorno)
    "B": "#1e6fe0",  # azul
    "L": "#7cc8ff",  # azul claro
    "W": "#ffffff",  # blanco
    "G": "#35c46a",  # verde hoja
    "g": "#1b8a48",  # verde oscuro
}

LOGO = [
    "....DDDDDDDD....",
    "..DDBBBBBBBBDD..",
    ".DBBBBBBBBGGGBD.",
    "DBBBBBBBGGGGGBBD",
    "DBBBBBGGGGGgBBBD",
    "DBBBBGGGGGgBBBBD",
    "DBBBBGGGGgBBBBBD",
    "DBBBBBGGgBBBBBBD",
    "DBBBBgBBBBBBBBBD",
    "DBBBgBBBBBBBBBBD",
    "DBWWBBBWWBBBWWBD",
    "DWBBBWWBBBWWBBBD",
    "DLLLLLLLLLLLLLLD",
    "DLWLLLLLWLLLLLLD",
    ".DDLLLLLLLLLLDD.",
    "....DDDDDDDD....",
]


def grid_svg(rows, palette, px=1, extra="", w=None, h=None, bg=None):
    h_ = len(rows)
    w_ = len(rows[0])
    for r in rows:
        assert len(r) == w_, (len(r), w_, r)
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w_} {h_}" '
        f'shape-rendering="crispEdges" width="{w or w_*px}" height="{h or h_*px}">'
    ]
    if bg:
        parts.append(f'<rect width="{w_}" height="{h_}" fill="{bg}"/>')
    for y, row in enumerate(rows):
        x = 0
        while x < w_:
            c = row[x]
            if c == ".":
                x += 1
                continue
            run = x
            while run < w_ and row[run] == c:
                run += 1
            parts.append(f'<rect x="{x}" y="{y}" width="{run-x}" height="1" fill="{palette[c]}"/>')
            x = run
    parts.append(extra)
    parts.append("</svg>")
    return "".join(parts)


def write(name, content):
    with open(os.path.join(OUT, name), "w") as f:
        f.write(content)


# --- logo y favicon ---
write("logo.svg", grid_svg(LOGO, PAL, px=16))
write("favicon.svg", grid_svg(LOGO, PAL, px=4))

# --- escena hero 64x32 ---
W, H = 64, 32
canvas = [["."] * W for _ in range(H)]
P2 = dict(PAL)
P2.update({
    "s1": "#d6efff", "s2": "#bfe5ff", "s3": "#a6daff",
    "Y": "#ffe27a", "T": "#8a5a2b", "t": "#6b4320",
    "K": "#e9eef7", "k": "#c9d4e6",  # terraza
    "N": "#2a86f0", "M": "#4ea3ff", "O": "#0f4fb8",
})
# map names -> single char keys
keys = {"s1": "1", "s2": "2", "s3": "3"}
P3 = {}
for k, v in P2.items():
    P3[keys.get(k, k)] = v


def put(x, y, c):
    if 0 <= x < W and 0 <= y < H:
        canvas[y][x] = c


def rect(x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            put(x, y, c)


# cielo en bandas
for y in range(0, 19):
    put_c = "1" if y < 6 else "2" if y < 12 else "3"
    rect(0, y, W - 1, y, put_c)
# sol
for (cx, cy, r) in [(51, 6, 3)]:
    for y in range(cy - r, cy + r + 1):
        for x in range(cx - r, cx + r + 1):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 1:
                put(x, y, "Y")
# nubes
def cloud(x, y):
    for dx, dy, wd in [(1, 0, 4), (0, 1, 7), (2, 2, 4)]:
        rect(x + dx, y + dy, x + dx + wd - 1, y + dy, "W")
cloud(8, 4)
cloud(30, 8)
cloud(40, 2)
# terraza
rect(0, 19, W - 1, 20, "K")
rect(0, 21, W - 1, 21, "k")
# zona piscina (borde + agua)
rect(4, 22, 59, 31, "D")
rect(5, 23, 58, 31, "N")
for y in range(23, 32):
    for x in range(5, 59):
        if (x // 4 + y) % 3 == 0:
            put(x, y, "M")
# suelo lateral
rect(0, 22, 3, 31, "K")
rect(60, 22, 63, 31, "K")
rect(0, 25, 3, 25, "k")
rect(60, 25, 63, 25, "k")
rect(0, 29, 3, 29, "k")
rect(60, 29, 63, 29, "k")
# escalera
for y in range(21, 27):
    put(8, y, "W")
    put(11, y, "W")
for y in (23, 25):
    rect(8, y, 11, y, "W")
# palmera izquierda
for y in range(9, 19):
    put(5 if y % 3 else 6, y, "T")
for (dx, dy) in [(-4, 0), (-3, -1), (-2, -2), (2, -2), (3, -1), (4, 0), (-3, 1), (3, 1), (0, -3), (-1, -2), (1, -2)]:
    put(6 + dx, 8 + dy, "G")
for (dx, dy) in [(-5, 1), (5, 1), (-4, 2), (4, 2)]:
    put(6 + dx, 8 + dy, "g")
# palmera derecha
for y in range(11, 19):
    put(57 if y % 3 else 58, y, "T")
for (dx, dy) in [(-3, 0), (-2, -1), (-1, -2), (2, -2), (3, -1), (4, 0), (0, -3), (-2, 1), (3, 1)]:
    put(58 + dx, 10 + dy, "G")
for (dx, dy) in [(-4, 1), (5, 1)]:
    put(58 + dx, 10 + dy, "g")
# arbustos / setos
for (x0, x1) in [(13, 19), (44, 52)]:
    rect(x0, 16, x1, 18, "G")
    rect(x0 + 1, 15, x1 - 1, 15, "G")
    for x in range(x0, x1 + 1, 2):
        put(x, 17, "g")
# tumbona
rect(25, 18, 33, 18, "W")
rect(25, 17, 27, 17, "W")
put(25, 19, "B")
put(33, 19, "B")

rows = ["".join(r) for r in canvas]
# destellos animados sobre el agua
sparkle = (
    '<g fill="#ffffff">'
    '<rect x="12" y="26" width="3" height="1"/><rect x="30" y="28" width="4" height="1"/>'
    '<rect x="46" y="25" width="3" height="1"/><rect x="20" y="30" width="3" height="1"/>'
    '<rect x="52" y="29" width="3" height="1"/>'
    '<animateTransform attributeName="transform" type="translate" calcMode="discrete" '
    'values="0 0;1 0;2 0;1 0" dur="1.6s" repeatCount="indefinite"/></g>'
)
write("scene.svg", grid_svg(rows, P3, extra=sparkle, w=W * 10, h=H * 10))
print("OK ->", os.path.abspath(OUT))
