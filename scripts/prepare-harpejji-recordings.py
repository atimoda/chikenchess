"""Prepare the Harpejji's recorded bank (chicken-tapped-v1) from Karoryfer's Black And Green Guitars (CC0).

Run: python3 scripts/prepare-harpejji-recordings.py     (requires ffmpeg and numpy), then
     node scripts/encode-samples.mjs public/samples/chicken-tapped-v1
Source: the green hollowbody electric guitar, clean, its hammer-ons (Samples/green/hammer): the finger strikes the string
on the fret and no pick plays it, which is how a Harpejji is played. It is an electric guitar, not a Harpejji: no
recording of a real one with single notes and a licence for the game was found. Every semitone from E2 to B5 (the three
above it were left out: one of them drifts a semitone); of its two takes, the one whose finger clicks less over its tone.
The source's names are an octave above the sounding note (e3 is MIDI 40), as in its Programs/modules/maps_green.
Each note: summed to mono at 32 kHz, cut a few milliseconds before the attack, levelled by the loudness of its tone
(20 to 300 ms, after the finger's click, whose peaks past KNEE are rounded off), and kept while it rings: it ends where it has fallen 54 dB under its attack (at most MAX_RING seconds), with a
short fade. `cents`: how far it is from the tempered note (its first three harmonics, 0.1 to 0.7 s in), which the game
corrects; `onset`: where the attack crosses 5% of the file's peak.
lib/pigchicken/harpejji-samples.ts carries the numbers this script prints at the end.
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
REPOSITORY, REVISION = "sfzinstruments/karoryfer.black-and-green-guitars", "b3b3249d37dc977a1a297bd2dc053e6d9b6b805c"
BANK = "chicken-tapped-v1"
NAMES = ("c", "db", "d", "eb", "e", "f", "gb", "g", "ab", "a", "bb", "b")
LOW, HIGH = 40, 83
PRE, LEVEL, KNEE, PEAK, MAX_RING, FLOOR_DB, FADE = 0.003, 0.14, 0.7, 0.95, 6.0, -54, 0.08


def cents_off(x, midi):
    seg = x[int(0.1 * RATE): int(0.7 * RATE)]
    spectrum = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), 1 << 18))
    f, note = np.arange(len(spectrum)) * RATE / (1 << 18), 440 * 2 ** ((midi - 69) / 12)
    found = []
    for r in (1, 2, 3):
        near = np.nonzero((f > note * r * 0.96) & (f < note * r * 1.04))[0]
        found.append(1200 * np.log2(f[near[np.argmax(spectrum[near])]] / (note * r)))
    return round(float(np.median(found)), 1)


def take(midi, rr):
    """One take from its attack on, its tone at LEVEL."""
    source = "Samples/green/hammer/hammer_{}{}_rr{}.wav".format(NAMES[midi % 12], midi // 12, rr)
    url = "https://raw.githubusercontent.com/{}/{}/{}".format(REPOSITORY, REVISION, urllib.parse.quote(source))
    with urllib.request.urlopen(url, timeout=60) as response:
        raw = response.read()
    x = decode(raw)
    onset = int(np.argmax(np.abs(x) > np.max(np.abs(x)) * 0.05))
    x = x[max(0, onset - int(PRE * RATE)):]
    x = x * LEVEL / np.sqrt(np.mean(x[int(0.02 * RATE): int(0.3 * RATE)] ** 2))
    return {"x": x, "peak": float(np.max(np.abs(x))), "source": source, "url": url, "sha": hashlib.sha256(raw).hexdigest()}


def prepare(midi):
    got = min((take(midi, rr) for rr in (1, 2)), key=lambda t: t["peak"])
    x, source, url = got["x"], got["source"], got["url"]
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
    file = "tap-{}".format(midi)
    path = ROOT / "public/samples" / BANK / (file + ".wav")
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
    onset_at = float(np.argmax(np.abs(x) > np.max(np.abs(x)) * 0.05)) / RATE
    return {"file": file, "midi": midi, "cents": cents_off(x, midi), "seconds": round(len(x) / RATE, 2), "peak": round(got["peak"], 2), "onset": round(onset_at, 4),
            "source": source, "url": url, "source_sha256": got["sha"], "license": "CC0-1.0"}


if __name__ == "__main__":
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        notes = list(pool.map(prepare, range(LOW, HIGH + 1)))
    (ROOT / "public/samples" / BANK / "manifest.json").write_text(json.dumps({
        "source": "Black And Green Guitars, Karoryfer (green guitar, hammer-ons)", "repository": REPOSITORY, "revision": REVISION,
        "license": "CC0-1.0", "notes": notes}, indent=2) + "\n")
    for n in notes:
        print("  {{ midi: {}, cents: {}, onset: {} }},".format(n["midi"], n["cents"], n["onset"]))
