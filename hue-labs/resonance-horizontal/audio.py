"""Build the soundtrack and subtitles from timeline.json.

- Places every narration clip at its timeline position.
- Synthesizes a soft ambient pad (D major colours) with a little reverb,
  brighter once the video reaches "resonance", ducked under the voice.
- Lays a low, beating "dissonance" drone under the gap and the three risks,
  which dissolves as resonance begins.
- Adds soft UI ticks for on-screen events (risk flags, the agent swarm,
  the clicks on "Back on course" and "Allow once").
- Writes mix.wav (48 kHz stereo) and subs.srt.

Usage: python audio.py <vo_dir> <out_dir>
"""
import json, sys, pathlib
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, fftconvolve, butter, sosfilt

HERE = pathlib.Path(__file__).parent
vo_dir, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
TL = json.loads((HERE / "timeline.json").read_text())
SR = 48000
DUR = TL["duration"]
N = int(DUR * SR) + SR // 10
t = np.arange(N) / SR
rng = np.random.default_rng(7)
scene = {s["id"]: s for s in TL["scenes"]}

def at(sid, x=0.0):
    """Scene-relative time -> absolute time."""
    return scene[sid]["start"] + x

def cue(sid, lid):
    return scene[sid]["cues"][lid]

def onset(sid, lid, k, fallback):
    p = cue(sid, lid).get("ph") or []
    return p[k] if k < len(p) else cue(sid, lid)["start"] + fallback

# ---------------------------------------------------------------- narration
vo = np.zeros(N, dtype=np.float64)
for ln in TL["lines"]:
    x, sr = sf.read(vo_dir / ln["wav"], dtype="float64")
    x = resample_poly(x, SR, sr)
    a = int(ln["start"] * SR)
    vo[a:a + len(x)] += x[: max(0, N - a)]
vo *= 0.89 / (np.abs(vo).max() + 1e-9)

# ---------------------------------------------------------------- pad
def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)

CHORDS = [  # D major colours: Dmaj9, Bm9, Gmaj9, A6sus
    [50, 57, 61, 64, 66],
    [47, 54, 57, 61, 62],
    [43, 50, 54, 57, 59],
    [45, 52, 59, 62, 66],
]
CH_LEN = 7.5  # seconds per chord
XF = 3.0      # crossfade

res_start = scene["today"]["start"]  # the mood lifts once the risks are over
logo_start = scene["logo"]["start"]
bright = np.clip((t - res_start + 2) / 6, 0, 1) * 0.6 + 0.4  # brighter from "already here" on

def env_for(k, n_chords):
    """Raised-cosine window for chord k with crossfades."""
    a, b = k * CH_LEN, (k + 1) * CH_LEN
    e = np.zeros(N)
    up = (t >= a - XF / 2) & (t < a + XF / 2)
    e[up] = 0.5 - 0.5 * np.cos(np.pi * (t[up] - (a - XF / 2)) / XF)
    mid = (t >= a + XF / 2) & (t < b - XF / 2)
    e[mid] = 1
    dn = (t >= b - XF / 2) & (t < b + XF / 2)
    e[dn] = 0.5 + 0.5 * np.cos(np.pi * (t[dn] - (b - XF / 2)) / XF)
    return e

pad_l = np.zeros(N); pad_r = np.zeros(N)
n_ch = int(np.ceil(logo_start / CH_LEN))
for k in range(n_ch):
    e = env_for(k, n_ch)
    if k == 0:
        e = np.where(t < CH_LEN, np.clip(t / 2.5, 0, 1), e)
    idx = np.nonzero(e)[0]
    if len(idx) == 0:
        continue
    tt = t[idx]
    for m in CHORDS[k % 4]:
        f = midi(m)
        for det, pan in ((-3.5, 0.3), (3.5, 0.7)):
            ff = f * 2 ** (det / 1200)
            ph = rng.uniform(0, 2 * np.pi)
            v = np.zeros(len(idx))
            for h, amp in ((1, 1.0), (2, 0.32), (3, 0.11), (4, 0.05)):
                v += amp * (bright[idx] ** (h - 1)) * np.sin(2 * np.pi * ff * h * tt + ph * h)
            lfo = 0.85 + 0.15 * np.sin(2 * np.pi * 0.07 * tt + rng.uniform(0, 6))
            v *= e[idx] * lfo / (1 + 0.012 * (m - 43) ** 1.2)
            pad_l[idx] += v * (1 - pan); pad_r[idx] += v * pan
    # soft sub on the root
    root = midi(CHORDS[k % 4][0] - 12)
    sub = 0.55 * np.sin(2 * np.pi * root * tt) * e[idx]
    pad_l[idx] += sub; pad_r[idx] += sub

# final chord: a Dmaj9 swell under the logo, fading at the very end
idx = np.nonzero(t >= logo_start - 1.5)[0]
tt = t[idx]
sw = np.clip((tt - (logo_start - 1.5)) / 2.0, 0, 1) * np.clip((DUR + 0.05 - tt) / 2.2, 0, 1)
for m in [38, 50, 57, 61, 64, 69, 73]:
    f = midi(m)
    for det, pan in ((-3, 0.35), (3, 0.65)):
        v = sum(a * np.sin(2 * np.pi * f * 2 ** (det / 1200) * h * tt) for h, a in ((1, 1), (2, 0.3), (3, 0.08)))
        v *= sw / (1 + 0.012 * max(0, m - 43) ** 1.2) * 0.9
        pad_l[idx] += v * (1 - pan); pad_r[idx] += v * pan

# gentle plucks (thinking texture) through the examples
pl = np.zeros(N)
p0, p1 = at("today", 0.5), scene["mission"]["end"] - 1.0
step = 60 / 80 * 2  # every half bar at 80 bpm
k = 0
for s in np.arange(p0, p1, step):
    chord = CHORDS[int(s // CH_LEN) % 4]
    m = chord[[2, 3, 4, 3, 1, 4, 2, 3][k % 8]] + 12
    k += 1
    a = int(s * SR); L = int(1.6 * SR)
    tt2 = np.arange(min(L, N - a)) / SR
    v = (np.sin(2 * np.pi * midi(m) * tt2) + 0.25 * np.sin(4 * np.pi * midi(m) * tt2)) * np.exp(-tt2 / 0.45) * (1 - np.exp(-tt2 / 0.004))
    pl[a:a + len(v)] += v * (0.6 + 0.4 * rng.random())
pad_l += pl * 0.18; pad_r += pl * 0.18

# dissonance drone: a beating minor second over a low A, from the moment the
# hidden work appears until resonance begins (mirrors the story's "gap")
d0 = at("gap", cue("gap", "ga3")["start"] - 1.0)
d1 = scene["today"]["start"]
grow = np.interp(t, [d0, d0 + 3, scene["risk1"]["start"], scene["risk3"]["start"], d1 - 0.6, d1 + 1.6],
                 [0, 0.55, 0.7, 1.0, 1.0, 0.0])
idx = np.nonzero(grow > 0)[0]; tt = t[idx]
swell = 0.8 + 0.2 * np.sin(2 * np.pi * 0.11 * tt)
dr = (0.30 * np.sin(2 * np.pi * 110.0 * tt)
      + 0.16 * np.sin(2 * np.pi * 146.83 * tt) + 0.16 * np.sin(2 * np.pi * 155.56 * tt + 1.3)
      + 0.05 * np.sin(2 * np.pi * 293.66 * tt + 0.4) + 0.05 * np.sin(2 * np.pi * 311.13 * tt + 2.1))
dr *= grow[idx] * swell * 2.4
pad_l[idx] += dr * 0.55; pad_r[idx] += dr * 0.45
# pull the major pad back while the drone is up, so the risks feel unresolved
calm = 1 - 0.35 * np.clip(grow, 0, 1)
pad_l *= calm; pad_r *= calm

# reverb: decaying stereo noise impulse response
L = int(3.2 * SR); ti = np.arange(L) / SR
sos = butter(2, 5000, "low", fs=SR, output="sos")
irl = sosfilt(sos, rng.standard_normal(L)) * np.exp(-ti / 0.75)
irr = sosfilt(sos, rng.standard_normal(L)) * np.exp(-ti / 0.75)
irl /= np.sqrt((irl ** 2).sum()); irr /= np.sqrt((irr ** 2).sum())
wl = fftconvolve(pad_l, irl)[:N]; wr = fftconvolve(pad_r, irr)[:N]
music = np.stack([0.65 * pad_l + 0.5 * wl, 0.65 * pad_r + 0.5 * wr], 1)
music = sosfilt(butter(2, 70, "high", fs=SR, output="sos"), music, axis=0)
music /= np.abs(music).max() + 1e-9

# duck under the narration
win = int(0.03 * SR)
lvl = np.sqrt(np.convolve(vo ** 2, np.ones(win) / win, mode="same"))
gate = (lvl > 0.02).astype(float)
att, rel = np.exp(-1 / (0.06 * SR)), np.exp(-1 / (0.6 * SR))
duck = np.zeros(N); g = 0.0
for i in range(0, N, 32):  # control rate
    target = gate[i]
    g = target + (g - target) * (att if target > g else rel) ** 32
    duck[i:i + 32] = g
music *= (1 - 0.45 * duck)[:, None]

# soft UI ticks on on-screen events (times mirror src/scenes.js)
clicks = np.zeros(N)
def tick(when, amp=0.2, freq=2300.0, decay=0.006):
    a = int(when * SR); L = min(int(0.06 * SR), N - a)
    if a < 0 or L <= 0:
        return
    tt3 = np.arange(L) / SR
    c = np.sin(2 * np.pi * freq * tt3) * np.exp(-tt3 / decay) + 0.6 * rng.standard_normal(L) * np.exp(-tt3 / 0.002)
    clicks[a:a + L] += c * amp

# dissonance: "Done!" lands, then the three risk pills
tick(at("gap", onset("gap", "ga4", 1, 1.4) - 0.05), 0.22, 1800)
g5 = cue("gap", "ga5")["start"]
for k in range(3):
    tick(at("gap", g5 + 0.9 + k * 0.28), 0.18, 1500)
# risk 01: each question flags a line in the log
for k in range(3):
    tick(at("risk1", onset("risk1", "ra2", k, 1.4 * k) + 0.35), 0.2, 1400)
# risk 03: the link to you snaps, then every agent spawning (a growing crackle)
tick(at("risk3", onset("risk3", "rc1", 1, 0.5)), 0.32, 700, 0.02)
c1, c2, c3 = (cue("risk3", i)["start"] for i in ("rc1", "rc2", "rc3"))
tg = [c1 + 0.3, c2 + 0.25, c2 + 0.95, c3 + 0.2, c3 + 1.2]
for g, n in enumerate([1, 3, 9, 27, 81]):
    for k in range(n):
        tick(at("risk3", tg[g] + k * (0.018 if g >= 3 else 0.06)), 0.16 if g < 3 else (0.06 if g == 3 else 0.04), 1200 + 900 * rng.random())
# already here: each assistant's card
for lid in ("to2", "to3", "to4"):
    tick(at("today", cue("today", lid)["start"] - 0.1), 0.12, 2000)
tick(at("today", onset("today", "to4", 2, 2.9) - 0.1), 0.12, 2000)
# next level: "Stop", then "Send" on the redirect, then "Allow once"
r3 = cue("resonance", "re3")["start"]
t_type = onset("resonance", "re3", 1, 1.9) - 0.05
tick(at("resonance", r3 + 0.8), 0.3, 2400)
tick(at("resonance", t_type + 1.45), 0.3, 2400)
tick(at("resonance", onset("resonance", "re4", 1, 1.7) - 0.1), 0.3, 2400)
# thinking: each link the AI shows
for i in range(1, 5):
    tick(at("think", onset("think", "th3", i, 2.7 + 1.5 * i) + 0.05), 0.16, 1700)
# human voice: each AI-ism tagged on the page
v2, v3 = cue("voice", "vo2")["start"], cue("voice", "vo3")["start"]
t_slogan = onset("voice", "vo2", 1, 1.4) + 0.5
for when in (t_slogan, t_slogan + 1.9, onset("voice", "vo2", 2, 4.8) - 0.05, onset("voice", "vo2", 3, 5.8) + 0.9, onset("voice", "vo3", 0, 0) + 1.1):
    tick(at("voice", when + 0.1), 0.18, 1400)
clicks = sosfilt(butter(2, [900, 7000], "band", fs=SR, output="sos"), clicks)

MUSIC_GAIN = 10 ** (-19 / 20)  # bed sits well under the voice
mix = music * MUSIC_GAIN + vo[:, None] + clicks[:, None] * 0.5
fade = np.clip((DUR + 0.05 - t) / 0.4, 0, 1)
mix *= fade[:, None]
mix /= max(1.0, np.abs(mix).max() / 0.97)
sf.write(out / "mix.wav", mix.astype(np.float32), SR, subtype="FLOAT")

# ---------------------------------------------------------------- subtitles
def ts(x):
    ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

def two_lines(s, width=44):
    if len(s) <= width:
        return s
    words = s.split(); best = None
    for i in range(1, len(words)):
        a, b = " ".join(words[:i]), " ".join(words[i:])
        score = max(len(a), len(b))
        if best is None or score < best[0]:
            best = (score, a + "\n" + b)
    return best[1]

cues = []
for ln in TL["lines"]:
    s, a, b = ln["sub"], ln["start"], ln["end"]
    if len(s) > 80:  # split long lines at the punctuation nearest the middle
        cands = [i for i, ch in enumerate(s) if ch in ".,:;?—" and 20 < i < len(s) - 15]
        if cands:
            i = min(cands, key=lambda i: abs(i - len(s) / 2)) + 1
            mid = a + (b - a) * i / len(s)
            cues += [(a, mid, s[:i].strip()), (mid, b, s[i:].strip())]
            continue
    cues.append((a, b, s))
with open(out / "subs.srt", "w") as f:
    for n, (a, b, s) in enumerate(cues, 1):
        nxt = cues[n][0] if n < len(cues) else b + 1
        f.write(f"{n}\n{ts(a)} --> {ts(min(b + 0.15, nxt - 0.04))}\n{two_lines(s)}\n\n")
print("mix", round(len(mix) / SR, 2), "s;", len(cues), "subtitle cues")
