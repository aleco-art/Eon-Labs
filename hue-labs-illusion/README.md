# Hue Labs — The Illusion of Understanding

60-second horizontal research film (1920×1080, 16:9) for Instagram, YouTube and presentations.

**Deliverables** (`dist/`)

| File | |
|---|---|
| `hue-labs-the-illusion-of-understanding.mp4` | H.264 High, 60 fps, AAC 48 kHz stereo, −14 LUFS, burned-in subtitles |
| `hue-labs-the-illusion-of-understanding.srt` | Sidecar English subtitles (same timings) |

## Structure

Every scene uses the same three-column grid (left 120–600 px, centre 680–1120 px, right 1180–1800 px). Each column has a mono panel header and a hairline, under a shared header: kicker, title and an integrity note. Subtitles sit in a fixed band at the bottom.

| Time | Scene | Left | Centre | Right |
|---|---|---|---|---|
| 0–10 s | 01 · Perception — *The feeling of understanding* | **Conversation.** The question is typed: *Why do heavier objects fall at the same rate as lighter objects in a vacuum?* A correct answer appears word by word, with a typeset derivation a = F/m = mg/m = g; the m's cancel. | **AI model.** A rotating 3D geodesic lattice. | **Your understanding.** A depth-shaded concept network (gravity, mass, force, inertia, acceleration, vacuum). Information streams in from the lattice and every link lights up: *feels complete ✓* |
| 10–22 s | 02 · The unexpected test — *A new situation* | **Prediction.** "Which sphere reaches the ground first?" The person picks "The 5 kg sphere". | **Simulation.** A perspective glass vacuum chamber, 2.0 m with a ruler: two spheres of the same size, 1 kg and 5 kg, released together at ×3 slow motion, with strobe ghosts. | **Height over time.** A chart linked to the chamber: both curves overlap and land at 0.64 s. |
| 17.5–22 s | (reveal) | **Beneath the surface.** "It felt complete. Two links were never formed." The working assumption: *heavier → more force → falls faster*. | **Your understanding** spans the centre and right columns. A scan sweeps the network: | the links that only seemed present become dashed violet stubs with gap markers. MASS → INERTIA → ACCELERATION was never formed. |
| 22–34 s | 03 · The cognitive gap — *Recognition → Comprehension → Application* | **Recognition.** Familiar isolated nodes. "In our example": ✓ recognizes the explanation. | **Comprehension.** The nodes become a connected structure with signals. ✗ can't yet reconstruct the reasoning. | **Application.** The structure bridges to a new situation. ✗ can't yet apply it to a new case. A "fluent explanation" shell then covers all three so they look identical. |
| 34–49 s | 04 · Rethinking AI communication — *A different interaction* | **Interaction.** A stepper: Predict → Simulate → Diagnose ("misconception identified") → Explain → New case. | **Simulation.** The Earth chamber at ×2, then a free-body diagram (9.8 N and 49 N; equal accelerations, 9.8 m/s²). Then a hammer and a feather on the Moon, in real time (g = 1.62 m/s², 1.6 m, 1.41 s). | **Your understanding.** The network reorganizes: the missing links form and reach the new case. The person predicts "same time" without hints: *applied to a new case ✓* |
| 49–60 s | 05 · The research question — *Same outline, different inside* | **Looks complete.** A geodesic network; a scan reveals isolated groups and gaps inside. | **Coherent.** The same outline, with a connected interior and flowing signals. | The question *How do we know when we truly understand?* appears above them. The two networks then fold into the Hue Labs mark (blue and violet pillars) → HUE LABS · Exploring Human–AI Resonance. |

Colour carries meaning throughout:
- electric blue is information supplied or lit by the explanation;
- violet is what the person has built themselves, including the gaps;
- black and grey are neutral structure.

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

- `src/anim.js` — deterministic canvas animation: `draw(t)` paints any frame as a pure function of time. It includes:
  - a small 3D kit (rotation, perspective projection, geodesic icosphere, k-nearest-neighbour graphs, depth-shaded strokes);
  - exact free-fall physics;
  - the chart, free-body and chamber drawings.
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

Preview single frames: `node tools/render.cjs stills /tmp/stills 6.5 16.4 20.5 42.2 59.8`.
