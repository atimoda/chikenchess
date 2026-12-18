"""Prepare the breaths in of the Pátio's wind instruments (the Fôlego refilled) from one recording with several takes.

Run: python3 scripts/prepare-breath-recordings.py <recording> [--dry]   (requires ffmpeg and numpy), then
     node scripts/encode-samples.mjs public/samples/chicken-breath-v1
Each take is found by the loudness of its air (700 Hz to 9 kHz) over the room's own noise, trimmed tightly around it
(a short margin before and after, faded in and out), cleared of the room's rumble below 180 Hz and levelled to the same
loudness. Clicks of the mouth and knocks are smoothed away
(SMOOTH), and anything shorter than MIN_TAKE s is left out. The takes are written as
breath-1, breath-2, … in the order they were recorded; lib/pigchicken/breath-samples.ts lists how many there are and
how long each one is. --dry prints the takes found and writes nothing.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

RATE = 32000
DEST = Path(__file__).resolve().parent.parent / "public" / "samples" / "chicken-breath-v1"
HOP = 0.01  # s of each loudness step
BAND = (700, 9000)  # Hz of the air measured
RUMBLE = 180  # Hz cut below (the room's rumble)
OVER = 16  # dB over the room's noise a take must reach to count (its core)
MIN_TAKE = 0.22  # s: anything shorter is a noise, not a breath
SMOOTH = 0.07  # s
EDGE = 4  # dB over the noise where a take's soft start and end stop
JOIN = 0.12  # s: two parts closer than this are the same breath
BEFORE, AFTER = 0.03, 0.06  # s kept around each take
FADE_IN, FADE_OUT = 0.02, 0.05  # s
LEVEL = 0.08  # RMS of each take over its loudest half, before the peak limit
PEAK = 0.9


def decode(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(path), "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype="<f4").astype(np.float64)


def band(x, lo, hi):
    """x with only lo..hi Hz kept (a brick-wall filter in the frequency domain, faded over 30 Hz)."""
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    gain = np.clip((f - lo + 30) / 30, 0, 1) * np.clip((hi + 30 - f) / 30, 0, 1)
    return np.fft.irfft(spec * gain, len(x))


def takes(x):
    """(start, end) in samples of each breath of the recording."""
    hop = int(RATE * HOP)
    air = band(x, *BAND)
    n = len(air) // hop
    db = 10 * np.log10((air[:n * hop].reshape(n, hop) ** 2).mean(1) + 1e-12)
    # (a median over SMOOTH s: a click of the mouth or a knock is gone, a breath is not)
    k = int(SMOOTH / HOP) // 2
    db = np.array([np.median(db[max(0, i - k):i + k + 1]) for i in range(n)])
    floor = np.percentile(db, 20)
    on = db > floor + OVER
    parts, i = [], 0
    while i < n:
        if on[i]:
            j = i
            while j < n and on[j]:
                j += 1
            parts.append([i, j])
            i = j
        else:
            i += 1
    joined = []
    for p in parts:
        if joined and p[0] - joined[-1][1] <= JOIN / HOP:
            joined[-1][1] = p[1]
        else:
            joined.append(p)
    # (the edges: out to where the air is only a little over the noise, so its soft start and end are kept)
    edge = floor + EDGE
    out = []
    for a, b in joined:
        if (b - a) * HOP < MIN_TAKE:
            continue
        while a > 0 and db[a - 1] > edge:
            a -= 1
        while b < n and db[b] > edge:
            b += 1
        out.append((max(0, int((a * HOP - BEFORE) * RATE)), min(len(x), int((b * HOP + AFTER) * RATE))))
    return out, floor


def shape(x):
    y = band(x, RUMBLE, RATE / 2 - 200)
    fi, fo = int(RATE * FADE_IN), int(RATE * FADE_OUT)
    y[:fi] *= np.linspace(0, 1, fi)
    y[-fo:] *= np.linspace(1, 0, fo)
    # loudness of its loudest half, so a long soft start does not make it louder than the others
    hop = int(RATE * HOP)
    n = len(y) // hop
    rms = np.sqrt((y[:n * hop].reshape(n, hop) ** 2).mean(1))
    loud = np.sqrt((np.sort(rms)[n // 2:] ** 2).mean())
    y = y * (LEVEL / max(loud, 1e-9))
    peak = np.abs(y).max()
    return y * (PEAK / peak) if peak > PEAK else y


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        sys.exit(__doc__)
    x = decode(args[0])
    found, floor = takes(x)
    for i, (a, b) in enumerate(found, 1):
        print(f"breath-{i}: {a / RATE:.2f}–{b / RATE:.2f} s ({(b - a) / RATE:.2f} s)")
    if "--dry" in sys.argv:
        return
    DEST.mkdir(parents=True, exist_ok=True)
    for i, (a, b) in enumerate(found, 1):
        pcm = (np.clip(shape(x[a:b]), -1, 1) * 32767).astype("<i2").tobytes()
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "pipe:0",
                        str(DEST / f"breath-{i}.wav")], input=pcm, check=True)


if __name__ == "__main__":
    main()
