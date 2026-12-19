"""Narration: synthesize each voiceover line with Kokoro (local neural TTS),
then force-align words with PocketSphinx so animation and subtitles can be
keyed to the spoken words.

Text is converted to phonemes with misaki, the grapheme-to-phoneme front end
Kokoro was trained with (lexicon-based, espeak only for unknown words). Feeding
Kokoro raw espeak phonemes instead (kokoro-onnx's default) gives two-letter
diphthongs and length marks the model never saw, which is what makes it sound
flat and mispronounce words.

usage: python3 tools/vo.py <kokoro_dir> <build_dir>
"""
import json, re, sys
import espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path())
EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
import numpy as np, soundfile as sf
from misaki import en, espeak
from scipy.signal import resample_poly
from kokoro_onnx import Kokoro
from pocketsphinx import Decoder

MODEL_DIR, BUILD = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
VOICE, SPEED = 'af_heart', 1.0
LINE_SPEED = {'L3a': 1.04, 'L3b': 1.04}  # scene 3 carries two sentences in 12 s

LINES = {
    'L1': "Have you ever read an AI-generated explanation and felt that you understood something completely?",
    'L2': "But when you encounter a new situation that requires applying that knowledge, you may discover that your understanding was incomplete.",
    'L2b': "This is the gap between AI and human understanding.",
    'L3a': "Recognizing information, understanding its underlying principles and applying those principles are different cognitive achievements.",
    'L3b': "A fluent explanation can sometimes make these differences difficult to notice.",
    'L4': "What if artificial intelligence could identify gaps in our understanding, challenge our assumptions and help us develop knowledge that we can actually use?",
    'LQ': "How do we know when we truly understand?",
    'L5': "At Hue Labs, we want to close that gap.",
    'L6': "Not AI that thinks for us, but AI that makes us smarter.",
}

k = Kokoro(MODEL_DIR + 'kokoro-v1.0.onnx', MODEL_DIR + 'voices-v1.0.bin')
g2p = en.G2P(trf=False, british=False, fallback=espeak.EspeakFallback(british=False))
out = {}
for key, text in LINES.items():
    phonemes, _ = g2p(text)
    audio, sr = k.create(phonemes, voice=VOICE, speed=LINE_SPEED.get(key, SPEED), is_phonemes=True)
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
                    phonemes=phonemes)
    print(key, f"{len(audio)/sr:.2f}s", out[key]['phonemes'])
json.dump(out, open(BUILD + 'vo_timing.json', 'w'), indent=1)
