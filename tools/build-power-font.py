"""Compile the small gold combat-power bitmap font used by Canvas and Cocos.

No generated artwork is modified here. The digits use OFL Lora Bold Italic;
Chinese captions use the project's OFL Ma Shan Zheng font. The checked-in
atlas is the runtime asset, so end-user devices do not need either source font.
"""
from pathlib import Path
import json
import math
import uuid
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / 'assets/gameplay-art/home/fonts'
SIZE, LINE, BASE, SCALE = 96, 128, 96, 3
CHARS = '0123456789,.万亿总战力'
digits = ImageFont.truetype(str(ROOT / 'temp/fonts/Lora-Italic.ttf'), 116 * SCALE)
digits.set_variation_by_axes([700])
chinese_source = ROOT / 'temp/fonts/MaShanZheng-Regular.ttf'
chinese = ImageFont.truetype(str(chinese_source), 98 * SCALE)
CELL, COLS = 144, 8
width, height = CELL * COLS, CELL * math.ceil(len(CHARS) / COLS)
atlas = Image.new('RGBA', (width, height))
definitions = {}
lines = [f'info face="QingyunPowerGold" size={SIZE} bold=0 italic=0 unicode=1 padding=0,0,0,0 spacing=0,0',
         f'common lineHeight={LINE} base={BASE} scaleW={width} scaleH={height} pages=1 packed=0',
         'page id=0 file="power-gold.png"', f'chars count={len(CHARS)}']

for index, char in enumerate(CHARS):
    font = digits if char in '0123456789,.' else chinese
    mask = Image.new('L', (CELL * SCALE, CELL * SCALE))
    draw = ImageDraw.Draw(mask)
    left, top, right, bottom = font.getbbox(char, anchor='ls')
    # Fixed baseline and positive bearings leave room for the copper extrusion.
    draw.text((9 * SCALE - min(0, left), BASE * SCALE), char, font=font, anchor='ls', fill=255)
    rim = mask.filter(ImageFilter.MaxFilter(2 * 2 * SCALE + 1))
    outline = mask.filter(ImageFilter.MaxFilter(2 * 4 * SCALE + 1))
    shadow = ImageChops.offset(outline, 2 * SCALE, 3 * SCALE)
    tile = Image.new('RGBA', mask.size)
    tile.paste('#4E1511', (0, 0), shadow)
    tile.paste('#A63C17', (0, 0), outline)
    tile.paste('#FFE7A2', (0, 0), rim)
    face = Image.new('RGBA', mask.size)
    gradient = ImageDraw.Draw(face)
    stops = [(0, (255, 255, 229)), (.26, (255, 235, 150)), (.50, (255, 212, 86)),
             (.63, (255, 244, 177)), (.78, (239, 169, 38)), (1, (184, 91, 16))]
    top_y, bottom_y = BASE * SCALE + top, BASE * SCALE + bottom
    for row in range(face.height):
        t = max(0, min(1, (row - top_y) / max(1, bottom_y - top_y)))
        for (a, ca), (b, cb) in zip(stops, stops[1:]):
            if a <= t <= b:
                ratio = (t-a)/(b-a)
                color = tuple(round(ca[i]+(cb[i]-ca[i])*ratio) for i in range(3))
                gradient.line((0, row, face.width, row), fill=color)
                break
    tile.paste(face, (0, 0), mask)
    tile = tile.resize((CELL, CELL), Image.Resampling.LANCZOS)
    bounds = tile.getbbox()
    assert bounds is not None, char
    l, t, r, b = bounds
    assert r < CELL and b < CELL, char
    glyph = tile.crop(bounds)
    x, y = index % COLS * CELL, index // COLS * CELL
    atlas.alpha_composite(glyph, (x, y))
    advance = max(r + 1, round(font.getlength(char) / SCALE) + 10)
    definition = {'rect': {'x': x, 'y': y, 'width': r-l, 'height': b-t},
                  'xOffset': l, 'yOffset': t, 'xAdvance': advance}
    definitions[str(ord(char))] = definition
    lines.append(f'char id={ord(char)} x={x} y={y} width={r-l} height={b-t} xoffset={l} yoffset={t} xadvance={advance} page=0 chnl=15')

atlas.save(FOLDER / 'power-gold.png', optimize=True)
(FOLDER / 'power-gold.fnt').write_text('\n'.join(lines)+'\n', encoding='utf-8')


def image_meta(path, w, h):
    target = Path(str(path)+'.meta')
    previous = json.loads(target.read_text('utf-8')) if target.exists() else None
    data = json.loads((ROOT / 'assets/gameplay-art/home/ui/home-header-v3.png.meta').read_text('utf-8'))
    old, asset_id = data['uuid'], previous['uuid'] if previous else str(uuid.uuid4())
    data = json.loads(json.dumps(data).replace(old, asset_id).replace('home-header-v3', path.stem))
    frame = data['subMetas']['f9941']['userData']
    frame.update(width=w, height=h, rawWidth=w, rawHeight=h)
    frame['vertices'] = {'rawPosition': [-w/2,-h/2,0,w/2,-h/2,0,-w/2,h/2,0,w/2,h/2,0],
                         'indexes': [0,1,2,2,1,3], 'uv': [0,h,w,h,0,0,w,0],
                         'nuv': [0,0,1,0,0,1,1,1], 'minPos': [-w/2,-h/2,0], 'maxPos': [w/2,h/2,0]}
    target.write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n', 'utf-8')
    return asset_id


texture_id = image_meta(FOLDER / 'power-gold.png', width, height)
meta_path = FOLDER / 'power-gold.fnt.meta'
meta = json.loads(meta_path.read_text('utf-8')) if meta_path.exists() else {
    'ver': '1.0.6', 'importer': 'bitmap-font', 'imported': True, 'uuid': str(uuid.uuid4()),
    'files': ['.json'], 'subMetas': {}, 'userData': {}}
meta['userData'] = {'fontSize': SIZE, 'textureUuid': texture_id, '_fntConfig': {
    'commonHeight': LINE, 'fontSize': SIZE, 'atlasName': 'power-gold.png',
    'fontDefDictionary': definitions, 'kerningDict': {}}}
meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2)+'\n', 'utf-8')
data_path = ROOT / 'assets/scripts/ui/PowerFontData.ts'
data_path.write_text('/** Generated by tools/build-power-font.py; bitmap metrics shared by both renderers. */\n'
                     f'export const POWER_FONT_SIZE={SIZE};\nexport const POWER_FONT_LINE={LINE};\n'
                     'export interface PowerGlyph {rect:{x:number;y:number;width:number;height:number};xOffset:number;yOffset:number;xAdvance:number}\n'
                     'export const POWER_GLYPHS:Record<string,PowerGlyph>='+json.dumps(definitions, separators=(',', ':'))+';\n'
                     '// Use indexed BMP characters: Cocos assumes spread operands are arrays.\n'
                     'export function powerTextWidth(text:string,size:number):number {let width=0;for(let i=0;i<text.length;i++)width+=POWER_GLYPHS[String(text.charCodeAt(i))]?.xAdvance??0;return width*size/POWER_FONT_SIZE;}\n', 'utf-8')
if not Path(str(data_path)+'.meta').exists():
    Path(str(data_path)+'.meta').write_text(json.dumps({'ver':'4.0.24','importer':'typescript','imported':True,'uuid':str(uuid.uuid4()),'files':[],'subMetas':{},'userData':{}},indent=2)+'\n','utf-8')
ornament = ROOT / 'assets/gameplay-art/home/ui/power-flame-b.png'
if ornament.exists():
    image_meta(ornament, *Image.open(ornament).size)
print(f'Compiled {len(CHARS)} glyphs: {width}x{height}, {(FOLDER / "power-gold.png").stat().st_size} bytes')
