"""Bake the licensed calligraphy font for deterministic WeChat headline rendering.

This is font compilation, not generated artwork. Rebuild after subset-ui-font.py.
"""
from pathlib import Path
import sys
import math

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / 'temp/python-packages'))
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont

folder = root / 'assets/gameplay-art/home/fonts'
source = folder / 'ma-shan-zheng-ui.ttf'
codes = sorted(code for code in TTFont(source).getBestCmap() if code >= 32)
font = ImageFont.truetype(str(source), 64)
cell, columns = 84, 12
width, height = cell * columns, cell * math.ceil(len(codes) / columns)
atlas = Image.new('RGBA', (width, height), (255, 255, 255, 0))
draw = ImageDraw.Draw(atlas)
lines = ['info face="QingyunBrush" size=64 bold=0 italic=0 unicode=1 padding=0,0,0,0 spacing=0,0',
         f'common lineHeight=76 base=64 scaleW={width} scaleH={height} pages=1 packed=0',
         'page id=0 file="qingyun-brush.png"', f'chars count={len(codes)}']
for index, code in enumerate(codes):
    char = chr(code)
    left, top, right, bottom = font.getbbox(char, anchor='ls')
    w, h = right-left, bottom-top
    x, y = (index % columns)*cell+3, (index//columns)*cell+3
    assert w <= cell-6 and h <= cell-6, (char, w, h)
    draw.text((x-left, y-top), char, font=font, anchor='ls', fill='white')
    lines.append(f'char id={code} x={x} y={y} width={w} height={h} xoffset={left} yoffset={64+top} xadvance={round(font.getlength(char))} page=0 chnl=15')
# White glyphs only need an 8-bit alpha ramp; indexed PNG is lossless here.
indexed = atlas.getchannel('A')
indexed = Image.frombytes('P', indexed.size, indexed.tobytes())
indexed.putpalette([255, 255, 255] * 256)
indexed.info['transparency'] = bytes(range(256))
indexed.save(folder / 'qingyun-brush.png', optimize=True)
(folder / 'qingyun-brush.fnt').write_text('\n'.join(lines)+'\n', encoding='utf-8')
print(f'{len(codes)} glyphs, {width}x{height}, {(folder / "qingyun-brush.png").stat().st_size} bytes')
