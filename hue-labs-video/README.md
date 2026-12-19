# Hue Labs — The Human Understanding Gap

60-second horizontal research film (1920×1080, 16:9).

**Deliverables** (`dist/`)

| File | |
|---|---|
| `hue-labs-the-human-understanding-gap.mp4` | H.264 High, 60 fps, AAC 48 kHz stereo, −14 LUFS, ~12 MB, burned-in subtitles |
| `hue-labs-the-human-understanding-gap.srt` | Sidecar English subtitles (same timings) |

## Structure

| Time | Scene | On screen |
|---|---|---|
| 0–10 s | 01 · Problem | SENT vs RECEIVED: the AI types an accurate explanation of entropy; each word crosses to the person as a signal packet. Everyday words decode, the key terms break apart into "?" gaps. Accuracy bar full, understanding bar almost empty — *the gap*. Title: *The Human Understanding Gap* |
| 10–22 s | 02 · Impact | Three side-by-side cards, each *AI explains* (accurate ✓) → *Understood as* (misread ✗) → consequence: student (area grows with the square of the side → "double the side, double the area"), patient ("every 8 hours" → "3 during the day"), professional (overlapping intervals → "B is better"). Ends on *ACCURATE ≠ UNDERSTOOD* |
| 22–36 s | 03 · What if | AI → adaptive layer → person, with a feedback lane back from the person. The layer reads the receiver, then re-expresses the same idea five ways (visual, example, simulation, abstraction, prior knowledge); the person's network becomes coherent |
| 36–50 s | 04 · Hypothesis | Two signals phase-lock (with a Lissajous phase portrait), fold into a feedback loop; four potential research dimensions. Labelled "A hypothesis to test — not an established finding." |
| 50–60 s | 05 · Question | Two interconnected signals, the research question, the Hue Labs mark |

No statistics or experimental results are shown; meters are qualitative.

## How it is made

Everything is generated from code in this folder; nothing is stock.

- `src/anim.js` — deterministic canvas animation: `draw(t)` paints any frame as a pure function of time.
- `src/timeline.js` — generated word-level narration cues; animation and subtitles are keyed to the spoken words.
- `tools/vo.py` — narration with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (local neural TTS, voice `af_heart`). Text is phonemized with [misaki](https://github.com/hexgrad/misaki), the G2P Kokoro was trained with; kokoro-onnx's default raw-espeak phonemes sound flat and mispronounce words. Word timings come from PocketSphinx forced alignment.
- `tools/timeline.py` — places the lines on the 60 s timeline, writes subtitle chunks and the SRT.
- `tools/audio.py` — fully synthesized score and sound design (ambient chord bed, transmission/fragmentation glitches, a beating pair of tones that slows into unison as the waves synchronize), narration ducking.
- `tools/render.cjs` — headless Chromium (Playwright) frame renderer.
- `tools/build.sh` — runs everything and encodes the MP4 (two-pass loudness normalization).

Fonts: Inter, Inter Display and JetBrains Mono (SIL Open Font License), bundled in `src/fonts`.

## Rebuild

Requirements: Python 3 with `kokoro-onnx misaki spacy num2words soundfile scipy pocketsphinx` plus the spaCy model `en_core_web_sm`, Node with `playwright` (Chromium), `ffmpeg`.

```bash
# Kokoro model files (from the kokoro-onnx GitHub releases)
mkdir -p ~/kokoro && cd ~/kokoro
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
cd -

KOKORO_DIR=~/kokoro FPS=60 CRF=16 ./tools/build.sh
```

Preview single frames: `node tools/render.cjs stills /tmp/stills 4.2 18.6 57.5`.

To swap in an official Hue Labs logo, replace the mark drawn at the end of `scene5()` in `src/anim.js`.
