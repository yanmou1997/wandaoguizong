"""Keep the licensed brush font small enough for the WeChat art subpackage."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parents[1] / "temp" / "python-packages"))
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).parents[1]
sources = [
    root / "assets/scripts/disciple/PrototypeDisciple.ts",
    root / "assets/scripts/disciple/DiscipleEquipmentPage.ts",
    root / "assets/scripts/disciple/EquipmentView.ts",
    root / "assets/scripts/disciple/RosterPage.ts",
    root / "assets/scripts/disciple/DiscipleTheme.ts",
    root / "assets/scripts/disciple/PrototypeCultivation.ts",
    root / "assets/scripts/disciple/RecruitPresentation.ts",
    root / "assets/scripts/disciple/DiscipleData.ts",
    root / "assets/scripts/disciple/TraitData.ts",
    root / "assets/scripts/progression/ArtifactData.ts",
    root / "assets/scripts/progression/EquipmentData.ts",
    root / "assets/scripts/progression/RealmData.ts",
    root / "assets/scripts/ui/ModuleTheme.ts",
    root / "assets/scripts/ui/AlchemyPresentation.ts",
    root / "assets/scripts/ui/ExplorationPresentation.ts",
    root / "assets/scripts/social/FriendRankingView.ts",
    root / "assets/scripts/rogue/RoguePreparation.ts",
    root / "assets/scripts/home/HomeController.ts",
    root / "assets/scripts/alchemy/AlchemyData.ts",
    root / "assets/scripts/rogue/DungeonConfig.ts",
    root / "assets/scripts/progression/AdventureData.ts",
    root / "assets/scripts/progression/ExplorationData.ts",
]
characters = set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz .–◇❮❯·↑+/%：，。！？、─－（）()【】\n")
# Preserve released glyphs when source lists change between game features.
target = root / "assets/gameplay-art/home/fonts/ma-shan-zheng-ui.ttf"
if target.exists():
    with TTFont(target) as previous_font:
        characters.update(chr(code) for code in previous_font.getBestCmap())
# Only region headlines use the brush face; body copy uses the existing UI font.
characters.update("青云山外云竹山林古修遗迹天渊禁地")
for source in sources:
    characters.update(char for char in source.read_text(encoding="utf-8") if ord(char) >= 0x2E80)

font = TTFont(root / "temp/fonts/MaShanZheng-Regular.ttf")
# Upstream omits U+00B7 although it includes a visually equivalent centered
# bullet. Add a cmap alias before subsetting so both TTF and baked Cocos
# BitmapFont render the separator used by live game action labels.
source_cmap = font.getBestCmap()
if 0x00B7 not in source_cmap and 0x2022 in source_cmap:
    for table in font['cmap'].tables:
        if table.isUnicode():
            table.cmap[0x00B7] = source_cmap[0x2022]
options = subset.Options()
options.layout_features = ["*"]
subsetter = subset.Subsetter(options=options)
subsetter.populate(unicodes=[ord(char) for char in characters])
subsetter.subset(font)
font.save(target)
print(f"{len(characters)} characters, {target.stat().st_size} bytes")
