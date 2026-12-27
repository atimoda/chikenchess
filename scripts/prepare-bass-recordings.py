"""Prepare the Baixo elétrico's recorded bank (chicken-ebass-v1) from two CC0 basses, plucked with the fingers.

Run: python3 scripts/prepare-bass-recordings.py        (requires ffmpeg and numpy), then
     node scripts/encode-samples.mjs public/samples/chicken-ebass-v1
Sources: FreePats' Finger Bass YR (Andrea Biasior's Yamaha RBX, https://freepats.zenvoid.org/ElectricGuitar/clean-electric-bass.html),
every semitone it has, E1 to D♯2; and Karoryfer's Big Little Bass (a Washburn hollowbody, f, first take), every semitone
from C3 to F♯4, which the first one does not reach. The game plays the nearest recording, so the notes between the two
are at most a third away from one. Karoryfer's names are an octave above the sounding note.
Each note: mono at 32 kHz, cut a few milliseconds before the attack, levelled by the loudness of its first 300 ms, kept
while it rings (until it has fallen 54 dB, at most MAX_RING seconds), with a short fade. `cents` and `onset` as in
scripts/prepare-nylon-recordings.py. lib/pigchicken/bass-samples.ts carries the numbers this script prints.
"""
import concurrent.futures
import hashlib
import json
import pathlib
import runpy
import urllib.parse
import urllib.request
import wave

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[1]
NYLON = runpy.run_path(str(ROOT / "scripts/prepare-nylon-recordings.py"))
RATE, decode, cents_off = NYLON["RATE"], NYLON["decode"], NYLON["cents_off"]
YR = ("freepats/electric-bass-YR", "8dcb7ea9116f417273ef8c030d15e7b3aa654301")
BIG = ("sfzinstruments/karoryfer.big-little-bass", "4e92bdf54dcd2d6cfad968cc90542d5461c9b9fc")
BANK = "chicken-ebass-v1"
SHARPS = ("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B")
FLATS = ("c", "db", "d", "eb", "e", "f", "gb", "g", "ab", "a", "bb", "b")
PRE, LEVEL, PEAK, MAX_RING, FLOOR_DB, FADE = 0.003, 0.2, 0.95, 5.0, -54, 0.08


def source_of(midi):
    if midi < 40:
        return YR, "samples/finger/{}.flac".format(SHARPS[midi % 12])
    return BIG, "Samples/big_little_pluck_{}{}_f_rr1.wav".format(FLATS[midi % 12], midi // 12)


def prepare(midi):
    (repository, revision), source = source_of(midi)
    url = "https://raw.githubusercontent.com/{}/{}/{}".format(repository, revision, urllib.parse.quote(source))
    with urllib.request.urlopen(url, timeout=60) as response:
        raw = response.read()
    x = decode(raw)
    onset = int(np.argmax(np.abs(x) > np.max(np.abs(x)) * 0.05))
    x = x[max(0, onset - int(PRE * RATE)):]
    win, head = int(0.05 * RATE), int(0.3 * RATE)
    rms = np.sqrt(np.convolve(x * x, np.ones(win) / win, mode="valid"))
    quiet = np.nonzero(rms[head:] < rms[:head].max() * 10 ** (FLOOR_DB / 20))[0]
    end = min(len(x), int(MAX_RING * RATE), head + int(quiet[0]) + win if len(quiet) else len(x))
    x = x[:end].copy()
    n = int(FADE * RATE)
    x[-n:] *= np.linspace(1, 0, n)
    x *= LEVEL / np.sqrt(np.mean(x[:head] ** 2))
    if np.max(np.abs(x)) > PEAK:
        x *= PEAK / np.max(np.abs(x))
    file = "ebass-{}".format(midi)
    path = ROOT / "public/samples" / BANK / (file + ".wav")
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
    onset_at = float(np.argmax(np.abs(x) > np.max(np.abs(x)) * 0.05)) / RATE
    return {"file": file, "midi": midi, "cents": cents_off(x, midi), "seconds": round(len(x) / RATE, 2), "level": round(float(np.sqrt(np.mean(x[:head] ** 2))), 3), "onset": round(onset_at, 4),
            "source": source, "url": url, "source_sha256": hashlib.sha256(raw).hexdigest(), "license": "CC0-1.0"}


if __name__ == "__main__":
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        notes = list(pool.map(prepare, [*range(28, 40), *range(48, 67)]))
    (ROOT / "public/samples" / BANK / "manifest.json").write_text(json.dumps({
        "source": "Finger Bass YR, FreePats (E1 to D♯2); Big Little Bass, Karoryfer (C3 to F♯4)", "repositories": [YR, BIG],
        "license": "CC0-1.0", "notes": notes}, indent=2, ensure_ascii=False) + "\n")
    for n in notes:
        print("  {{ midi: {}, cents: {}, onset: {} }}, // {} s, level {}".format(n["midi"], n["cents"], n["onset"], n["seconds"], n["level"]))
