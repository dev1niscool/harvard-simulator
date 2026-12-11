"""Check independently identifiable architecture against the project's municipal frames."""
import argparse
import json
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
# Each house has an authored close elevation tagged by its house and a survey
# footprint. Several houses have multiple buildings on opposite sides of a court.
HOUSES = {
    'Adams': ['389-15', '395-3', '395-5', '401-10', '401-11'],
    'Dunster': ['513-1', '513-2'], 'Eliot': ['437-2', '437-13'],
    'Kirkland': ['437-1', '437-3', '437-9'], 'Leverett': ['498-2', '498-6', '438-2'],
    'Lowell': ['424-3'], 'Mather': ['513-3', '513-4'], 'Quincy': ['438-1', '438-6'],
    'Winthrop': ['437-5', '437-10'],
    'Cabot': ['206-6','206-8','206-12','206-14','206-17','206-18'],
    'Currier': ['206-3','206-7','206-11','206-15'],
    'Pforzheimer': ['206-1','206-2','206-4','206-9','206-10'],
}
LANDMARKS = {
    'Widener Library': ('widener-frieze', '318-24'),
    'Memorial Church': ('church-blue-door', '318-13'),
    'Harvard Lampoon': ('lampoon.webp', '424-2'),
    'Memorial Hall': ('memorial-nave-slate', '266-20'),
    'Annenberg Hall dining room': ('annenberg dining room/', '266-20'),
    'Science Center': ('science-ribs', '266-18'),
    'El Jefe’s Taqueria': ('el jefe’s', '376-1')
}


def verify(folder):
    doc = json.loads((folder/'scene.json').read_text())
    geom = doc['geometries']
    data = np.memmap(folder/'geometry.bin', mode='r', dtype=np.uint8)

    def read(attribute):
        dtype = {'f32': '<f4', 'u32': '<u4', 'u16': '<u2'}[attribute['type']]
        return np.ndarray((attribute['count'],attribute['itemSize']), dtype=dtype,
                          buffer=data, offset=attribute['offset'])

    def sample(obj):
        g = geom[obj['geometry']]
        xyz = read(g['position'])
        if 'index' in g:
            indices = read(g['index']).ravel()
            step = max(1,len(indices)//2500)
            xyz = xyz[indices[::step]]
        else:
            xyz = xyz[::max(1,len(xyz)//2500)]
        if 'instances' in obj:
            matrices = read(obj['instances']['matrices']).reshape(-1,4,4).transpose(0,2,1)
            # Sample disjoint instances throughout the batch rather than
            # measuring the untransformed prototype near the world origin.
            matrices = matrices[::max(1,len(matrices)//20)]
            xyz = (xyz[None,:,:] @ matrices[:,:3,:3].transpose(0,2,1)
                   + matrices[:,None,:3,3]).reshape(-1,3)
        m = np.asarray(obj['matrix']).reshape(4,4).T
        return xyz @ m[:3,:3].T + m[:3,3]

    world = json.loads((ROOT/'assets/world.json').read_text())
    by_id = {b['id']:np.asarray(b['ring']) for b in world['buildings']}
    rows = {}
    def check(label, key, ids):
        objects = [o for o in doc['objects'] if key in o['path'].lower()]
        assert objects, f'No captured geometry for {label}'
        actual = np.concatenate([sample(o) for o in objects])
        boxes = [(by_id[i].min(0)-1.5,by_id[i].max(0)+1.5) for i in ids]
        # Must find the actual tagged decoration above ground at the location
        # of a municipal footprint, rather than merely finding its label.
        hits = np.zeros(len(actual),dtype=bool)
        for lo,hi in boxes:
            hits |= ((actual[:,0]>=lo[0]) & (actual[:,0]<=hi[0]) &
                     (actual[:,2]>=lo[1]) & (actual[:,2]<=hi[1]) & (actual[:,1]>.4))
        assert hits.sum()>=3, f'Displaced landmark geometry: {label}'
        rows[label] = {'taggedMeshes':len(objects),'municipalIDs':ids,
                       'surveyPositionVerified':True}
    for name, ids in HOUSES.items():
        check(name+' House','/'+name.lower()+'/',ids)
    for name,(key,id_) in LANDMARKS.items():
        check(name,key,[id_])
    glass=[o for o in doc['objects'] if o['path'].startswith('Near architectural window depth/') and o['name']=='Glass']
    def triangles(o):
        g=geom[o['geometry']]
        return g.get('index',g['position'])['count']//3
    # The production depth builder emits one two-triangle glazed panel per
    # aperture. Verify against the packed geometry rather than the manifest alone.
    windows=sum(triangles(o) for o in glass)//2
    stat=doc['extras']['windowDetail']
    assert windows==stat['windows'] and len(glass)==stat['buildings'] and windows>0
    rooms=[o for o in doc['objects'] if o['path'].startswith('Annenberg dining room/')]
    hall_cameras=[c for c in doc['extras']['cameras'] if 'Annenberg' in c['name']]
    assert len(hall_cameras)==2 and hall_cameras[0]['position']!=hall_cameras[1]['position']
    room_pieces=sum(o.get('instances',{}).get('matrices',{}).get('count',1) for o in rooms)
    room_faces=sum(triangles(o)*o.get('instances',{}).get('matrices',{}).get('count',1) for o in rooms)
    return {'revision':doc['revision'],'coordinates':{'units':'metres','axes':'east/up/south',
            'worldBoundsXZ':world['meta']['bounds'],'originLonLat':world['meta']['origin'],
            'source':world['meta']['url'],'structureSource':world['meta']['structures']['layer']},
            'architecture':rows,'explicitGlazedWindows':windows,'buildingsWithGlazedWindows':len(glass),
            'diningRoom':{'pieces':room_pieces,'placedTriangles':room_faces,'cameras':hall_cameras}}


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('capture',type=Path)
    parser.add_argument('--json',type=Path,help='Write detailed survey matches and camera coordinates')
    a=parser.parse_args()
    report=verify(a.capture)
    if a.json:a.json.write_text(json.dumps(report,indent=2)+'\n')
    print(f"{len(HOUSES)} Houses and {len(LANDMARKS)} landmarks at municipal footprint positions. "
          f"{report['explicitGlazedWindows']:,} glazed windows on {report['buildingsWithGlazedWindows']:,} buildings. "
          f"Annenberg has {report['diningRoom']['pieces']:,} modeled pieces and two room cameras.")
