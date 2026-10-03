"""Keep the licensed brush font small enough for the WeChat art subpackage."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parents[1] / "temp" / "python-packages"))
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).parents[1]
sources = [
    root / "assets/scripts/disciple/PrototypeDisciple.ts",
    root / "assets/scripts/disciple/DiscipleData.ts",
    root / "assets/scripts/disciple/TraitData.ts",
    root / "assets/scripts/progression/ArtifactData.ts",
    root / "assets/scripts/progression/RealmData.ts",
]
characters = set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz ◇❮❯·↑+/%：，。！？、─－（）()【】\n")
for source in sources:
    characters.update(char for char in source.read_text(encoding="utf-8") if ord(char) >= 0x2E80)

font = TTFont(root / "temp/fonts/MaShanZheng-Regular.ttf")
options = subset.Options()
options.layout_features = ["*"]
subsetter = subset.Subsetter(options=options)
subsetter.populate(unicodes=[ord(char) for char in characters])
subsetter.subset(font)
target = root / "assets/gameplay-art/home/fonts/ma-shan-zheng-ui.ttf"
font.save(target)
print(f"{len(characters)} characters, {target.stat().st_size} bytes")
