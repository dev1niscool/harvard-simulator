"""Assemble an offline native map and optional full-capture place for Roblox Studio."""
import argparse
import base64
import gc
import json
import math
import struct
import subprocess
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path
import zstandard

HERE=Path(__file__).resolve().parent
REPO=HERE.parents[2]
SCALE=1/.28

def item(parent,cls,name):
    node=ET.SubElement(parent,'Item',{'class':cls})
    properties=ET.SubElement(node,'Properties')
    ET.SubElement(properties,'string',{'name':'Name'}).text=name
    return node

def prop(node,kind,key,val):
    e=ET.SubElement(node.find('Properties'),kind,{'name':key})
    e.text=str(val).lower() if isinstance(val,bool) else str(val)
    return e

def rgb(node,key,val):
    e=ET.SubElement(node.find('Properties'),'Color3',{'name':key})
    for axis,value in zip('RGB',val):ET.SubElement(e,axis).text=str(value/255)

def string(parent,name,text):
    o=item(parent,'StringValue',name);prop(o,'string','Value',text);return o

def script(parent,cls,name,filename):
    o=item(parent,cls,name);prop(o,'ProtectedString','Source',(HERE/filename).read_text());return o

def split_cell_data(data,idx):
    records=defaultdict(bytearray)
    for n in range(0,len(data),idx['recordBytes']):
        # Ground is a permanent joint-free campus foundation. It must be
        # physical immediately on spawn even before a neighbor cell expands.
        name,x,z=struct.unpack_from('<Hhh',data,n+8)
        if idx['names'][name]=='Ground':continue
        records[f'{x},{z}'].extend(data[n:n+idx['recordBytes']])
    return records

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('work',type=Path);parser.add_argument('out',type=Path)
    parser.add_argument('--visual',type=Path);parser.add_argument('--lune',required=True)
    parser.add_argument('--source-revision',required=True)
    parser.add_argument('--pack-manifest',type=Path)
    args=parser.parse_args()
    w=args.work.resolve(); out=args.out.resolve();out.parent.mkdir(parents=True,exist_ok=True)
    world=json.loads((REPO/'assets/world.json').read_text())
    layout=json.loads((w/'layout.json').read_text())
    extras=json.loads((w/'specials.json').read_text())
    root=ET.Element('roblox',{'version':'4'})
    ws=item(root,'Workspace','Workspace')
    prop(ws,'bool','StreamingEnabled',True);prop(ws,'int','StreamingMinRadius',128);prop(ws,'int','StreamingTargetRadius',768)
    prop(ws,'float','FallenPartsDestroyHeight',-150)
    atlas=item(ws,'Folder','Campus');foundation=item(ws,'Model','CampusFoundation')
    rs=item(root,'ReplicatedStorage','ReplicatedStorage');ss=item(root,'ServerStorage','ServerStorage')
    sv=item(root,'ServerScriptService','ServerScriptService');sp=item(root,'StarterPlayer','StarterPlayer')
    sps=item(sp,'StarterPlayerScripts','StarterPlayerScripts')
    ls=item(root,'Lighting','Lighting')
    prop(ls,'float','Brightness',2.1);prop(ls,'float','ClockTime',14.1);prop(ls,'bool','GlobalShadows',True)
    rgb(ls,'Ambient',(109,112,114));rgb(ls,'OutdoorAmbient',(156,166,171));rgb(ls,'FogColor',(193,213,221));prop(ls,'float','FogEnd',16000)
    string(ss,'SourceRevision',args.source_revision)
    destinations=list(layout['destinations'])
    room=extras['destinations'][0];pos=room['position'];target=room['target']
    destinations.append({'id':'annenberg-dining','name':'Annenberg Hall · Dining floor','group':'North campus',
        'x':round(pos[0],4),'z':round(pos[2],4),'y':round(pos[1]-1.68,4),
        'heading':round((math.degrees(math.atan2(target[0]-pos[0],pos[2]-target[2]))+360)%360,2)})
    string(rs,'CampusDestinations',json.dumps(destinations,separators=(',',':')))
    string(rs,'CampusMap',(w/'map.json').read_text())
    script(sps,'LocalScript','Campus walk','CampusWalk.client.luau')
    script(sps,'LocalScript','Native window detail','CampusFacade.client.luau')
    script(sv,'Script','Campus walk','CampusWalk.server.luau')
    script(sv,'Script','Stream nearby campus','CampusStream.server.luau')
    script(ss,'ModuleScript','CampusNativeCells','CampusNativeCells.luau')
    store=item(ss,'Folder','CampusNativeData')
    reserve=item(ss,'Folder','CampusInitialOverview')
    idx=json.loads((w/'native-index.json').read_text())
    string(store,'Index',json.dumps({k:idx[k] for k in ('names','materials','recordBytes')},separators=(',',':')))
    data=(w/'native-parts.bin').read_bytes();rec=split_cell_data(data,idx)
    compressor=zstandard.ZstdCompressor(level=12)
    for key,raw in sorted(rec.items()):
        node=item(store,'Folder',key); encoded=base64.b64encode(compressor.compress(raw)).decode('ascii')
        for offset in range(0,len(encoded),116000):
            string(node,f'{offset//116000+1:03}',encoded[offset:offset+116000])
    # All nodes needed by visual_instances, including starter scripts, now exist.
    if args.visual:
        from visual_instances import attach_visual
        attach_visual(root,args.visual.resolve(),include_data=not args.pack_manifest)
    if args.pack_manifest:
        packs=json.loads(args.pack_manifest.read_text())
        manifest_root=item(ss,'Folder','CampusPackManifest')
        encoded=json.dumps([{'name':pack['name'],'entries':pack['entries']} for pack in packs],separators=(',',':'))
        for j in range(0,len(encoded),110000): string(manifest_root,f'{j//110000+1:03}',encoded[j:j+110000])
        ids=item(ss,'Folder','CampusVisualPackIds')
        for pack in packs: prop(item(ids,'IntValue',pack['name']),'int64','Value',0)
        script(sv,'Script','Mount owner campus models','MountVisualPacks.server.luau')
    target=w/(out.stem+'.rbxlh')
    ET.ElementTree(root).write(target,encoding='utf-8',xml_declaration=False)
    del root,ws,ss,rs,sv,sp,sps,ls,atlas,foundation,store,node,data,rec
    gc.collect()
    spec={'bounds':world['meta']['bounds'],'start':destinations[0],'revision':args.source_revision}
    (w/'place-spec.json').write_text(json.dumps(spec))
    subprocess.run([args.lune,'run',str(HERE/'assemble_place.luau'),str(target),str(w),str(out)],check=True)
    target.unlink()
    print('Wrote',out,out.stat().st_size)
if __name__=='__main__':main()
