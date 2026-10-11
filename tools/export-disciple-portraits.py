"""Technical game export only: preserve generated composition, resize and JPEG encode."""
from pathlib import Path
import json, uuid, hashlib, shutil
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'docs/art-source/disciple-portraits-20261009'
MANIFEST = SOURCE / 'manifest.json'
OUT = ROOT / 'assets/gameplay-art/home/disciple/portraits'
manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
OUT.mkdir(parents=True, exist_ok=True)
folder_meta = Path(str(OUT) + '.meta')
if not folder_meta.exists():
    folder_meta.write_text(json.dumps({'ver':'1.2.0','importer':'directory','imported':True,'uuid':str(uuid.uuid4()),'files':[],'subMetas':{},'userData':{}},indent=2),encoding='utf-8')

for portrait in manifest['portraits']:
    hint = SOURCE / (portrait['id'] + '.source.txt')
    if hint.exists(): portrait['source'] = hint.read_text(encoding='utf-8').strip()
    if not portrait['source']: continue
    original = Path(portrait['source'])
    target = OUT / (portrait['id'] + '.jpg')
    digest = hashlib.sha256(original.read_bytes()).hexdigest()
    if not target.exists() or portrait.get('sourceSha256') != digest:
        image = Image.open(original).convert('RGB')
        image.thumbnail((600,800), Image.Resampling.LANCZOS)
        image.save(target, quality=62, optimize=True)
    meta_path=Path(str(target)+'.meta')
    if not meta_path.exists():
        identity=str(uuid.uuid4())
        meta={'ver':'1.0.27','importer':'image','imported':True,'uuid':identity,'files':['.jpg','.json'],'subMetas':{'6c48a':{'importer':'texture','uuid':identity+'@6c48a','displayName':portrait['id'],'id':'6c48a','name':'texture','userData':{'wrapModeS':'clamp-to-edge','wrapModeT':'clamp-to-edge','minfilter':'linear','magfilter':'linear','mipfilter':'none','anisotropy':0,'isUuid':True,'imageUuidOrDatabaseUri':identity,'visible':False},'ver':'1.0.22','imported':True,'files':['.json'],'subMetas':{}}},'userData':{'type':'texture','fixAlphaTransparencyArtifacts':False,'hasAlpha':False,'redirect':identity+'@6c48a'}}
        meta_path.write_text(json.dumps(meta,indent=2),encoding='utf-8')
    portrait.update(sourceSha256=digest,asset=str(target.relative_to(ROOT)).replace('\\','/'),sizeBytes=target.stat().st_size)

MANIFEST.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
ready=[p for p in manifest['portraits'] if p.get('asset')]
print(f'Exported {len(ready)}/36 portraits, {sum(p["sizeBytes"] for p in ready):,} bytes')

# Preserve superseded illustrations outside the game bundles, once all replacements exist.
if len(ready)==36:
    old=['disciple/female.jpg','disciple/male.jpg','disciple/female-v2.jpg','disciple/male-v2.jpg','cultivation/ritual-female.jpg','cultivation/ritual-male.jpg','cultivation/success-female.jpg','cultivation/success-male.jpg','ui/cultivation/ritual-scene.jpg','ui/cultivation/success-scene.jpg']
    for name in old:
        for suffix in ['', '.meta']:
            current=ROOT/'assets/gameplay-art/home'/(name+suffix)
            archive=SOURCE/'previous-art'/(name+suffix)
            if current.exists():
                assert current.resolve().is_relative_to(ROOT/'assets/gameplay-art/home')
                assert archive.resolve().is_relative_to(SOURCE)
                archive.parent.mkdir(parents=True,exist_ok=True)
                if archive.exists():
                    assert current.read_bytes()==archive.read_bytes(),f'Archive conflict: {archive}'
                    current.unlink()
                else: shutil.move(str(current),str(archive))
