# Hue Labs: Human × AI Resonance (horizontal, 16:9)

A 3:27 explainer that extends the original vertical "Hue Resonance" teaser. It keeps
the same look (white field, purple human network, blue AI lattice, waves, Inter + mono)
and argues one thing: the gap between what AI does and what people understand
(**dissonance**) creates real risks. Today's assistants have started to close it, and
Hue Labs wants to go further: let people follow every step, stop and steer the AI, learn
from it, and read what it writes as if a person wrote it.

**Deliverable:** `Hue-Resonance-Horizontal.mp4`: 1920×1080, 30 fps, H.264 + AAC, -16 LUFS,
English soft subtitles (mov_text). Same subtitles as a sidecar: `Hue-Resonance-Horizontal.srt`.

## Story

| # | Scene | Point |
|---|-------|-------|
| 1 | Humans × AI | Millions of people build with AI, and most couldn't say what it actually did |
| 2 | Dissonance | "Build me a booking website for my yoga studio." All you see is "Done! Your site is live." The AI's real log streams by and then is hidden: 47 steps you never saw |
| 3 | Risk 01 · What's running | Which files changed? What data left? What did it just pay for? Each question points at a line in the hidden log |
| 4 | Risk 02 · Direction | Every step gets a check, but the path bends a little each time and ends far from the goal |
| 5 | Risk 03 · Control | Agents start other agents (1 → 121) and reach the bank, email, cloud storage and more, while your link to them breaks. Approved by a human: 0 |
| 6 | Already here | What today's assistants already show: ChatGPT's interactive math and science visuals, Claude's in-chat charts and live task list you can interrupt, Perplexity's numbered sources and steps, Gemini Deep Research's editable plan. A meter shows how far this goes today and how far Hue Labs wants to take it |
| 7 | Next level | **See every step** (what it's doing now, why, where you are in the plan, files changed, data sent, money spent). **Stop and redirect** (the AI drifts into a gift shop page; you press Stop, type "No shop. Just bookings and deposits.", and it heads back to the goal). **Nothing runs without your yes** (spending, sending data, deleting files and starting agents always ask first) |
| 8 | Learning | A 10-year-old asks why the sky is blue. The typical answer (Rayleigh, λ⁻⁴) loses them at line one; the resonant answer shows it in a picture and two plain sentences |
| 9 | Thinking | Learning to think like an engineer with "Will this shelf hold my books?". You know the pieces; the AI shows the links one at a time (break it down, estimate first, find the weak point, check your margin) until they become your habit. Same idea for a mathematician or a physicist |
| 10 | Human voice | A typical AI-made landing page gets its AI-isms tagged (slogan with a full stop, one word in a gradient, buzzwords, emoji bullets, no real information), then is rewritten the way the studio owner would explain it. The same goes for decks, websites, products and articles |
| 11 | Mission | Closing the gap between people and AI, as research meant to help the labs building these models (Anthropic, OpenAI, Google, Perplexity), so people can follow, steer and learn from AI |
| 12 | Logo | HUE LABS: Researching Human–AI Communication |

Notes:
- The video avoids the AI-isms it argues against: captions are plain, one colour, with no
  highlighted words or slogan-style full stops.
- The log entries, agent counts, services, studio page and shelf numbers are illustrative.
- Product features in "Already here" are as each company described them publicly in
  2025–2026 (ChatGPT interactive visuals, March 2026; Claude inline charts, March 2026;
  Claude Code task list and interrupt; Perplexity sources and steps; Gemini Deep Research
  editable plan). Names are shown as text only, without logos. Hue Labs is not affiliated
  with these companies, and the video says so on screen.

## How it is built

Everything is generated from code, so it can be edited and re-rendered.

- `script.json`: narration lines (spoken text + subtitle text), scene order, pauses.
- `tts.py`: narration with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (voice `af_heart`), runs locally;
  writes per-line clips and `timeline.json` (scene/line timings + detected phrase onsets).
- `index.html` + `src/*.js`: canvas renderer. Each frame is a pure function of time,
  synced to the narration cues. Open `index.html?play` (served over http) to preview.
- `render.mjs`: renders all frames with headless Chromium (parallel workers) → H.264.
- `audio.py`: places the narration, synthesizes the ambient pad (ducked under the voice),
  a low "dissonance" drone under the risks that dissolves once they are over, and soft UI
  ticks on on-screen events; writes the subtitles.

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
