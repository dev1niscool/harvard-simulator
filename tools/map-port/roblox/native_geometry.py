"""Studio's always-available physical map. Coordinates are simulator metres, Y up."""
import argparse
import json
import math
import struct
import zlib
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
import shapely
from shapely.geometry import LineString, Polygon
from shapely.geometry.polygon import orient

REPO = Path(__file__).resolve().parents[3]
RECORD = struct.Struct("<8B H h h 15f")
MATERIALS = ["SmoothPlastic", "Brick", "Concrete", "Slate", "Asphalt", "Grass", "Wood", "Metal", "Glass", "Ground", "Cobblestone", "Sand", "Marble"]
COLLIDE, NO_SHADOW, WINDOW_FRONT = 1, 2, 4
UP = np.array([0.,1.,0.])
IDENTITY = np.eye(3)
MIN_METRES = .05 * .28

class Parts:
    def __init__(self, destination):
        self.filename = destination
        self.file = destination.open("wb")
        self.names = {}
        self.counts = Counter()
        self.tiles = Counter()
        self.limits = [np.full(3,np.inf),np.full(3,-np.inf)]

    def close(self):
        self.file.close()

    def put(self, shape, label, center, size, axes, color, material, flags=COLLIDE, alpha=0):
        if min(size)<.005 or not all(np.isfinite(center)): return
        size=[max(MIN_METRES,n) for n in size]
        if max(size)>2048*.28+.001:
            raise ValueError(f"{label} exceeds Roblox's 2048-stud part size: {size}")
        index=self.names.setdefault(label,len(self.names))
        gx,gz=math.floor(center[0]/64),math.floor(center[2]/64)
        self.file.write(RECORD.pack(shape,material,flags,alpha,*color,0,index,gx,gz,*center,*size,*np.asarray(axes).flatten()))
        self.counts[shape]+=1
        self.tiles[(gx,gz)]+=1
        self.limits[0]=np.minimum(self.limits[0],center)
        self.limits[1]=np.maximum(self.limits[1],center)

    def box(self,label,c,size,color,material,flags=COLLIDE,axes=IDENTITY):
        self.put(0,label,c,size,axes,color,material,flags)

    def face(self,label,pts,col,mat,flags=COLLIDE,thickness=.052,alpha=0):
        # Decompose the face along the altitude to its longest edge. Each
        # WedgePart's local X is its thickness and its high edge is at +Z.
        p=np.asarray(pts,dtype=float)
        length=np.linalg.norm(p-np.roll(p,-1,axis=0),axis=1)
        k=int(np.argmax(length))
        if length[k]<.045:return
        a,b,c=p[(k+2)%3],p[k],p[(k+1)%3]
        right=np.cross(c-a,b-a); norm=np.linalg.norm(right)
        if norm<.003:return
        right/=norm
        back=(c-b)/length[k]; up=np.cross(back,right)
        height=abs(np.dot(b-a,up))
        offset=right*(-.5*thickness if right[1]>.01 else .5*thickness if right[1]<-.01 else 0)
        for endpoint,sign in [(b,1),(c,-1)]:
            run=abs(np.dot(endpoint-a,back))
            if run<.017 or height<.017:continue
            axes=np.column_stack((right*sign,up,back*sign))
            self.put(3,label,(a+endpoint)*.5+offset,(thickness,height,run),axes,col,mat,flags,alpha)

    def plate(self,label,poly,at,col,mat,flags=COLLIDE,thickness=.052):
        if poly.area<.018:return
        outer=poly.exterior.coords
        if len(outer)==5 and not poly.interiors:
            p=np.asarray([at(x,z) for x,z in list(outer)[:4]],dtype=float)
            a=p[1]-p[0]; b=p[3]-p[0]; n=np.linalg.norm(a); m=np.linalg.norm(b)
            if min(n,m)>.035 and np.linalg.norm(p[0]+p[2]-p[1]-p[3])<.025 and abs(np.dot(a,b))/(n*m)<.005:
                side=a/n; normal=np.cross(b,a);normal/=np.linalg.norm(normal)
                if normal[1]<0:normal*=-1
                self.box(label,p.mean(axis=0)-normal*thickness*.5,(n,thickness,m),col,mat,flags,np.column_stack((side,normal,np.cross(side,normal))))
                return
        for t in shapely.constrained_delaunay_triangles(poly).geoms:
            self.face(label,[at(x,z) for x,z in list(t.exterior.coords)[:3]],col,mat,flags,thickness)


def polygons(x):
    if x.geom_type=="Polygon":
        if not x.is_empty:yield x
    elif x.geom_type in ("MultiPolygon","GeometryCollection"):
        for g in x.geoms:yield from polygons(g)


def split_large(p):
    x0,z0,x1,z1=p.bounds
    if max(x1-x0,z1-z0)<=330:yield p;return
    for ix in range(math.floor(x0/256),math.ceil(x1/256)):
        for iz in range(math.floor(z0/256),math.ceil(z1/256)):
            yield from polygons(shapely.clip_by_rect(p,ix*256,iz*256,(ix+1)*256,(iz+1)*256))


def polygon_for(feature,tolerance):
    p=Polygon(feature['ring'],feature.get('holes',[]))
    if not p.is_valid:p=shapely.make_valid(p)
    yield from polygons(p.simplify(tolerance,preserve_topology=True))


def base_terrain(parts,world):
    xmin,zmin,xmax,zmax=world['meta']['bounds']
    # Small slabs stream around the avatar and stay below every mapped surface.
    for ix in range(math.floor(xmin/64),math.ceil(xmax/64)):
        for iz in range(math.floor(zmin/64),math.ceil(zmax/64)):
            lo=max(xmin,ix*64),max(zmin,iz*64); hi=min(xmax,(ix+1)*64),min(zmax,(iz+1)*64)
            parts.box("Ground",[(lo[0]+hi[0])/2,-.335,(lo[1]+hi[1])/2],[hi[0]-lo[0],.64,hi[1]-lo[1]],(97,124,76),5,COLLIDE|NO_SHADOW)
    surface_paint={'asphalt':((74,75,75),4),'brick':((144,104,88),1),'paved':((162,155,142),2),'concrete':((179,174,160),2),
                   'gravel':((174,160,139),10),'soil':((106,88,62),9),'grass':((110,139,79),5),'water':((79,125,143),0)}
    groups=Counter()
    def floor(name,feature,height,palette,tol):
        col,mat=palette
        for poly in polygon_for(feature,tol):
            for item in split_large(poly):
                parts.plate(name,item,lambda x,z:(x,height,z),col,mat,NO_SHADOW,.025)
    for ring in world['water']:
        floor('Charles River',{'ring':ring},.009,surface_paint['water'],.25)
    for feature in world['parks']:
        floor(feature.get('name') or 'Open lawn',feature,.005,surface_paint['grass'],.28)
    for feature in world['surfaces']:
        kind=feature['kind'];texture=feature.get('material')
        if texture=='soil': continue # Individual tree wells are retained in the full-color surface tiles.
        height=.062 if 'BRIDGE' in feature.get('type','') else {'road':.023,'parking':.031,'sidewalk':.049,'path':.043,'plaza':.052,'bridge':.061}.get(kind,.037)
        floor(feature.get('type',kind),feature,height,surface_paint.get(texture,surface_paint['paved']),.28)
        groups[kind]+=1
    # The simulator's supplementary path ribbons fill gaps in the pavement survey.
    measured=[Polygon(f['ring']) for f in world['surfaces'] if len(f['ring'])>=3 and f['kind'] in ('sidewalk','path','plaza','road','bridge')]
    measured=[p for p in measured if p.is_valid]
    index=shapely.STRtree(measured)
    for road in world['roads']:
        if len(road['line'])<2:continue
        line=LineString(road['line']).simplify(.38)
        if line.length<.3:continue
        for a,b in zip(line.coords,list(line.coords)[1:]):
            dx,dz=b[0]-a[0],b[1]-a[1]; span=math.hypot(dx,dz)
            if span<.25:continue
            x,z=(a[0]+b[0])/2,(a[1]+b[1])/2
            if len(index.query(shapely.Point(x,z),predicate='intersects')):continue
            tx,tz=dx/span,dz/span;axes=np.array([[tx,0,-tz],[0,1,0],[tz,0,tx]])
            width=road.get('width') or (2.2 if road['kind']!='street' else 6.5)
            col,mat=surface_paint['paved' if road['kind']!='street' else 'asphalt']
            parts.box(road.get('name') or 'Mapped path',(x,.025,z),(span,.024,width),col,mat,NO_SHADOW,axes)
    return dict(groups)


def wall_palette(building):
    name=(building.get('name') or '').lower()
    if building['id'] in ('513-3','513-4','266-18','333-2','299-6') or 'mather' in name:return (166,161,146),2
    if any(n in name for n in ('carpenter','science center','gund hall','peabody terrace','smith campus','holyoke center','lamont library')):return (170,165,148),2
    if 'widener' in name or 'library' in name and 'houghton' in name:return (182,170,148),2
    if 'memorial church' in name:return (145,83,71),1
    colors=[(153,95,83),(145,88,76),(132,80,70),(149,102,82),(151,96,76),(138,89,75)]
    return colors[zlib.crc32(building['id'].encode())%len(colors)],1


def building_walls(parts,world,layout):
    omitted={'424-2','318-8','438-8','999-559'}
    for b in world['buildings']:
        if b['id'] in omitted:continue
        label=b.get('name') or (b['id'] or 'Cambridge building')
        color,mat=wall_palette(b)
        h=max(.3,b.get('eave',b['height']))
        # A city roof can have multiple levels. Sample its boundary coverage
        # below to replace the broad top where a measured detailed roof exists.
        for n,ring in enumerate([b['ring']]+b.get('holes',[])):
            p=orient(Polygon(ring),sign=1.0).exterior.coords
            # Use the source ring order for the walkable portal IDs.
            p=ring if n==0 else list(p)[:-1]
            for i,a in enumerate(p):
                q=p[(i+1)%len(p)];dx,dz=q[0]-a[0],q[1]-a[1];length=math.hypot(dx,dz)
                if length<.13:continue
                tx,tz=dx/length,dz/length;rot=np.array([[tx,0,-tz],[0,1,0],[tz,0,tx]])
                cuts=layout['openings'].get(b['id'],{}).get(str(i),[]) if n==0 else []
                segments=[];last=0
                for l,r in cuts:
                    if l>last:segments.append((last,l,0))
                    segments.append((l,r,min(5.4,h))); last=r
                if last<1:segments.append((last,1,0))
                for l,r,base in segments:
                    if h-base<.07 or (r-l)*length<.06:continue
                    mid=(l+r)/2
                    flags=COLLIDE|(WINDOW_FRONT if (r-l)*length>3.4 and base==0 and h>4 else 0)
                    parts.box(label,(a[0]+dx*mid,(h+base)/2,a[1]+dz*mid),((r-l)*length,h-base,.18),color,mat,flags,rot)
        if not b.get('meshes'):
            for p in polygon_for(b,.20):
                for item in split_large(p):
                    parts.plate(label+' · roof',item,lambda x,z:(x,h,z),(105,103,96),3)
    return omitted


def measured_roofs(parts,world,omit):
    vertices=np.fromfile(REPO/'assets/structures.bin',dtype='<f4').reshape(-1,3)
    source=world['meshes']
    # Keep the same survey objects as addBuildings, including registered
    # attachments, and emit each shared city object exactly once.
    used={i for b in world['buildings'] if b['id'] not in omit for i in b.get('meshes',[])}
    built=0
    for i in sorted(used):
        b=source[i]; cloud=vertices[b['start']:b['start']+b['count']].reshape(-1,3,3)
        if not len(cloud):continue
        normal=np.cross(cloud[:,1]-cloud[:,0],cloud[:,2]-cloud[:,0]).astype('float64')
        lengths=np.linalg.norm(normal,axis=1);normal/=np.maximum(lengths[:,None],1.e-9)
        candidate=(np.abs(normal[:,1])>.29)&(cloud[:,:,1].min(1)>.40)&(lengths>.10)
        cloud=cloud[candidate].astype('float64');normal=normal[candidate]
        if not len(cloud):continue
        x0,z0=b['center']; n0=-normal[:,0]/normal[:,1];n1=-normal[:,2]/normal[:,1]
        h=cloud[:,0,1]+n0*(x0-cloud[:,0,0])+n1*(z0-cloud[:,0,2])
        groups=defaultdict(list)
        for j,key in enumerate(zip(np.round(n0*18),np.round(n1*18),np.round(h*5))):groups[key].append(j)
        label=(b.get('name') or b.get('id') or str(b['objectId']))+' · roof'
        for indices in groups.values():
            # Co-planar survey triangles dissolve to a single face; dormers,
            # chimneys, towers, courtyard voids and asymmetric ridges remain.
            tris=cloud[indices]
            polygon_list=[Polygon(v[:,[0,2]]) for v in tris]
            flat=shapely.union_all(polygon_list,grid_size=.045)
            a=float(np.median(n0[indices]));c=float(np.median(n1[indices]));height=float(np.median(h[indices]))
            tint=(98,96,91) if abs(a)+abs(c)<.2 else (96,99,102)
            for p in polygons(flat.simplify(.14,preserve_topology=True)):
                if p.area<.29:continue
                parts.plate(label,p,lambda x,z:(x,height+(x-x0)*a+(z-z0)*c,z),tint,3)
        built+=1
    return built


def add_trees(parts,trees,overview=False):
    woods=[(73,113,60),(82,119,64),(84,123,65),(97,129,69),(65,104,57)]
    for i,(x,z,data,species) in enumerate(trees):
        h=data['height'];r=data['radius'];trunk=data['trunkRadius'];crown=max(.55,r)
        if not overview: parts.put(2,'Tree trunk',(x,h*.27,z),(h*.54,trunk*2,trunk*2),np.array([[0,-1,0],[1,0,0],[0,0,1]]),(93,77,58),6)
        parts.put(1,species or 'Tree canopy',(x,h*.68,z),(crown*2,h*.64,crown*1.84),IDENTITY,woods[i%len(woods)],5,0)


def main():
    p=argparse.ArgumentParser();p.add_argument('work',type=Path);args=p.parse_args()
    work=args.work;work.mkdir(parents=True,exist_ok=True)
    world=json.loads((REPO/'assets/world.json').read_text());layout=json.loads((work/'layout.json').read_text())
    parts=Parts(work/'native-parts.bin')
    groups=base_terrain(parts,world);print('Paving and ground',sum(parts.counts.values()),flush=True)
    omitted=building_walls(parts,world,layout);print('Completed street walls',sum(parts.counts.values()),flush=True)
    count=measured_roofs(parts,world,omitted);print('Measured roofs',count,sum(parts.counts.values()),flush=True)
    add_trees(parts,layout['trees'])
    extra=json.loads((work/'specials.json').read_text())
    for shape,name,color,center,size,axes,solid in extra['solids']:
        axes=np.array(axes).reshape(3,3);size=np.array(size)
        if shape==2:
            axes=np.column_stack((axes[:,1],-axes[:,0],axes[:,2])); size=size[[1,0,2]]
        rgb=(color>>16,(color>>8)&255,color&255)
        parts.put(shape,name,center,size,axes,rgb,6 if name=='Annenberg Hall' else 0,COLLIDE if solid else 0)
    for name,color,solid,alpha,a,b,c in extra['faces']:
        parts.face(name,[a,b,c],(color>>16,(color>>8)&255,color&255),8 if alpha else 0,COLLIDE if solid else 0,.019,alpha)
    parts.close()
    street_names={'Massachusetts Avenue','Mount Auburn Street','Garden Street','Brattle Street','Cambridge Street','Linnaean Street','Memorial Drive','JFK Street','John F. Kennedy Street','Kirkland Street','Oxford Street','Broadway','DeWolfe Street','Quincy Street'}
    roads=[]
    for f in world['roads']:
        if f['name'] in street_names and len(f['line'])>=2:roads.append(list(LineString(f['line']).simplify(2).coords))
    shore=[list(LineString(r+[r[0]]).simplify(2).coords) for r in world['water']]
    (work/'map.json').write_text(json.dumps({'bounds':world['meta']['bounds'],'roads':roads,'shore':shore},separators=(',',':')))
    summary={'names':list(parts.names),'materials':MATERIALS,'parts':sum(parts.counts.values()),'partKinds':parts.counts,'tiles':len(parts.tiles),'recordBytes':RECORD.size,
             'coordinates':'Source metres. Positive X east, positive Z south. Roblox studs per metre = 1/0.28.',
             'measuredRoofObjects':count,'treePositions':len(layout['trees']),'surfacePolygons':groups}
    (work/'native-index.json').write_text(json.dumps(summary,separators=(',',':')))
    print('Total',summary['parts'],'native parts in',summary['tiles'],'64 m cells.')
if __name__=='__main__':main()
