"""Prepare a recorded wind bank of the Pátio (pp, mf and ff layers) from the University of Iowa Musical Instrument Samples
(and the Harmônica's and the Didgeridoo's from the Versilian Community Sample Library, VCSL, CC0).

Run: python3 scripts/prepare-wind-recordings.py horn            (requires ffmpeg and numpy), then
     node scripts/encode-samples.mjs public/samples/chicken-horn-v1
     (the same for tuba → chicken-tuba-v1, basstrombone → chicken-basstrombone-v1, trombone → chicken-trombone-v1, bassoon, oboe, clarinet, harmonica
     and didgeridoo)
Pass layers or stems to prepare only those: python3 scripts/prepare-wind-recordings.py horn pp mf   or   horn horn-ff-48
Source: University of Iowa Electronic Music Studios, Musical Instrument Samples (MIS): "freely available ... and may be
downloaded and used for any projects, without restrictions" (https://theremin.music.uiowa.edu/MIS.html). Two kinds of
source file:
  note: one note per file (the post-2012 recordings, `Horn.ff.C4.stereo.aif`);
  runs: one file per octave with the notes one after the other, a short silence between them (the pre-2012 recordings,
    `Horn.pp.C4B4.aiff`, in a zip per dynamic or each on its own, `dir`): the file is cut at its deepest dips into as many notes as its name says, and
    each note's measured pitch must be its own (within 60 cents) or nothing is written.
An instrument from elsewhere names its `site`, `source` and `terms` (the Harmônica: the VCSL's Hohner Special 20 in C,
one note per file, named an octave under the MIDI convention used here: `shift`; a layer's `missing` notes are not
asked for). The Didgeridoo (the VCSL's, one instrument of one note, near C#2) has one long sustain per layer (`file`:
that take is the layer's only note, whatever the tube's own tuning, which `cents` records), looped over seconds
(`loop`: the loop's lengths and how far into the file it may reach), and `shots`: takes played once, not looped (a
bark, a short stab), cut before the attack and levelled by their peak.
Each note: summed to mono at 32 kHz, cut a few milliseconds before the attack, its sustain levelled (the same loudness
on every note and every layer: the game makes a layer loud or soft, the layer gives the colour) and made loopable: a held
note in the game loops `loop_start` … `loop_end` (seconds from the file's start), and the last LOOP_FADE seconds before
`loop_end` are crossfaded into what comes before `loop_start`, so the jump back is seamless. After `loop_end` the file
goes on as from `loop_start`, so a decoder's padding at the end never reaches the loop. `cents`: how far the player was
from the tempered note (measured on the sustain), which the game corrects. `onset`: where the attack crosses 5% of the
file's peak; the game finds it again in the decoded file and moves the loop by the difference (an AAC decoder may add
silence at the start). The manifest.json written next to the samples records each source URL, its SHA-256, the layer,
the loop and the tuning; the instrument's bank in lib/pigchicken (horn-samples.ts for the horn) carries the same numbers,
which this script prints at the end.
"""
import hashlib
import io
import json
import os
import pathlib
import subprocess
import sys
import time
import urllib.parse
import urllib.request
import zipfile

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[1]
SITE = "https://theremin.music.uiowa.edu/"
RATE = 32000
NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]
SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
LAYERS = ["pp", "mf", "ff"]
PRE = 0.003  # seconds kept before the attack
LOOP_FADE = 0.1
LEVEL = 0.16  # the sustain's RMS on every note

IOWA = {"site": SITE, "source": "University of Iowa Electronic Music Studios, Musical Instrument Samples",
        "terms": "freely available and may be downloaded and used for any projects, without restrictions"}
VCSL_HARMONICA = "Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/"
VCSL_DIDGERIDOO = "Aerophones/Lip Aerophones/Didgeridoo/"
SHOT_PEAK = 0.8  # a one-shot's peak

# Each instrument: its bank folder and file prefix, its page, and per layer where its notes come from. `notes`: the
# notes to keep (one every minor third, so no note of the game is played more than a semitone and a half from a
# recording of the layer that has it); a layer keeps those its sources have.
INSTRUMENTS = {
    "horn": {
        "bank": "chicken-horn-v1", "prefix": "horn",
        "pages": ["https://theremin.music.uiowa.edu/MIS-Pitches-2012/MISHorn2012.html", "https://theremin.music.uiowa.edu/MISFrenchhorn.html"],
        "notes": list(range(36, 76, 3)),  # C2 … Eb5
        "layers": {
            # the 2012 horn, ff only, one note per file
            "ff": {"note": "sound files/MIS Pitches - 2014/Brass/Horn/Horn.ff.{name}.stereo.aif"},
            # the older horn: pp has no notes from C2 to B3, mf none from C3 to B3 (those notes play the nearest layer)
            "mf": {"zip": "sound files/MIS/Brass/frenchhorn/Horn.mf.zip", "runs": ["Horn.mf.C2B2.aiff", "Horn.mf.C4B4.aiff", "Horn.mf.C5F5.aiff"]},
            "pp": {"zip": "sound files/MIS/Brass/frenchhorn/Horn.pp.zip", "runs": ["Horn.pp.C4B4.aiff", "Horn.pp.C5F5.aiff"]},
        },
    },
    # the tubas' tuba (the Iberian low in it, the Elgar higher up, lib/pigchicken/tuba-samples.ts)
    "tuba": {
        "bank": "chicken-tuba-v1", "prefix": "tuba",
        "pages": ["https://theremin.music.uiowa.edu/MIStuba.html"],
        "notes": list(range(28, 59, 3)),  # E1 … Bb3 (the ff Eb1 is most of a semitone sharp)
        "layers": {
            # the three layers from the same older tuba, its runs a file per octave (the 2012 tuba's ff Eb1 is most of
            # a semitone sharp)
            "ff": {"zip": "sound files/MIS/Brass/tuba/tuba.ff.zip", "runs": ["tuba.ff.C1B1.aiff", "tuba.ff.C2B2.aiff", "tuba.ff.C3C4.aiff"]},
            "mf": {"zip": "sound files/MIS/Brass/tuba/tuba.mf.zip", "runs": ["tuba.mf.C1B1.aiff", "tuba.mf.C2B2.aiff", "tuba.mf.C3C4.aiff"]},
            "pp": {"zip": "sound files/MIS/Brass/tuba/tuba.pp.zip", "runs": ["tuba.pp.C1B1.aiff", "tuba.pp.C2B2.aiff", "tuba.pp.C3C4.aiff"]},
        },
    },
    # the Cimbasso's voice: the bass trombone (lib/pigchicken/basstrombone-samples.ts), the three layers from the same
    # older runs (the 2012 one stops at Eb3)
    "basstrombone": {
        "bank": "chicken-basstrombone-v1", "prefix": "basstrombone",
        "pages": ["https://theremin.music.uiowa.edu/MISbasstrombone.html"],
        "notes": list(range(33, 61, 3)),  # A1 … C4
        "layers": {
            "ff": {"zip": "sound files/MIS/Brass/basstrombone/BassTrombone.ff.zip", "runs": ["BassTrombone.ff. Db1B1.aiff", "BassTrombone.ff.C2B2.aiff", "BassTrombone.ff.C3B3.aiff", "BassTrombone.ff.C4F4.aiff"]},
            "mf": {"zip": "sound files/MIS/Brass/basstrombone/BassTrombone.mf.zip", "runs": ["BassTrombone.mf. Db1B1.aiff", "BassTrombone.mf.C2B2.aiff", "BassTrombone.mf.C3B3.aiff", "BassTrombone.mf.C4G4.aiff"]},
            "pp": {"zip": "sound files/MIS/Brass/basstrombone/BassTrombone.pp.zip", "runs": ["BassTrombone.pp.C1B1.aiff", "BassTrombone.pp.C2B2.aiff", "BassTrombone.pp.C3B3.aiff", "BassTrombone.pp.C4Bb4.aiff"]},
        },
    },
    # the Trombone de vara's voice: the tenor trombone (lib/pigchicken/trombone-samples.ts), the three layers from the
    # same older runs. One note every whole tone, not every minor third: the slide glides up to a tritone, and the
    # glide changes recording on the way (lib/pigchicken/wind-play.ts), so the nearer the next one, the less it is bent
    "trombone": {
        "bank": "chicken-trombone-v1", "prefix": "trombone",
        "pages": ["https://theremin.music.uiowa.edu/MIStenortrombone.html"],
        "notes": list(range(40, 72, 2)),  # E2 … Bb4
        "layers": {
            "ff": {"zip": "sound files/MIS/Brass/tenortrombone/TenorTrombone.ff.zip", "runs": ["TenorTrombone.ff. E2B2.aiff", "TenorTrombone.ff.C3B3.aiff", "TenorTrombone.ff.C4B4.aiff"]},
            "mf": {"zip": "sound files/MIS/Brass/tenortrombone/TenorTrombone.mf.zip", "runs": ["TenorTrombone.mf. E2B2.aiff", "TenorTrombone.mf.C3B3.aiff", "TenorTrombone.mf.C4B4.aiff"]},
            "pp": {"zip": "sound files/MIS/Brass/tenortrombone/TenorTrombone.pp.zip", "runs": ["TenorTrombone.pp. E2B2.aiff", "TenorTrombone.pp.C3B3.aiff", "TenorTrombone.pp.C4B4.aiff"]},
        },
    },
    # the Fagote: the bassoon (pre-2012), every layer from Bb1 to D5, one runs file per octave
    "bassoon": {
        "bank": "chicken-bassoon-v1", "prefix": "bassoon",
        "pages": ["https://theremin.music.uiowa.edu/MISbassoon.html"],
        "notes": list(range(34, 75, 3)),  # Bb1 … Db5
        "layers": {
            layer: {"pitch": True, "dir": "sound files/MIS/Woodwinds/bassoon/", "runs": [f"Bassoon.{layer}.{span}.aiff" for span in
                                                                          ("Bb1B1", "C2B2", "C3Bb3" if layer == "ff" else "C3B3", "C4B4", "C5D5")]}
            for layer in LAYERS
        },
    },
    # the Oboé: the oboe (pre-2012), every layer from Bb3 to Ab6
    "oboe": {
        "bank": "chicken-oboe-v1", "prefix": "oboe",
        "pages": ["https://theremin.music.uiowa.edu/MISoboe.html"],
        "notes": list(range(58, 92, 3)),  # Bb3 … G6
        "layers": {
            layer: {"pitch": True, "dir": "sound files/MIS/Woodwinds/oboe/", "runs": [f"Oboe.{layer}.{span}.aiff" for span in ("Bb3B3", "C4B4", "C5B5", "C6Ab6")]}
            for layer in LAYERS
        },
    },
    # the Clarinete: the B♭ clarinet (pre-2012), every layer from D3 to B6 (ff to B6, the others too)
    "clarinet": {
        "bank": "chicken-clarinet-v1", "prefix": "clarinet",
        "pages": ["https://theremin.music.uiowa.edu/MISBbClarinet.html"],
        "notes": list(range(50, 96, 3)),  # D3 … B6
        "layers": {
            layer: {"pitch": True, "dir": "sound files/MIS/Woodwinds/Bbclarinet/", "runs": [f"BbClar.{layer}.{span}.aiff" for span in ("D3B3", "C4B4", "C5B5", "C6B6")]}
            for layer in LAYERS
        },
    },
    # the Harmônica: a Hohner Special 20 in C (a ten-hole diatonic) from the VCSL, its ten blow notes (C4 E4 G4 … C7,
    # holes 1 to 10) played soft and normal: pp and mf (no loud take; mf plays the loud notes too). Normal has no G4
    "harmonica": {
        "bank": "chicken-harmonica-v1", "prefix": "harmonica",
        "site": "https://raw.githubusercontent.com/sgossner/VCSL/master/",
        "source": "Versilian Community Sample Library (VCSL), Hohner Special 20 in C",
        "terms": "CC0 1.0 (public domain)",
        "pages": ["https://versilian-studios.com/vcsl/", "https://github.com/sgossner/VCSL"],
        "notes": [60, 64, 67, 72, 76, 79, 84, 88, 91, 96],
        "layers": {
            "pp": {"note": VCSL_HARMONICA + "Soft/Hohner-Special20_Soft_{name}.wav", "shift": -12},
            "mf": {"note": VCSL_HARMONICA + "Normal/Hohner-Special20_Normal_{name}.wav", "shift": -12, "missing": [67]},
        },
    },
    # the Didgeridoo: the VCSL's (one tube, its drone a little over C#2), three long sustains as the three layers, the
    # darkest take soft and the brightest loud, each looped over a few seconds (a drone that moves, not a frozen wave);
    # its barks and its short stab as one-shots. The game tunes the drone to the zone's tonic
    "didgeridoo": {
        "bank": "chicken-didgeridoo-v1", "prefix": "didgeridoo",
        "site": "https://raw.githubusercontent.com/sgossner/VCSL/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/",
        "source": "Versilian Community Sample Library (VCSL), Didgeridoo",
        "terms": "CC0 1.0 (public domain)",
        "pages": ["https://versilian-studios.com/vcsl/", "https://github.com/sgossner/VCSL"],
        "notes": [37],
        "loop": {"lengths": (2.0, 3.0, 4.0), "reach": 9.0},
        "layers": {
            "pp": {"file": VCSL_DIDGERIDOO + "Didgeridoo1_Sus2_Main.wav"},
            "mf": {"file": VCSL_DIDGERIDOO + "Didgeridoo1_Sus3_Main.wav"},
            "ff": {"file": VCSL_DIDGERIDOO + "Didgeridoo1_Sus8_Main.wav"},
        },
        "shots": {
            "bark": VCSL_DIDGERIDOO + "Didgeridoo1_Bark1_Main_rr3.wav",
            "barkdown": VCSL_DIDGERIDOO + "Didgeridoo1_BarkDown2_Main.wav",
            "short": VCSL_DIDGERIDOO + "Didgeridoo1_Short1_Main_rr2.wav",
        },
    },
    # the Órgão drone of the zones (lib/pigchicken/drone-play.ts): the VCSL's pipe organ, its quiet stop on the third
    # manual (Simon Dalzell, Ivy Audio, given to the VCSL), a note every minor third from C2 up (the files are named
    # an octave under: C1 is MIDI 36, with sharps), one layer, looped over a couple of seconds so the pipes breathe
    "organ": {
        "bank": "chicken-organ-v1", "prefix": "organ",
        "site": "https://raw.githubusercontent.com/sgossner/VCSL/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/",
        "source": "Versilian Community Sample Library (VCSL), Pipe Organ (quiet stop, sampled by Simon Dalzell, Ivy Audio)",
        "terms": "CC0 1.0 (public domain)",
        "pages": ["https://versilian-studios.com/vcsl/", "https://github.com/sgossner/VCSL"],
        "notes": [36, 39, 42, 45, 48, 51, 54, 57, 60, 63, 66, 69, 72],
        "loop": {"lengths": (1.5, 2.0, 2.5), "reach": 5.0},
        "layers": {
            "mf": {"note": "Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_{name}_rr1.wav", "shift": -12, "sharps": True},
        },
    },
    # the same stop above the drone's range, for the organ that plays scores (lib/score/instruments.ts); a bank of its
    # own, so the drone keeps its notes and does not fetch these
    "organhigh": {
        "bank": "chicken-organ-high-v1", "prefix": "organ",
        "site": "https://raw.githubusercontent.com/sgossner/VCSL/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/",
        "source": "Versilian Community Sample Library (VCSL), Pipe Organ (quiet stop, sampled by Simon Dalzell, Ivy Audio)",
        "terms": "CC0 1.0 (public domain)",
        "pages": ["https://versilian-studios.com/vcsl/", "https://github.com/sgossner/VCSL"],
        "notes": [75, 78, 81, 84],
        "loop": {"lengths": (1.5, 2.0, 2.5), "reach": 5.0},
        "layers": {
            "mf": {"note": "Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_{name}_rr1.wav", "shift": -12, "sharps": True},
        },
    },
    # the Harmônio drone of the zones (lib/pigchicken/drone-play.ts): a harmonium recorded at Yale's Euterpea Studio,
    # every key from C3 to D6 one after the other with a breath of silence between them (one file: `take`, cut at its
    # silences, the stretches named in order from `lo`; the stops' own drones at the end of the file are left out by
    # `window`). Freesound's full-length preview (MP3), since the original WAV is only served to a signed-in account
    "harmonium": {
        "bank": "chicken-harmonium-v1", "prefix": "harmonium",
        "site": "https://cdn.freesound.org/previews/330/",
        "source": "Harmonium Samples - All Keys and Drones, by donyaquick (Freesound 330410), recorded in the Euterpea Studio, Yale University",
        "terms": "CC0 1.0 (public domain)",
        "pages": ["https://freesound.org/people/donyaquick/sounds/330410/"],
        "notes": [48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78, 81, 84],
        "loop": {"lengths": (1.5, 2.0, 2.5), "reach": 5.0},
        "layers": {
            "mf": {"take": "330410_1089898-hq.mp3", "window": (0, 376), "lo": 48, "hi": 86},
        },
    },
}


def name(midi, sharps=False):
    return f"{(SHARPS if sharps else NAMES)[midi % 12]}{midi // 12 - 1}"


def midi_of(note):
    letters = note.rstrip("0123456789-")
    return NAMES.index(letters) + 12 * (int(note[len(letters):]) + 1)


def run_range(file):
    """The notes of a runs file from its name: `Horn.pp.C4B4.aiff` → 60 … 71 (a stray space before the notes, as in
    `BassTrombone.ff. Db1B1.aiff`, is ignored)."""
    span = file.rsplit(".", 1)[0].rsplit(".", 1)[1].strip()
    cut = next(i for i in range(1, len(span)) if span[i].isupper())
    return midi_of(span[:cut]), midi_of(span[cut:])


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


def fetch(path, site=SITE):
    """A source file (kept in $WIND_SOURCE_CACHE when it is set, so a second run does not download it again)."""
    url = site + path
    folder = os.environ.get("WIND_SOURCE_CACHE") or os.environ.get("HORN_SOURCE_CACHE")
    cache = pathlib.Path(folder) / url.rsplit("/", 1)[1] if folder else None
    if cache and cache.exists():
        return url, cache.read_bytes()
    for attempt in range(5):
        try:
            with urllib.request.urlopen(urllib.parse.quote(url, safe=":/"), timeout=120) as response:
                data = response.read()
            break
        except OSError:
            if attempt == 4:
                raise
            time.sleep(2 ** attempt)
    if cache:
        cache.parent.mkdir(parents=True, exist_ok=True)
        cache.write_bytes(data)
    return url, data


def pitch_in(x, lo, hi):
    """The note (MIDI) a stretch plays, from `lo` … `hi`: the shortest period whose normalized autocorrelation is
    within 15% of the best one (so a period twice as long, an octave under it, does not win). None: not a steady
    note (a click, a breath: nothing in it repeats well)."""
    n = int(RATE * .4)
    p0, p1 = int(RATE / (440 * 2 ** ((hi + .6 - 69) / 12))), int(RATE / (440 * 2 ** ((lo - .6 - 69) / 12))) + 1
    if len(x) < n + p1 + 1:
        return None
    seg = x[:n + p1 + 1] - np.mean(x[:n + p1 + 1])
    a = seg[:n]
    r = np.array([np.dot(a, seg[k:k + n]) / (np.linalg.norm(a) * np.linalg.norm(seg[k:k + n]) + 1e-12) for k in range(p0, p1 + 1)])
    top = r.max()
    if top < .7:
        return None
    for i in range(1, len(r) - 1):
        if r[i] >= r[i - 1] and r[i] >= r[i + 1] and r[i] >= top * .85:
            return int(round(69 + 12 * np.log2(RATE / (p0 + i) / 440)))
    return int(round(69 + 12 * np.log2(RATE / (p0 + int(np.argmax(r))) / 440)))


def split_runs(x, lo, hi, by_pitch=False):
    """A runs file cut into its notes, `lo` … `hi` (MIDI): [(midi, samples)]. With silences between the notes (the
    woodwinds' runs, a note every few seconds): each stretch louder than a threshold over the file's floor is a note,
    named by the pitch measured on it (pitch_in), in order (a run that lacks a note just has none for it; a stretch
    with no steady pitch, a click or a breath, is left out). Without (played nearly legato, as the bassoon's): cut at
    the deepest dips of its loudness, at least 0.8 s apart, into as many notes as the name says. `by_pitch` (the
    woodwinds): name the notes by their pitch; otherwise (the brass) cut in the middle of the silences between them
    (stretches at least 0.25 s long within 4 dB of the file's noise floor, the longest ones if there are more), the
    notes in order, and only without as many silences at the dips (a noisy recording, the tuba's pp, has dips all
    over its silences)."""
    count = hi - lo + 1
    hop = int(RATE * .01)
    env = np.array([rms(x[i:i + hop]) for i in range(0, len(x) - hop, hop)])
    db = np.maximum(20 * np.log10(env / env.max() + 1e-9), -100)
    floor = float(np.percentile(db, 10))
    # the thresholds tried, from near the floor up (a file in digital silence between its notes: the first one already)
    for k in (.25, .4, .5, .6) if by_pitch else ():
        on = db > floor * (1 - k)
        notes, i = [], 0
        while i < len(on):
            if not on[i]:
                i += 1
                continue
            j = i
            while j < len(on) and on[j]:
                j += 1
            if notes and i - notes[-1][1] < 25:
                notes[-1][1] = j
            else:
                notes.append([i, j])
            i = j
        notes = [n for n in notes if n[1] - n[0] >= 30]
        if not count - 3 <= len(notes) <= count + 3:
            continue
        out, last = [], lo - 1
        for a, b in notes:
            # (from a fifth of a second before its loudness first reaches a third of its most: the attack, without a
            # click or the room's noise before it; its pitch measured a quarter second after that)
            start = max(a * hop, (a + int(np.argmax(env[a:b] > env[a:b].max() / 3))) * hop - int(RATE * .2))
            seg = x[start:b * hop]
            midi = pitch_in(seg[int(RATE * .45):], lo, hi)
            if midi is None:
                continue
            if midi <= last:
                # (a repeated note or a cut inside one: left out)
                print(f"skipped a stretch heard as {name(midi)} after {name(last)}")
                continue
            out.append((midi, seg))
            last = midi
        if len(out) >= count - 3:
            return out
    quiet = db < np.percentile(db, 10) + 4
    gaps, i = [], 0
    while i < len(quiet):
        if not quiet[i]:
            i += 1
            continue
        j = i
        while j < len(quiet) and quiet[j]:
            j += 1
        if i > 0 and j < len(quiet) and j - i >= 25:
            gaps.append((j - i, (i + j) // 2))
        i = j
    if len(gaps) >= count - 1:
        cuts = sorted(c for _, c in sorted(gaps, reverse=True)[:count - 1])
        edges = [0] + [c * hop for c in cuts] + [len(x)]
        return [(lo + k, x[edges[k]:edges[k + 1]]) for k in range(count)]
    dips = [i for i in range(50, len(db) - 50) if db[i] <= db[i - 1] and db[i] <= db[i + 1]]
    cuts = []
    for i in sorted(dips, key=lambda i: db[i]):
        if len(cuts) == count - 1:
            break
        if all(abs(i - c) >= 80 for c in cuts):
            cuts.append(i)
    if len(cuts) != count - 1:
        raise SystemExit(f"found {len(cuts) + 1} notes, expected {count}")
    edges = [0] + sorted(c * hop for c in cuts) + [len(x)]
    return [(lo + k, x[edges[k]:edges[k + 1]]) for k in range(count)]


def split_silences(x, lo, hi):
    """A take of the notes `lo` … `hi` (MIDI) one after the other, each followed by a silence: [(midi, samples)], cut
    where the loudness falls under 3% of the take's most for at least 0.1 s, the stretches named in order. Each
    stretch's pitch is checked later (cents_off, within 60 cents of its name)."""
    hop = int(RATE * .05)
    env = np.array([rms(x[i:i + hop]) for i in range(0, len(x) - hop, hop)])
    on = env > env.max() * .03
    notes, i = [], 0
    while i < len(on):
        if not on[i]:
            i += 1
            continue
        j = i
        while j < len(on) and on[j]:
            j += 1
        if j - i > 4:
            notes.append((max(0, i - 1) * hop, min(len(x), (j + 1) * hop)))
        i = j
    if len(notes) != hi - lo + 1:
        raise SystemExit(f"found {len(notes)} notes, expected {hi - lo + 1}")
    return [(lo + k, x[a:b]) for k, (a, b) in enumerate(notes)]


def loopable(x, midi, drop=4, lengths=(.5, .8, 1.2), reach=2.4):
    """A note made ready: cut before its attack, levelled and looped (as the module's docstring says). `drop`: how many
    dB under its level the sustain may fall before it counts as over (a note that dies away fast, a loud tuba's,
    is tried again with more). `lengths`: the loop's lengths tried (s); `reach`: how far into the note the loop may
    end (s). The Didgeridoo's are seconds long."""
    x = x - np.mean(x)
    onset = int(np.argmax(np.abs(x) > np.abs(x).max() * .05))
    x = x[max(0, onset - int(RATE * PRE)):]
    # the envelope in 20 ms steps; the sustain ends where it falls `drop` dB under its level after the attack
    hop = int(RATE * .02)
    env = np.array([rms(x[i:i + hop]) for i in range(0, len(x) - hop, hop)])
    held = np.median(env[int(.3 / .02):int(1.2 / .02)] if len(env) > int(.4 / .02) else env)
    last = max(i for i, e in enumerate(env) if e > held * 10 ** (-drop / 20)) * hop
    # the loop: among starts from 0.6 s on and lengths of 0.5 to 1.2 s inside the sustain, the pair whose last
    # LOOP_FADE seconds before the end best match those before the start (the most alike in shape over the whole
    # crossfade, so the two neither cancel each other nor beat while it lasts)
    n = int(RATE * LOOP_FADE)
    stop = min(last - int(RATE * .05), int(RATE * reach))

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
        for length in (int(RATE * seconds) for seconds in lengths):
            got = best_end(b, length)
            if got:
                found.append((got[1], b, got[0]))
    # (a short note, like the oboe's soft ones: a shorter loop, from 0.35 s on)
    for b in range(int(RATE * .35), stop - int(RATE * .3), int(RATE * .05)) if not found else ():
        for length in (int(RATE * .3), int(RATE * .4)):
            got = best_end(b, length)
            if got:
                found.append((got[1], b, got[0]))
    if not found:
        if drop < 8:
            return loopable(x, midi, 8, lengths, reach)
        raise SystemExit(f"{name(midi)}: sustain too short to loop ({last / RATE:.2f} s)")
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
    return y, cents, loop_start, loop_end, alike(loop_end, loop_start)


def write(dest, stem, y):
    pcm = (np.clip(y, -1, 1) * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "pipe:0",
                    str(dest / f"{stem}.wav")], input=pcm, check=True)


def sources(layer, spec, keep, site=SITE):
    """(midi, url, the source's bytes, the note's samples) for each note of the layer in `keep`."""
    if "file" in spec:
        # (one take is the layer's only note)
        for midi in keep:
            url, data = fetch(spec["file"], site)
            yield midi, url, data, decode(data)
        return
    if "note" in spec:
        for midi in keep:
            if midi in spec.get("missing", ()):
                continue
            url, data = fetch(spec["note"].format(name=name(midi + spec.get("shift", 0), spec.get("sharps", False))), site)
            yield midi, url, data, decode(data)
        return
    if "take" in spec:
        # (one file with the notes in order, silence between them)
        url, data = fetch(spec["take"], site)
        x = decode(data)
        a, b = spec["window"]
        for midi, seg in split_silences(x[int(a * RATE):int(b * RATE)], spec["lo"], spec["hi"]):
            if midi in keep:
                yield midi, url, data, seg
        return
    if "dir" in spec:
        # (each runs file on its own, next to the others)
        for file in spec["runs"]:
            lo, hi = run_range(file)
            wanted = [m for m in keep if lo <= m <= hi]
            if not wanted:
                continue
            url, raw = fetch(spec["dir"] + file, site)
            for midi, x in split_runs(decode(raw), lo, hi, spec.get("pitch", False)):
                if midi in wanted:
                    yield midi, url, raw, x
        return
    url, data = fetch(spec["zip"], site)
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        for file in spec["runs"]:
            lo, hi = run_range(file)
            wanted = [m for m in keep if lo <= m <= hi]
            if not wanted:
                continue
            raw = z.read(file)
            for midi, x in split_runs(decode(raw), lo, hi, spec.get("pitch", False)):
                if midi in wanted:
                    yield midi, f"{url}#{file}", raw, x


def shot(x):
    """A one-shot made ready: cut a few milliseconds before its attack, its peak at SHOT_PEAK, its last 30 ms faded."""
    x = x - np.mean(x)
    onset = int(np.argmax(np.abs(x) > np.abs(x).max() * .05))
    y = x[max(0, onset - int(RATE * PRE)):].copy()
    y *= SHOT_PEAK / np.abs(y).max()
    fade = min(len(y), int(RATE * .03))
    y[-fade:] *= np.linspace(1, 0, fade)
    return y


def prepare(inst, chosen):
    cfg = INSTRUMENTS[inst]
    dest = ROOT / "public/samples" / cfg["bank"]
    dest.mkdir(parents=True, exist_ok=True)
    manifest_path = dest / "manifest.json"
    done = {}
    if chosen and manifest_path.exists():
        done = {r["file"]: r for r in json.loads(manifest_path.read_text())["recordings"]}
    for layer in LAYERS:
        spec = cfg["layers"].get(layer)
        if not spec:
            continue
        keep = [m for m in cfg["notes"] if not chosen or layer in chosen or f"{cfg['prefix']}-{layer}-{m}" in chosen]
        for midi, url, data, x in sources(layer, spec, keep, cfg.get("site", SITE)):
            stem = f"{cfg['prefix']}-{layer}-{midi}"
            try:
                y, cents, loop_start, loop_end, how_alike = loopable(x, midi, **cfg.get("loop", {}))
            except (SystemExit, ValueError) as e:
                # (too short to loop: the layer goes without this note, its neighbours play it)
                print(f"{stem}: left out ({e or 'too short'})")
                continue
            if abs(cents) > 60:
                # (the stretch was not that note alone, two notes run together: left out, like a note too short)
                print(f"{stem}: left out (measured {cents:+.1f} cents off {name(midi)}: not cut right)")
                continue
            write(dest, stem, y)
            record = {"file": f"{stem}.wav", "layer": layer, "note": name(midi), "midi": midi, "url": url,
                      "source_sha256": hashlib.sha256(data).hexdigest(), "cents": cents,
                      "loop_start": round(loop_start / RATE, 6), "loop_end": round(loop_end / RATE, 6),
                      "seconds": round(len(y) / RATE, 3),
                      "onset": round(int(np.argmax(np.abs(y) > np.abs(y).max() * .05)) / RATE, 6), "alike": round(how_alike, 3)}
            print(f"{stem} {name(midi)}: loop {record['loop_start']}-{record['loop_end']} s, {cents:+.1f} cents, {record['seconds']} s")
            done[record["file"]] = record
    order = {layer: i for i, layer in enumerate(LAYERS)}
    recordings = sorted(done.values(), key=lambda r: (order[r["layer"]], r["midi"]))
    manifest = {"source": cfg.get("source", IOWA["source"]), "terms": cfg.get("terms", IOWA["terms"]),
                "pages": cfg["pages"], "layers": [layer for layer in LAYERS if any(r["layer"] == layer for r in recordings)],
                "recordings": recordings}
    # the one-shots (played once, never looped): their pitch measured where there is one
    shots = []
    for key, path in cfg.get("shots", {}).items() if not chosen else ():
        url, data = fetch(path, cfg.get("site", SITE))
        y = shot(decode(data))
        stem = f"{cfg['prefix']}-{key}"
        write(dest, stem, y)
        midi = pitch_in(y[int(RATE * .02):], 24, 60)
        shots.append({"file": f"{stem}.wav", "shot": key, "url": url, "source_sha256": hashlib.sha256(data).hexdigest(),
                      "seconds": round(len(y) / RATE, 3), "midi": midi})
        print(f"{stem}: {shots[-1]['seconds']} s, heard as {name(midi) if midi is not None else 'no steady note'}")
    if shots:
        manifest["shots"] = shots
    elif chosen and manifest_path.exists():
        manifest["shots"] = json.loads(manifest_path.read_text()).get("shots", [])
        if not manifest["shots"]:
            del manifest["shots"]
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")
    # the numbers the game's bank carries (paste into the instrument's file in lib/pigchicken)
    for layer in manifest["layers"]:
        print(f"    {layer}: [")
        for r in recordings:
            if r["layer"] == layer:
                print(f"      {{ midi: {r['midi']}, cents: {r['cents']}, loopStart: {r['loop_start']}, loopEnd: {r['loop_end']} }},")
        print("    ],")


if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] not in INSTRUMENTS:
        raise SystemExit(f"usage: prepare-wind-recordings.py <{'|'.join(INSTRUMENTS)}> [layer or stem ...]")
    prepare(sys.argv[1], set(sys.argv[2:]))
