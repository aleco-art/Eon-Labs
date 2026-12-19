# Hue Labs — The Illusion of Understanding

60-second vertical research film (1080×1920, 9:16) for Instagram.

**Deliverables** (`dist/`)

| File | |
|---|---|
| `hue-labs-the-illusion-of-understanding.mp4` | H.264 High, 60 fps, AAC 48 kHz stereo, −14 LUFS, burned-in subtitles |
| `hue-labs-the-illusion-of-understanding.srt` | Sidecar English subtitles (same timings) |

## Structure

| Time | Scene | On screen |
|---|---|---|
| 0–10 s | 01 · Perception | A person asks: *Why do heavier objects fall at the same rate as lighter objects in a vacuum?* The AI answers clearly and correctly (a = F/m = mg/m = g). Information streams from the AI lattice into the concept network "Your understanding", whose links all light up: *feels complete ✓* |
| 10–22 s | 02 · The test | The explanation is gone. A vacuum chamber: two spheres of equal size, 1 kg and 5 kg, 2.0 m drop. The person predicts "5 kg sphere"; both land together (t = 0.64 s, shown at ×3 slow motion with strobe ghosts). Back to the network: the MASS → INERTIA → ACCELERATION links were never there; what remains is *heavier → more force → faster* |
| 22–34 s | 03 · The cognitive gap | Recognition → Comprehension → Application as three structures: isolated familiar items, a connected network, a network that reaches a new case. In the example: seen it ✓, can explain why ?, can predict a new case ✗. A "fluent explanation" layer then makes all three look identical |
| 34–49 s | 04 · Rethinking AI communication | Predict → Simulate → Diagnose → Explain → New case. The AI asks for a prediction first, runs the simulation, names the misconception, explains the principle (force and inertia both scale with mass, so a = g), then poses a new case: a hammer and a feather on the Moon (g = 1.62 m/s², 1.6 m, real time, 1.41 s). The network reorganizes; the person predicts "same time" without hints |
| 49–60 s | 05 · The research question | Two networks with the same outline: one with gaps inside, one connected. *How do we know when we truly understand?* → HUE LABS · Exploring Human–AI Resonance |

### Scientific notes

- Free fall is computed exactly: d(τ) = ½·g·τ² from rest, τ = physical time; on screen τ is scaled by the stated slow-motion factor. Strobe ghosts are at equal physical time steps, so their spacing grows.
  - Earth: g = 9.81 m/s², H = 2.0 m → t = 0.639 s.
  - Moon: g = 1.62 m/s², H = 1.6 m → t = 1.405 s.
- Forces shown: F = mg = 9.8 N (1 kg) and 49 N (5 kg). The arrows are proportional to mass; the acceleration arrows are equal.
- The interaction is labelled as a hypothetical example.
- Networks are labelled as conceptual, not neural.
- The adaptive approach is labelled as a potential approach that needs empirical evaluation.
- No statistics, studies or results are shown or implied.

## How it is made

Everything is generated from code in this folder; nothing is stock.

- `src/anim.js` — deterministic canvas animation: `draw(t)` paints any frame as a pure function of time.
- `src/timeline.js` — generated word-level narration cues; animation and subtitles are keyed to the spoken words.
- `tools/vo.py` — narration with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (local neural TTS, voice `af_heart`), phonemized with [misaki](https://github.com/hexgrad/misaki). Word timings come from PocketSphinx forced alignment.
- `tools/timeline.py` — places the lines on the 60 s timeline, writes subtitle chunks and the SRT.
- `tools/audio.py` — fully synthesized score and sound design:
  - a soft ambient chord bed;
  - a slight minor-second rub and detuning when the gaps are revealed and when the misconception is named;
  - two beating tones that slow into unison as the understanding becomes coherent;
  - narration ducking.
- `tools/render.cjs` — headless Chromium (Playwright) frame renderer.
- `tools/build.sh` — runs everything and encodes the MP4 (two-pass loudness normalization).

Fonts: Inter, Inter Display and JetBrains Mono (SIL Open Font License), bundled in `src/fonts`.

## Rebuild

Requirements:
- Python 3 with `kokoro-onnx misaki spacy num2words soundfile scipy pocketsphinx`, plus the spaCy model `en_core_web_sm`;
- Node with `playwright` (Chromium);
- `ffmpeg`.

```bash
# Kokoro model files (from the kokoro-onnx GitHub releases)
mkdir -p ~/kokoro && cd ~/kokoro
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
cd -

KOKORO_DIR=~/kokoro FPS=60 CRF=16 ./tools/build.sh
```

Preview single frames: `node tools/render.cjs stills /tmp/stills 5.8 18.6 46.9 59.5`.
