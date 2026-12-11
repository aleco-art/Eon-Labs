"""Tiny Flesch reading-ease estimate (heuristic syllable counter) for plain-language checks."""
import re
from html import unescape


def visible_text(html: str) -> str:
    html = re.sub(r"(?is)<(script|style|header|nav).*?</\1>", " ", html)
    return unescape(re.sub(r"<[^>]+>", " ", html))


def syllables(word: str) -> int:
    w = re.sub(r"[^a-z]", "", word.lower())
    if not w:
        return 0
    n = len(re.findall(r"[aeiouy]+", w))
    if w.endswith("e") and not w.endswith(("le", "ee")) and n > 1:
        n -= 1
    return max(1, n)


def flesch(text: str) -> dict:
    sents = [s for s in re.split(r"[.!?:;]+\s|\n+", re.sub(r"\s+", " ", text)) if len(s.split()) >= 3]
    words = re.findall(r"[A-Za-z']+", text)
    syl = sum(syllables(w) for w in words)
    wps, spw = len(words) / max(1, len(sents)), syl / max(1, len(words))
    return {"reading_ease": 206.835 - 1.015 * wps - 84.6 * spw, "words_per_sentence": wps, "words": len(words)}
