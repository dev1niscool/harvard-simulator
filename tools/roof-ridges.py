"""Select convex survey ridges visible as linear seams in the registered roof photographs."""
import json
from collections import defaultdict
from pathlib import Path
import numpy as np
from PIL import Image

root=Path(__file__).resolve().parents[1]
geo=json.loads((root/'assets/world.json').read_text())
raw=np.fromfile(root/'assets/structures.bin','<f4').reshape(-1,3)
registration=json.loads((root/'src/roof-registration.js').read_text().split('roofRegistration=')[1].rstrip(';\n'))
registration_fit={row['id']:row for row in json.loads((root/'research/lidar-roof-registration.json').read_text())['buildings']}
rows=[]
for m in geo['meshes']:
    if m['id'] not in registration:continue
    _,origin_x,origin_z,*_=registration[m['id']]
    photo=np.array(Image.open(root/f"assets/references/roof-survey/{m['id']}.webp").convert('RGB'),dtype=float)
    fit=registration_fit.get(m['id'],{})
    offset=np.array(fit.get('photoOffsetM',[0,0]))
    previous_tower=np.array({'513-4':(-2.25,2.20),'498-2':(-2.43,-1.05),'498-6':(-2.10,-.49)}.get(m['id'],(0,0)))
    def sample(points,y):
        transform=offset
        if 'referenceHeightM' in fit:
            transform=(np.array(fit['atHeightOffsetM'])+previous_tower)*(y[:,None]/fit['referenceHeightM'])-previous_tower
        uv=np.rint((points+transform-[origin_x,origin_z])/.18-.5).astype(int)
        return photo[np.clip(uv[:,1],0,photo.shape[0]-1),np.clip(uv[:,0],0,photo.shape[1]-1)]
    tris=raw[m['start']:m['start']+m['count']].reshape(-1,3,3)
    edges=defaultdict(list)
    for tri in tris:
        normal=np.cross(tri[1]-tri[0],tri[2]-tri[0]);size=np.linalg.norm(normal)
        if size<.08 or min(tri[:,1])<4.:continue
        n=normal/size*np.sign(normal[1])
        if not .44<n[1]<.985:continue
        for k in range(3):
            a,b=tri[k],tri[(k+1)%3]
            if np.linalg.norm(a-b)<2.8:continue
            key=tuple(sorted([tuple(np.round(a.astype(float),2)),tuple(np.round(b.astype(float),2))]))
            edges[key].append([n,tri[(k+2)%3]])
    for pair,sides in edges.items():
        if len(sides)!=2:continue
        a,b=map(np.array,pair)
        (n,t),(k,u)=sides
        if not .05<n.dot(k)<.84 or n.dot(u-a)>-.10 or k.dot(t-a)>-.10:continue
        along=(b-a)[[0,2]]
        if abs(a[1]-b[1])>np.linalg.norm(b-a)*.85:continue
        perp=np.array([-along[1],along[0]])/np.linalg.norm(along)
        fraction=np.linspace(.17,.83,11)
        points=a[[0,2]]+fraction[:,None]*along
        y=a[1]+fraction*(b[1]-a[1])
        mid=sample(points,y)
        sides=[sample(points+perp*d,y) for d in (-.42,.42)]
        brightness=np.array([.2126,.7152,.0722])
        center=mid@brightness;edges_luma=np.array(sides)@brightness
        # A plain change of sunlight across two pitches does not establish a metal seam.
        bright=center-np.max(edges_luma,axis=0);dark=np.min(edges_luma,axis=0)-center
        if max(np.median(bright),np.median(dark))<3.2:continue
        rgb=np.clip(np.median(mid,axis=0)*.94+4,38,220).astype(int)
        rows.append([*a,*b,int(rgb@[65536,256,1])])
out=root/'assets/roofs/ridges.json'
out.write_text(json.dumps(rows,separators=(',',':'))+'\n')
print(len(rows),'photographically visible ridge and hip sections')
