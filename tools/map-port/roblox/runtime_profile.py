"""Pack the full campus for streaming. Optionally build the single-file publishing profile.

First build pack_geometry.py for the final capture and again for scene-base.json
with --base-for FULL. Then run runtime_profile.py CAPTURE FULL BASE PUBLIC.
"""
import argparse, collections, json, os, struct
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
import zstandard as zstd
from pack_geometry import Capture, readers, repair_normals, transform, point_cell, cell_key, TILE

COMP=zstd.ZstdCompressor(level=15)
DC=zstd.ZstdDecompressor()

def planes(arr,delta=False):
    if delta:
        arr=np.diff(arr,axis=0,prepend=np.zeros((1,arr.shape[1]),dtype=arr.dtype)).astype(arr.dtype)
    return np.ascontiguousarray(arr).view('u1').reshape(len(arr),arr.shape[1],arr.dtype.itemsize).transpose(1,2,0).copy().tobytes()

def read_primitive(buf,i):
    mat,nv,nt,flag=struct.unpack_from('<IHHB',buf,i)
    size,center=np.frombuffer(buf,'<f4',6,i+12).reshape(2,3);i+=36
    def wrap(dt,n,k):
        nonlocal i
        a=np.frombuffer(buf,dtype=dt,offset=i,count=n*k).reshape(n,k);i+=a.nbytes;return a
    xyz=(wrap('<u2',nv,3).astype('f4')/65535-.5)*size+center
    normal=wrap('i1',nv,3);uv=wrap('<f4',nv,2) if flag&1 else None
    col=wrap('u1',nv,3) if flag&2 else None
    faces=wrap('<u2',nt,3)
    return (mat,xyz,normal,uv,col,faces),i

def compact(mat,xyz,norm,uv,col,faces):
    used,rev=np.unique(faces.reshape(-1),return_inverse=True)
    xyz=xyz[used];norm=norm[used];faces=rev.astype('<u2').reshape(-1,3)
    if (np.abs(norm).max(axis=1)==0).any():
        norm=np.rint(repair_normals(xyz,norm.astype('f4'),faces)*127).astype('i1')
    lo,hi=xyz.min(0),xyz.max(0);scale=hi-lo;center=(hi+lo)*.5
    q=np.clip(np.round((xyz-lo)/np.maximum(scale,1e-12)*65535),0,65535).astype('<u2')
    flag=(uv is not None)+2*(col is not None)
    out=[struct.pack('<IHHB3x3f3f',mat,len(used),len(faces),flag,*scale,*center),planes(q,True),planes(norm)]
    if uv is not None:
        uv=uv[used];low=uv.min(0);w=uv.max(0)-low
        q=np.clip(np.round((uv-low)/np.maximum(w,1e-12)*65535),0,65535).astype('<u2')
        out.extend([struct.pack('<4f',*low,*w),planes(q,True)])
    if col is not None:out.append(planes(col[used]))
    ix=faces.copy();ix[:,1:]-=ix[:,:1];ix[:,0]=np.diff(ix[:,0],prepend=np.uint16(0))
    out.append(planes(ix));return b''.join(out)

class Doors:
    def __init__(self,cap,catalog):
        self.cells=set();self.search=collections.defaultdict(list);mats=catalog['materials'];specs={}
        for obj in cap.doc['objects']:
            path=obj['path']; geom=cap.geometries[obj['geometry']]
            if 'El Jefe' not in path or 'door leaf' not in path:continue
            name=next(x for x in path.split('/') if 'door leaf' in x)
            jfk='JFK' in name;second=name.endswith('2');mat=obj['materials'][0]
            mx=np.asarray(obj['matrix']).reshape(4,4).T
            hinge=mx@np.array([3.04 if second else (1.15 if jfk else .52),0,-.42 if jfk else -.32,1])
            spec=(name,mat)
            if spec not in specs:
                specs[spec]=len(mats);mats.append(dict(mats[mat],hinge=[hinge[0],hinge[2],-1 if second else 1]))
            raw=geom.get('index') or geom['position']
            groups=geom.get('groups') or [dict(start=0,count=raw['count'])]
            for group in groups:
                attrs,tri=readers(cap,geom,group,cap.materials[mat]);v=transform(attrs,mx,1)[:,:3]
                centers=v[tri].mean(axis=1)
                for cell in {point_cell(c) for c in centers}:
                    key=cell_key(*cell);self.cells.add(key);self.search[(key,mat)].append((cKDTree(centers),specs[spec]))
        self.assigned=collections.Counter()
    def groups(self,cell,src):
        mat,xyz,norm,uv,col,tri=src
        probes=self.search.get((cell,mat),[])
        if not probes:return [(mat,tri)]
        centers=xyz[tri].mean(1);label=np.full(len(tri),mat)
        for search,target in probes:
            distance,_=search.query(centers,distance_upper_bound=.0025)
            mask=distance<.0025;label[mask]=target;self.assigned[cell]+=int(mask.sum())
        return [(int(mid),tri[label==mid]) for mid in np.unique(label)]

def convert(source,cap,base_catalog=None):
    payload=source/'payload';cat=json.loads(DC.decompress((payload/'catalog.zst').read_bytes()))
    if cat.get('version')==2:return cat
    if base_catalog is not None:
        cat['materials']=base_catalog['materials'][:len(cap.materials)]
    doors=Doors(cap,cat)
    for i,path in enumerate(sorted(payload.glob('*.zst'))):
        key=path.stem
        if not (key.startswith('t_') or key.startswith('m_')):continue
        raw=DC.decompress(path.read_bytes())
        if key.startswith('m_'):
            item,ending=read_primitive(raw,0);assert ending==len(raw);out=compact(*item)
        else:
            magic,num,instances=struct.unpack_from('<4sII',raw,0);assert magic==b'HSV1'
            off=12;pieces=[]
            for _ in range(num):
                item,off=read_primitive(raw,off)
                for mat,indices in doors.groups(key,item):
                    pieces.append(compact(mat,*item[1:5],indices))
            assert len(raw)-off==56*instances
            out=struct.pack('<4sII',b'HSV2',len(pieces),instances)+b''.join(pieces)+raw[off:]
        tmp=path.with_suffix('.new');tmp.write_bytes(COMP.compress(out));tmp.replace(path)
        if i%500==499:print(source.name,'compressed',i+1,flush=True)
    cat['version']=2
    (payload/'catalog.zst').write_bytes(COMP.compress(json.dumps(cat,separators=(',',':')).encode()))
    print('Door triangles adapted',dict(doors.assigned),flush=True)
    return cat

def publish(full,base,out,mb):
    source=full/'payload';base=base/'payload';dest=out/'payload';dest.mkdir(exist_ok=True,parents=True)
    catalog=json.loads(DC.decompress((source/'catalog.zst').read_bytes()));basecat=json.loads(DC.decompress((base/'catalog.zst').read_bytes()))
    assert set(catalog['cells'])==set(basecat['cells']),'Base/full cell indexes differ'
    assert basecat['materials']==catalog['materials'],'Base/full material palettes differ'
    fixed=[p for p in source.glob('*.zst') if not p.stem.startswith('t_')]
    tiles=sorted(p.name for p in base.glob('t_*.zst'))
    budget=int(mb*1024*1024)
    total=sum(p.stat().st_size for p in fixed)+sum((base/n).stat().st_size for n in tiles)
    good=set(); priority=[]
    # Favour the continuous Yard -> Square -> River route, the Quad and its approach.
    centers=[(-52,-362),(-146,-410),(-105,-462),(41,-551),(-37,-594),(-240,-252),
             (-177,6),(-98,82),(43,79),(170,103),(265,115),(-636,-1210),(-674,-1231),(-631,-1233)]
    for f in tiles:
        _,a,b=f[:-4].split('_');x=(int(a)+.5)*TILE;z=(int(b)+.5)*TILE
        cost=(source/f).stat().st_size-(base/f).stat().st_size
        distance=min((x-cx)**2+(z-cz)**2 for cx,cz in centers)
        house_cells={'t_-11_-18.zst','t_-11_-19.zst','t_-12_-20.zst','t_-10_-20.zst','t_-10_-21.zst','t_-11_-20.zst'}
        priority.append((0 if cost<=0 else 1,0 if f in house_cells else distance,cost,f))
    for _,_,diff,f in sorted(priority):
        if total+diff<=budget or diff<=0:
            total+=diff;good.add(f)
    if total>budget:raise ValueError(f'Base profile requires {total/2**20:.2f} MiB, target {mb}')
    for p in fixed+[source/n if n in good else base/n for n in tiles]:
        target=dest/p.name
        if target.exists():target.unlink()
        os.link(p,target)
    # Count distinct triangles from the actual profile. Template instances use exact mesh IDs.
    def face_counts(p):
        b=DC.decompress(p.read_bytes());_,count,ins=struct.unpack_from('<4sII',b,0);off=12;nf=0
        for _ in range(count):
            _,v,f,flag=struct.unpack_from('<IHHB',b,off)
            nf+=f;off+=36+9*v+(16+4*v if flag&1 else 0)+(3*v if flag&2 else 0)+6*f
        return nf
    delta=sum(face_counts(source/n)-face_counts(base/n) for n in tiles if n not in good)
    stats=json.loads((full/'geometry-report.json').read_text())
    result={'visualPayloadBytes':total,'fullDetailTiles':len(good),'baseDetailTiles':len(tiles)-len(good),'cityTiles':len(tiles),
            'fullMapInputTriangles':stats['input']['triangles'],'netNearDetailTrianglesOmitted':delta,
            'cameraIndependentMapCoverage':'Full website base scene in every cell. High-frequency detail uses the nearest-window layer in listed cells.',
            'farLODCells':sorted(n[:-4] for n in tiles if n not in good)}
    (out/'geometry-report.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
    print({k:v for k,v in result.items() if k!='farLODCells'},flush=True)
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('capture',type=Path);p.add_argument('full',type=Path)
    p.add_argument('base',type=Path);p.add_argument('public',type=Path);p.add_argument('--budget-mib',type=float,default=63)
    a=p.parse_args();cap=Capture(a.capture)
    full=convert(a.full,cap);convert(a.base,cap,full)
    publish(a.full,a.base,a.public,a.budget_mib)
if __name__=='__main__':main()
