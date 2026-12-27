#!/usr/bin/env python3
"""Clean existing bird excerpts once; source must be a separate, unprocessed snapshot.

Usage: python3 scripts/clean-bird-songs.py --source-dir /path/to/untreated/birds-v1 [--only id,id]
--only: just these birds (the ones added after the others were already clean).
Requires ffmpeg and ffprobe. Both output formats come from the same processed audio.
"""
import argparse
import concurrent.futures
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/samples/birds-v1'
MANIFEST = ROOT / 'data/pigchicken/bird-songs.json'
PROFILE_CLIP = ('columbina-talpacoti-1', 920674)
COMPRESSOR = 'acompressor=threshold=0.2:ratio=1.35:attack=20:release=180:knee=2:makeup=1'


def run(args):
    return subprocess.run(args, check=True, capture_output=True, text=True)


def levels(path):
    result = run(['ffmpeg', '-hide_banner', '-i', str(path), '-af', 'volumedetect', '-f', 'null', '-'])
    values = dict(re.findall(r'(mean_volume|max_volume):\s*(-?[0-9.]+) dB', result.stderr))
    if len(values) != 2:
        raise ValueError(f'Cannot measure {path}')
    return {key: float(value) for key, value in values.items()}


def process(clip, source, stage):
    name = clip['file']
    original = source / f'{name}.ogg'
    work = stage / f'{name}.wav'
    if (name, clip['xc']) == PROFILE_CLIP:
        # Learn the background before playing the excerpt, avoiding the noisy start.
        graph = ("[0:a]asplit=2[pre][full];[pre]atrim=duration=0.5,asetpts=PTS-STARTPTS[training];"
                 "[full]asetpts=PTS-STARTPTS[original];[training][original]concat=n=2:v=0:a=1,"
                 "asendcmd=c='0.0 afftdn sn start; 0.40 afftdn sn stop',"
                 f"afftdn=nr=35:nf=-35:tn=0:gs=6,{COMPRESSOR},atrim=start=0.5,asetpts=PTS-STARTPTS[out]")
        filters = ['-filter_complex', graph, '-map', '[out]']
    else:
        filters = ['-af', f'afftdn=nr=25:nf=-30:tn=0:gs=6,{COMPRESSOR}']
    before = levels(original)
    run(['ffmpeg', '-v', 'error', '-y', '-i', str(original), *filters, '-c:a', 'pcm_f32le', str(work)])
    after = levels(work)
    gain = max(-12, min(6, before['mean_volume'] - after['mean_volume'], -1 - after['max_volume']))
    for ext, rate, codec, bitrate in [('ogg', '48000', 'libopus', '48k'), ('m4a', '44100', 'aac', '64k')]:
        run(['ffmpeg', '-v', 'error', '-y', '-i', str(work), '-af', f'volume={gain}dB', '-ac', '1',
             '-ar', rate, '-c:a', codec, '-b:a', bitrate, str(stage / f'{name}.{ext}')])
    work.unlink()
    return name


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-dir', required=True, type=Path)
    parser.add_argument('--only', default='')
    args = parser.parse_args()
    source = args.source_dir.resolve()
    if source == OUT.resolve():
        parser.error('source directory must be a separate snapshot of the untreated clips')
    manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
    only = [name for name in args.only.split(',') if name]
    clips = [clip for bird, group in manifest['birds'].items() if not only or bird in only for clip in group]
    names = [clip['file'] for clip in clips]
    missing = [name for name in names if not (source / f'{name}.ogg').is_file()]
    if missing:
        parser.error(f'missing untreated source clips: {missing}')
    with tempfile.TemporaryDirectory(prefix='bird-clean-', dir=OUT.parent) as temp:
        stage = Path(temp)
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
            for count, name in enumerate(executor.map(lambda clip: process(clip, source, stage), clips), 1):
                print(f'{count}/{len(names)} {name}', flush=True)
        for name in names:
            for ext in ('ogg', 'm4a'):
                os.replace(stage / f'{name}.{ext}', OUT / f'{name}.{ext}')


if __name__ == '__main__':
    main()
