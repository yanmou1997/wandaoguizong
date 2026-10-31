"""Export an embedded roster text font with a project-specific family name."""
from pathlib import Path
import sys
root = Path(__file__).parents[1]
sys.path.insert(0, str(root / 'temp/python-packages'))
from fontTools import subset
from fontTools.ttLib import TTFont
sources = list((root / 'assets/scripts/disciple').glob('*.ts')) + [
    root / 'assets/scripts/progression/RealmData.ts',
    root / 'assets/scripts/progression/BreakthroughTrial.ts',
    root / 'assets/scripts/progression/ArtifactData.ts',
    root / 'assets/scripts/progression/EquipmentData.ts',
    root / 'assets/scripts/progression/FormalTraining.ts',
    root / 'assets/scripts/home/HomeController.ts',
    root / 'assets/scripts/home/HomePresentation.ts',
    root / 'assets/scripts/home/PlayerGuide.ts',
    root / 'assets/scripts/ui/CombatPowerBadge.ts',
    root / 'assets/scripts/ui/ExplorationPresentation.ts',
    root / 'assets/scripts/social/FriendRankingView.ts',
    root / 'assets/scripts/rogue/RoguePreparation.ts',
    root / 'assets/scripts/rogue/DungeonConfig.ts',
]
characters = set('0123456789 ‹›▾◇·/：，。')
# Preserve existing release glyphs while adding the equipment view's copy.
target = root / 'assets/gameplay-art/home/fonts/qingyun-roster-text.ttf'
if target.exists():
    with TTFont(target) as previous_font:
        characters.update(chr(code) for code in previous_font.getBestCmap())
for source in sources:
    characters.update(source.read_text(encoding='utf-8'))
font = TTFont(root / 'temp/fonts/LXGWWenKaiLite-Regular.ttf')
options = subset.Options()
options.layout_features = ['*']
subsetter = subset.Subsetter(options=options)
subsetter.populate(unicodes=[ord(char) for char in characters])
subsetter.subset(font)
# The upstream's reserved family names are not used for this game-only subset.
for record in font['name'].names:
    if record.nameID in (1, 3, 4, 6, 16, 21):
        record.string = 'QingyunRosterText'.encode(record.getEncoding())
    elif record.nameID in (2, 17, 22):
        record.string = 'Regular'.encode(record.getEncoding())
font.save(target)
print(f'{len(characters)} characters, {target.stat().st_size} bytes')
