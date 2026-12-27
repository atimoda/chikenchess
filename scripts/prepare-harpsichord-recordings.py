"""Prepare the Clavemusicum's recorded bank (chicken-harpsichord-v1) from VCSL's Italian harpsichord (CC0).

Run: python3 scripts/prepare-harpsichord-recordings.py     (requires ffmpeg and numpy), then
     node scripts/encode-samples.mjs public/samples/chicken-harpsichord-v1
Source: the "Harpsichord, Italian" of the Versilian Community Sample Library, one 8' stop, each key held until it rings out.
The Clavemusicum Omnitonum is an Italian harpsichord (Vito Trasuntino, Venice, 1606); this is not that instrument, which
has no published recordings of single notes, but one of its family.
The source's names are an octave below the sounding note (F#0 is MIDI 30, as measured on every file).
Each note: summed to mono at 32 kHz, cut a few milliseconds before the attack, levelled by the loudness of its first
300 ms (peaks past KNEE are rounded off), and kept while it rings: it ends where it has fallen 54 dB under its attack (at
most MAX_RING seconds), with a short fade. `cents`: how far it is from the tempered note (its first three harmonics, 0.1
to 0.7 s in), which the game corrects; `onset`: where the attack crosses 5% of the file's peak.
lib/pigchicken/harpsichord-samples.ts carries the numbers this script prints at the end.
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
RATE, decode = NYLON["RATE"], NYLON["decode"]
REPOSITORY, REVISION = "sgossner/VCSL", "7f9e4b50cf48d03092cbcb8091c77bc67cd81409"
BANK = "chicken-harpsichord-v1"
NAMES = ("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B")
# the sounding notes recorded, from the one under the lowest key (C2) to the top
MIDIS = (35, 37, 39, 40, 42, 44, 46, 47, 49, 51, 52, 54, 56, 58, 59, 61, 63, 64, 66, 68, 70, 71, 73, 75, 76, 78, 80, 82, 83)
PRE, LEVEL, KNEE, PEAK, MAX_RING, FLOOR_DB, FADE = 0.003, 0.17, 0.7, 0.95, 6.0, -54, 0.08


def cents_off(x, midi):
    seg = x[int(0.1 * RATE): int(0.7 * RATE)]
    spectrum = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), 1 << 18))
    f, note = np.arange(len(spectrum)) * RATE / (1 << 18), 440 * 2 ** ((midi - 69) / 12)
    found = []
    for r in (1, 2, 3):
        near = np.nonzero((f > note * r * 0.96) & (f < note * r * 1.04))[0]
        found.append(1200 * np.log2(f[near[np.argmax(spectrum[near])]] / (note * r)))
    return round(float(np.median(found)), 1)


def prepare(midi):
    named = midi - 12
    source = "Chordophones/Zithers/Harpsichord, Italian/Sustains/stop1/Harpsichord_stop1_{}{}_1.wav".format(NAMES[named % 12], named // 12 - 1)
    url = "https://raw.githubusercontent.com/{}/{}/{}".format(REPOSITORY, REVISION, urllib.parse.quote(source))
    with urllib.request.urlopen(url, timeout=120) as response:
        raw = response.read()
    x = decode(raw)
    x = x[max(0, int(np.argmax(np.abs(x) > np.max(np.abs(x)) * 0.05)) - int(PRE * RATE)):]
    x = x * LEVEL / np.sqrt(np.mean(x[: int(0.3 * RATE)] ** 2))
    peak = float(np.max(np.abs(x)))
    win = int(0.05 * RATE)
    total = np.concatenate(([0.0], np.cumsum(x * x)))
    rms = np.sqrt(np.maximum(0, total[win:] - total[:-win]) / win)
    head = int(0.3 * RATE)
    quiet = np.nonzero(rms[head:] < rms[:head].max() * 10 ** (FLOOR_DB / 20))[0]
    end = min(len(x), int(MAX_RING * RATE), head + int(quiet[0]) + win if len(quiet) else len(x))
    x = x[:end].copy()
    n = int(FADE * RATE)
    x[-n:] *= np.linspace(1, 0, n)
    over = np.maximum(0, np.abs(x) - KNEE)
    x = np.sign(x) * (np.minimum(np.abs(x), KNEE) + (PEAK - KNEE) * np.tanh(over / (PEAK - KNEE)))
    file = "italian-{}".format(midi)
    path = ROOT / "public/samples" / BANK / (file + ".wav")
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
    onset_at = float(np.argmax(np.abs(x) > np.max(np.abs(x)) * 0.05)) / RATE
    return {"file": file, "midi": midi, "cents": cents_off(x, midi), "seconds": round(len(x) / RATE, 2), "peak": round(peak, 2), "onset": round(onset_at, 4),
            "source": source, "url": url, "source_sha256": hashlib.sha256(raw).hexdigest(), "license": "CC0-1.0"}


if __name__ == "__main__":
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        notes = list(pool.map(prepare, MIDIS))
    (ROOT / "public/samples" / BANK / "manifest.json").write_text(json.dumps({
        "source": "Versilian Community Sample Library, Harpsichord, Italian (stop 1)", "repository": REPOSITORY, "revision": REVISION,
        "license": "CC0-1.0", "notes": notes}, indent=2) + "\n")
    for n in notes:
        print("  {{ midi: {}, cents: {}, onset: {} }},".format(n["midi"], n["cents"], n["onset"]))
