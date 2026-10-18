"""Bake the licensed calligraphy font for deterministic WeChat headline rendering.

This is font compilation, not generated artwork. Rebuild after subset-ui-font.py.
"""
from pathlib import Path
import sys
import math
import json

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / 'temp/python-packages'))
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont

folder = root / 'assets/gameplay-art/home/fonts'
source = folder / 'ma-shan-zheng-ui.ttf'
codes = sorted(code for code in TTFont(source).getBestCmap() if code >= 32)
font = ImageFont.truetype(str(source), 64)
cell, columns = 84, 16
width, height = cell * columns, cell * math.ceil(len(codes) / columns)
atlas = Image.new('RGBA', (width, height), (255, 255, 255, 0))
draw = ImageDraw.Draw(atlas)
lines = ['info face="QingyunBrush" size=64 bold=0 italic=0 unicode=1 padding=0,0,0,0 spacing=0,0',
         f'common lineHeight=76 base=64 scaleW={width} scaleH={height} pages=1 packed=0',
         'page id=0 file="qingyun-brush.png"', f'chars count={len(codes)}']
font_defs = {}
for index, code in enumerate(codes):
    char = chr(code)
    left, top, right, bottom = font.getbbox(char, anchor='ls')
    w, h = right-left, bottom-top
    x, y = (index % columns)*cell+3, (index//columns)*cell+3
    assert w <= cell-6 and h <= cell-6, (char, w, h)
    draw.text((x-left, y-top), char, font=font, anchor='ls', fill='white')
    lines.append(f'char id={code} x={x} y={y} width={w} height={h} xoffset={left} yoffset={64+top} xadvance={round(font.getlength(char))} page=0 chnl=15')
    font_defs[str(code)] = {'rect': {'x': x, 'y': y, 'width': w, 'height': h},
                            'xOffset': left, 'yOffset': 64+top, 'xAdvance': round(font.getlength(char))}
# White glyphs only need an 8-bit alpha ramp; indexed PNG is lossless here.
indexed = atlas.getchannel('A')
indexed = Image.frombytes('P', indexed.size, indexed.tobytes())
indexed.putpalette([255, 255, 255] * 256)
indexed.info['transparency'] = bytes(range(256))
indexed.save(folder / 'qingyun-brush.png', optimize=True)
(folder / 'qingyun-brush.fnt').write_text('\n'.join(lines)+'\n', encoding='utf-8')
# Keep the checked-in Cocos import cache consistent for headless builds too.
fnt_meta = folder / 'qingyun-brush.fnt.meta'
if fnt_meta.exists():
    meta = json.loads(fnt_meta.read_text(encoding='utf-8'))
    meta['userData']['_fntConfig'] = {'commonHeight': 76, 'fontSize': 64,
                                    'atlasName': 'qingyun-brush.png',
                                    'fontDefDictionary': font_defs, 'kerningDict': {}}
    fnt_meta.write_text(json.dumps(meta, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
png_meta = folder / 'qingyun-brush.png.meta'
if png_meta.exists():
    meta = json.loads(png_meta.read_text(encoding='utf-8'))
    frame = meta.get('subMetas', {}).get('f9941', {}).get('userData')
    if frame:
        frame.update(trimType='none', trimX=0, trimY=0, offsetX=0, offsetY=0,
                     width=width, height=height, rawWidth=width, rawHeight=height,
                     packable=False)
        frame['vertices'] = {'rawPosition': [-width/2,-height/2,0,width/2,-height/2,0,-width/2,height/2,0,width/2,height/2,0],
                             'indexes': [0,1,2,2,1,3], 'uv': [0,height,width,height,0,0,width,0],
                             'nuv': [0,0,1,0,0,1,1,1],
                             'minPos': [-width/2,-height/2,0], 'maxPos': [width/2,height/2,0]}
    png_meta.write_text(json.dumps(meta, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
print(f'{len(codes)} glyphs, {width}x{height}, {(folder / "qingyun-brush.png").stat().st_size} bytes')
