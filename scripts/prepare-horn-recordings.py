"""Prepare the Trompa's recorded bank (chicken-horn-v1) from the University of Iowa Musical Instrument Samples.

Run: python3 scripts/prepare-horn-recordings.py   (requires ffmpeg and numpy), then
     node scripts/encode-samples.mjs public/samples/chicken-horn-v1
Source: University of Iowa Electronic Music Studios, Musical Instrument Samples (MIS, post-2012 single notes), horn
played ff in an anechoic chamber; "freely available ... and may be downloaded and used for any projects, without
restrictions" (https://theremin.music.uiowa.edu/MIS.html). One note every minor third from C2 to Eb5, so no note of the
game is played more than a semitone and a half away from its recording.
Each note: the two microphones summed to mono at 32 kHz, cut a few milliseconds before the attack, its sustain levelled
(the same loudness on every note) and made loopable: a held note in the game loops `loop_start` … `loop_end` (seconds
from the file's start), and the last LOOP_FADE seconds before `loop_end` are crossfaded into what comes before
`loop_start`, so the jump back is seamless. After `loop_end` the file goes on as from `loop_start`, so a decoder's
padding at the end never reaches the loop. `cents`: how far the player was from the tempered note (measured on the
sustain), which the game corrects. The manifest.json written next to the samples records each source URL, its SHA-256,
the loop and the tuning; lib/pigchicken/horn-samples.ts carries the same numbers. `onset`: where the attack crosses 5% of
the file's peak; the game finds it again in the decoded file and moves the loop by the difference (an AAC decoder may
add silence at the start).
Pass stems to prepare only those: python3 scripts/prepare-horn-recordings.py horn-48
"""
import hashlib
import json
import os
import pathlib
import subprocess
import sys
import time
import urllib.parse
import urllib.request

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[1]
DEST = ROOT / "public/samples/chicken-horn-v1"
BASE = "https://theremin.music.uiowa.edu/sound files/MIS Pitches - 2014/Brass/Horn/"
RATE = 32000
NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]
NOTES = list(range(36, 76, 3))  # C2 … Eb5
PRE = 0.003  # seconds kept before the attack
LOOP_FADE = 0.1
LEVEL = 0.16  # the sustain's RMS on every note


def name(midi):
    return f"{NAMES[midi % 12]}{midi // 12 - 1}"


def decode(data):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", "pipe:0", "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"],
                         input=data, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def rms(x):
    return float(np.sqrt(np.mean(x ** 2))) if len(x) else 0.0


def cents_off(x, midi):
    """How far (cents) the sustain's pitch is from the tempered note: the autocorrelation's peak near the period."""
    f = 440 * 2 ** ((midi - 69) / 12)
    seg = x[: int(RATE * 0.6)] - np.mean(x[: int(RATE * 0.6)])
    ac = np.correlate(seg, seg, "full")[len(seg) - 1:]
    lo, hi = int(RATE / (f * 2 ** (0.6 / 12))), int(RATE / (f * 2 ** (-0.6 / 12))) + 1
    k = lo + int(np.argmax(ac[lo:hi]))
    # (a parabola through the peak and its neighbours, for a period finer than one sample)
    a, b, c = ac[k - 1], ac[k], ac[k + 1]
    period = k + 0.5 * (a - c) / (a - 2 * b + c)
    return round(1200 * np.log2((RATE / period) / f), 1)


def fetch(url):
    """The source file (kept in $HORN_SOURCE_CACHE when it is set, so a second run does not download it again)."""
    cache = pathlib.Path(os.environ["HORN_SOURCE_CACHE"]) / url.rsplit("/", 1)[1] if os.environ.get("HORN_SOURCE_CACHE") else None
    if cache and cache.exists():
        return cache.read_bytes()
    for attempt in range(5):
        try:
            with urllib.request.urlopen(urllib.parse.quote(url, safe=":/"), timeout=60) as response:
                data = response.read()
            break
        except OSError:
            if attempt == 4:
                raise
            time.sleep(2 ** attempt)
    if cache:
        cache.parent.mkdir(parents=True, exist_ok=True)
        cache.write_bytes(data)
    return data


def prepare(midi):
    stem = f"horn-{midi}"
    url = BASE + f"Horn.ff.{name(midi)}.stereo.aif"
    data = fetch(url)
    x = decode(data)
    x = x - np.mean(x)
    onset = int(np.argmax(np.abs(x) > np.abs(x).max() * .05))
    x = x[max(0, onset - int(RATE * PRE)):]
    # the envelope in 20 ms steps; the sustain ends where it falls 4 dB under its level after the attack
    hop = int(RATE * .02)
    env = np.array([rms(x[i:i + hop]) for i in range(0, len(x) - hop, hop)])
    held = np.median(env[int(.3 / .02):int(1.2 / .02)])
    last = max(i for i, e in enumerate(env) if e > held * 10 ** (-4 / 20)) * hop
    # the loop: among starts from 0.6 s on and lengths of 0.5 to 1.2 s inside the sustain, the pair whose last
    # LOOP_FADE seconds before the end best match those before the start (the most alike in shape over the whole
    # crossfade, so the two neither cancel each other nor beat while it lasts)
    n = int(RATE * LOOP_FADE)
    stop = min(last - int(RATE * .05), int(RATE * 2.4))

    def alike(e, b):
        seg, ref = x[e - n:e], x[b - n:b]
        return float(np.dot(seg, ref) / (np.linalg.norm(seg) * np.linalg.norm(ref) + 1e-12))

    def best_end(b, length):
        # (all the ends within a period and a bit of b + length at once, by FFT correlation)
        lo, hi = b + length - 1000, min(stop, b + length)
        if lo <= b + n or hi <= lo:
            return None
        seg, ref = x[lo - n:hi], x[b - n:b]
        size = 1 << int(np.ceil(np.log2(len(seg) + n)))
        c = np.fft.irfft(np.fft.rfft(seg, size) * np.conj(np.fft.rfft(ref, size)), size)[:hi - lo + 1]
        energy = np.sqrt(np.convolve(seg ** 2, np.ones(n), "valid"))[:hi - lo + 1]
        score = c / (energy * np.linalg.norm(ref) + 1e-12)
        i = int(np.argmax(score))
        return lo + i, float(score[i])

    found = []
    for b in range(int(RATE * .6), stop - int(RATE * .5), int(RATE * .05)):
        for length in (int(RATE * .5), int(RATE * .8), int(RATE * 1.2)):
            got = best_end(b, length)
            if got:
                found.append((got[1], b, got[0]))
    _, loop_start, loop_end = max(found)
    sustain = x[loop_start:loop_end]
    cents = cents_off(sustain, midi)
    x = x * (LEVEL / rms(sustain))
    k = np.arange(n) / n
    y = x[:loop_end].copy()
    # (a straight crossfade: the two ends are the same note in phase, so their sum keeps its loudness)
    y[loop_end - n:] = x[loop_end - n:loop_end] * (1 - k) + x[loop_start - n:loop_start] * k
    y = np.concatenate([y, x[loop_start:loop_start + int(RATE * .2)]])
    fade = int(RATE * .02)
    y[-fade:] *= np.linspace(1, 0, fade)
    peak = np.abs(y).max()
    if peak > .98:
        y = y * (.98 / peak)
    pcm = (np.clip(y, -1, 1) * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "pipe:0",
                    str(DEST / f"{stem}.wav")], input=pcm, check=True)
    record = {"file": f"{stem}.wav", "note": name(midi), "midi": midi, "url": url,
              "source_sha256": hashlib.sha256(data).hexdigest(), "cents": cents,
              "loop_start": round(loop_start / RATE, 6), "loop_end": round(loop_end / RATE, 6),
              "seconds": round(len(y) / RATE, 3),
              "onset": round(int(np.argmax(np.abs(y) > np.abs(y).max() * .05)) / RATE, 6), "alike": round(alike(loop_end, loop_start), 3)}
    print(f"{stem} {name(midi)}: loop {record['loop_start']}-{record['loop_end']} s, {cents:+.1f} cents, {record['seconds']} s")
    return record


if __name__ == "__main__":
    DEST.mkdir(parents=True, exist_ok=True)
    chosen = set(sys.argv[1:])
    manifest_path = DEST / "manifest.json"
    done = {}
    if chosen and manifest_path.exists():
        done = {r["file"]: r for r in json.loads(manifest_path.read_text())["recordings"]}
    for midi in NOTES:
        if not chosen or f"horn-{midi}" in chosen:
            record = prepare(midi)
            done[record["file"]] = record
    manifest = {"source": "University of Iowa Electronic Music Studios, Musical Instrument Samples",
                "terms": "freely available and may be downloaded and used for any projects, without restrictions",
                "page": "https://theremin.music.uiowa.edu/MIS-Pitches-2012/MISHorn2012.html", "dynamic": "ff",
                "recordings": [done[f"horn-{m}.wav"] for m in NOTES if f"horn-{m}.wav" in done]}
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")
