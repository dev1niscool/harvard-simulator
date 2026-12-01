"""Extract campus lawn edges and the common surface between the Theatre's lawns.

Pass one or more OSM /api/0.6/map XML extracts covering the campus. The
stored way IDs retain the link to each source object. Coordinates use the
Cambridge survey renderer’s east / south metre grid.
"""
import json
import sys
from pathlib import Path
from xml.etree import ElementTree
from shapely.geometry import Polygon, box
from shapely.ops import unary_union

root = Path(__file__).resolve().parents[1]
west, north, east, south = json.loads((root/'assets/ground-meta.json').read_text())['bounds']
extent = box(west, north, east, south)
grass = {}
theatre = None
for filename in sys.argv[1:]:
    data = ElementTree.parse(filename)
    nodes = {n.get('id'): ((float(n.get('lon'))+71.117)*82100,
                            (42.371-float(n.get('lat')))*111132) for n in data.iter('node')}
    for way in data.iter('way'):
        tags = {t.get('k'): t.get('v') for t in way.iter('tag')}
        is_grass = tags.get('landuse') == 'grass' or tags.get('landcover') == 'grass'
        is_theatre = tags.get('name') == 'Tercentenary Theatre'
        if not (is_grass or is_theatre):
            continue
        refs = [n.get('ref') for n in way.iter('nd')]
        if len(refs)<4 or refs[0]!=refs[-1] or any(n not in nodes for n in refs):
            continue
        polygon = Polygon([nodes[n] for n in refs])
        if not polygon.is_valid or not extent.covers(polygon):
            continue
        if is_grass:
            grass[way.get('id')] = polygon
        if is_theatre:
            theatre = polygon
if not theatre:
    raise ValueError('The OSM input must include Tercentenary Theatre.')
def ring(boundary):
    return [[round(x, 2), round(y, 2)] for x,y in list(boundary.coords)[:-1]]
def shape(p):
    return {'ring':ring(p.exterior), 'holes':[ring(h) for h in p.interiors]}
paved = theatre.difference(unary_union([g for g in grass.values() if g.intersects(theatre)]))
payload = {'license':'© OpenStreetMap contributors, ODbL 1.0',
           'source':'https://www.openstreetmap.org/copyright',
           'lawns':[dict(way=int(key), **shape(p)) for key,p in grass.items()],
           'theatrePaths':[shape(p) for p in getattr(paved,'geoms',[paved]) if p.area>.5]}
(root/'assets/environment/lawns.json').write_text(json.dumps(payload,separators=(',',':'))+'\n')
print(len(grass),'lawns;',len(payload['theatrePaths']),'path areas')
