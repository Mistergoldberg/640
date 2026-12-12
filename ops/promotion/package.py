#!/usr/bin/env python3
"""Assemble only the approved prototype files; never scan either photo library."""
import argparse, hashlib, json, pathlib, shutil, subprocess, urllib.parse
ROOT=pathlib.Path(__file__).resolve().parents[2]
p=argparse.ArgumentParser();p.add_argument('--prototype',type=pathlib.Path,required=True);args=p.parse_args()
subprocess.run(['node','microsite/player/build.mjs'],cwd=ROOT,check=True)
local=ROOT/'ops/promotion/.local';payload=local/'payload';(payload/'collection').mkdir(parents=True,exist_ok=True)
source=json.loads((args.prototype/'.private/collection.json').read_text());public={'galleries':[]}
for original in source['galleries']:
 album={k:original[k] for k in ('slug','date','title','cover','frames')}
 for image in [album['cover'],*album['frames']]:
  url=urllib.parse.urlsplit(image['src'])
  if url.netloc!='127.0.0.1:18088' or not url.path.startswith('/wp-content/uploads/') or '..' in pathlib.PurePosixPath(urllib.parse.unquote(url.path)).parts:raise ValueError('Unexpected source media URL')
  image['src']='https://thesubversiveartist.com'+url.path
 public['galleries'].append(album)
(payload/'collection/collection.json').write_text(json.dumps(public,separators=(',',':'),ensure_ascii=False)+'\n')
for name in ('pretec.JPG','pixilation-splash.mp4'):shutil.copy2(args.prototype/'.private'/name,payload/'collection'/name)
files=json.loads((ROOT/'ops/promotion/public-files.json').read_text())
for name in files:
 if name.startswith('collection/'):continue
 target=payload/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(ROOT/'microsite'/name,target)
receipt={'prototype_commit':subprocess.check_output(['git','-C',str(args.prototype.parent),'rev-parse','HEAD'],text=True).strip(),'albums':len(public['galleries']),'frames':sum(len(a['frames']) for a in public['galleries']),'files':{name:{'bytes':(payload/name).stat().st_size,'sha256':hashlib.sha256((payload/name).read_bytes()).hexdigest()} for name in files}}
(local/'payload-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps({'files':len(files),'bytes':sum(v['bytes'] for v in receipt['files'].values()),'albums':receipt['albums'],'frames':receipt['frames']}))
