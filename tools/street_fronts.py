"""Register assessor photographs against Cambridge street centerlines and measured wall faces.

The evidence table records visually read stories, window bays, colors and entrances.
A quadrilateral is TL, TR, BR, BL in percent of the original, orientation-corrected
photo. The second rectangle places it on a single street wall. Run from any cwd.
"""
import csv
import json
import math
import re
from collections import defaultdict
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageOps
from shapely.geometry import LineString, MultiLineString, Point, Polygon
from shapely.ops import nearest_points

ROOT = Path(__file__).resolve().parents[1]
TEXTURES = ROOT / 'assets/textures'
MATERIALS = {'clapboard':'wood', 'brick':'brick', 'masonry':'stone',
             'curtainwall':'glass', 'ribbon':'ribbon'}
# Diffuse paint/brick in approximate unshadowed daylight. Geometry retains the surveyed height.
COLORS = {'burgundy':'713336','red':'aa5346','salmon':'b57865','russet':'985649',
          'brown':'80564a','cream':'e3d6bf','ivory':'e8e3d5','white':'e7e8e4',
          'mustard':'cfa860','ochre':'c3a26f','straw':'dac79a','taupe':'b4a998',
          'sage':'a8b4a6','gray':'abb0af','lavender':'b3a7ae','blue':'81939e',
          'navy':'426682','slate':'71818a','dark':'655e59','stone':'bab6ab',
          'pale':'a7c5cb'}

def paint_texture(kind, colour, shutters):
    """Keep the glass, trim, mortar texture and mullions separate from the wall tint."""
    original = {'wood':'clapboard','brick':'brick','stone':'granite','glass':'grid','ribbon':'ribbon'}[kind]
    im = Image.open(TEXTURES / ('facade-'+original+'.webp')).convert('RGB').resize((640,640),Image.Resampling.LANCZOS)
    a = np.asarray(im).astype(float)
    h,w = a.shape[:2]
    x, y = np.meshgrid((np.arange(w)%160)/160, (np.arange(h)%160)/160)
    rgb = np.array(list(bytes.fromhex(COLORS[colour])))
    r,g,b = a.transpose(2,0,1)
    if kind == 'wood':
        if not shutters:
            # Reconstruct the siding behind shutters from the adjoining course on the same row.
            for start in range(0,w,160):
                for lo,hi in [(25,48),(112,138)]:
                    a[:,start+lo:start+hi]=a[:,start+7:start+8]
        r,g,b = a.transpose(2,0,1)
        mask=(r-b>22)&(r>130)
        shade=(r+g+b)/3-194
    elif kind == 'brick':
        mask=(r-b>18)&(r-g>10)
        shade=(r+g+b)/3-104
    elif kind=='ribbon':
        mask=(r-b>14)&(r-g>8)
        shade=(r+g+b)/3-101
        # Ribbon curtain walls use continuous glazing. A pale frame distinguishes concrete examples.
    elif kind=='stone':
        mask=(r>105)&(g>100)&(abs(r-b)<38)
        shade=(r+g+b)/3-178
    else:
        # Keep panes blue-gray and tint the frame. A concrete structure and a glazed
        # structure can share a regular module while reading differently at street level.
        mask=((x<.12)|(x>.90)|(y<.09)|(y>.80))&(r>89)
        shade=(r+g+b)/3-165
        if colour=='pale':
            panes=~mask
            a[panes]=a[panes]*[.82,1.06,1.18]+[5,13,17]
    a[mask]=np.clip(rgb+shade[mask,None]*.89,0,255)
    name='facade-street-'+kind+'-'+colour+('-shutters' if shutters and kind=='wood' else '')
    Image.fromarray(np.clip(a,0,255).astype('uint8')).resize((384,384),Image.Resampling.LANCZOS).save(TEXTURES/(name+'.webp'),quality=78,method=5)
    return name

def facade_edges(b, objects, verts):
    edges={}
    for index in b.get('meshes',[]):
        obj=objects[index]
        for tri in verts[obj['start']:obj['start']+obj['count']].reshape(-1,3,3):
            elevations=tri[:,1]
            if min(elevations)>2.3 or max(elevations)<2.4:continue
            n=np.cross(tri[1]-tri[0],tri[2]-tri[0])
            if abs(n[1])>.12*float(np.linalg.norm(n)):continue
            planar=tri[:,[0,2]]
            j,k=max([(0,1),(0,2),(1,2)],key=lambda pair:np.linalg.norm(planar[pair[1]]-planar[pair[0]]))
            a,c=planar[j],planar[k]
            if np.linalg.norm(c-a)<1.7:continue
            key=tuple(sorted((tuple(np.round(a,2)),tuple(np.round(c,2)))))
            if key not in edges:edges[key]={pt:0 for pt in key}
            for p in (a,c):
                peak=max(float(v[1]) for v in tri if np.linalg.norm(v[[0,2]]-p)<.2)
                pt=tuple(np.round(p,2));edges[key][pt]=max(edges[key][pt],peak)
    if edges:
        segments=[(np.array(a),np.array(c),min(heights.values())) for (a,c),heights in edges.items() if min(heights.values())>2]
        # The survey triangulates long walls into separate bays. Join only contiguous
        # coplanar spans at comparable eaves. Keep genuine recesses and shallow bow fronts.
        result=[]
        for a,c,y in segments:
            t=(c-a)/np.linalg.norm(c-a);n=np.array([-t[1],t[0]])
            matching=[]
            for u,v,h in segments:
                if max(abs((u-a)@n),abs((v-a)@n))>.19 or max(y,h)/min(y,h)>1.19:continue
                lo,hi=sorted(((u-a)@t,(v-a)@t));matching.append((lo,hi,h))
            spans=[]
            for lo,hi,h in sorted(matching):
                if spans and lo<=spans[-1][1]+.25:
                    spans[-1][1]=max(spans[-1][1],hi);spans[-1][2]=min(spans[-1][2],h)
                else:spans.append([lo,hi,h])
            for lo,hi,h in spans:
                if lo<=.15 and hi>=np.linalg.norm(c-a)-.15:
                    result.append((a+t*lo,a+t*hi,h,True));break
        if result:return result
    ring=[np.asarray(p) for p in b['ring']]
    return [(a,c,b.get('eave') or b['height'],False) for a,c in zip(ring,ring[1:]+ring[:1]) if np.linalg.norm(c-a)>1.6]

def frame_for(b, road, point, objects, verts, bays):
    poly=Polygon(b['ring']).buffer(0)
    choices=[]
    for a,c,high,measured in facade_edges(b,objects,verts):
        mid=(a+c)*.5
        target=nearest_points(Point(mid),road)[1]
        delta=np.array(target.coords[0])-mid
        dist=np.linalg.norm(delta)
        if dist<.05:continue
        width=float(np.linalg.norm(c-a))
        tangent=(c-a)/width
        normal=np.array([-tangent[1],tangent[0]])
        if normal@delta<0:normal=-normal;tangent=-tangent
        # Disqualify hidden/interior walls. Small differences between the planimetric and
        # 3D surveys otherwise penalize slightly displaced true exteriors.
        obstruction=poly.intersection(LineString([mid+normal*.7,np.array(target.coords[0])])).length
        facing=abs(normal@(delta/dist))
        fit=abs(math.log(max(width,1)/(bays*2.75)))
        score=.33*dist+9*(1-facing)+min(35,obstruction*1.65)+fit*3.7
        if point is not None:score+=min(8,float(np.linalg.norm(mid-point))*.12)
        choices.append((score,mid,tangent,normal,width,high,measured))
    if not choices:return None
    _,mid,t,n,width,high,measured=min(choices,key=lambda x:x[0])
    return [round(float(v),3) for v in [*mid,*t,*n,width,high]],measured

def register_front(b, f, objects, verts, patch=None):
    """Map the picked band over the actual vertical triangles, including shallow bay offsets."""
    center=np.array(f[:2]);t=np.array(f[2:4]);n=np.array(f[4:6])
    pieces=[]
    for index in b.get('meshes',[]):
        obj=objects[index]
        for tri in verts[obj['start']:obj['start']+obj['count']].reshape(-1,3,3):
            normal=np.cross(tri[1]-tri[0],tri[2]-tri[0]);mag=np.linalg.norm(normal)
            if mag<.001 or abs(normal[1])/mag>.12 or abs(normal[[0,2]]@n)/mag<.65:continue
            plan=tri[:,[0,2]]-center
            depth=plan@n
            if depth.max()>1.65 or depth.min() < -1.85:continue
            axis=plan@t
            if max(axis)-min(axis)<.25:continue
            pieces.append((min(axis),max(axis),tri))
    if not pieces:return f[6],f[7],[],-f[6]/2
    # Select the contiguous street frontage. A courtyard return on the same axis
    # across a substantial gap is a different face.
    lo,hi=-f[6]/2,f[6]/2
    for _ in range(len(pieces)):
        pending=[p for p in pieces if p[0]<hi+1.1 and p[1]>lo-1.1]
        bounds=min(lo,min((p[0] for p in pending),default=lo)),max(hi,max((p[1] for p in pending),default=hi))
        if (lo,hi)==bounds:break
        lo,hi=bounds
    selected=[tri for l,r,tri in pieces if l<=hi+.1 and r>=lo-.1]
    base_heights=[float(max(tri[:,1])) for tri in selected if min(tri[:,1])<2 and max(tri[:,1])>2]
    eave=float(np.percentile(base_heights,75)) if base_heights else f[7]
    if not patch:return hi-lo,eave,[],lo
    left,right,bottom,top=patch
    a,z=lo+left*(hi-lo),lo+right*(hi-lo);bottom*=eave;top*=eave
    def clip(poly,axis,limit,sign):
        if not poly:return []
        out=[];prev=poly[-1];dp=sign*(prev[axis]-limit)
        for cur in poly:
            dc=sign*(cur[axis]-limit)
            if (dc>=0)!=(dp>=0):out.append(prev+(cur-prev)*(dp/(dp-dc)))
            if dc>=0:out.append(cur)
            prev=cur;dp=dc
        return out
    result=[]
    for tri in selected:
        raw=[np.array([*(v.astype(float)),(v[[0,2]]-center)@t,v[1]]) for v in tri]
        for axis,limit,sign in [(3,a,1),(3,z,-1),(4,bottom,1),(4,top,-1)]:raw=clip(raw,axis,limit,sign)
        if len(raw)<3:continue
        def vertex(v):
            return [round(float(value),4) for value in [v[0]+n[0]*.048,v[1],v[2]+n[1]*.048,(v[3]-a)/(z-a),(v[4]-bottom)/(top-bottom)]]
        for j in range(1,len(raw)-1):
            if np.linalg.norm(np.cross(raw[j][:3]-raw[0][:3],raw[j+1][:3]-raw[0][:3]))>.001:
                result.extend(vertex(v) for v in (raw[0],raw[j],raw[j+1]))
    return hi-lo,eave,result,lo

def warp(im, points, size):
    # Inverse perspective transform from output pixel centers into the four picked source corners.
    corners=[(0,0),(size[0],0),size,(0,size[1])]
    A=[];v=[]
    for (x,y),(u,w) in zip(corners,points):
        A.extend(((x,y,1,0,0,0,-u*x,-u*y),(0,0,0,x,y,1,-w*x,-w*y)));v.extend((u,w))
    coeffs=np.linalg.solve(np.array(A),v)
    return im.transform(size,Image.Transform.PERSPECTIVE,coeffs,Image.Resampling.BICUBIC)

def pack_photo(atlas, slot, im, quad, detail=None):
    points=np.array([float(n) for n in quad.split()]).reshape(4,2)*np.array(im.size)/100
    sx,sy=(slot%8)*256,(slot//8)*256
    tile=warp(im,points,(244,244)).convert('RGBA')
    # Small feather at the survey cut line softens differing lighting between a
    # captured wall and the diffuse material around it. The photograph stays opaque within.
    yy,xx=np.mgrid[:244,:244]
    feather=np.minimum.reduce([xx+1,yy+1,244-xx,244-yy])
    alpha=np.clip(feather*34,0,255).astype(float)
    if detail=='illuminated sign':
        # The evening photo identifies the restored neon and gold center panel.
        # Keep the daylight wall visible behind them, including between the tubes.
        light=np.max(np.asarray(tile)[:,:,:3],axis=2).astype(float)
        alpha*=np.clip((light-28)/65,0,1)
    tile.putalpha(Image.fromarray(alpha.astype('uint8')))
    # Six edge-clamped padding pixels protect adjacent cards in mip levels.
    atlas.paste(tile,(sx+6,sy+6))
    for side,box,sz,offset in [('t',(0,0,244,1),(244,6),(sx+6,sy)),('b',(0,243,244,244),(244,6),(sx+6,sy+250)),
                               ('l',(0,0,1,244),(6,244),(sx,sy+6)),('r',(243,0,244,244),(6,244),(sx+250,sy+6))]:
        atlas.paste(tile.crop(box).resize(sz),offset)

def main():
    world=json.loads((ROOT/'assets/world.json').read_text())
    archive={r['id']:r for r in json.loads((ROOT/'research/street-photo-archive.json').read_text())}
    buildings={b['id']:b for b in world['buildings']}
    roads=defaultdict(list)
    for r in world['roads']:
        if r['kind']=='street':roads[r['name'].lower()].append(r['line'])
    roads={k:MultiLineString(v) for k,v in roads.items()}
    packed=np.memmap(ROOT/'assets/structures.bin',dtype='<f4',mode='r').reshape(-1,3)
    # Plain surfaces for dormer cheeks, narrow piers and other spans too small for a bay.
    for material,source in [('brick','brick'),('stone','stone')]:
        raw=np.array(Image.open(TEXTURES/(source+'.webp')).convert('L').resize((256,256)),dtype=float)
        plain=np.clip(224+(raw-np.median(raw))*.7,140,255).astype('uint8')
        Image.fromarray(plain).save(TEXTURES/('street-base-'+material+'.webp'),quality=78)
    wood=Image.open(TEXTURES/'facade-clapboard.webp').convert('L')
    course=wood.crop((0,0,20,wood.height)).resize((256,256))
    vals=np.asarray(course,dtype=float)
    Image.fromarray(np.clip(231+(vals-np.median(vals)),135,255).astype('uint8')).save(TEXTURES/'street-base-wood.webp',quality=80)
    # Merchandise forms and lit shelves behind a shaded shop window. No brand,
    # advertised product or neighboring building is repeated across properties.
    from PIL import ImageFilter
    import random
    rng=random.Random(742)
    im=Image.new('RGB',(384,256),(48,52,48));d=ImageDraw.Draw(im)
    for y in range(256):
        q=(1-y/256)
        d.line((0,y,384,y),fill=(int(42+q*19),int(45+q*22),int(44+q*23)))
    for shelf in [116,156,204]:
        for x in range(-6,390,6):
            if rng.random()<.32:continue
            height=rng.randint(4,19);span=rng.randint(3,14);light=rng.randint(43,86)
            hue=rng.choice([(8,0,-4),(0,4,3),(0,0,0),(5,7,-4),(-1,1,7)])
            d.rectangle((x,shelf-height,x+span,shelf),fill=tuple(light+c for c in hue))
        d.rectangle((0,shelf,384,shelf+2),fill=(77,72,62))
    for x in [23,77,181,253,343]:
        d.ellipse((x,38,x+14,41),fill=(151,144,123))
    im=im.filter(ImageFilter.GaussianBlur(.75))
    im.save(TEXTURES/'street-retail-glass.webp',quality=85)
    # Four independently framed display bays make a level. The top fascia gives
    # dated shop lettering a continuous physical backing when a local panel is present.
    shop=Image.new('RGB',(768,256),(128,120,108));sd=ImageDraw.Draw(shop)
    for y in range(36):
        sd.line((0,y,768,y),fill=(139-y//9,135-y//9,127-y//9))
    for i in range(4):
        x=i*192
        glass=im.resize((174,174))
        if i%2:glass=ImageOps.mirror(glass)
        shop.paste(glass,(x+9,49))
        sd.rectangle((x+7,46,x+184,48),fill=(43,47,45))
        sd.rectangle((x+8,85,x+184,88),fill=(101,96,84))
        sd.rectangle((x+91,49,x+94,223),fill=(86,86,79))
        sd.rectangle((x+7,223,x+185,229),fill=(69,68,61))
        sd.rectangle((x+6,230,x+186,249),fill=(76,74,65))
        sd.rectangle((x+13,234,x+180,244),outline=(92,88,75),width=2)
    sd.rectangle((0,37,768,40),fill=(107,102,92))
    shop.save(TEXTURES/'street-shopfront.webp',quality=85)
    imgs={};output={};slot=0
    atlas=Image.new('RGBA',(2048,2048),(141,133,122,0))
    rows=list(csv.DictReader(open(ROOT/'research/street-architecture.csv')))
    for r in rows:
        id=r['city_id'];b=buildings[id]
        street=re.sub(r'^[\d\w\-/ ]+? (?=[A-Za-z]{2})','',r['address'],count=1).lower().replace('brattle sq','brattle st')
        if street not in roads:
            matches=[name for name in roads if name and r['address'].lower().endswith(' '+name)]
            if not matches:raise ValueError((id,r['address'],street))
            street=max(matches,key=len)
        material=MATERIALS[r['material']];shutters=r['shutters']=='1' and material=='wood'
        token=(material,r['colour'],shutters)
        if token not in imgs:imgs[token]=paint_texture(*token)
        # The same paint name and window pattern can still be different shades on
        # two houses. Refine each reading against its own public-facing photograph.
        source=Image.open(ROOT/archive[id]['file']).convert('RGB')
        sample=np.asarray(source.resize((120,90)),dtype=float)[10:75,12:108].reshape(-1,3)
        base=np.array(list(bytes.fromhex(COLORS[r['colour']])),dtype=float)
        delta=sample-base
        variation=delta-delta.mean(1)[:,None]
        candidates=sample[(np.linalg.norm(variation,axis=1)<33)&(np.max(abs(delta),axis=1)<76)]
        observed=np.quantile(candidates,.60,axis=0) if len(candidates)>20 else base
        match=np.clip(base*.35+observed*.65,0,255)
        tint=np.round(np.clip(match/base, .72, 1)*255).astype('uint8').tobytes().hex()
        floors=int(r['visible_storeys']);bays=int(r['principal_bays'])
        f,measured=frame_for(b,roads[street],None,world['meshes'],packed,bays)
        item={'material':imgs[token],'cladding':material,'color':np.round(match).astype('uint8').tobytes().hex(),'tint':tint,
              'stories':floors,'bays':bays,'entry':r['entrance'],'frame':f}
        if r.get('entrance_elevation')=='right side from street':
            point=np.array(f[:2]);side=np.array(f[2:4]);across=np.array(f[4:6])
            line=LineString([point+side*45-across*50,point+side*45+across*50])
            item['entryFrame'],_=frame_for(b,line,None,world['meshes'],packed,bays)
        elif r.get('entrance_elevation')=='unresolved long elevation':item['entryUnplaced']=True
        if r['frontage_model']!='street architecture':item['dedicated']=True
        quad=r['source_quad_percent_tl_tr_br_bl']
        rect=[float(s) for s in r['surface_rectangle_l_r_bottom_top'].split()]
        span,eave,registered,edge_start=register_front(b,f,world['meshes'],packed,rect)
        item['start']=round(float(edge_start),3);item['width']=round(float(span),3);item['eave']=round(float(eave),3)
        if quad:
            if not measured:raise ValueError(('Photo projected on unmeasured face',id))
            im=Image.open(ROOT/(r.get('texture_reference') or archive[id]['file'])).convert('RGB')
            pack_photo(atlas,slot,im,quad)
            if not registered:raise ValueError(('Empty front',id))
            item['patch']=[slot,*rect];item['triangles']=registered;slot+=1
        output[id]=item
    extras={}
    evidence={r['id']:r for r in json.loads((ROOT/'research/corridor-extra-photos.json').read_text())}
    for row in csv.DictReader(open(ROOT/'research/corridor-extra-fronts.csv')):
        id=row['city_id']
        if id in output or evidence[id]['scope']!='facade':
            raise ValueError(('Conflicting or partial supplementary exterior',id))
        b=buildings[id]
        f,measured=frame_for(b,roads[row['street'].lower()],None,world['meshes'],packed,int(row['bays']))
        rect=[float(s) for s in row['surface_rectangle_l_r_bottom_top'].split()]
        _,_,triangles,_=register_front(b,f,world['meshes'],packed,rect)
        if not measured or not triangles:raise ValueError(('No measured supplementary front',id))
        im=Image.open(ROOT/evidence[id]['file']).convert('RGB')
        pack_photo(atlas,slot,im,row['source_quad_percent_tl_tr_br_bl'],row.get('detail'))
        extras[id]={'patch':[slot,*rect],'triangles':triangles}
        slot+=1
    atlas.save(TEXTURES/'street-fronts.webp',quality=91,method=6)
    out='// Generated by tools/street_fronts.py from municipal photo and survey records.\n'
    out+='export const profiles = {\n'+',\n'.join('  '+json.dumps(k)+': '+json.dumps(v,separators=(',',':')) for k,v in output.items())+'\n}\n'
    out+='export const supplementalFronts = '+json.dumps(extras,separators=(',',':'))+'\n'
    (ROOT/'src/street-profiles.js').write_text(out)
    print(len(output),'individually read fronts,',slot,'projected photographic details,',len(imgs),'cladding variants')

if __name__=='__main__':main()
