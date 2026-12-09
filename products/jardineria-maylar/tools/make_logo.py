"""Genera el logo de Jardinería Maylar en pixel art de 3 bits (8 colores).
Uso: python3 tools/make_logo.py  ->  logo-mark.svg, logo.svg, logo-mark.png (previsualización)
"""
import math, sys

P = {  # paleta de 3 bits: exactamente 8 colores
    'K': '#10261a', 'F': '#1d6b3a', 'L': '#3dbb4f', 'Y': '#b9f06a',
    'C': '#f5f0d6', 'B': '#8a5526', 'S': '#ffd23f', 'T': '#d95b2e',
}
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
N = 32
g = [[None] * N for _ in range(N)]

def dither(x, y, v):  # v 0..1 -> True si pixel claro
    return v > (BAYER[y % 4][x % 4] + .5) / 16

cx = cy = (N - 1) / 2
for y in range(N):
    for x in range(N):
        d = math.hypot(x - cx, y - cy)
        if d <= 15.6:
            g[y][x] = 'K'
        if 14.2 <= d <= 15.6:
            g[y][x] = 'C'
# cielo: degradado dithered K -> F arriba/abajo
for y in range(N):
    for x in range(N):
        if g[y][x] == 'K' and math.hypot(x - cx, y - cy) < 14.2:
            v = min(1, max(0, (y - 2) / 20))
            g[y][x] = 'F' if dither(x, y, .25 + v * .75) else 'K'
# sol
sx, sy = 24.5, 8.5
for y in range(N):
    for x in range(N):
        d = math.hypot(x - sx, y - sy)
        if g[y][x] and math.hypot(x - cx, y - cy) < 14.2:
            if d <= 2.9: g[y][x] = 'S'
            elif d <= 3.9 and dither(x, y, .5): g[y][x] = 'T' if d > 3.4 else 'S'
# suelo (colina)
for y in range(N):
    for x in range(N):
        if g[y][x] and math.hypot(x - cx, y - cy) < 14.2:
            hill = 22.5 + 1.8 * math.cos((x - 15.5) / 5.2)
            if y >= hill:
                v = (y - hill) / 6
                g[y][x] = 'L' if dither(x, y, .45 + v * .55) else 'Y'
                if dither(x + 1, y, v * .4): g[y][x] = 'F'
# tronco
for y in range(18, 25):
    for x in (14, 15, 16, 17):
        if x <= 15 or y < 23 or x == 16: g[y][x] = 'B'
    g[y][17] = 'K'
for y in (23, 24):
    g[y][13] = 'B'; g[y][18] = 'K'
# copa: círculos solapados, iluminación arriba-izquierda
blobs = [(15.5, 10, 7.4), (10.5, 13, 4.8), (20.5, 13, 4.8), (15.5, 15.5, 4.6)]
inside = [[False] * N for _ in range(N)]
for y in range(N):
    for x in range(N):
        for bx, by, r in blobs:
            if math.hypot(x - bx, y - by) <= r: inside[y][x] = True
for y in range(N):
    for x in range(N):
        if inside[y][x]:
            lx, ly = x - 11, y - 7
            v = 1 - (math.hypot(lx, ly) / 17)
            v = min(1, max(0, v * 1.35))
            # 3 niveles: F / L / Y con dither entre ellos
            if v > .66: c = 'Y' if dither(x, y, (v - .66) / .34 * 1.1) else 'L'
            elif v > .33: c = 'L' if dither(x, y, (v - .33) / .33 * 1.05) else 'F'
            else: c = 'F' if dither(x, y, v / .33 * .9) else 'K'
            g[y][x] = c
# contorno oscuro de la copa
out = [r[:] for r in g]
for y in range(N):
    for x in range(N):
        if not inside[y][x]:
            for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < N and 0 <= ny < N and inside[ny][nx] and g[y][x] is not None:
                    out[y][x] = 'K'
g = out
# destellos (flores/frutos) en la copa
for (x, y, c) in [(12, 8, 'C'), (19, 10, 'C'), (14, 14, 'S'), (20, 15, 'T'), (10, 12, 'T'), (17, 7, 'S')]:
    if inside[y][x]: g[y][x] = c
# brillo del sol sobre la copa y rayos
for (x, y) in [(10, 5), (11, 4)]:
    if inside[y][x]: g[y][x] = 'Y'

def rects(grid, ox=0, oy=0, s=1):
    out = []
    for y, row in enumerate(grid):
        x = 0
        while x < len(row):
            c = row[x]
            if c is None: x += 1; continue
            x2 = x
            while x2 + 1 < len(row) and row[x2 + 1] == c: x2 += 1
            out.append(f'<rect x="{ox+x*s}" y="{oy+y*s}" width="{(x2-x+1)*s}" height="{s}" fill="{P[c]}"/>')
            x = x2 + 1
    return out

def svg(w, h, body, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w*8}" height="{h*8}" '
            f'shape-rendering="crispEdges" role="img" aria-label="{title}"><title>{title}</title>'
            + ''.join(body) + '</svg>')

# --- tipografía pixel ---
F5 = {  # 5x7
 'M': ["X...X","XX.XX","X.X.X","X.X.X","X...X","X...X","X...X"],
 'A': [".XXX.","X...X","X...X","XXXXX","X...X","X...X","X...X"],
 'Y': ["X...X","X...X",".X.X.",".XXX.","..X..","..X..","..X.."],
 'L': ["X....","X....","X....","X....","X....","X....","XXXXX"],
 'R': ["XXXX.","X...X","X...X","XXXX.","X.X..","X..X.","X...X"],
}
F3 = {  # 3x5
 'J': ["..X","..X","..X","X.X","XXX"], 'A': ["XXX","X.X","XXX","X.X","X.X"],
 'R': ["XX.","X.X","XX.","X.X","X.X"], 'D': ["XX.","X.X","X.X","X.X","XX."],
 'I': ["XXX",".X.",".X.",".X.","XXX"], 'N': ["XX.","X.X","X.X","X.X","X.X"],
 'E': ["XXX","X..","XX.","X..","XXX"],
}
def text(glyphs, s, gap, color, top=0):
    cols = []; x = 0; cells = []
    for ch in s:
        gl = glyphs[ch]
        for yy, row in enumerate(gl):
            for xx, v in enumerate(row):
                if v == 'X': cells.append((x + xx, top + yy, color))
        x += len(gl[0]) + gap
    return cells, x - gap

mark = rects(g)
open('logo-mark.svg', 'w').write(svg(N, N, mark, 'Jardinería Maylar — marca'))

# logo horizontal: marca + MAYLAR (K sombra F) + JARDINERÍA
W, H = 116, 36
grid = [[None] * W for _ in range(H)]
for y in range(N):
    for x in range(N): grid[2 + y][x] = g[y][x]
word, ww = text(F5, 'MAYLAR', 1, 'L', 0)
sub, sw = text(F3, 'JARDINERIA', 1, 'C', 0)
tx = 38
def put(cells, ox, oy, shadow=None):
    if shadow:
        for (x, y, _) in cells: grid[oy + y + 1][ox + x + 1] = shadow
    for (x, y, c) in cells: grid[oy + y][ox + x] = c
big = [(x * 2 + dx, y * 2 + dy, c) for (x, y, c) in word for dx in (0, 1) for dy in (0, 1)]
put(big, tx, 4, 'F')
for x in range(tx, tx + ww * 2 + 1): grid[20][x] = 'S' if x % 4 < 2 else 'T'
put(sub, tx, 24)
grid[22][tx + 8 * 4 + 1] = 'S'  # acento de la Í
body = rects(grid)
open('logo.svg', 'w').write(svg(W, H, body, 'Jardinería Maylar'))
print('ok', ww * 2, sw)
