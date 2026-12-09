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

print("OK ->", os.path.abspath(OUT))
