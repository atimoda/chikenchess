"""Engrave a part with LilyPond 2.24.3. See docs/mechanics/scores.md."""
import json
import re
import subprocess
import sys
import tempfile
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'data/scores/source'
OUT = ROOT / 'public/scores'


def engrave(score_id, part_id):
    recipe = json.loads((SOURCE / f'{score_id}.recipe.json').read_text())
    assert any(part['id'] == part_id for part in recipe['parts'])
    name = f'{score_id}-{part_id}'
    source = name if len(recipe['parts']) > 1 else score_id
    with tempfile.TemporaryDirectory() as directory:
        stem = Path(directory) / source
        subprocess.run(['lilypond', '--svg', '-dno-point-and-click', '-o', str(stem),
                        str(SOURCE / f'{source}.ly')], check=True)
        svg = stem.with_suffix('.svg').read_text()
        if stem.with_suffix('.midi').exists():
            (SOURCE / recipe['midi']).write_bytes(stem.with_suffix('.midi').read_bytes())

    # LilyPond places the left edge of each notehead at the translation in staff spaces.
    matches = re.findall(r'<g data-beat="([^"]+)" data-midi="(\d+)">\s*<g transform="translate\(([\d.]+), ([\d.]+)\)">', svg)
    notes = sorted([round(float(Fraction(b)), 3), int(m), round(float(x) + .62, 3), float(y)]
                   for b, m, x, y in matches)
    assert notes and len(notes) == svg.count('data-beat=')
    # Grace notes are printed at the following beat. Use their performed pickup time.
    for beat, midi, pickup in recipe.get('grace', []):
        note = next(n for n in notes if n[:2] == [beat, midi])
        note[0] = pickup
    notes.sort()
    width, height = map(float, re.search(r'viewBox="[^ ]+ [^ ]+ ([\d.]+) ([\d.]+)"', svg).groups())
    positions = dict(width=width, height=height, notes=notes)

    # Reuse the outlines of repeated music glyphs, especially noteheads and accidentals.
    glyphs = {}

    def glyph(match):
        index = glyphs.setdefault(match[0], len(glyphs))
        return f'<use xlink:href="#g{index}"/>'

    svg = re.sub(r'<path transform="scale\([^>]+/>', glyph, svg)
    definitions = ''.join(f'<g id="g{i}">{path}</g>' for path, i in glyphs.items())
    svg = svg.replace('</style>', f'</style>\n<defs>{definitions}</defs>')
    svg = re.sub(r' data-beat="[^"]+" data-midi="\d+"', '', svg)
    OUT.mkdir(exist_ok=True)
    (OUT / f'{name}.svg').write_text(svg)
    (OUT / f'{name}.json').write_text(json.dumps(positions, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    engrave(*sys.argv[1:])
