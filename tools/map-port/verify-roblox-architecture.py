"""Reconstruct selected Roblox stream triangles and compare to the source campus survey.

Run with a capture and the directory containing the packed Roblox visual payload.
Optionally emit a JSON proof of matching texture material and geometry.
"""
import argparse
import base64
import hashlib
import itertools
import json
import math
from pathlib import Path
import runpy
import struct

import numpy as np
import zstandard

ROOT = Path(__file__).resolve().parents[2]
SURVEY = runpy.run_path(str(Path(__file__).with_name('verify-architecture.py')))
HEADER = struct.Struct('<IHHB3x3f3f')
PERMUTATIONS = tuple(itertools.permutations(range(3)))


def read_tile(payload, cell):
    packet = zstandard.ZstdDecompressor().decompress((payload/(cell+'.zst')).read_bytes())
    magic, meshes, instances = struct.unpack_from('<4sII', packet)
    assert magic in (b'HSV1',b'HSV2')
    offset = 12
    result = {}
    for _ in range(meshes):
        mat, verts, count, flags, *bounds = HEADER.unpack_from(packet, offset)
        offset += HEADER.size
        size, center = np.array(bounds[:3]), np.array(bounds[3:])
        def uint16_plane_rows(n):
            planes=np.frombuffer(packet,dtype=np.uint8,count=n*6,offset=offset).reshape(3,2,n)
            return planes[:,0].T.astype(np.uint16) | (planes[:,1].T.astype(np.uint16)<<8)
        if magic==b'HSV1':
            xyz = np.frombuffer(packet,dtype='<u2',count=verts*3,offset=offset).reshape(-1,3)
            offset += verts*(9+8*bool(flags & 1)+3*bool(flags & 2))
            indices=np.frombuffer(packet,dtype='<u2',count=count*3,offset=offset).reshape(-1,3)
        else:
            xyz=np.cumsum(uint16_plane_rows(verts),axis=0,dtype=np.uint16)
            offset += verts*(9+3*bool(flags & 2)) + (16+4*verts if flags & 1 else 0)
            indices=uint16_plane_rows(count)
            indices[:,0]=np.cumsum(indices[:,0],dtype=np.uint16)
            indices[:,1:] += indices[:,:1]
        xyz = center + (xyz.astype(np.float64)/65535-.5)*size
        result.setdefault(mat,[]).append(xyz[indices])
        offset += count*6
    assert offset+instances*56 == len(packet), f'Incorrect packet framing in {cell}'
    return {mat:np.concatenate(tris) for mat,tris in result.items()}


def verify(capture, payload):
    source = json.loads((capture/'scene.json').read_text())
    data = np.memmap(capture/'geometry.bin',mode='r',dtype=np.uint8)
    def read(a):
        return np.ndarray((a['count'],a['itemSize']),dtype={'f32':'<f4','u16':'<u2','u32':'<u4'}[a['type']],
                          offset=a['offset'],buffer=data)
    world = json.loads((ROOT/'assets/world.json').read_text())
    rings = {b['id']:np.array(b['ring']) for b in world['buildings']}
    targets = [(n+' House','/'+n.lower()+'/',ids) for n,ids in SURVEY['HOUSES'].items()]
    targets += [(n,key,[id_]) for n,(key,id_) in SURVEY['LANDMARKS'].items()]
    catalog = json.loads(zstandard.ZstdDecompressor().decompress((payload/'catalog.zst').read_bytes()))
    assert catalog['metresPerStud']==.28
    size = catalog['cellSize']
    probes = {}
    for label, key, ids in targets:
        rows = [o for o in source['objects'] if key in o['path'].lower() and not o.get('instances')]
        rows.sort(key=lambda o:(o['name'].endswith('/solid'),len(o['name'])))
        # Prefer distinctive glazing and masonry to anonymous gray collision shells.
        tests=[]
        for o in rows:
            g=source['geometries'][o['geometry']]
            xyz=read(g['position'])
            indices=read(g['index']).ravel() if g.get('index') else np.arange(len(xyz))
            matrix=np.array(o['matrix']).reshape(4,4).T
            xyz=xyz@matrix[:3,:3].T+matrix[:3,3]
            groups=g.get('groups') or [{'start':0,'count':len(indices),'materialIndex':0}]
            for group in groups:
                selected=indices[group['start']:group['start']+group['count']].reshape(-1,3)
                if not len(selected): continue
                triangles=xyz[selected]
                centers=triangles.mean(1)
                good=np.zeros(len(selected),dtype=bool)
                for id_ in ids:
                    lo=rings[id_].min(0)-2;hi=rings[id_].max(0)+2
                    good|=(centers[:,0]>lo[0]) & (centers[:,0]<hi[0]) & (centers[:,2]>lo[1]) & (centers[:,2]<hi[1])
                # Source polygons with edges longer than one cell are bisected by runtime packaging.
                edges=triangles[:,[1,2,0]]-triangles
                good &= (np.linalg.norm(edges[:,:,[0,2]],axis=2).max(1)<size)
                good &= np.linalg.norm(np.cross(edges[:,0],edges[:,1]),axis=1)>.0001
                hits=np.where(good)[0]
                if not len(hits):
                    continue
                positions=np.linspace(0,len(hits)-1,min(len(hits),3),dtype=int)
                for i in hits[positions]:
                    mat=o['materials'][group['materialIndex']] if len(o['materials'])>1 else o['materials'][0]
                    cell='t_%d_%d'%(math.floor(centers[i,0]/size),math.floor(centers[i,2]/size))
                    tests.append((cell,mat,triangles[i],o['path']))
            if len(tests)>=9:break
        assert tests,f'Could not find audit triangles for {label}'
        probes[label]=tests

    # Keep one tile in memory and compare vertices across cyclic and mirrored windings.
    cells={p[0] for values in probes.values() for p in values}
    results={k:{'triangles':0,'maxVertexErrorMetres':0,'cells':[]} for k in probes}
    for cell in sorted(cells):
        assert cell in catalog['cells'],f'Missing Roblox stream cell {cell}'
        meshes=read_tile(payload,cell)
        for name,tests in probes.items():
            for key,mat,target,path in tests:
                if key!=cell:continue
                triangles=meshes[mat]
                near=triangles[np.linalg.norm(triangles.mean(1)-target.mean(0),axis=1)<.01]
                assert len(near),f'Missing Roblox triangle ({cell}): {path}'
                delta=min(np.linalg.norm(near-target[list(order)],axis=2).max(1).min() for order in PERMUTATIONS)
                assert delta<.01,f'{path}: Roblox geometry differs by {delta:.3f}m'
                r=results[name];r['triangles']+=1;r['maxVertexErrorMetres']=max(float(delta),r['maxVertexErrorMetres'])
                if cell not in r['cells']:r['cells'].append(cell)
    encoded={c:hashlib.sha256(base64.b64encode((payload/(c+'.zst')).read_bytes())).hexdigest() for c in sorted(cells)}
    return {'revision':source['revision'],'landmarks':results,'tiles':len(cells),'encodedTileSHA256':encoded,
            'triangles':sum(len(t) for t in probes.values()),
            'maxVertexErrorMetres':max(r['maxVertexErrorMetres'] for r in results.values())}


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('capture',type=Path)
    p.add_argument('payload',type=Path)
    p.add_argument('--json',type=Path)
    args=p.parse_args()
    result=verify(args.capture,args.payload)
    if args.json:args.json.write_text(json.dumps(result,indent=2)+'\n')
    print(f"Matched {result['triangles']} source triangles and material IDs from "
          f"{len(result['landmarks'])} campus landmarks across {result['tiles']} Roblox runtime tiles. "
          f"Maximum vertex displacement {1000*result['maxVertexErrorMetres']:.3f} mm.")
