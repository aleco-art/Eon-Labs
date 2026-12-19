"""Narration: synthesize each voiceover line with Kokoro (local neural TTS),
then force-align words with PocketSphinx so animation and subtitles can be
keyed to the spoken words.

usage: python3 tools/vo.py <kokoro_dir> <build_dir>
"""
import json, re, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from kokoro_onnx import Kokoro
from pocketsphinx import Decoder

MODEL_DIR, BUILD = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
VOICE, SPEED = 'af_heart', 1.0

LINES = {
    'L1': "An artificial intelligence system can provide a perfectly accurate explanation, while the person receiving it understands almost nothing.",
    'L2a': "When information is misunderstood, its accuracy alone may not prevent mistakes.",
    'L2b': "In education, healthcare and decision-making, the consequences can be significant.",
    'L3': "What if artificial intelligence could better identify how an individual understands information, and adapt its communication accordingly?",
    'L4': "At Hue Labs, we want to explore whether greater alignment between artificial intelligence and human cognition could improve how people understand, learn and make decisions.",
}

k = Kokoro(MODEL_DIR + 'kokoro-v1.0.onnx', MODEL_DIR + 'voices-v1.0.bin')
out = {}
for key, text in LINES.items():
    audio, sr = k.create(text, voice=VOICE, speed=SPEED, lang='en-us')
    audio = audio.astype(np.float32)
    sf.write(BUILD + f'{key}.wav', audio, sr)
    pcm = (np.clip(resample_poly(audio, 2, 3), -1, 1) * 32767).astype(np.int16).tobytes()
    words = re.sub(r"[^a-z' -]", '', text.lower().replace('-', ' ')).split()
    dec = Decoder(samprate=16000, bestpath=False)
    dec.set_align_text(' '.join(words))
    dec.start_utt(); dec.process_raw(pcm, full_utt=True); dec.end_utt()
    segs = [(re.sub(r'\(\d\)$', '', s.word), s.start_frame / 100, (s.end_frame + 1) / 100) for s in dec.seg()]
    segs = [s for s in segs if s[0] not in ('<s>', '</s>', '<sil>')]
    assert [s[0] for s in segs] == words, (key, segs)
    out[key] = dict(text=text, dur=len(audio) / sr, words=segs,
                    phonemes=k.tokenizer.phonemize(text, 'en-us'))
    print(key, f"{len(audio)/sr:.2f}s", out[key]['phonemes'])
json.dump(out, open(BUILD + 'vo_timing.json', 'w'), indent=1)
