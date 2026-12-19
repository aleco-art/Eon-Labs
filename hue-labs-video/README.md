# Hue Labs — The Human Understanding Gap

60-second vertical research film (1080×1920, 9:16) for Instagram Reels.

**Deliverables** (`dist/`)

| File | |
|---|---|
| `hue-labs-the-human-understanding-gap.mp4` | H.264 High, 60 fps, AAC 48 kHz stereo, −14 LUFS, ~11 MB, burned-in subtitles |
| `hue-labs-the-human-understanding-gap.srt` | Sidecar English subtitles (same timings) |

## Structure

| Time | Scene | On screen |
|---|---|---|
| 0–10 s | 01 · Problem | AI lattice emits an accurate explanation (S = k·ln W); it fragments on the way to the human network. Title: *The Human Understanding Gap* |
| 10–22 s | 02 · Impact | Student (quadratic formula, can't apply it), patient ("every 8 hours" read as "3 during the day"), professional (overlapping uncertainty read as a clear winner) |
| 22–36 s | 03 · What if | An adaptive layer reads the receiver, then re-expresses the same idea five ways (visual, example, simulation, abstraction, prior knowledge); the human network becomes coherent |
| 36–50 s | 04 · Hypothesis | Two signals phase-lock (with a Lissajous phase portrait), fold into a feedback loop; four potential research dimensions. Labelled "A hypothesis to test — not an established finding." |
| 50–60 s | 05 · Question | Two interconnected signals, the research question, the Hue Labs mark |

No statistics or experimental results are shown; meters are qualitative.

## How it is made

Everything is generated from code in this folder; nothing is stock.

- `src/anim.js` — deterministic canvas animation: `draw(t)` paints any frame as a pure function of time.
- `src/timeline.js` — generated word-level narration cues; animation and subtitles are keyed to the spoken words.
- `tools/vo.py` — narration with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (local neural TTS, voice `af_heart`) + PocketSphinx forced alignment.
- `tools/timeline.py` — places the lines on the 60 s timeline, writes subtitle chunks and the SRT.
- `tools/audio.py` — fully synthesized score and sound design (ambient chord bed, transmission/fragmentation glitches, a beating pair of tones that slows into unison as the waves synchronize), narration ducking.
- `tools/render.cjs` — headless Chromium (Playwright) frame renderer.
- `tools/build.sh` — runs everything and encodes the MP4 (two-pass loudness normalization).

Fonts: Inter, Inter Display and JetBrains Mono (SIL Open Font License), bundled in `src/fonts`.

## Rebuild

Requirements: Python 3 with `kokoro-onnx soundfile scipy pocketsphinx`, Node with `playwright` (Chromium), `ffmpeg`.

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
