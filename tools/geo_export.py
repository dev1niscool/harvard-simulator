"""Build local geographic layers. Source GeoJSON is cached outside the project.

Run with Python 3, NumPy and Shapely 2. Optional city mesh uses geo_mesh.py.
"""
import argparse
import gzip
import json
from pathlib import Path
import tempfile
from urllib.request import urlopen

from shapely import make_valid
from shapely.affinity import affine_transform
from shapely.geometry import box, shape

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(tempfile.gettempdir()) / 'harvard-geo'
BBOX = (-71.1283, 42.3644, -71.1098, 42.3847)
BOUNDS = box(*BBOX)
LON, LAT, MX, MZ = -71.117, 42.371, 82100, 111132
FEET = 0.3048
# Spring 2021, 2023 and 2025 MassGIS orthophotos show open lawn and trees
# across both reported outbuildings. The municipal 3D layer also has no models.
THEATRE_SURVEY_ONLY = {'999-964', '999-966'}
SOURCE = 'https://raw.githubusercontent.com/cambridgegis/cambridgegis_data/main/'
LAYERS = {
    'buildings': 'Basemap/Buildings/BASEMAP_Buildings',
    'roads': 'Basemap/Roads/BASEMAP_Roads',
    'parking': 'Basemap/Parking_Lots/BASEMAP_ParkingLots',
    'footpaths': 'Basemap/Public_Footpaths/BASEMAP_PublicFootpaths',
    'walkways': 'Basemap/Private_Walkways/BASEMAP_PrivateWalkways',
    'sidewalks': 'Basemap/Sidewalks/BASEMAP_Sidewalks',
    'streets': 'Trans/Street_Centerlines/TRANS_Centerlines',
    'pathlines': 'Trans/Sidewalk_Centerlines/TRANS_SidewalkCenterlines',
    'water': 'Hydro/Water_Bodies/HYDRO_WaterBodies',
    'trees': 'Environmental/Trees/ENVIRONMENTAL_StreetTrees',
    'plazas': 'Basemap/Plazas/BASEMAP_Plazas',
    'bridges': 'Basemap/Bridges/BASEMAP_Bridges',
    'open_space': 'Recreation/Open_Space/RECREATION_OpenSpace',
}


def project(lon, lat):
    return [round((lon - LON) * MX, 2), round((LAT - lat) * MZ, 2)]


def unpack(geometry, kind):
    if geometry.is_empty:
        return
    if geometry.geom_type == kind:
        yield geometry
    elif hasattr(geometry, 'geoms'):
        for part in geometry.geoms:
            yield from unpack(part, kind)


def clean_geojson(geo):
    def rings(coords):
        return [r for r in coords if len(r) >= 4]
    if geo['type'] == 'Polygon':
        geo['coordinates'] = rings(geo['coordinates'])
    elif geo['type'] == 'MultiPolygon':
        geo['coordinates'] = [cleaned for poly in geo['coordinates'] if (cleaned := rings(poly))]
    return geo


def features(layer, kind, tolerance=0.12, *, bounds=BOUNDS):
    cache = CACHE / f'{layer}.geojson'
    if not cache.exists():
        cache.parent.mkdir(parents=True, exist_ok=True)
        data = urlopen(SOURCE + LAYERS[layer] + '.geojson', timeout=90).read()
        cache.write_bytes(data)
    for feature in json.loads(cache.read_bytes())['features']:
        if not feature.get('geometry'):
            continue
        geometry = shape(clean_geojson(feature['geometry']))
        if geometry.is_empty or not geometry.intersects(bounds):
            continue
        if not geometry.is_valid:
            geometry = make_valid(geometry)
        geometry = geometry.intersection(bounds)
        local = affine_transform(geometry, [MX, 0, 0, -MZ, -LON * MX, LAT * MZ])
        for part in unpack(local.simplify(tolerance), kind):
            yield part, feature['properties']


def points(coords):
    return [[round(x, 1), round(z, 1)] for x, z, *_ in coords]


def polygon(poly):
    data = {'ring': points(poly.exterior.coords[:-1])}
    holes = [points(h.coords[:-1]) for h in poly.interiors]
    if holes:
        data['holes'] = holes
    return data


def surface_material(code, kind):
    for token, material in [('TREE-WELL', 'soil'), ('TRAF-ISLAND', 'concrete'),
                            ('BRICK', 'brick'), ('STONE', 'stone'), ('UNPAVED', 'gravel'), ('PRKNG-UNP', 'gravel'),
                            ('CONC', 'concrete'), ('BITMINOUS', 'asphalt'),
                            ('ASPHALT', 'asphalt'), ('WOOD', 'wood')]:
        if token in code:
            return material
    return {'road': 'asphalt', 'parking': 'asphalt', 'bridge': 'stone', 'sidewalk': 'concrete',
            'plaza': 'brick', 'path': 'paved'}[kind]


def make_world():
    world = {'meta': {'origin': [LON, LAT], 'lonMeters': MX, 'latMeters': MZ, 'bbox': BBOX,
                      'bounds': [*project(BBOX[0], BBOX[3]), *project(BBOX[2], BBOX[1])],
                      'source': 'City of Cambridge GIS',
                      'url': 'https://github.com/cambridgegis/cambridgegis_data',
                      'license': 'Open Data Commons PDDL 1.0'},
             'buildings': [], 'roads': [], 'surfaces': [], 'water': [], 'trees': [],
             'treeData': [], 'parks': [], 'surveyOnlyBuildings': []}
    for poly, p in features('buildings', 'Polygon'):
        if poly.area < 4 or p.get('TYPE') == 'RUIN':
            continue
        if p['BldgID'] in THEATRE_SURVEY_ONLY:
            world['surveyOnlyBuildings'].append({**polygon(poly), 'id': p['BldgID'],
                                                  'sourceAttributes': p,
                                                  'reason': 'No permanent building visible in the 2021, 2023 and 2025 spring orthophotos.'})
            continue
        top = (p.get('TOP_GL') or p.get('ELEV_GL') or 24) * FEET
        eave = (p.get('ELEV_GL') or top / FEET) * FEET
        world['buildings'].append({**polygon(poly), 'id': p['BldgID'], 'name': '',
                                   'height': round(max(top, 2), 1), 'eave': round(max(2, min(eave, top)), 1),
                                   'ground': round((p.get('BASE_ELEV') or 0) * FEET, 2)})
    for layer, kind in [('roads', 'road'), ('parking', 'parking'), ('sidewalks', 'sidewalk'), ('walkways', 'path'),
                        ('footpaths', 'path'), ('plazas', 'plaza'), ('bridges', 'bridge')]:
        for poly, p in features(layer, 'Polygon'):
            if poly.area < 0.5:
                continue
            code = p.get('TYPE', '')
            world['surfaces'].append({**polygon(poly), 'kind': kind, 'material': surface_material(code, kind),
                                      'type': code, 'source': layer})
    for layer, kind in [('streets', 'street'), ('pathlines', 'path')]:
        for line, p in features(layer, 'LineString'):
            if line.length < 0.3:
                continue
            major = p.get('MajorRoad') or 0
            world['roads'].append({'name': p.get('Label') or '', 'kind': kind,
                                   'width': (11 if major else 7.5) if kind == 'street' else 2,
                                   'line': points(line.coords)})
    for poly, p in features('water', 'Polygon', tolerance=0.35):
        if p.get('TYPE') != 'WETAREA' and poly.area > 5:
            world['water'].append(points(poly.exterior.coords[:-1]))
    for poly, p in features('open_space', 'Polygon', tolerance=0.4):
        world['parks'].append({**polygon(poly), 'name': p.get('NAME') or ''})
    for point, p in features('trees', 'Point'):
        if p.get('SiteType') != 'Tree':
            continue
        world['trees'].append(points(point.coords)[0])
        world['treeData'].append({'diameter': round(p.get('diameter') or 0, 1),
                                  'species': p.get('CommonName') or p.get('SpeciesShort') or '',
                                  'id': p.get('TreeID')})
    return world


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--meshes', action='store_true', help='Include municipal 3D geometry and names')
    parser.add_argument('--landscape', action='store_true', help='Add surveyed terrain and tree dimensions')
    args = parser.parse_args()
    world = make_world()
    if args.landscape:
        from geo_landscape import attach_landscape
        attach_landscape(world)
    if args.meshes:
        from geo_mesh import attach_city_mesh
        attach_city_mesh(world)
    output = ROOT / 'assets' / 'world.json'
    output.parent.mkdir(parents=True, exist_ok=True)
    tmp = output.with_suffix('.tmp')
    tmp.write_text(json.dumps(world, ensure_ascii=False, separators=(',', ':')))
    tmp.replace(output)
    for asset in [output, *([output.with_name('structures.bin')] if args.meshes else [])]:
        packed = asset.with_name(asset.name + '.gz')
        staging = packed.with_suffix('.gz.tmp')
        staging.write_bytes(gzip.compress(asset.read_bytes(), compresslevel=7, mtime=0))
        staging.replace(packed)
    print({key: len(val) for key, val in world.items() if isinstance(val, list)})
