"""Register generated surfaces as sliced SpriteFrames in Creator 3.8."""
from pathlib import Path
from copy import deepcopy
import json

root = Path('assets/gameplay-art/home/ui')
template = json.loads(Path('assets/gameplay-art/home/disciple/female.jpg.meta').read_text(encoding='utf-8'))['subMetas']['f9941']
for name in ('paper', 'jade', 'gold'):
    path = root / (name + '.png.meta')
    meta = json.loads(path.read_text(encoding='utf-8'))
    uuid = meta['uuid']
    frame = deepcopy(template)
    frame['uuid'] = uuid + '@f9941'
    frame['displayName'] = name
    data = frame['userData']
    data['imageUuidOrDatabaseUri'] = uuid + '@6c48a'
    data.update(width=96, height=96, rawWidth=96, rawHeight=96,
                borderTop=16, borderBottom=16, borderLeft=16, borderRight=16)
    data['vertices']['rawPosition'] = [-48,-48,0,48,-48,0,-48,48,0,48,48,0]
    data['vertices']['uv'] = [0,96,96,96,0,0,96,0]
    data['vertices']['minPos'] = [-48,-48,0]
    data['vertices']['maxPos'] = [48,48,0]
    meta['subMetas']['f9941'] = frame
    meta['userData']['type'] = 'sprite-frame'
    meta['subMetas']['6c48a']['userData']['wrapModeS'] = 'clamp-to-edge'
    meta['subMetas']['6c48a']['userData']['wrapModeT'] = 'clamp-to-edge'
    path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

