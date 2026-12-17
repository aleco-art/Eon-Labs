# Hue Labs: Human × AI Resonance (horizontal, 16:9)

A 1:56 explainer that extends the original vertical "Hue Resonance" teaser. It keeps
the same look (white field, purple human network, blue AI lattice, waves, Inter + mono)
and tells one clear story: the gap between what AI does and what people understand
(**dissonance**) creates real risks; closing that gap (**resonance**) keeps people in
control and helps them learn. Closing that gap is Hue Labs' mission.

**Deliverable:** `Hue-Resonance-Horizontal.mp4`: 1920×1080, 30 fps, H.264 + AAC, -16 LUFS,
English soft subtitles (mov_text). Same subtitles as a sidecar: `Hue-Resonance-Horizontal.srt`.

## Story

| # | Scene | Point |
|---|-------|-------|
| 1 | Humans × AI | More and more people build with AI (apps, research, businesses, homework), and a gap opens between what AI does and what we understand |
| 2 | Dissonance | You ask for "a booking website for my yoga studio". On the left, all you see is "Done! Your site is live." On the right, the AI's real log streams by and then gets hidden: 47 steps you never saw. Dissonance brings three risks |
| 3 | Risk 01 · What's running | Which files changed? What data left? What did it just pay for? Each question points at a line in the hidden log (deleted backups, customer list sent out, $49/month plan bought). If you can't see it, you can't stop it |
| 4 | Risk 02 · Direction | Every step gets a check and "looks fine", but the path bends a little each time and ends far from your goal. Each step: fine. The direction: lost |
| 5 | Risk 03 · Control | Agents start other agents: 1 → 121, reaching the bank, email, online store, cloud storage, social media and a news site, while your link to them breaks. Approved by a human: 0. No one decided this; it grows out of the gap |
| 6 | Resonance | Three answers to the three risks. **See what it's doing:** what it's doing now and why, with "you are here" in the plan and a running tally of files changed, data sent and money spent. **Stay on course:** it flags drift ("You're drifting from your goal") and the user steers back. **Nothing runs without your yes:** spending, sending data, deleting files and starting agents always ask first |
| 7 | Learning | "Why is the sky blue?" asked by a 10-year-old: the typical answer (Rayleigh, λ⁻⁴) loses them at line one; the resonant answer shows it (sunlight holds every color, and the air scatters the blue all across the sky) in a picture plus two plain sentences |
| 8 | Mission | Hue Labs: closing the gap between humans and AI, so we stay in control, stay on course, and understand what we build |
| 9 | Logo | HUE LABS: Researching Human–AI Communication |

The log entries, agent counts and services shown are illustrative, not data from a real incident.

## How it is built

Everything is generated from code, so it can be edited and re-rendered.

- `script.json`: narration lines (spoken text + subtitle text), scene order, pauses.
- `tts.py`: narration with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (voice `af_heart`), runs locally;
  writes per-line clips and `timeline.json` (scene/line timings + detected phrase onsets).
- `index.html` + `src/*.js`: canvas renderer. Each frame is a pure function of time,
  synced to the narration cues. Open `index.html?play` (served over http) to preview.
- `render.mjs`: renders all frames with headless Chromium (parallel workers) → H.264.
- `audio.py`: places the narration, synthesizes the ambient pad (ducked under the voice),
  a low "dissonance" drone under the risks that dissolves at resonance, and soft UI ticks
  on on-screen events; writes the subtitles.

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
