"""Prepare the Violão's reload (muted strokes in rhythm) from one recording of a guitar played with the strings held.

Run: python3 scripts/prepare-guitar-mute-recordings.py <recording> [--dry]   (requires ffmpeg and numpy), then
     node scripts/encode-samples.mjs public/samples/chicken-guitar-mute-v1
Each stroke is found by the jump of its loudness over the moment before (a stroke on muted strings starts at once and
dies in about a tenth of a second), cut from its start to the next stroke (at most MAX_TAKE s, faded out), cleared of
the rumble below RUMBLE Hz and brought to the same peak. The strokes are sorted by how hard they were played:
accent (the slap on the beat, louder than ACCENT dB under the loudest), mute (the stroke on the other beat, down to
GHOST dB) and ghost (the soft pickups before them; one softer than SOFTEST dB is left out). They are written as accent-1, mute-1, ghost-1, … in the order they
were recorded; lib/pigchicken/guitar-mute.ts lists how many of each there are. --dry prints the strokes found and
writes nothing.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

RATE = 32000
DEST = Path(__file__).resolve().parent.parent / "public" / "samples" / "chicken-guitar-mute-v1"
HOP = 0.002  # s of each loudness step (the peak inside it)
OVER = 22  # dB over the room's noise a stroke must reach
JUMP = 9  # dB a stroke rises over the moment before it
GAP = 0.09  # s: two strokes closer than this are the same one
MAX_TAKE = 0.3  # s
BEFORE = 0.004  # s kept before each stroke
FADE_IN, FADE_OUT = 0.002, 0.04  # s
RUMBLE = 50  # Hz cut below
ACCENT, GHOST = -7, -11  # dB under the loudest stroke where the classes split
SOFTEST = -20  # dB under the loudest: a softer stroke is left out (too close to the room's noise)
PEAK = 0.9


def decode(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(path), "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype="<f4").astype(np.float64)


def strokes(x):
    """(start sample, peak dB) of each stroke of the recording."""
    hop = int(RATE * HOP)
    n = len(x) // hop
    db = 20 * np.log10(np.abs(x[:n * hop].reshape(n, hop)).max(1) + 1e-9)
    floor = np.percentile(db, 20)
    out, last = [], -10 ** 9
    for i in range(10, n):
        before = np.median(db[max(0, i - 12):i - 2])
        if db[i] > floor + OVER and db[i] - before > JUMP and i - last > GAP / HOP:
            out.append((max(0, int((i * HOP - BEFORE) * RATE)), float(db[i:i + 30].max())))
            last = i
    return out


def classify(found):
    top = max(p for _, p in found)
    return [None if p - top <= SOFTEST else "accent" if p - top > ACCENT else "mute" if p - top > GHOST else "ghost"
            for _, p in found]


def shape(y):
    spec = np.fft.rfft(y)
    f = np.fft.rfftfreq(len(y), 1 / RATE)
    y = np.fft.irfft(spec * np.clip((f - RUMBLE + 20) / 20, 0, 1), len(y))
    fi, fo = int(RATE * FADE_IN), int(RATE * FADE_OUT)
    y[:fi] *= np.linspace(0, 1, fi)
    y[-fo:] *= np.linspace(1, 0, fo)
    return y * (PEAK / max(np.abs(y).max(), 1e-9))


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        sys.exit(__doc__)
    x = decode(args[0])
    found = strokes(x)
    kinds = classify(found)
    count = {"accent": 0, "mute": 0, "ghost": 0}
    cuts = []
    for k, ((a, p), kind) in enumerate(zip(found, kinds)):
        end = found[k + 1][0] if k + 1 < len(found) else len(x)
        b = min(end, a + int(MAX_TAKE * RATE))
        if not kind:
            print(f"(left out: {a / RATE:.3f} s, {p:.1f} dB)")
            continue
        count[kind] += 1
        name = f"{kind}-{count[kind]}"
        cuts.append((name, a, b))
        print(f"{name}: {a / RATE:.3f}–{b / RATE:.3f} s ({p:.1f} dB)")
    print(", ".join(f"{k}: {v}" for k, v in count.items()))
    if "--dry" in sys.argv:
        return
    DEST.mkdir(parents=True, exist_ok=True)
    for name, a, b in cuts:
        pcm = (np.clip(shape(x[a:b].copy()), -1, 1) * 32767).astype("<i2").tobytes()
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "pipe:0",
                        str(DEST / f"{name}.wav")], input=pcm, check=True)


if __name__ == "__main__":
    main()
