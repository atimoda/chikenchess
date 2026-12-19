"""Prepare the Violão's recorded bank (chicken-nylon-v1) from FreePats' Spanish classical guitar (CC0).

Run: python3 scripts/prepare-nylon-recordings.py        (requires ffmpeg and numpy), then
     node scripts/encode-samples.mjs public/samples/chicken-nylon-v1
Source: "Spanish classical guitar", recorded in 2008 by roberto@zenvoid.org for the FreePats project
(http://freepats.zenvoid.org/Guitar/acoustic-guitar.html), published under CC0 1.0. Every note of the bank is taken
(48 recordings, G1 to C6: the ones its own SFZ file maps), each plucked once and left to ring.
Each note: summed to mono at 32 kHz, cut a few milliseconds before the attack, levelled by the loudness of its first
300 ms (the same pluck on every note: the game makes it loud or soft), and kept while it rings: it ends where it has
fallen 54 dB under its attack (at most MAX_RING seconds), with a short fade. `cents`: how far the recording is from the
tempered note (measured by autocorrelation on its first second), which the game corrects. `onset`: where the attack
crosses 5% of the file's peak; the game finds it again in the decoded file (an AAC decoder may add silence at the start).
The manifest.json written next to the samples records each source URL, its SHA-256, the note and its tuning;
lib/pigchicken/guitar-samples.ts carries the same numbers, which this script prints at the end.
"""
import concurrent.futures
import hashlib
import json
import pathlib
import re
import subprocess
import urllib.parse
import urllib.request
import wave

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[1]
REPOSITORY, REVISION = "freepats/spanish-classical-guitar", "6f4eb1b092acc88f5448cea1a0001bd07b971af8"
SFZ = "SpanishClassicalGuitar-20190618.sfz"
BANK = "chicken-nylon-v1"
RATE = 32000
PRE = 0.003  # seconds kept before the attack
LEVEL = 0.2  # the first 300 ms' RMS on every note
PEAK = 0.95
MAX_RING = 6.0  # seconds a note may ring at most
FLOOR_DB = -54
FADE = 0.08
NAMES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def url(path):
    return "https://raw.githubusercontent.com/{}/{}/{}".format(REPOSITORY, REVISION, urllib.parse.quote(path, safe="/"))


def fetch(path):
    with urllib.request.urlopen(url(path), timeout=60) as response:
        return response.read()


def midi_of(name):
    m = re.fullmatch(r"([A-G])(#?)(-?\d)", name)
    return 12 * (int(m.group(3)) + 1) + NAMES[m.group(1)] + (1 if m.group(2) else 0)


def decode(raw):
    out = subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", "pipe:0", "-ac", "1", "-ar", str(RATE), "-f", "f32le", "pipe:1"],
                         input=raw, capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.float32).astype(np.float64)


def cents_off(x, midi):
    """How far the recording's pitch is from the tempered `midi` (cents), by autocorrelation around the expected period."""
    seg = x[int(0.05 * RATE):int(1.0 * RATE)]
    seg = seg - seg.mean()
    f = 440 * 2 ** ((midi - 69) / 12)
    lo, hi = int(RATE / (f * 1.08)), int(RATE / (f / 1.08)) + 1
    ac = np.array([np.dot(seg[:-lag], seg[lag:]) for lag in range(lo, hi)])
    k = int(np.argmax(ac))
    # (a parabola through the peak and its neighbours: the period between samples)
    shift = 0.0
    if 0 < k < len(ac) - 1:
        a, b, c = ac[k - 1], ac[k], ac[k + 1]
        shift = 0.5 * (a - c) / (a - 2 * b + c) if (a - 2 * b + c) != 0 else 0.0
    period = lo + k + shift
    return round(1200 * np.log2((RATE / period) / f), 1)


def prepare(name):
    source = "samples/{}.flac".format(name)
    raw = fetch(source)
    midi = midi_of(name)
    x = decode(raw)
    peak = np.max(np.abs(x))
    onset = int(np.argmax(np.abs(x) > peak * 0.05))
    x = x[max(0, onset - int(PRE * RATE)):]
    # where it has rung down: the 50 ms RMS under the attack's by FLOOR_DB
    win = int(0.05 * RATE)
    rms = np.sqrt(np.convolve(x * x, np.ones(win) / win, mode="valid"))
    top = rms[: int(0.3 * RATE)].max()
    quiet = np.nonzero(rms < top * 10 ** (FLOOR_DB / 20))[0]
    quiet = quiet[quiet > int(0.3 * RATE)]
    end = min(len(x), int(MAX_RING * RATE), int(quiet[0]) + win if len(quiet) else len(x))
    x = x[:end].copy()
    n = int(FADE * RATE)
    x[-n:] *= np.linspace(1, 0, n)
    first = np.sqrt(np.mean(x[: int(0.3 * RATE)] ** 2))
    x *= LEVEL / first
    if np.max(np.abs(x)) > PEAK:
        x *= PEAK / np.max(np.abs(x))
    file = "nylon-{}".format(midi)
    path = ROOT / "public/samples" / BANK / (file + ".wav")
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
    onset_at = float(np.argmax(np.abs(x) > np.max(np.abs(x)) * 0.05)) / RATE
    return {"file": file, "midi": midi, "cents": cents_off(x, midi), "seconds": round(len(x) / RATE, 2), "onset": round(onset_at, 4),
            "source": source, "url": url(source), "source_sha256": hashlib.sha256(raw).hexdigest(), "license": "CC0-1.0"}


if __name__ == "__main__":
    sfz = fetch(SFZ).decode()
    names = [m.group(1) for m in re.finditer(r"sample=samples/(\S+)\.flac", sfz)]
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        notes = sorted(pool.map(prepare, names), key=lambda n: n["midi"])
    (ROOT / "public/samples" / BANK / "manifest.json").write_text(json.dumps({
        "source": "Spanish classical guitar, FreePats (roberto@zenvoid.org)", "repository": REPOSITORY, "revision": REVISION,
        "site": "http://freepats.zenvoid.org/Guitar/acoustic-guitar.html", "license": "CC0-1.0", "notes": notes}, indent=2) + "\n")
    print("export const NYLON_NOTES: readonly NylonNote[] = [")
    for n in notes:
        print("  {{ midi: {}, cents: {}, onset: {} }},".format(n["midi"], n["cents"], n["onset"]))
    print("]")
