# Hue Labs — The Illusion of Understanding

60-second horizontal research film (1920×1080, 16:9) for Instagram, YouTube and presentations.

**Deliverables** (`dist/`)

| File | |
|---|---|
| `hue-labs-the-illusion-of-understanding.mp4` | H.264 High, 60 fps, AAC 48 kHz stereo, −14 LUFS, burned-in subtitles |
| `hue-labs-the-illusion-of-understanding.srt` | Sidecar English subtitles (same timings) |

## Structure

### Visual system

- **One recurring diagram.** A five-concept map (gravity, mass, force, inertia, acceleration) appears in every scene. It has two paths from MASS to ACCELERATION: through FORCE (gravity pulls harder on more mass) and through INERTIA (more mass resists acceleration more). The two cancel. The misconception in the example is a map with only the upper path.
- **Colour carries meaning:**
  - blue is what the explanation lends;
  - violet is the person's own understanding;
  - a dashed grey-violet line is a connection that is not there.
- **One focal point at a time.** Each visual fully leaves before the next arrives, and nothing moves unless its meaning changes. There are no particles, glows or idle rotation.
- **Quiet chrome.** The top line holds only the wordmark, the scene number and the integrity note. Subtitles sit in a fixed band at the bottom.

| Time | Scene | On screen |
|---|---|---|
| 0–10 s | 01 · Perception | The question is typed: *Why do heavier objects fall at the same rate as lighter objects in a vacuum?* A correct answer follows, with its key terms in blue. Each term then travels into the map "Your understanding", and its links light up in blue: *feels complete*. |
| 10–22 s | 02 · The unexpected test | The explanation is gone. Two spheres of the same size, 1 kg and 5 kg, sit in a vacuum chamber with a 2.0 m drop. The person predicts "the 5 kg sphere". The spheres fall at ×3 slow motion, joined by a level line, and both land at t = 0.64 s. Back on the map, the lent blue drains away: the person's own links turn violet, and MASS → INERTIA → ACCELERATION is left as dashed outlines. "It felt complete. Without the explanation, two connections are missing." |
| 22–34 s | 03 · The cognitive gap | Recognition → Comprehension → Application are shown as three versions of the same map: the nodes only; the nodes connected; the connected map reaching a new case. A "fluent explanation" panel then sweeps over all three and fills in what each is missing, so they look identical. |
| 34–49 s | 04 · Rethinking AI communication | A five-step rail runs across the top (Predict, Test, Diagnose, Explain, New case), with one exchange of conversation and one visual at a time. The AI asks for a prediction ("the 5 kg sphere") and runs the test (×2, both land together). It names the assumption ("more force means a faster fall") while the map shows the gaps. It asks what else changes with mass, then explains: 5× the force and 5× the inertia, which cancel. The missing links draw in, marked ×5 on both paths. New case: a hammer and a feather on the Moon. The person answers "same time" without help, and the real-time simulation confirms it (g = 1.62 m/s², 1.6 m, 1.41 s). |
| 49–60 s | 05 · The research question | Two maps with the same silhouette, both lit blue. At "verify", the blue drains from both: one shows gaps inside, the other stays connected. The closing question *How do we know when we truly understand?* appears, then the Hue Labs mark and *Exploring Human–AI Resonance.* |

### Scientific notes

- Free fall is computed exactly: d(τ) = ½·g·τ² from rest, τ = physical time; on screen τ is scaled by the stated slow-motion factor. Strobe ghosts are at equal physical time steps, so their spacing grows.
  - Earth: g = 9.81 m/s², H = 2.0 m → t = 0.639 s.
  - Moon: g = 1.62 m/s², H = 1.6 m → t = 1.405 s.
- The explanation is stated as proportions: five times the mass gives five times the gravitational force and five times the inertia, so a = F/m is unchanged.
- The interaction is labelled as a hypothetical example.
- Networks are labelled as conceptual, not neural.
- The adaptive approach is labelled as a potential approach that needs empirical evaluation.
- No statistics, studies or results are shown or implied.

## How it is made

Everything is generated from code in this folder; nothing is stock.

- `src/anim.js` — deterministic canvas animation: `draw(t)` paints any frame as a pure function of time. It includes the concept map, exact free-fall physics and the drop rigs.
- `src/timeline.js` — generated word-level narration cues; animation and subtitles are keyed to the spoken words.
- `tools/vo.py` — narration with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (local neural TTS, voice `af_heart`), phonemized with [misaki](https://github.com/hexgrad/misaki). Word timings come from PocketSphinx forced alignment.
- `tools/timeline.py` — places the lines on the 60 s timeline, writes subtitle chunks and the SRT.
- `tools/audio.py` — fully synthesized score and sound design:
  - a soft ambient chord bed;
  - a slight minor-second rub when the gaps are revealed and when the misconception is named;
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

Preview single frames: `node tools/render.cjs stills /tmp/stills 6.6 16.0 20.6 31.5 41.8 59.6`.
