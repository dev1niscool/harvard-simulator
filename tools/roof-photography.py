"""Register 2025 MassGIS roof photographs to the Cambridge roof survey; local runtime assets."""
import io
import json
import math
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import urllib.request
import time
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(tempfile.gettempdir())/'harvard-geo'/'ortho'
SOURCE = 'https://tiles.arcgis.com/tiles/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Aerial_Imagery_2025/MapServer'
ITEM = 'https://www.arcgis.com/home/item.html?id=a3bbd504c80746ac9aedc7b5ca4e0d00'
RES = .18
# Register roof edges on the three tall rectangular tower decks. Orthophoto
# parallax is small on the low buildings, but visible against these parapets.
TOWER_IMAGE_OFFSET = {'513-4':(-2.25,2.20),'498-2':(-2.43,-1.05),'498-6':(-2.10,-.49)}
RIVER = {
    'Adams House':['401-10','401-11','395-3','389-15','395-5'],
    'Dunster House':['513-1','513-2'], 'Eliot House':['437-2','437-13'],
    'Kirkland House':['437-1','437-3','437-9'], 'Leverett House':['498-2','498-3','498-6','438-2','438-10'],
    'Lowell House':['424-3','424-9'], 'Mather House':['513-3','513-4'],
    'Quincy House':['438-1','438-6','438-8'], 'Winthrop House':['437-10','437-5']}
HOUSE={id:name for name,ids in RIVER.items() for id in ids}
OTHER={'349-1','349-2','349-18','389-13'}

def merc(x,z):
    lon,lat=-71.117+x/82100,42.371-z/111132
    n=256*(2**20)
    return ((lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)

def tile(key):
    x,y=key
    dest=CACHE/f'20-{x}-{y}.jpg'
    if not dest.exists():
        for attempt in range(5):
            try:
                with urllib.request.urlopen(f'{SOURCE}/tile/20/{y}/{x}',timeout=25) as response:
                    data=response.read()
                with Image.open(io.BytesIO(data)) as im:im.verify()
                dest.write_bytes(data)
                break
            except OSError:
                if attempt==4:raise
                time.sleep(1+attempt)
    return key, Image.open(dest).convert('RGB')

def build():
    world=json.loads((ROOT/'assets/world.json').read_text())
    coords=np.fromfile(ROOT/'assets/structures.bin','<f4').reshape(-1,3)
    refs=ROOT/'assets/references/roof-survey';refs.mkdir(exist_ok=True)
    output=ROOT/'assets/roofs';output.mkdir(exist_ok=True)
    buildings=[b for b in world['buildings'] if b['id'] in HOUSE or b['id'] in OTHER or b['id'].startswith('318-') and b['name']]
    sites=[];tiles=set();CACHE.mkdir(parents=True,exist_ok=True)
    for b in buildings:
        polys=[]
        for n in b.get('meshes',[]):
            m=world['meshes'][n]
            tri=coords[m['start']:m['start']+m['count']].reshape(-1,3,3)
            normal=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
            roof=(np.abs(normal[:,1])>.34*np.linalg.norm(normal,axis=1))&(tri[:,:,1].max(axis=1)>2.4)
            polys.extend(tri[roof][:,:,[0,2]])
        if not polys:continue
        pos=np.vstack(polys)
        x,z=np.floor(pos.min(axis=0)-2);east,south=np.ceil(pos.max(axis=0)+2)
        w,h=math.ceil((east-x)/RES),math.ceil((south-z)/RES)
        shift_x,shift_z=TOWER_IMAGE_OFFSET.get(b['id'],(0,0))
        l,t=merc(x+shift_x,z+shift_z);r,bottom=merc(x+w*RES+shift_x,z+h*RES+shift_z)
        keys=[(i,j) for j in range(int(t)//256,int(bottom)//256+1) for i in range(int(l)//256,int(r)//256+1)]
        sites.append((b,polys,(x,z,w,h),(l,t,r,bottom),keys))
        tiles.update(keys)
    with ThreadPoolExecutor(max_workers=12) as pool:photographs=dict(pool.map(tile,sorted(tiles)))
    ledger=[];rects={};atlas=None;page=-1;xpos=ypos=band=0
    def save_page():
        if atlas:
            filename=f'campus-{page}.webp'
            atlas.save(output/filename,quality=85,method=6)
            compact=ROOT/'assets/compact/roofs';compact.mkdir(parents=True,exist_ok=True)
            atlas.resize((2048,2048),Image.Resampling.LANCZOS).save(compact/filename,quality=84,method=6)
    for b,polys,(x,z,w,h),(l,t,r,bottom),keys in sorted(sites,key=lambda row:-row[2][3]):
        left,top=keys[0];right,low=keys[-1]
        patch=Image.new('RGB',((right-left+1)*256,(low-top+1)*256))
        for i,j in keys:patch.paste(photographs[i,j],((i-left)*256,(j-top)*256))
        image=patch.resize((w,h),Image.Resampling.LANCZOS,box=(l-left*256,t-top*256,r-left*256,bottom-top*256))
        bid=b['id'];path=f'assets/references/roof-survey/{bid}.webp'
        image.save(ROOT/path,quality=81,method=6)
        altname={'389-13':'Apley Court','318-25':'Lehman Hall','318-36':'Wigglesworth Hall'}.get(bid,b['name'])
        name=HOUSE.get(bid,altname)
        ledger.append(dict(locations=[name],building=bid,file=path,source=ITEM,
            caption=f"{b['name']}. Spring 2025 orthophotograph, north up. The roof plane and setbacks can be compared with the game in flight.",
            credit='MassGIS, Commonwealth of Massachusetts EOTSS'))
        mask=Image.new('L',(w,h),0);draw=ImageDraw.Draw(mask)
        for poly in polys: draw.polygon([((u-x)/RES,(v-z)/RES) for u,v in poly],fill=255)
        inside=np.array(mask)>0
        # Roof pixels beside the eaves can contain sidewalk or branches.
        # Extend a narrow band of verified interior pixels across that edge.
        usable=distance_transform_edt(inside)>max(2,.55/RES)
        if not usable.any():usable=inside
        yy,xx=distance_transform_edt(~usable,return_distances=False,return_indices=True)
        color=np.asarray(image)[yy,xx].astype(float)
        luma=color @ [ .2126,.7152,.0722 ]
        # Lift recorded deep winter shadows; direct light is evaluated in the simulator.
        color+=np.maximum(58-luma,0)[:,:,None]*.60
        color*=.92
        color+=5
        rendered=Image.fromarray(np.clip(color,0,255).astype('uint8'))
        m=5;pw,ph=w+2*m,h+2*m
        if xpos+pw>4096:ypos+=band;xpos=band=0
        if atlas is None or ypos+ph>4096:
            save_page();page+=1;atlas=Image.new('RGB',(4096,4096),'#8a8884');xpos=ypos=band=0
        padded=Image.fromarray(np.pad(np.array(rendered),((m,m),(m,m),(0,0)),mode='edge'))
        atlas.paste(padded,(xpos,ypos))
        rects[bid]=[page,float(x),float(z),xpos+m,ypos+m]
        xpos+=pw;band=max(band,ph)
    save_page()
    (refs/'sources.json').write_text(json.dumps(ledger,ensure_ascii=False,indent=2)+'\n')
    (ROOT/'src/roof-registration.js').write_text('// Generated by tools/roof-photography.py. Metres in Cambridge survey coordinates.\nexport const roofRegistration='+json.dumps(rects,sort_keys=True,separators=(',',':'))+';\n')
    print(f'{len(sites)} roof records across {page+1} atlases from {len(tiles)} MassGIS image tiles.')
if __name__=='__main__':build()
