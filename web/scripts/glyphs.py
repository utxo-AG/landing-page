"""Glyph outlines of Manrope at weight 200 and 800 for page/weight.js.

Writes src/page/glyphs.json: { upm, glyphs: { char: [ops, coords200, coords800, advance200, advance800] } }.
ops: M (move), L (line), Q (quadratic, 2 points), Z (close); coords are flat x,y pairs in font units, y up.
Both weights share one point structure, so the canvas can interpolate them for any weight in between.
Run after changing the font or when a headline needs a character outside CHARS: python3 scripts/glyphs.py
"""
import json
import os
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
FONT = os.path.join(ROOT, 'src', 'assets', 'fonts', 'manrope-latin-var.woff2')
OUT = os.path.join(ROOT, 'src', 'page', 'glyphs.json')
CHARS = (
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    'ÄÖÜäöüßÉéÈèÀàÇç'
    '.,:;!?\'"’‘“”«»-–&/()+%@#*'
)


class Collect(BasePen):
    def __init__(self, glyph_set):
        super().__init__(glyph_set)
        self.ops, self.xy = [], []

    def _moveTo(self, p):
        self.ops.append('M'); self.xy += p

    def _lineTo(self, p):
        self.ops.append('L'); self.xy += p

    def _qCurveToOne(self, p1, p2):
        self.ops.append('Q'); self.xy += p1 + p2

    def _curveToOne(self, p1, p2, p3):
        raise ValueError('cubic outline, not expected in a TrueType font')

    def _closePath(self):
        self.ops.append('Z')

    def _endPath(self):
        self.ops.append('Z')


def outline(font, char, wght):
    glyph_set = font.getGlyphSet(location={'wght': wght})
    name = font.getBestCmap()[ord(char)]
    pen = Collect(glyph_set)
    glyph_set[name].draw(pen)
    return ''.join(pen.ops), [round(v, 1) for v in pen.xy], round(glyph_set[name].width, 1)


def main():
    font = TTFont(FONT)
    cmap = font.getBestCmap()
    glyphs = {}
    for char in CHARS:
        if ord(char) not in cmap:
            continue
        ops_a, xy_a, adv_a = outline(font, char, 200)
        ops_b, xy_b, adv_b = outline(font, char, 800)
        if ops_a != ops_b or len(xy_a) != len(xy_b):
            print('skipped, different structure:', char)
            continue
        glyphs[char] = [ops_a, xy_a, xy_b, adv_a, adv_b]
    with open(OUT, 'w') as f:
        json.dump({'upm': font['head'].unitsPerEm, 'glyphs': glyphs}, f, ensure_ascii=False, separators=(',', ':'))
    print(len(glyphs), 'glyphs,', os.path.getsize(OUT), 'bytes')


main()
