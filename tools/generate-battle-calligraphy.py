"""Build the compact, pre-rasterized ink glyph atlas used by combat VFX."""
from pathlib import Path
from random import Random
from copy import deepcopy
import json
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT = Path(r"C:\Windows\Fonts\simkai.ttf")
OUTPUT = Path(__file__).resolve().parents[1] / "assets/gameplay-art/sprites/battle-calligraphy.png"
GLYPHS = "镇雷定缚回莲"
CELL = 192
font = ImageFont.truetype(str(FONT), 155)
atlas = Image.new("RGBA", (CELL * 2, CELL * 3), (0, 0, 0, 0))
rng = Random(3818)

for i, glyph in enumerate(GLYPHS):
    mask = Image.new("L", (CELL, CELL))
    draw = ImageDraw.Draw(mask)
    box = draw.textbbox((0, 0), glyph, font=font, stroke_width=0)
    draw.text(((CELL - (box[2] - box[0])) / 2 - box[0],
               (CELL - (box[3] - box[1])) / 2 - box[1]), glyph, font=font, fill=255)
    outline = mask.filter(ImageFilter.MaxFilter(9))
    bloom = outline.filter(ImageFilter.GaussianBlur(8))
    cell = Image.new("RGBA", (CELL, CELL))
    cell.paste((213, 177, 96, 0), (0, 0, CELL, CELL))
    cell.putalpha(bloom.point(lambda a: int(a * .28)))
    gold = Image.new("RGBA", (CELL, CELL), (232, 198, 119, 0))
    gold.putalpha(outline)
    cell.alpha_composite(gold)
    ink = Image.new("RGBA", (CELL, CELL), (25, 42, 43, 0))
    pixels = ink.load()
    source = mask.load()
    for y in range(CELL):
        for x in range(CELL):
            a = source[x, y]
            if a:
                grain = rng.randrange(0, 38)
                pixels[x, y] = (21 + grain // 5, 38 + grain // 6, 40 + grain // 6,
                                max(0, min(255, a - grain)))
    cell.alpha_composite(ink)
    atlas.alpha_composite(cell, ((i % 2) * CELL, (i // 2) * CELL))

OUTPUT.parent.mkdir(parents=True, exist_ok=True)
atlas.save(OUTPUT, optimize=True)
meta_path = OUTPUT.with_suffix(OUTPUT.suffix + ".meta")
if meta_path.exists():
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    template = json.loads((OUTPUT.parent / "sprites-cutout.png.meta").read_text(encoding="utf-8"))
    sprite = deepcopy(template["subMetas"]["f9941"])
    sprite["uuid"] = meta["uuid"] + "@f9941"
    sprite["displayName"] = "battle-calligraphy"
    data = sprite["userData"]
    data["imageUuidOrDatabaseUri"] = meta["uuid"] + "@6c48a"
    data["width"] = data["rawWidth"] = CELL * 2
    data["height"] = data["rawHeight"] = CELL * 3
    vertices = data["vertices"]
    vertices["rawPosition"] = [-CELL, -CELL * 1.5, 0, CELL, -CELL * 1.5, 0,
                               -CELL, CELL * 1.5, 0, CELL, CELL * 1.5, 0]
    vertices["uv"] = [0, CELL * 3, CELL * 2, CELL * 3, 0, 0, CELL * 2, 0]
    vertices["minPos"] = [-CELL, -CELL * 1.5, 0]
    vertices["maxPos"] = [CELL, CELL * 1.5, 0]
    meta["subMetas"]["f9941"] = sprite
    meta["userData"]["type"] = "sprite-frame"
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(OUTPUT)
