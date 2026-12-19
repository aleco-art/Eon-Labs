# Hue Labs — The Illusion of Understanding

60-second horizontal research film (1920×1080, 16:9) for Instagram, YouTube and presentations.

**The message.** There is a gap between AI and human understanding: an AI explanation can feel complete while the person has not built the understanding for themselves. Hue Labs wants to close that gap, not with AI that thinks for us, but with AI that makes us smarter.

The film follows that arc: name the gap, show why it stays hidden, show how it could be closed, ask the open question, and state the mission. It uses no subject-matter example: the diagrams show understanding itself, so nothing pulls attention away from the message.

**Deliverables** (`dist/`)

| File | |
|---|---|
| `hue-labs-the-illusion-of-understanding.mp4` | H.264 High, 60 fps, AAC 48 kHz stereo, −14 LUFS, burned-in subtitles |
| `hue-labs-the-illusion-of-understanding.srt` | Sidecar English subtitles (same timings) |

## Structure

### Visual system

- **One recurring diagram.** An abstract five-idea concept map appears in every scene. The gap is always the same two connections: the lower path the person never built.
- **Colour carries meaning:**
  - blue is what the AI explanation lends;
  - violet is the person's own understanding;
  - a dashed grey-violet line is a connection that is not there.
- **One focal point at a time.** Each visual fully leaves before the next arrives, and nothing moves unless its meaning changes. There are no particles, glows or idle rotation.
- **Quiet chrome.** The top line holds only the wordmark, the scene number and the integrity note. Subtitles sit in a fixed band at the bottom.

| Time | Scene | On screen |
|---|---|---|
| 0–10 s | 01 · The feeling of understanding | An AI explanation streams in, shown as lines of text with its key ideas in blue. Each key idea travels into the map "Your understanding", and its links light up in blue: *feels complete*. |
| 10–22 s | 02 · The gap | The explanation is gone and the map moves to the centre. A *new situation* appears. The map reaches it with blue, borrowed links. Then the blue drains away: the person's own links turn violet, the lower path is left as dashed outlines, and the new situation can no longer be reached (✕). The map then sits beside **AI explanation**, which is fully connected, with the two missing links marked: *The gap: two connections you never built*. |
| 22–34 s | 03 · Why the gap stays hidden | Recognition → Comprehension → Application are shown as three versions of the same map: the ideas only; the ideas connected; the connected map reaching a new situation. A "fluent explanation" panel then sweeps over all three and fills in what each is missing, so they look identical. |
| 34–45 s | 04 · Closing the gap | A four-step rail follows the narration: Identify, Challenge, Develop, Apply. The AI marks the gap on the person's map (*The gap · 2 missing links*). It then asks instead of telling: *Before I explain: what do you think is missing here?* The person builds the missing links in violet (*✓ Gap closed · built by you*), and the map reaches the new situation (✓). |
| 45–60 s | 05 · Our mission | The question is set word by word as it is spoken: *How do we know when we truly understand?* Then come two maps, **AI** (blue) and **Human** (violet, with its gap), with a dashed bracket marking *the gap*. Narration: "At Hue Labs, we want to close that gap." The human map's missing links fill in, the bracket closes, and the two maps converge into the two pillars of the Hue Labs mark. The mission is set word by word: *Not AI that thinks for us, but AI that makes us smarter.* Then come the wordmark and *Exploring Human–AI Resonance.* |

### Narration

1. Have you ever read an AI-generated explanation and felt that you understood something completely?
2. But when you encounter a new situation that requires applying that knowledge, you may discover that your understanding was incomplete.
3. This is the gap between AI and human understanding.
4. Recognizing information, understanding its underlying principles and applying those principles are different cognitive achievements.
5. A fluent explanation can sometimes make these differences difficult to notice.
6. What if artificial intelligence could identify gaps in our understanding, challenge our assumptions and help us develop knowledge that we can actually use?
7. How do we know when we truly understand?
8. At Hue Labs, we want to close that gap.
9. Not AI that thinks for us, but AI that makes us smarter.

The question and the last line are set on screen as titles, so they are not repeated in the burned-in subtitle band. Both are in the SRT.

### Integrity notes

- The maps are labelled as conceptual illustrations, not neural models.
- The interaction in scene 4 is labelled hypothetical: a potential approach that needs empirical evaluation.
- No statistics, studies or results are shown or implied.
- The film does not claim that AI reduces understanding in general: it says an explanation *can* make the gap hard to notice.
- The mission is stated as an aim ("we want to close that gap"), not as a demonstrated result.

## How it is made

Everything is generated from code in this folder; nothing is stock.

- `src/anim.js` — deterministic canvas animation: `draw(t)` paints any frame as a pure function of time.
- `src/timeline.js` — generated word-level narration cues; animation and subtitles are keyed to the spoken words.
- `tools/vo.py` — narration with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (local neural TTS, voice `af_heart`), phonemized with [misaki](https://github.com/hexgrad/misaki). Word timings come from PocketSphinx forced alignment.
- `tools/timeline.py` — places the lines on the 60 s timeline, writes subtitle chunks and the SRT.
- `tools/audio.py` — fully synthesized score and sound design:
  - a soft ambient chord bed;
  - a slight minor-second rub when the gap is revealed and when it is identified;
  - two beating tones that slow into unison as the understanding becomes coherent;
  - a resolving swell as the AI and human maps meet in the mark;
  - narration ducking, deepest under the mission lines.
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

Preview single frames: `node tools/render.cjs stills /tmp/stills 6.8 17.6 20.2 33.0 40.2 44.3 46.9 50.4 57.0`.
