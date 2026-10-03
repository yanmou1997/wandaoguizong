"""Deterministic 96px nine-slice surfaces for the formal outgame UI."""
from pathlib import Path
from PIL import Image, ImageDraw
import random

ROOT = Path("assets/gameplay-art/home/ui")
ROOT.mkdir(parents=True, exist_ok=True)

def skin(name, top, bottom, edge, inner, seed):
    random.seed(seed)
    image = Image.new("RGBA", (96, 96))
    pixels = image.load()
    for y in range(96):
        for x in range(96):
            t = y / 95
            grit = random.randint(-3, 3)
            wave = int(2 * (1 - abs(x - 48) / 48))
            pixels[x, y] = tuple(max(0, min(255, round(top[i] * (1-t) + bottom[i] * t) + grit + wave)) for i in range(3)) + (255,)
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((1, 1, 94, 94), radius=13, outline=edge, width=2)
    draw.rounded_rectangle((5, 5, 90, 90), radius=10, outline=inner, width=1)
    for x, y, dx, dy in [(10,10,1,1),(86,10,-1,1),(10,86,1,-1),(86,86,-1,-1)]:
        draw.line((x,y,x+dx*8,y),fill=edge,width=1)
        draw.line((x,y,x,y+dy*8),fill=edge,width=1)
        draw.ellipse((x-2,y-2,x+2,y+2),fill=inner)
    image.save(ROOT / (name + ".png"))

skin("paper", (248,244,230), (235,230,210), (182,161,113), (219,209,181), 1203)
skin("jade", (77,132,117), (34,80,76), (205,181,122), (143,184,164), 1204)
skin("gold", (218,188,123), (143,103,54), (248,222,153), (174,129,68), 1205)
