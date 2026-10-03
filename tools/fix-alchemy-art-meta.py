"""Register the final alchemy sprites as SpriteFrames in Creator 3.8."""
from pathlib import Path
from copy import deepcopy
import json
from uuid import uuid4

root = Path('assets/gameplay-art/home/alchemy')
template = json.loads(Path('assets/gameplay-art/home/disciple/female.jpg.meta').read_text(encoding='utf-8'))['subMetas']['f9941']
base_meta = json.loads((root / 'spirit-herb-v2.png.meta').read_text(encoding='utf-8'))
for name, width, height in (('spirit-herb-v2', 192, 178), ('alchemy-flame-v2', 256, 384), ('alchemy-items-v3', 1024, 1280)):
    path = root / f'{name}.png.meta'
    if path.exists():
        meta = json.loads(path.read_text(encoding='utf-8'))
    else:
        meta = deepcopy(base_meta)
        meta['uuid'] = str(uuid4())
    uuid = meta['uuid']
    meta['subMetas']['6c48a']['uuid'] = uuid + '@6c48a'
    meta['subMetas']['6c48a']['displayName'] = name
    frame = deepcopy(template)
    frame['uuid'] = uuid + '@f9941'
    frame['displayName'] = name
    data = frame['userData']
    data['imageUuidOrDatabaseUri'] = uuid + '@6c48a'
    data.update(width=width, height=height, rawWidth=width, rawHeight=height,
                borderTop=0, borderBottom=0, borderLeft=0, borderRight=0,
                packable=False)
    vertices = data['vertices']
    vertices['rawPosition'] = [-width/2,-height/2,0,width/2,-height/2,0,-width/2,height/2,0,width/2,height/2,0]
    vertices['uv'] = [0,height,width,height,0,0,width,0]
    vertices['minPos'] = [-width/2,-height/2,0]
    vertices['maxPos'] = [width/2,height/2,0]
    meta['subMetas']['f9941'] = frame
    meta['userData']['type'] = 'sprite-frame'
    meta['subMetas']['6c48a']['userData']['wrapModeS'] = 'clamp-to-edge'
    meta['subMetas']['6c48a']['userData']['wrapModeT'] = 'clamp-to-edge'
    path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

