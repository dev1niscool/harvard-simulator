"""Partition the exact Roblox visual payload into ownable model assets and validate it."""
import argparse
import base64
import hashlib
import json
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path
from build_place import item, string

HERE=Path(__file__).resolve().parent
def main():
    p=argparse.ArgumentParser();p.add_argument('visual',type=Path);p.add_argument('out',type=Path)
    p.add_argument('--revision',required=True);p.add_argument('--lune',required=True);args=p.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    current=[]; groups=[]; size=0
    for entry in sorted((args.visual/'payload').glob('*.zst')):
        if current and size+entry.stat().st_size>12_300_000: groups.append(current);current=[];size=0
        current.append(entry);size+=entry.stat().st_size
    if current:groups.append(current)
    if not groups: raise ValueError('Empty source payload')
    manifest=[]
    for i,entries in enumerate(groups,1):
        name=f'HarvardCampusPack{i:02}'
        tree=ET.Element('roblox',{'version':'4'});model=item(tree,'Model',name)
        string(model,'SourceRevision',args.revision);folder=item(model,'Folder','Packets');parts=[]
        for f in entries:
            text=base64.b64encode(f.read_bytes()).decode('ascii');node=item(folder,'Folder',f.stem)
            for j in range(0,len(text),116000):string(node,f'{j//116000+1:03}',text[j:j+116000])
            parts.append([f.stem,len(text),hashlib.sha256(text.encode()).hexdigest()])
        xml=args.out/(name+'.rbxmx')
        ET.ElementTree(tree).write(xml,encoding='utf-8')
        path=xml.with_suffix('.rbxm')
        subprocess.run([args.lune,'run',str(HERE/'model_to_binary.luau'),str(xml),str(path)],check=True)
        if path.stat().st_size>=20_000_000:raise ValueError('Model exceeds the Open Cloud 20 MB asset ceiling')
        xml.unlink()
        manifest.append({'name':name,'entries':parts,'file':path.name,'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
        print(name,len(entries),path.stat().st_size,flush=True)
    (args.out/'packs.json').write_text(json.dumps(manifest,separators=(',',':')))
    print('Verified',len(manifest),'owner asset models containing',sum(len(g) for g in groups),'full-capture payloads.')
if __name__=='__main__':main()
