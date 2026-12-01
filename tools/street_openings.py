"""Compile photographed architectural *parts*, measured frontage axes and opening schedules.
Run after tools/street_fronts.py from any working directory. The original image remains
in the evidence archive. No patch of street, foliage, sky or adjoining facade is drawn.
"""
import csv
import json
from pathlib import Path

import numpy as np
from PIL import Image
from shapely.geometry import MultiLineString
from street_fronts import frame_for, register_front, warp
from street_opening_readings import readings

ROOT = Path(__file__).resolve().parents[1]
# Crops of clear sash and door leaves on the original rectified detail cards (percent).
# An optional second light preserves differences in curtains and reflected sky.
# Store signs have their own horizontal texture panels. They never cover display glass.
samples = {
 '457-10': {'d': [(4,17,32,94),(48,18,77,94)]},
 '457-14': {'d': [(9,28,34,90),(63,29,85,86)]},
 '470-18': {'d': [(25,25,49,94),(59,25,82,94)]},
 '470-17': {'d': [(19,26,45,94),(70,26,97,94)]},
 '498-1': {'d': [(33,25,62,85)]},
 '401-3': {'g':[(40,4,50,64),(7,5,14,51)]},
 '401-4': {'w':[(45,18,59,48),(75,18,89,48)]},
 '401-8': {'a':[(40,2,52,83)]},
 '376-4': {'g':[(15,7,33,24),(42,9,60,25),(68,10,85,26),(15,40,33,58),(46.8,42,60,58),(69,42,85,58)],'s':[(8,79,36,98),(56,80,91,97)],'d':[(42.5,79,49,99)],'sign':[(0,61,100,72.9)]},
 '376-5': {'g':[(26,22,37,71)]},
 '345-9': {'s':[(76,37,92,67)]},
 '332-4': {'w':[(44,58,59,85)]},
 '345-16': {'w':[(72,16,78,41),(82,18,87,42)]},
 '245-24': {'g':[(44,7,63,28),(87,6,94,26)]},
 '345-1': {'s':[(9,40,23,75)],'d':[(46,54,61,93)],'sign':[(3,0,89,16)]},
 '345-6': {'a':[(47,21,67,66)]},
 '476-5': {'d':[(27,29,66,93)]},
 '389-9': {'w':[(70,39,76,55),(82,39,88,55)],'a':[(70.1,89,74,98)]},
 '389-14': {'g':[(57,17,72,74)]},
 '389-18': {'s':[(6,45,28,91),(44,46,80,91)],'sign':[(30,2,72,16)]},
 '405-25': {'w':[(35,13,40,45),(53,13,61,43)]},
 '405-16': {'w':[(70,7,80,42),(11,8,20,42)]},
 '405-2': {'w':[(16,25,25,72),(61,33,70,77)]},
 '389-5': {'w':[(55,22,65,87),(24,27,36,86)]},
 '439-13': {'w':[(38,1,50,22),(38,59,50,79)]},
 '408-10': {'w':[(14,43,19,52),(21,44,30,52)],'e':[(47,87,58,99)]},
 '407-1': {'w':[(57,9,71,35),(8,16,15,41)]},
 '389-6': {'w':[(39,15,41.8,23),(33,34,35.5,44)]},
 '357-5': {'w':[(18,8,22,26),(57,5,61,25)]},
 '355-10': {'g':[(48,5,62,34),(84,7,95,33)]},
 '355-13': {'a':[(47,9,61,85)]},
 '389-10': {'w':[(32,9,38,28),(49,9,54,30)]},
 '376-6': {'g':[(58,25,88,77),(5,19,22,76)]},
 '376-7': {'s':[(23,39,43,88)],'sign':[(21,0,61,29)]},
 '349-16': {'d':[(35,52,59,94)]},
 '325-5': {'w':[(54,15,64,41),(19,9,29,36)]},
 '405-22': {'w':[(11,9,18,48),(37,7,43,47)]},
 '405-10': {'w':[(75,65,80,88)],'e':[(45,64,52,92)]},
 '319-25': {'w':[(56,8,59,31),(76,9,80,31)]},
 '349-21': {'w':[(15,33,24,70),(66,23,75,60)]},
 '439-7': {'g':[(62,54,72,88)]},
 '439-16': {'g':[(28,5,46,46),(55,5,71,46)],'a':[(29,69,46,96)]},
 '470-25': {'g':[(29,46,54,59),(75,43,85,58)]},
 '470-26': {'g':[(16,43,25,65),(84,43,90,52)]},
 '470-28': {'w':[(29,8,38,31),(83,14,90,34)]},
}
# Placement of independently modeled signboards on the full elevation (l,t,r,b).
sign_boards = {'376-4':(0,61,100,73),'345-1':(0,48,98,58),'389-18':(37,8,68,19),'376-7':(36,19,53,34),'345-9':(37,9,68,20)}
# Surround, finish and a limited set of elevation-wide architectural features.
# A porch defines left/right bounds and soffit height measured upwards from ground.
porches = {'457-10':(18,56,.41),'457-14':(38,72,.38),'470-18':(52,96,.35),
 '470-17':(36,65,.48),'498-1':(39,65,.55),'349-16':(5,40,.55),
 '349-21':(4,36,.61),'319-25':(34,62,.48),'389-5':(9,94,.40)}
trim = {'457-10':'deddd0','457-14':'e4d3b2','470-18':'eee5d4','470-17':'e6e8e1','498-1':'b48a46','401-3':'aaa6a0',
 '401-8':'c0bfb8','345-1':'851b51','389-18':'424d51','389-14':'dbdcd6','405-16':'c7c5b7','405-2':'d8d5c7',
 '389-5':'dddacf','407-1':'653c35','349-16':'b8b293','349-21':'c5b8a5','439-16':'a9a5a1','470-25':'dedac2',
 '470-26':'b9b99f','470-28':'dbddcf','376-5':'755545','355-10':'866b60','376-6':'796657','405-22':'635c56'}
shutters = {'470-18','498-1','405-2'}
# Full-size original photographs supply undistorted clean panes where the detail
# card only shows the doorway, and the glass door inside Farkas Hall's east portico.
native = {
 '457-14':{'w':[(47.4,17,52.3,17.5,52.5,28.9,47.9,28.4),(62.4,42,66.6,42,67.9,53.4,63.3,53.6)]},
 '389-9':{'d':[(73.4,73.5,78.3,73.1,79.4,93.8,73.1,94.1)]},
}
wood_extras={'319-25':'cbbd9a','349-21':'a8a29a','470-25':'85987c','470-26':'d8d3b4','470-28':'bcc0bf'}


def main():
    evidence={r['id']:r for filename in ['street-photo-archive','corridor-extra-photos'] for r in json.loads((ROOT/f'research/{filename}.json').read_text())}
    full={r['city_id']:r for r in csv.DictReader((ROOT/'research/street-elevation-corners.csv').open())}
    street=list(csv.DictReader((ROOT/'research/street-architecture.csv').open()))
    extra=list(csv.DictReader((ROOT/'research/corridor-extra-fronts.csv').open()))
    ids=[r['city_id'] for r in street if r['source_quad_percent_tl_tr_br_bl']]+[r['city_id'] for r in extra]
    assert set(ids)==set(readings)==set(full)
    world=json.loads((ROOT/'assets/world.json').read_text());buildings={b['id']:b for b in world['buildings']}
    vertices=np.memmap(ROOT/'assets/structures.bin',dtype='<f4',mode='r').reshape(-1,3)
    rows={r['city_id']:r for r in street+extra}
    atlas=Image.new('RGB',(2048,1024));capacity=112;slot=0;sign_index=0;output={};total=0

    def pack(im):
        nonlocal slot
        assert slot<capacity,slot
        x=(slot%16)*128;y=(slot//16)*128
        tile=im.resize((122,122),Image.Resampling.LANCZOS)
        atlas.paste(Image.fromarray(np.pad(np.array(tile),((3,3),(3,3),(0,0)),mode='edge')),(x,y))
        slot+=1;return slot-1

    def sign_tile(im):
        nonlocal sign_index
        tile=im.resize((394,122),Image.Resampling.LANCZOS)
        atlas.paste(Image.fromarray(np.pad(np.array(tile),((3,3),(3,3),(0,0)),mode='edge')),(sign_index*400,896))
        sign_index+=1
        return 127+sign_index

    def sample(src,box):
        l,t,r,b=[max(0,min(100,n)) for n in box]
        return src.crop((l*src.width/100,t*src.height/100,r*src.width/100,b*src.height/100))

    for index,id in enumerate(ids):
        original=Image.open(ROOT/evidence[id]['file']).convert('RGB')
        corners=np.array(list(map(float,full[id]['source_quad_percent_tl_tr_br_bl'].split()))).reshape(4,2)
        rectified=warp(original,corners*np.array(original.size)/100,(512,512))
        row=rows[id]
        detail_source=Image.open(ROOT/row['texture_reference']).convert('RGB') if row.get('texture_reference') else original
        detail_corners=np.asarray(list(map(float,row['source_quad_percent_tl_tr_br_bl'].split()))).reshape(4,2)
        source=warp(detail_source,detail_corners*np.array(detail_source.size)/100,(900,900))
        tiles={}
        for kind,boxes in samples.get(id,{}).items():
            if kind=='sign':
                sign=sample(source,boxes[0])
                if id=='376-4':
                    # The streetlight and parking placard overlap the S and O of
                    # DICKSON. BROS. has the same two raised letters in full view.
                    w,h=sign.size
                    px=lambda x: round(x*w/540)
                    sign.paste(sign.crop((px(3),0,px(19),h)).resize((px(291)-px(195),h)),(px(195),0))
                    sign.paste(sign.crop((px(490),0,px(527),h)),(px(197),0))
                    sign.paste(sign.crop((px(446),0,px(491),h)),(px(244),0))
                tiles[kind]=[sign_tile(sign)]
            else:tiles[kind]=[pack(sample(source,box)) for box in boxes]
        for kind,quads in native.get(id,{}).items():
            tiles[kind]=[pack(warp(original,np.array(q).reshape(4,2)*np.array(original.size)/100,(138,138))) for q in quads]
        if id=='345-9': tiles['sign']=[sign_tile(sample(rectified,(34,7,69,14)))]
        item={'trim':int(trim.get(id,'bcb0a0'),16),'tiles':tiles,'rows':[]}
        if index>=38:
            row=extra[index-38];road=MultiLineString([r['line'] for r in world['roads'] if r['name'].lower()==row['street'].lower() and r['kind']=='street'])
            frame,_=frame_for(buildings[id],road,None,world['meshes'],vertices,int(row['bays']))
            span,height,_,start=register_front(buildings[id],frame,world['meshes'],vertices)
            item['frame']=frame[:6]+[round(float(start),3),round(float(span),3),round(float(height),3)]
            if id in wood_extras:item.update(wall='street-base-wood',color=int(wood_extras[id],16))
            if id=='439-7':item.update(wall='street-base-brick',color=0xa45e47)
            if id=='439-16':item.update(wall='street-base-stone',color=0xb9ada1)
            if id=='319-24':item.update(wall='street-base-stone',color=0x595352)
        if id in porches:item['porch']=porches[id]
        if id in shutters:item['shutters']=True
        if id in sign_boards:item['sign']=sign_boards[id]
        for line in readings[id].splitlines():
            typ,top,bottom,*ranges=line.split();top=int(top);bottom=int(bottom)
            boxes=[];fallbacks=[]
            for word in ranges:
                bounds,_,fallback=word.partition('/');l,r=map(int,bounds.split('-'));assert 0<=l<r<=100
                boxes.append((l,top,r,bottom));fallbacks.append(fallback)
            if typ not in tiles and typ!='s':
                clean=[i for i,fb in enumerate(fallbacks) if not fb]
                if clean:tiles[typ]=[pack(sample(rectified,boxes[clean[0]]))]
            # Keep a missing fully concealed window neutral. Sample a sibling for a
            # partly occluded opening. The source is never sampled at an obstruction.
            row=[typ,top,bottom]
            for i,(l,_,r,_) in enumerate(boxes):
                fallback=fallbacks[i]
                if id=='376-4' and typ=='g':fallback=str(i+1+(3 if top>30 else 0))
                tile=tiles.get(typ,[])
                pick=tile[(int(fallback)-1 if fallback.isnumeric() else i)%len(tile)] if tile and fallback!='_' else -1
                row.extend((l,r,pick));total+=1
            item['rows'].append(row)
        output[id]=item
    atlas.save(ROOT/'assets/textures/street-opening-parts.webp',quality=90,method=6)
    out='// Generated by tools/street_openings.py. Each row stores type, top/bottom %, then left/right % and photographic part.\n'
    out+='export const streetOpenings = {\n'+',\n'.join('  '+json.dumps(k)+': '+json.dumps(v,separators=(',',':')) for k,v in output.items())+'\n}\n'
    (ROOT/'src/street-opening-data.js').write_text(out)
    print(len(ids),'frontages,',total,'openings,',slot+sign_index,'photographic parts')

if __name__=='__main__':main()
