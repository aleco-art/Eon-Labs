# Hue Labs: Human × AI Resonance (horizontal, 16:9)

A 2:35 explainer that extends the original vertical "Hue Resonance" teaser. It keeps
the same look (white field, purple human network, blue AI lattice, waves, Inter + mono)
and adds depth: five worked examples of how AI could explain complex ideas so they are
understood much faster than with a wall of text.

**Deliverable:** `Hue-Resonance-Horizontal.mp4`: 1920×1080, 30 fps, H.264 + AAC, -16 LUFS,
English soft subtitles (mov_text).

## Story

| # | Scene | Point |
|---|-------|-------|
| 1 | Human × AI | AI can answer anything, but an answer ≠ understanding |
| 2 | Wall of text | A real chat answer streams in: correct, complete, not understood (0 diagrams, 0 examples, 0 checks) |
| 3 | The channel | The bottleneck is the text channel, not intelligence. Hypothesis: adapt *how* AI explains → up to 50× faster understanding (labelled as a research target to be tested) |
| 4 | 01 Structure | Fourier transform: an integral vs. a signal splitting into pure waves and its spectrum |
| 5 | 02 Representation | 90%-accurate test: Bayes formula vs. 1,000 people → ≈ 1 in 10. Evidence: doctors 21% → 87% correct after learning natural frequencies (Gigerenzer et al., 2007) |
| 6 | 03 Analogy | Gradient descent: formula vs. a learner stepping downhill in fog, with hiker / chef / musician framings |
| 7 | 04 Interaction | Growth rate r: dragging a slider from 0.9 to 1.1 turns 0.005× into 117× after 50 steps |
| 8 | 05 Feedback | The teaching loop: quick check → misconception spotted (base-rate neglect) → re-explained → understood |
| 9 | Resonance | The five levers turn dissonance into resonance |
| 10 | Potential impact | Medicine, education, engineering, decisions |
| 11 | Close + logo | "Not just correct. Understood." |

## How it is built

Everything is generated from code, so it can be edited and re-rendered.

- `script.json`: narration lines (spoken text + subtitle text), scene order, pauses.
- `tts.py`: narration with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (voice `af_heart`), runs locally;
  writes per-line clips and `timeline.json` (scene/line timings + detected phrase onsets).
- `index.html` + `src/*.js`: canvas renderer. Each frame is a pure function of time,
  synced to the narration cues. Open `index.html?play` (served over http) to preview.
- `render.mjs`: renders all frames with headless Chromium (parallel workers) → H.264.
- `audio.py`: places the narration, synthesizes the ambient pad (ducked under the voice)
  and UI clicks, and writes the subtitles.

### Rebuild

```bash
python -m venv .venv && .venv/bin/pip install kokoro-onnx soundfile scipy
# model files from the kokoro-onnx GitHub release "model-files-v1.0":
#   kokoro-v1.0.onnx, voices-v1.0.bin  -> ./models
.venv/bin/python tts.py models build/vo && cp build/vo/timeline.json .
.venv/bin/python audio.py build/vo build
node render.mjs build/frames 4          # needs the playwright package + Chromium
ffmpeg -i build/frames/video.mp4 -i build/mix.wav -i build/subs.srt \
  -map 0:v -map 1:a -map 2:s -c:v copy -af loudnorm=I=-16:TP=-1.5:LRA=11 \
  -c:a aac -b:a 192k -c:s mov_text -movflags +faststart Hue-Resonance-Horizontal.mp4
```

`node snap.mjs <dir> 12.5 40` renders single stills for quick review.
