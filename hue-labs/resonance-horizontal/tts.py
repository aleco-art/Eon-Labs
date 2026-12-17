"""Generate one narration clip per script line with Kokoro, then write timeline.json.

Usage: python tts.py <models_dir> <out_dir>
"""
import json, sys, pathlib
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

HERE = pathlib.Path(__file__).parent
models, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
script = json.loads((HERE / "script.json").read_text())
k = Kokoro(str(models / "kokoro-v1.0.onnx"), str(models / "voices-v1.0.bin"))

def phrases(x, sr, win=0.02, thr_db=-38, min_gap=0.09):
    """Start times (s) of speech runs separated by pauses >= min_gap."""
    n = int(win * sr); m = len(x) // n
    rms = np.sqrt((x[: m * n].reshape(m, n) ** 2).mean(1) + 1e-12)
    voiced = 20 * np.log10(rms / (rms.max() + 1e-12)) > thr_db
    starts, gap, prev = [], 0, False
    for i, v in enumerate(voiced):
        if v and (not prev) and (not starts or gap * win >= min_gap):
            starts.append(round(i * win, 3))
        gap = 0 if v else gap + 1
        prev = v if v else (prev and gap * win < min_gap)
    return starts


def trim(x, sr, thr=0.008, pad=0.03):
    idx = np.where(np.abs(x) > thr)[0]
    if len(idx) == 0:
        return x
    a = max(0, idx[0] - int(pad * sr)); b = min(len(x), idx[-1] + int(pad * sr))
    return x[a:b]

t = 0.0
timeline = {"fps": script["fps"], "scenes": [], "lines": []}
for sc in script["scenes"]:
    start = t
    t += sc["lead"]
    cues = {}
    for ln in sc["lines"]:
        wav = out / f"{ln['id']}.wav"
        if not wav.exists() or ln.get("force"):
            x, sr = k.create(ln["say"], voice=script["voice"], speed=script["speed"], lang="en-us")
            x = trim(np.asarray(x, dtype=np.float32), sr)
            sf.write(wav, x, sr)
        x, sr = sf.read(wav, dtype="float32")
        dur = len(x) / sr
        ph = [round(t - start + p, 3) for p in phrases(x, sr)]
        cues[ln["id"]] = {"start": round(t - start, 3), "end": round(t - start + dur, 3), "ph": ph}
        timeline["lines"].append({"id": ln["id"], "scene": sc["id"], "start": round(t, 3), "end": round(t + dur, 3), "sub": ln["sub"], "wav": wav.name})
        t += dur + ln.get("gap", 0.3)
    if sc["lines"]:
        t -= sc["lines"][-1].get("gap", 0.3)
    t += sc["tail"]
    timeline["scenes"].append({"id": sc["id"], "chapter": sc["chapter"], "label": sc["label"], "start": round(start, 3), "end": round(t, 3), "cues": cues})
timeline["duration"] = round(t, 3)
(out / "timeline.json").write_text(json.dumps(timeline, indent=1))
print("duration", round(t, 2))
for s in timeline["scenes"]:
    print(f"{s['id']:10s} {s['start']:7.2f} {s['end']:7.2f}  {s['end']-s['start']:5.2f}")
