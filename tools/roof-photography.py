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
from scipy.ndimage import distance_transform_edt, map_coordinates, maximum_filter

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(tempfile.gettempdir())/'harvard-geo'/'ortho'
SOURCE = 'https://tiles.arcgis.com/tiles/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Aerial_Imagery_2025/MapServer'
ITEM = 'https://www.arcgis.com/home/item.html?id=a3bbd504c80746ac9aedc7b5ca4e0d00'
RES = .18
# The archived three tower reference crops have these original translations.
# Later laser-supported texture refinements leave the source photographs intact.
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
                query='?blankTile=false' if attempt%2 else ''
                with urllib.request.urlopen(f'{SOURCE}/tile/20/{y}/{x}{query}',timeout=25) as response:
                    data=response.read()
                with Image.open(io.BytesIO(data)) as im:im.verify()
                dest.write_bytes(data)
                break
            except OSError:
                if attempt==4:raise
                time.sleep(1+attempt)
    return key, Image.open(dest).convert('RGB')

def relief_photo(patch,ground,scale,origin,size,triangles,record,original_shift):
    """Project each visible roof pixel at its own height into the 2025 photo."""
    w,h=size;x,z=origin
    terrain=np.full((h,w),-np.inf,np.float32)
    for tri in triangles:
        poly=(tri[:,[0,2]]-[x,z])/RES-.5
        lower=np.maximum(0,np.floor(poly.min(axis=0)).astype(int))
        upper=np.minimum([w-1,h-1],np.ceil(poly.max(axis=0)).astype(int))
        if np.any(upper<lower):continue
        u,v=poly[1:]-poly[0];det=u[0]*v[1]-u[1]*v[0]
        if abs(det)<.01:continue
        zz,xx=np.mgrid[lower[1]:upper[1]+1,lower[0]:upper[0]+1]
        xx=xx-poly[0,0];zz=zz-poly[0,1]
        a=(xx*v[1]-zz*v[0])/det;b=(u[0]*zz-u[1]*xx)/det
        valid=(a>=-.00001)&(b>=-.00001)&(a+b<=1.00001)
        height=tri[0,1]+a*(tri[1,1]-tri[0,1])+b*(tri[2,1]-tri[0,1])
        tile=terrain[lower[1]:upper[1]+1,lower[0]:upper[0]+1]
        np.maximum(tile,np.where(valid,height,-np.inf),out=tile)
    inside=np.isfinite(terrain)
    y,xp=np.indices((h,w))
    altitude=np.where(inside,terrain,0)
    per_m=(np.asarray(record['atHeightOffsetM'])+original_shift)/record['referenceHeightM']
    sx=xp+altitude*per_m[0]/RES;sz=y+altitude*per_m[1]/RES
    px=ground[0]+(sx+.5)*scale[0]-.5;pz=ground[1]+(sz+.5)*scale[1]-.5
    data=np.asarray(patch)
    color=np.stack([map_coordinates(data[:,:,c],[pz,px],order=1,mode='nearest') for c in range(3)],axis=2)
    # A lower roof pixel can look through a taller chimney in the source
    # photograph. Fill those small hidden slivers using the nearest visible
    # material on the same elevation, so a second chimney is not painted below.
    border=int(np.ceil(np.max(abs(altitude))*np.max(abs(per_m))/RES))+4
    buf=np.full((h+2*border,w+2*border),-np.inf,np.float32)
    qx=np.rint(sx).astype(int)+border;qz=np.rint(sz).astype(int)+border
    np.maximum.at(buf,(qz[inside],qx[inside]),altitude[inside])
    front=maximum_filter(buf,size=3)[qz,qx]
    hidden=inside&(front>terrain+1.0)
    for band in np.unique(np.floor(altitude[hidden])):
        repair=hidden&(np.floor(altitude)==band)
        donor=inside&~hidden&(abs(altitude-(band+.5))<1)
        if not donor.any():donor=inside&~hidden
        if donor.any():
            jj,ii=distance_transform_edt(~donor,return_distances=False,return_indices=True)
            color[repair]=color[jj[repair],ii[repair]]
    return color

def roof_image_plan():
    """Return source tile coordinates and roof extents without downloading or rendering."""
    world=json.loads((ROOT/'assets/world.json').read_text())
    coords=np.fromfile(ROOT/'assets/structures.bin','<f4').reshape(-1,3)
    buildings=[b for b in world['buildings'] if b['id'] in HOUSE or b['id'] in OTHER or b['id'].startswith('318-') and b['name']]
    registration=json.loads((ROOT/'research/lidar-roof-registration.json').read_text())
    fits={row['id']:row for row in registration['buildings']}
    roof_shift={bid:row['photoOffsetM'] for bid,row in fits.items()}
    sites=[];tiles=set()
    for b in buildings:
        polys=[];roof_triangles=[]
        for n in b.get('meshes',[]):
            m=world['meshes'][n]
            tri=coords[m['start']:m['start']+m['count']].reshape(-1,3,3)
            normal=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
            roof=(np.abs(normal[:,1])>.34*np.linalg.norm(normal,axis=1))&(tri[:,:,1].max(axis=1)>2.4)
            polys.extend(tri[roof][:,:,[0,2]]);roof_triangles.extend(tri[roof])
        if not polys:continue
        pos=np.vstack(polys)
        x,z=np.floor(pos.min(axis=0)-2);east,south=np.ceil(pos.max(axis=0)+2)
        w,h=math.ceil((east-x)/RES),math.ceil((south-z)/RES)
        shift_x,shift_z=TOWER_IMAGE_OFFSET.get(b['id'],(0,0))
        l,t=merc(x+shift_x,z+shift_z);r,bottom=merc(x+w*RES+shift_x,z+h*RES+shift_z)
        dx,dz=roof_shift.get(b['id'],(0,0))
        px,py=merc(x+shift_x+dx,z+shift_z+dz)
        right,south=merc(x+w*RES+shift_x+dx,z+h*RES+shift_z+dz)
        record=fits.get(b['id'],{})
        extents=[(l,t,r,bottom),(px,py,right,south)]
        if 'referenceHeightM' in record:
            total=(np.asarray(record['atHeightOffsetM'])+[shift_x,shift_z])/record['referenceHeightM']
            for height in (0,max(np.max(t[:,1]) for t in roof_triangles)):
                ex,ez=total*height
                extents.append((*merc(x+ex,z+ez),*merc(x+w*RES+ex,z+h*RES+ez)))
        le,to,_,_=np.min(extents,axis=0);_,_,ri,bo=np.max(extents,axis=0)
        keys=[(i,j) for j in range(int(to)//256,int(bo)//256+1) for i in range(int(le)//256,int(ri)//256+1)]
        sites.append((b,polys,(x,z,w,h),(l,t,r,bottom),(px,py,right,south),keys,roof_triangles))
        tiles.update(keys)
    return sites,tiles,fits

def build():
    refs=ROOT/'assets/references/roof-survey';refs.mkdir(exist_ok=True)
    output=ROOT/'assets/roofs';output.mkdir(exist_ok=True)
    CACHE.mkdir(parents=True,exist_ok=True)
    sites,tiles,fits=roof_image_plan()
    with ThreadPoolExecutor(max_workers=12) as pool:photographs=dict(pool.map(tile,sorted(tiles)))
    ledger=[];rects={};atlas=None;page=-1;xpos=ypos=band=0
    def save_page():
        if atlas:
            filename=f'campus-{page}.webp'
            atlas.save(output/filename,quality=85,method=6)
            compact=ROOT/'assets/compact/roofs';compact.mkdir(parents=True,exist_ok=True)
            atlas.resize((2048,2048),Image.Resampling.LANCZOS).save(compact/filename,quality=84,method=6)
    for b,polys,(x,z,w,h),(l,t,r,bottom),(px,py,r2,b2),keys,roof_triangles in sorted(sites,key=lambda row:-row[2][3]):
        left,top=keys[0];right,low=keys[-1]
        patch=Image.new('RGB',((right-left+1)*256,(low-top+1)*256))
        for i,j in keys:patch.paste(photographs[i,j],((i-left)*256,(j-top)*256))
        # Keep archival crops byte-reproducible, including their original
        # resampling boundary where a crop ended close to an imagery tile edge.
        ol,ot,orr,ob=int(l)//256,int(t)//256,int(r)//256,int(bottom)//256
        original=patch.crop(((ol-left)*256,(ot-top)*256,(orr+1-left)*256,(ob+1-top)*256))
        image=original.resize((w,h),Image.Resampling.LANCZOS,box=(l-ol*256,t-ot*256,r-ol*256,bottom-ot*256))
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
        fitted=patch.resize((w,h),Image.Resampling.LANCZOS,box=(px-left*256,py-top*256,r2-left*256,b2-top*256))
        source=np.asarray(fitted)
        record=fits.get(bid,{})
        if 'referenceHeightM' in record:
            gl,gt=merc(x,z);gr,gb=merc(x+w*RES,z+h*RES)
            source=relief_photo(patch,(gl-left*256,gt-top*256),((gr-gl)/w,(gb-gt)/h),
                                (x,z),(w,h),roof_triangles,record,TOWER_IMAGE_OFFSET.get(bid,(0,0)))
        color=source[yy,xx].astype(float)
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
