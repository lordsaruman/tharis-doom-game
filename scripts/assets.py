import os, re
import pathlib, urllib.request, hashlib, json, zipfile, io
out=pathlib.Path('public/menu');out.mkdir(parents=True,exist_ok=True)
base='https://raw.githubusercontent.com/lordsaruman/tharis-doom-manager/'
def get(url): 
    with urllib.request.urlopen(url,timeout=120) as r: return r.read()
def verified(url,meta):
    b=get(url)
    assert len(b)==meta['bytes'] and hashlib.sha256(b).hexdigest()==meta['sha256'],url
    return b
v3=base+'43f0f6753adc9e8e07697ee21abce2da6ebc7856/assets/game/menu/v3/'
v4=base+'af2f61a58ce99c3038219c9f54b799d5d554ac0c/assets/game/menu/components/v1/'
m=json.loads(get(v3+'manifesto.json'))['files']
for n in ['fundo-v3.png','bandeira-esquerda.png','bandeira-direita.png']:
    (out/n).write_bytes(verified(v3+n,m[n]))
for n,meta in json.loads(get(v4+'manifesto.json')).items():
    b=verified(v4+n,meta)
    if n.endswith('.zip'):
        folder=out/n.split('_')[0];folder.mkdir(exist_ok=True)
        with zipfile.ZipFile(io.BytesIO(b)) as z:
            for f in z.infolist():
                p=folder/f.filename
                assert p.resolve().is_relative_to(folder.resolve())
                if not f.is_dir():
                    p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(z.read(f))
    else: (out/n).write_bytes(b)
brand=base+'384e41890f0b1dfaa6e525481f85ea1b720dad1c/assets/brand/institutional/v1/'
symbol='06-simbolo-oficial.png'
meta=next(item for item in json.loads(get(brand+'manifesto.json'))['files'] if item['file']==symbol)
(out/symbol).write_bytes(verified(brand+symbol,dict(meta,bytes=1398246)))


# Only the isolated Vercel Preview receives the manager's public Web configuration.
if os.environ.get('VERCEL_ENV') == 'preview':
    source = get(base+'ce1084510468f11044c26690d11cc06e8dafe23c/identity-v1/firebase-config.mjs')
    if hashlib.sha256(source).hexdigest() != '54a3abe7b6700835b0d565282ff56e487053491654724fef770107cd72c6b903':
        raise ValueError('Unexpected manager configuration')
    fields = dict(re.findall(r"""(apiKey|authDomain|projectId|appId):['"]([^'"]+)['"]""", source.decode()))
    if len(fields) != 4:
        raise ValueError('Incomplete Firebase configuration')
    if os.environ.get('VERCEL_GIT_COMMIT_REF') == 'beta/consolidado':
        fields['playerRegistration'] = True
    if os.environ.get('VERCEL_GIT_COMMIT_REF') in ('codex/profile-003', 'beta/consolidado') and os.environ.get('PROFILE_N3') == '1' and os.environ.get('PROFILE_IDENTITY_PROJECT') == fields['projectId']:
        fields['playerProgressionV1'] = True
    pathlib.Path('public/identity.json').write_text(json.dumps(dict(mode='firebase', **fields)))
