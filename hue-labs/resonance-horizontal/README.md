# Hue Labs: Human × AI Resonance (horizontal, 16:9)

A 3:08 explainer that extends the original vertical "Hue Resonance" teaser. It keeps
the same look (white field, purple human network, blue AI lattice, waves, Inter + mono)
and adds depth: five worked examples of where AI explanation could go *beyond* what
today's assistants already do (analogies, bullet points, the occasional diagram).

**Deliverable:** `Hue-Resonance-Horizontal.mp4`: 1920×1080, 30 fps, H.264 + AAC, -16 LUFS,
English soft subtitles (mov_text).

## Story

| # | Scene | Point |
|---|-------|-------|
| 1 | Human × AI | AI can answer anything, but an answer ≠ understanding |
| 2 | Wall of text | A real chat answer streams in: correct, complete, not understood (0 diagrams, 0 examples, 0 checks) |
| 3 | The channel | The bottleneck is the text channel, not intelligence. Hypothesis: adapt *how* AI explains → up to 50× faster understanding (labelled as a research target to be tested) |
| 4 | 01 Human voice | Make the AI-isms disappear: a typical answer to "weather vs. climate?" gets its flattery, filler, clichés, list reflex, hedge and sign-off tagged (7 found) and struck out; what is left is a 23-word answer that sounds like a person who knows the subject |
| 5 | 02 Visible math | Time dilation: instead of handing over γ = 1/√(1 − v²/c²), a light clock at rest and one moving at 0.6c tick side by side (10 vs. 8 ticks); the light's diagonal path forms a triangle and the formula falls out of Pythagoras |
| 6 | 03 Living code | A one-line recursive quicksort is explained by running it on [5, 2, 8, 1, 9, 3, 7]: pivot, smaller-left, bigger-right, recurse, sorted; every step is labelled with, and highlighted in, the code that does it |
| 7 | 04 Deconstruction | Why the sky is blue, as a causal chain: sunlight carries every colour → air scatters blue ≈ 5× more than red (λ⁻⁴) → blue reaches you from every direction → at sunset light crosses ≈ 38× more air, blue is scattered away, red is left |
| 8 | 05 Mind-fit | One idea (entropy) shaped for different minds: a 10-year-old (the messy room), a physicist (S = k_B ln Ω), ADHD-friendly (three short steps, one at a time), dyslexia-friendly (cream background, wide spacing, read aloud). Adapts to prior knowledge and attention, not to "learning styles" |
| 9 | Resonance | Human voice, visible math, living code, deconstruction and mind-fit turn dissonance into resonance |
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
  and soft UI ticks, and writes the subtitles.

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
