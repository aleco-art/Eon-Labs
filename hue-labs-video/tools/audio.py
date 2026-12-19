"""Sound design + mix for the 60 s film.

Everything is synthesized here (no samples): an ambient chord bed, soft
computational textures, and event sounds placed on the exact animation cues
exported by the renderer (cues.json) and the word-aligned narration
(timeline.json). The narration ducks the music; the master is loudness-
normalized afterwards with ffmpeg.

usage: python3 tools/audio.py <build_dir>   → <build_dir>/mix.wav (48 kHz stereo)
"""
import json, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly

B = sys.argv[1].rstrip('/') + '/'
SR, DUR = 48000, 60.0
N = int(SR * DUR)
cues = json.load(open(B + 'cues.json'))
tl = json.load(open(B + 'timeline.json'))
T = cues['T']
rng = np.random.default_rng(7)

music = np.zeros((N, 2)); sfx = np.zeros((N, 2)); vo = np.zeros((N, 2))

def note(name):
    names = {'C': -9, 'C#': -8, 'D': -7, 'D#': -6, 'E': -5, 'F': -4, 'F#': -3, 'G': -2, 'G#': -1, 'A': 0, 'A#': 1, 'B': 2}
    return 440.0 * 2 ** ((names[name[:-1]] + 12 * (int(name[-1]) - 4)) / 12)

def sos_lp(f, o=2): return butter(o, f, 'low', fs=SR, output='sos')
def sos_hp(f, o=2): return butter(o, f, 'high', fs=SR, output='sos')
def sos_bp(a, b, o=2): return butter(o, [a, b], 'band', fs=SR, output='sos')

def add(buf, sig, t, pan=0.0, gain=1.0):
    """mix mono sig into stereo buf at time t (constant-power pan, -1..1)"""
    i = int(round(t * SR))
    if i >= N or i + len(sig) <= 0: return
    s0 = max(0, -i); sig = sig[s0:]; i = max(i, 0); n = min(len(sig), N - i)
    th = (pan + 1) * np.pi / 4
    buf[i:i + n, 0] += sig[:n] * np.cos(th) * gain
    buf[i:i + n, 1] += sig[:n] * np.sin(th) * gain

def tvec(d): return np.arange(int(d * SR)) / SR
def sm(*xs):
    out = np.zeros(max(len(x) for x in xs))
    for x in xs: out[:len(x)] += x
    return out

def tone(f, d, partials=((1, 1),), tau=0.5, att=0.004, detune=0.0):
    t = tvec(d); s = np.zeros_like(t)
    for k, a in partials:
        s += a * np.sin(2 * np.pi * f * k * (1 + detune) * t + rng.uniform(0, 6.28))
    env = np.minimum(1, t / att) * np.exp(-t / tau)
    return s * env

def glass(f, d=1.6, tau=0.55):   return tone(f, d, ((1, 1), (2, .25), (3.01, .08)), tau)
def mallet(f, d=0.8, tau=0.22):  return sosfilt(sos_lp(2400), tone(f, d, ((1, 1), (3.99, .18), (9.1, .04)), tau))
def bell(f, d=4.0):
    t = tvec(d); s = np.zeros_like(t)
    for k, a, tau in ((1, 1, 1.6), (2.76, .45, .9), (5.4, .22, .5), (8.93, .08, .3)):
        s += a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / tau)
    return s * np.minimum(1, t / .003)
def click(d=0.012, f0=3500, f1=9000):
    n = rng.standard_normal(int(d * SR)) * np.exp(-tvec(d) / (d / 5))
    return sosfilt(sos_bp(f0, f1), n)
def blip(f, d=0.05, crush=0):
    t = tvec(d); s = np.sin(2 * np.pi * f * t * (1 - .35 * t / d)) * np.exp(-t / (d / 3)) * np.minimum(1, t / .002)
    if crush: s = np.round(s * crush) / crush
    return s
def pluck_muted(f, d=0.35): return sosfilt(sos_lp(1200), tone(f, d, ((1, 1), (2, .3)), .09))
def whoosh(d, f0, f1, peak=.5):
    n = rng.standard_normal(int(d * SR)); t = tvec(d); out = np.zeros_like(n); seg = 1024
    for i in range(0, len(n), seg):
        u = i / len(n); fc = f0 * (f1 / f0) ** u
        out[i:i + seg] = sosfilt(sos_bp(max(60, fc * .7), min(18000, fc * 1.4)), n[max(0, i - 2048):i + seg])[-len(n[i:i + seg]):]
    env = np.sin(np.pi * np.minimum(1, t / d)) ** 2 * np.where(t / d < peak, 1, 1)
    return out * env
def swell(freqs, d, att, rel, lp=1800, amp=1.0):
    t = tvec(d); s = np.zeros_like(t)
    for f in freqs:
        for det in (-.0012, .0012):
            s += np.sin(2 * np.pi * f * (1 + det) * t + rng.uniform(0, 6.28)) + .25 * np.sin(4 * np.pi * f * (1 + det) * t)
    env = np.minimum(1, t / att) * np.minimum(1, np.maximum(0, (d - t) / rel))
    return sosfilt(sos_lp(lp), s * env) * amp / max(1, len(freqs))

# ------------------------------------------------------------------ music bed
CHORDS = [  # (start, end, bass, upper voices) — soft, open voicings
    (0.0, 10.4, 'D2', ['A3', 'C#4', 'E4', 'F#4']),        # Dmaj9: calm, precise
    (10.0, 16.4, 'B1', ['F#3', 'B3', 'C#4', 'D4']),       # Bm(add9): pensive
    (16.0, 22.4, 'G1', ['B3', 'D4', 'F#4', 'C#5']),       # Gmaj7(#11): unresolved consequences
    (22.0, 28.6, 'E2', ['G3', 'B3', 'D4', 'F#4']),        # Em9: the question opens
    (28.2, 34.6, 'A1', ['E3', 'A3', 'B3', 'E4']),         # Asus2: adaptation in progress
    (34.2, 36.6, 'D2', ['F#3', 'A3', 'C#4', 'E4']),       # Dmaj9: coherence
    (36.2, 43.2, 'G1', ['B3', 'D4', 'F#4', 'A4']),        # Gmaj9: resonance
    (42.8, 46.8, 'B1', ['D4', 'E4', 'F#4', 'A4']),        # Bm11
    (46.4, 50.6, 'A1', ['D4', 'E4', 'A4', 'B4']),         # Asus: anticipation
    (50.2, 60.0, 'D2', ['A2', 'F#3', 'A3', 'E4', 'C#5']), # Dmaj9: the question, the resolution
]
t_all = np.arange(N) / SR
pad = np.zeros((N, 2))
for k, (a, b, bass, ups) in enumerate(CHORDS):
    i0, i1 = int(a * SR), min(N, int(b * SR)); tt = t_all[i0:i1] - a; d = b - a
    fade_in = 1.6 if k else 1.2
    env = np.minimum(1, tt / fade_in) * np.minimum(1, np.maximum(0, (d - tt) / 1.4))
    if b >= 60: env = np.minimum(1, tt / fade_in) * np.clip((60 - .2 - (a + tt)) / 3.2, 0, 1) ** 1.5
    for j, nm in enumerate(ups):
        f = note(nm)
        for ch, det in ((0, -.0015), (1, .0015)):
            wob = 1 + .0009 * np.sin(2 * np.pi * (.13 + .05 * j) * (a + tt) + j)
            # fragmentation in scene 1: the bed slowly drifts out of tune, then recovers
            if a == 0.0: wob = wob * (1 + .006 * np.clip(((a + tt) - T['send']) / 2.0, 0, 1) * np.sin(2 * np.pi * (.7 + .3 * j) * (a + tt)) * np.clip((9.8 - (a + tt)) / 1.0, 0, 1))
            ph = 2 * np.pi * np.cumsum(f * (1 + det) * wob) / SR + j
            v = np.sin(ph) + .22 * np.sin(2 * ph) + .06 * np.sin(3 * ph)
            amp = (.7 + .3 * np.sin(2 * np.pi * (.07 + .031 * j) * (a + tt) + 1.3 * j))
            pad[i0:i1, ch] += v * amp * env * .16
    fb = note(bass)
    pad[i0:i1, :] += (np.sin(2 * np.pi * fb * tt) * env * .22)[:, None]
pad = np.stack([sosfilt(sos_lp(1600), pad[:, c]) for c in (0, 1)], 1)
music += pad

# gentle air: filtered noise, very low
air = sosfilt(sos_bp(1800, 7000), rng.standard_normal(N)) * .012
music += np.stack([air, np.roll(air, 977)], 1)

# sparse computational arpeggio (scenes 3–4), chord tones, soft
step = 0.3125  # 96 bpm eighths
for i, t in enumerate(np.arange(24.0, 49.4, step)):
    if rng.random() < .45: continue
    ch = [c for c in CHORDS if c[0] <= t < c[1]][-1]
    f = note(rng.choice(ch[3])) * 2
    add(music, glass(f, 1.0, .28), t, pan=rng.uniform(-.6, .6), gain=.045 * (1 if t < 47 else .5))

# ------------------------------------------------------------------ scene 1
add(sfx, glass(note('D5')), .3, 0, .10)
for j, nm in enumerate(['F#5', 'A5', 'C#6']): add(sfx, glass(note(nm), 1.2, .35), .6 + j * .14, (j - 1) * .4, .06)
for j, nm in enumerate(['A5', 'C#6', 'E6', 'F#6', 'A6']): add(sfx, glass(note(nm), .8, .2), .95 + j * .07, (j - 2) * .3, .035)
for j in range(7): add(sfx, pluck_muted(note(['D4', 'F#4', 'A4', 'E4', 'B3', 'D4', 'A3'][j])), .8 + j * .17, rng.uniform(-.5, .5), .07)
for n in range(1, 7):  # the AI's computation pulse (scene 1 only)
    add(sfx, sm(blip(1760, .03) * .5, click(.01, 1500, 5000) * .3), n / .7, 0, .03)
for t in sorted(x for x in cues['typing'] if x is not None):  # explanation typed
    add(sfx, click(.008, 4000, 11000), t, rng.uniform(-.25, .25), .05)
add(sfx, glass(note('A5'), 1.6, .5), T['accurate'], .2, .09)
add(sfx, glass(note('D6'), 2.0, .6), T['accurate'] + .09, .3, .08)
for f in cues['words']:  # each word crosses the channel as a packet, then decodes (or breaks apart) on arrival
    pan = .25 + f['x'] / 960 * .45
    add(sfx, blip(rng.uniform(1500, 2600), .035) * .6, f['tf'], 0, .04)
    if f['lost']:
        add(sfx, blip(rng.uniform(700, 1500), .06, crush=5), f['tf'] + f['dur'] + .05, pan, .05)
        add(sfx, blip(rng.uniform(400, 900), .08, crush=3), f['tf'] + f['dur'] + .3, pan, .04)
    else:
        add(sfx, pluck_muted(rng.choice([note('D4'), note('E4'), note('G#3'), note('C4')])), f['tf'] + f['dur'], pan, .06)
add(sfx, swell([note('D3'), note('D#3')], 2.6, 1.0, 1.4, 700), T['nothing'] - .2, 0, .22)   # hollow, slightly dissonant
for t0 in (9.45, 21.4, 35.55, 49.6):
    add(sfx, whoosh(1.1, 300, 3000), t0, 0, .05)

# ------------------------------------------------------------------ scene 2
S2 = cues['s2']
for k in range(3):
    add(sfx, sm(click(.014, 1800, 6000) * .7, blip(1320, .05) * .4), S2['in'][k] + .05, (k - 1) * .5, .08)
    for t0, n in ((S2['ai'][k], 32), (S2['und'][k], 30)):   # rows typed
        for i in range(n): add(sfx, click(.006, 4500, 11000), t0 + .1 + .65 * i / n, (k - 1) * .5, .03)
    add(sfx, glass(note(['A5', 'B5', 'C#6'][k]), 1.0, .3), T['accuracy'] + k * .12, (k - 1) * .5, .05)   # ✓ accurate
    add(sfx, pluck_muted(note(['F4', 'E4', 'D#4'][k])), T['mistakes'] + k * .12, (k - 1) * .5, .09)     # ✗ misread
ta, tu = S2['ai'], S2['und']
add(sfx, mallet(note('A4')) * .7, ta[0] + .8, -.5, .08)                                  # squares: grid of four
add(sfx, swell([note('F4')], .9, .2, .6, 900), tu[0] + .25, -.5, .14)                     # ...read as two
for j in range(3): add(sfx, blip(1760, .04) * .6, ta[1] + .3 + j * .15, 0, .04)           # doses every 8 h
for j in range(3): add(sfx, blip(990, .05) * .6, tu[1] + .25 + j * .15, 0, .045)          # ...taken 4 h apart
add(sfx, glass(note('E5'), 1.0, .25), ta[2] + .6, .5, .05)                                # bars with intervals
add(sfx, swell([note('F3')], 1.0, .25, .7, 700), tu[2] + .25, .5, .2)                     # ...a "winner" picked
for t, nm in ((T['edu'], ('E5', 'C#5')), (T['health'], ('D5', 'B4')), (T['dec'], ('C#5', 'A4'))):
    add(sfx, mallet(note(nm[0])), t - .03, -.2, .12); add(sfx, mallet(note(nm[1])), t + .09, .2, .11)
add(sfx, swell([note('G2'), note('D3'), note('C#4')], 3.0, 1.0, 1.6, 900), T['conseq'] - .2, 0, .35)

# ------------------------------------------------------------------ scene 3
t = tvec(1.2); sweep = np.sin(2 * np.pi * np.cumsum(330 * 2 ** (t / 1.2)) / SR) * np.sin(np.pi * t / 1.2) ** 2
add(sfx, sosfilt(sos_lp(2000), sweep), 23.4, 0, .05)
for i in range(3): add(sfx, mallet(note(['B4', 'D5', 'F#5'][i]), .6, .15), T['identify'] - .45 + i * .5, -.3, .07)
add(sfx, whoosh(2.4, 2000, 6000), 25.0, .3, .03)
for i, t0 in enumerate(np.arange(24.8, 28.3, 1 / 7)):   # feedback rising from the person
    add(sfx, blip(900 + 40 * (i % 5), .035) * .7, t0 + .45, .25, .025)
REP0, REPD = cues['REP0'], cues['REPD']
rep_notes = ['E5', 'F#5', 'A5', 'B5', 'C#6']
for r in range(5):
    add(sfx, glass(note(rep_notes[r]), 1.6, .45), REP0 + r * REPD + .02, (r - 2) * .25, .09)
    add(sfx, click(.012, 1500, 6000), REP0 + r * REPD, 0, .04)
for h in cues['hits3']:
    add(sfx, pluck_muted(note(['A3', 'C#4', 'E4', 'F#4', 'A4'][h['r']]) * (1.0 if rng.random() < .7 else 2)), h['t'], rng.uniform(-.4, .4), .06)
coh_t = REP0 + 5 * REPD
add(sfx, swell([note('D3'), note('A3'), note('F#4'), note('C#5')], 3.4, .5, 2.2, 2600), coh_t - .25, 0, .4)
add(sfx, bell(note('A5'), 3.0), coh_t + .05, -.2, .05); add(sfx, bell(note('E6'), 3.0), coh_t + .2, .25, .035)

# ------------------------------------------------------------------ scene 4
def sync(t):
    x = np.clip((t - T['greater']) / (T['cognition'] + .35 - T['greater']), 0, 1)
    return np.where(x < .5, 4 * x ** 3, 1 - (-2 * x + 2) ** 3 / 2)
i0, i1 = int(36.8 * SR), int(44.6 * SR); tt = t_all[i0:i1]
s_ = sync(tt); f_a = note('D4'); f_b = f_a * (1 + .028 * (1 - s_))     # two tones: beating slows into unison
env = np.clip((tt - 36.8) / 1.2, 0, 1) * np.clip((44.6 - tt) / 1.4, 0, 1)
pa = 2 * np.pi * f_a * tt; pb = 2 * np.pi * np.cumsum(f_b) / SR
ta = (np.sin(pa) + .3 * np.sin(2 * pa)); tb = (np.sin(pb) + .3 * np.sin(2 * pb))
sfx[i0:i1, 0] += (ta * .8 + tb * .45) * env * .05
sfx[i0:i1, 1] += (ta * .45 + tb * .8) * env * .05
add(sfx, whoosh(1.6, 400, 2500), 42.5, 0, .04)
for i, t0 in enumerate(np.arange(43.6, 49.6, .6)):   # feedback loop: alternating down (AI) / up (human)
    add(sfx, glass(note('A4') if i % 2 == 0 else note('E5'), .6, .12) * .8, t0, -.45 if i % 2 == 0 else .45, .05)
for i, t0 in enumerate(cues['tiles']):
    add(sfx, glass(note(['D5', 'F#5', 'A5', 'B5'][i]), 1.8, .5), t0 + .05, (-.3, .3, -.3, .3)[i], .08)
    add(sfx, click(.01, 2000, 7000), t0 + .02, 0, .04)

# ------------------------------------------------------------------ scene 5
add(sfx, swell([note('D3'), note('A3')], 2.4, 1.0, 1.2, 1200), 50.0, 0, .12)
add(sfx, whoosh(1.6, 500, 4000), 55.4, 0, .045)
add(sfx, swell([note('D2'), note('D3'), note('A3'), note('F#4')], 3.8, .35, 2.8, 2200), 56.45, 0, .45)
add(sfx, bell(note('D5'), 3.4), 56.6, -.15, .09)
add(sfx, bell(note('A5'), 3.2), 57.1, .2, .05)

# ------------------------------------------------------------------ narration
for key, L in tl['lines'].items():
    y, sr = sf.read(B + L['file'])
    y = resample_poly(y, 2, 1)  # 24k → 48k
    y = sosfilt(sos_hp(75), y)
    y = y / np.sqrt(np.mean(y[np.abs(y) > .02] ** 2)) * .16    # consistent speech level
    add(vo, y, L['start'], 0, 1.0)
# a touch of room so the voice sits with the music
ir_t = tvec(.6); ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t / .12); ir = sosfilt(sos_lp(5000), ir); ir /= np.sqrt(np.sum(ir ** 2))
vo_wet = np.stack([fftconvolve(vo[:, 0], ir)[:N], fftconvolve(vo[:, 1], np.roll(ir, 37))[:N]], 1)
vo = vo + .03 * vo_wet

# ducking: music and SFX dip under the voice (smoothed speech mask)
mask = np.zeros(N)
for L in tl['lines'].values():
    mask[int((L['start'] - .15) * SR):int((L['end'] + .25) * SR)] = 1
k = np.ones(int(.35 * SR)) / int(.35 * SR)
mask = np.convolve(mask, k, 'same')
duck_m = 1 - .6 * mask    # ≈ -8 dB under the voice
duck_s = 1 - .4 * mask    # ≈ -4.5 dB
MUSIC_G, SFX_G = .26, .40  # bed sits well below the narration

# shared hall reverb for music + sfx
ir_t = tvec(2.8); irL = rng.standard_normal(len(ir_t)) * np.exp(-ir_t / .7); irR = rng.standard_normal(len(ir_t)) * np.exp(-ir_t / .7)
irL = sosfilt(sos_lp(6000), irL); irR = sosfilt(sos_lp(6000), irR); irL /= np.sqrt(np.sum(irL ** 2)); irR /= np.sqrt(np.sum(irR ** 2))
lift = 1 + .45 * np.clip((t_all - 49.8) / 1.5, 0, 1)   # no narration in scene 5: let the music open up
bed = MUSIC_G * music * (duck_m * lift)[:, None] + SFX_G * sfx * duck_s[:, None]
wet = np.stack([fftconvolve(bed[:, 0], irL)[:N], fftconvolve(bed[:, 1], irR)[:N]], 1)
mix = bed * .85 + wet * .32 + vo
mix = np.stack([sosfilt(sos_hp(30), mix[:, c]) for c in (0, 1)], 1)
# fade the very end so the last frame is clean
fade = np.clip((DUR - t_all) / .6, 0, 1); mix *= fade[:, None]
peak = np.max(np.abs(mix)); mix = mix / peak * .89
sf.write(B + 'mix.wav', mix.astype(np.float32), SR, subtype='FLOAT')
# stems for review
sf.write(B + 'stem_vo.wav', (vo / peak * .89).astype(np.float32), SR, subtype='FLOAT')
sf.write(B + 'stem_bed.wav', ((bed * .85 + wet * .32) / peak * .89).astype(np.float32), SR, subtype='FLOAT')
print('peak before norm', round(float(peak), 3))
