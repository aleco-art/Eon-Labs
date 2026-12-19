"""Sound design + mix for "The Illusion of Understanding" (60 s).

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
# Soft, open voicings. Consonant while the understanding "feels complete"; a gentle
# minor-second rub and slight detuning when the gaps are revealed (and again at the
# diagnosis); then a gradual resolution as the network becomes coherent.
CHORDS = [  # (start, end, bass, upper voices)
    (0.0, 10.6, 'D2', ['A3', 'C#4', 'E4', 'F#4']),        # Dmaj9: fluent, settled
    (10.2, 18.9, 'B1', ['F#3', 'B3', 'C#4', 'D4']),       # Bm(add9): the test
    (18.5, 22.4, 'G1', ['B3', 'C#4', 'D4', 'F#4']),       # Gmaj7(#11): C#–D rub — the gaps
    (22.0, 28.6, 'E2', ['G3', 'B3', 'D4', 'F#4']),        # Em9: analysis
    (28.2, 34.8, 'A1', ['E3', 'A3', 'B3', 'E4']),         # Asus2: fluency smooths it over
    (34.4, 37.8, 'B1', ['F#3', 'B3', 'D4', 'F#4']),       # Bm: predict, test
    (37.4, 41.0, 'G1', ['B3', 'C#4', 'D4', 'F#4']),       # Gmaj7(#11): misconception named
    (40.6, 43.8, 'E2', ['G3', 'B3', 'D4', 'F#4']),        # Em9: the principle
    (43.4, 47.2, 'A1', ['D4', 'E4', 'A4', 'B4']),         # Asus4: the new case
    (46.8, 55.6, 'D2', ['A3', 'C#4', 'E4', 'F#4']),       # Dmaj9: applied — coherent
    (55.2, 60.0, 'G1', ['D3', 'B3', 'F#4', 'A4']),        # Gmaj9 → the open question
]
t_all = np.arange(N) / SR
def ramp_(x, a, b): return np.clip((x - a) / (b - a), 0, 1)
# detuning amount over time: rises at the reveal and at the diagnosis, then settles
detune = .007 * np.minimum(ramp_(t_all, T['scan0'] + .2, T['scan0'] + 1.4), 1 - ramp_(t_all, 20.9, 22.0)) \
       + .004 * np.minimum(ramp_(t_all, T['diag'], T['diag'] + 1.0), 1 - ramp_(t_all, T['explain'], T['explain'] + 1.2))
pad = np.zeros((N, 2))
for k, (a, b, bass, ups) in enumerate(CHORDS):
    i0, i1 = int(a * SR), min(N, int(b * SR)); tt = t_all[i0:i1] - a; d = b - a
    fade_in = 1.6 if k else 1.2
    env = np.minimum(1, tt / fade_in) * np.minimum(1, np.maximum(0, (d - tt) / 1.4))
    if b >= 60: env = np.minimum(1, tt / fade_in) * np.clip((60 - .2 - (a + tt)) / 3.0, 0, 1) ** 1.5
    for j, nm in enumerate(ups):
        f = note(nm)
        for ch, det in ((0, -.0015), (1, .0015)):
            wob = 1 + .0009 * np.sin(2 * np.pi * (.13 + .05 * j) * (a + tt) + j)
            wob = wob * (1 + detune[i0:i1] * np.sin(2 * np.pi * (.6 + .27 * j) * (a + tt) + 2 * j))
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

# sparse computational arpeggio under scenes 3 and 4 (chord tones, soft)
for i, t in enumerate(np.arange(22.6, 48.6, 0.3125)):
    if rng.random() < .5: continue
    if T['diag'] - .2 < t < T['explain']: continue          # hold back while the misconception is named
    ch = [c for c in CHORDS if c[0] <= t < c[1]][-1]
    f = note(rng.choice(ch[3])) * 2
    add(music, glass(f, 1.0, .28), t, pan=rng.uniform(-.6, .6), gain=.04)

def thud(d=.5):   # soft landing: low sine knock plus a little grit
    t = tvec(d)
    s = np.sin(2 * np.pi * 70 * t * (1 + .6 * np.exp(-t / .03))) * np.exp(-t / .09)
    c = click(.02, 300, 2500) * .25
    s[:len(c)] += c
    return s
def tap():        # a soft UI tap
    return sm(click(.012, 1800, 6000) * .8, blip(1320, .045) * .5)

for t0 in (9.45, 21.55, 34.25, 48.65):          # scene transitions
    add(sfx, whoosh(1.1, 300, 3000), t0, 0, .045)

# ------------------------------------------------------------------ scene 1
add(sfx, glass(note('D5')), .3, 0, .08)
for i, t in enumerate(cues['typing']):            # the question being typed
    if i % 2 == 0: add(sfx, click(.007, 4000, 11000), t, .2 + rng.uniform(-.1, .1), .035)
add(sfx, tap(), T['qEnd'] + .1, .25, .07)          # sent
for i, t in enumerate(cues['answerWords']):        # the answer streams in, fluently
    if i % 3 == 0: add(sfx, blip(rng.uniform(1700, 2600), .03) * .6, t, rng.uniform(-.3, .3), .022)
for n in range(4, 15):                              # the AI lattice's pulse
    if 2.7 < n / .7 < 10.2: add(sfx, sm(blip(1760, .03) * .5, click(.01, 1500, 5000) * .3), n / .7, -.4, .022)
for k, t in enumerate(cues['lit']):                 # each connection lights up
    add(sfx, mallet(note(['D5', 'E5', 'F#5', 'A5', 'B5', 'C#6'][k]), .7, .2), t + .25, (k - 2.5) * .15, .06)
add(sfx, glass(note('A5'), 1.8, .55), T['complete'], -.1, .08)   # "feels complete"
add(sfx, glass(note('D6'), 2.0, .6), T['complete'] + .1, .15, .06)

# ------------------------------------------------------------------ scene 2
add(sfx, whoosh(.9, 600, 4000), T['sim2'] - .2, -.3, .03)
add(sfx, glass(note('B4'), 1.0, .3), T['ask2'], .3, .05)
add(sfx, tap(), T['tap2'], .3, .09)
add(sfx, click(.02, 600, 3000), T['rel2'] - .05, -.3, .06)          # release
add(sfx, thud(), T['land2'], -.3, .30)                               # one sound: both land together
add(sfx, pluck_muted(note('F4')), T['land2'] + .1, .3, .08)          # ✗ prediction
add(sfx, glass(note('B5'), 1.2, .3), T['land2'] + .16, .3, .05)       # ✓ same time
# the reveal: a scan exposes the gaps beneath the apparently complete structure
add(sfx, whoosh(.9, 500, 3000), T['reveal'] + .2, .3, .03)                     # back to the network
t_ = tvec(1.3); sweep = np.sin(2 * np.pi * np.cumsum(420 * 2 ** (t_ / 1.3)) / SR) * np.sin(np.pi * t_ / 1.3) ** 2
add(sfx, sosfilt(sos_lp(2400), sweep), T['scan0'], -.2, .035)
add(sfx, swell([note('D3'), note('D#3')], 3.2, .9, 1.8, 700), T['scan0'] + .25, 0, .24)
for k in range(2): add(sfx, blip(620 - 90 * k, .09, crush=4) * .7, T['scan0'] + .55 + k * .3, (-.3, .25)[k], .03)

# ------------------------------------------------------------------ scene 3
for i, t0 in enumerate(T['col']):
    add(sfx, mallet(note(['B4', 'D5', 'F#5'][i]), .7, .2), t0, (i - 1) * .45, .08)
add(sfx, glass(note('A5'), 1.0, .3), T['marks'], -.45, .05)                       # ✓ seen it
add(sfx, pluck_muted(note('E4')), T['marks'] + .3, 0, .07)                        # ? explain why
add(sfx, pluck_muted(note('C4')), T['marks'] + .6, .45, .08)                      # ✗ new case
add(sfx, swell([note('E5'), note('A5'), note('B5')], 3.4, 1.1, 1.8, 5200), T['veil'] - .2, 0, .10)   # a glossy sheen
for k in range(10): add(sfx, glass(note(['E6', 'B5', 'A5', 'E6', 'F#6'][k % 5]), .6, .14), T['veil'] + .1 + k * .14, rng.uniform(-.6, .6), .018)

# ------------------------------------------------------------------ scene 4
add(sfx, glass(note('F#5'), 1.0, .3), T['s4'] + .25, .3, .05)
add(sfx, tap(), T['tap4a'], .3, .08)
add(sfx, click(.02, 600, 3000), T['rel4a'] - .05, -.4, .06)
add(sfx, thud(), T['land4a'], -.4, .28)
add(sfx, pluck_muted(note('F4')), T['land4a'] + .1, .3, .07)
add(sfx, swell([note('G3'), note('G#3')], 2.4, .6, 1.4, 800), T['diag'] - .1, 0, .14)     # the misconception, named
for k in range(3): add(sfx, blip(700, .07, crush=5) * .6, T['diag'] + .45 + k * .67, (-.3, .25, -.1)[k], .02)
for i in range(3):                                                              # the principle, step by step
    add(sfx, glass(note(['D5', 'F#5', 'A5'][i]), 1.2, .35), T['explain'] + .3 + i * .55, .35, .06)
for k in range(2):                                                              # missing links form
    add(sfx, mallet(note(['E5', 'A5'][k]), .8, .25), T['form0'] + .35 + k * .5, (-.2, .1)[k], .07)
add(sfx, whoosh(1.2, 500, 3500), T['case0'] - .3, 0, .035)
add(sfx, glass(note('E5'), 1.0, .3), T['case0'] + .3, .3, .05)
add(sfx, tap(), T['tap4b'], .3, .08)
add(sfx, click(.02, 600, 3000), T['rel4b'] - .05, -.4, .06)
add(sfx, thud(.45) * .8, T['land4'], -.35, .22)                                  # Moon: same moment
for j, nm in enumerate(['A5', 'C#6', 'E6']): add(sfx, glass(note(nm), 1.6, .45), T['land4'] + .12 + j * .09, .3, .06)
add(sfx, mallet(note('D5'), .9, .3), T['land4'] + .55, .2, .07)                    # new link to the case
# resolution: two tones beat against each other, slowing into unison as understanding becomes coherent
i0, i1 = int((T['diag'] - .2) * SR), int(48.6 * SR); tt = t_all[i0:i1]
x = np.clip((tt - T['explain']) / (T['land4'] + .2 - T['explain']), 0, 1); s_ = np.where(x < .5, 4 * x ** 3, 1 - (-2 * x + 2) ** 3 / 2)
f_a = note('A3'); f_b = f_a * (1 + .03 * (1 - s_))
env = np.clip((tt - tt[0]) / 1.0, 0, 1) * np.clip((48.6 - tt) / 1.4, 0, 1)
pa = 2 * np.pi * f_a * tt; pb = 2 * np.pi * np.cumsum(f_b) / SR
ta_ = (np.sin(pa) + .3 * np.sin(2 * pa)); tb_ = (np.sin(pb) + .3 * np.sin(2 * pb))
sfx[i0:i1, 0] += (ta_ * .8 + tb_ * .45) * env * .04
sfx[i0:i1, 1] += (ta_ * .45 + tb_ * .8) * env * .04

# ------------------------------------------------------------------ scene 5
add(sfx, swell([note('D3'), note('A3')], 2.4, 1.0, 1.2, 1200), 49.2, 0, .10)
t = tvec(1.1); sweep = np.sin(2 * np.pi * np.cumsum(500 * 2 ** (t / 1.1)) / SR) * np.sin(np.pi * t / 1.1) ** 2
add(sfx, sosfilt(sos_lp(2600), sweep), T['verify'] - .1, -.3, .035)                 # checking the inside
add(sfx, pluck_muted(note('C#4')), T['verify'] + .5, -.35, .05)
for k, t0 in enumerate(cues['question']): add(sfx, glass(note(['D5', 'E5', 'F#5', 'A5', 'B5', 'A5', 'F#5', 'E5'][k % 8]), .9, .22), t0, (k - 3.5) * .08, .022)
add(sfx, swell([note('D2'), note('D3'), note('A3'), note('F#4')], 3.4, .4, 2.6, 2200), 57.45, 0, .40)
add(sfx, bell(note('D5'), 3.2), 57.6, -.15, .08)
add(sfx, bell(note('A5'), 3.0), 58.05, .2, .045)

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
duck_m = 1 - .66 * mask   # ≈ -9 dB under the voice
duck_s = 1 - .4 * mask    # ≈ -4.5 dB
MUSIC_G, SFX_G = .24, .30  # bed sits well below the narration

# shared hall reverb for music + sfx
ir_t = tvec(2.8); irL = rng.standard_normal(len(ir_t)) * np.exp(-ir_t / .7); irR = rng.standard_normal(len(ir_t)) * np.exp(-ir_t / .7)
irL = sosfilt(sos_lp(6000), irL); irR = sosfilt(sos_lp(6000), irR); irL /= np.sqrt(np.sum(irL ** 2)); irR /= np.sqrt(np.sum(irR ** 2))
lift = 1 + .4 * np.clip((t_all - 56.0) / 1.2, 0, 1)    # after the last line: let the music open up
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
