"""Add Massachusetts lidar terrain and measured Cambridge crowns to the scene data."""
from io import BytesIO
import json
from urllib.parse import urlencode
from urllib.request import urlopen

import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

from geo_export import BBOX, CACHE, FEET, project

CROWNS = 'https://services1.arcgis.com/WnzC35krSYGuYov4/arcgis/rest/services/Tree_Canopy_2024/FeatureServer/0/query'
DEM = 'https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/LiDAR/ELEVATION_LIDAR_INT_2013to2021/ImageServer/exportImage'
REGION = '_'.join(map(str, BBOX))


def canopy():
    path = CACHE / f'lidar-crowns-{REGION}.json'
    if path.exists():
        return json.loads(path.read_bytes())
    params = {'geometry': ','.join(map(str, BBOX)), 'geometryType': 'esriGeometryEnvelope',
              'inSR': 4326, 'outSR': 4326, 'spatialRel': 'esriSpatialRelIntersects',
              'returnGeometry': 'false', 'returnCentroid': 'true', 'f': 'json',
              'orderByFields': 'OBJECTID', 'outFields': 'OBJECTID,Radius,Height_ft',
              'resultRecordCount': 2000}
    features = []
    while True:
        params['resultOffset'] = len(features)
        data = json.load(urlopen(CROWNS + '?' + urlencode(params), timeout=40))
        features.extend(data['features'])
        if not data.get('exceededTransferLimit'):
            break
    path.write_text(json.dumps(features))
    return features


def attach_landscape(world):
    # Link a crown to one nearby inventoried trunk. Aerial crown centroids may
    # be offset from trunks, especially for trees overhanging streets or the river.
    tree_index = cKDTree(world['trees'])
    candidates = []
    for crown in canopy():
        lon, lat = crown['centroid']['x'], crown['centroid']['y']
        radius = crown['attributes']['Radius'] * FEET
        height = crown['attributes']['Height_ft'] * FEET
        distance, tree = tree_index.query(project(lon, lat))
        if height > 1.5 and distance <= min(7, max(2, radius * 0.85)):
            candidates.append((distance, int(tree), height, radius))
    for _, index, height, radius in sorted(candidates):
        row = world['treeData'][index]
        if 'height' not in row:
            row.update(height=round(height, 1), radius=round(radius, 1))
    path = CACHE / f'dem-{REGION}.tiff'
    if not path.exists():
        params = {'bbox': ','.join(map(str, BBOX)), 'bboxSR': 4326, 'imageSR': 4326,
                  'size': '65,65', 'adjustAspectRatio': 'false', 'format': 'tiff',
                  'pixelType': 'F32', 'interpolation': 'RSP_Bilinear', 'f': 'image',
                  'renderingRule': '{"rasterFunction":"None"}'}
        blob = urlopen(DEM + '?' + urlencode(params), timeout=40).read()
        with Image.open(BytesIO(blob)) as im:
            im.verify()
        path.write_bytes(blob)
    with Image.open(path) as im:
        grid = np.array(im)
    world['terrain'] = {'width': grid.shape[1], 'height': grid.shape[0], 'bounds': world['meta']['bounds'],
                        'samplePosition': 'cell centers from north-west; row-major, metres',
                        'datum': 'NAVD88', 'values': [round(float(x), 2) for x in grid.flat],
                        'source': 'https://www.arcgis.com/home/item.html?id=8bba74ddf38e4254aa08b83847e2501d'}
    world['meta']['canopy'] = 'https://www.cambridgema.gov/gis/gisdatadictionary/environmental/environmental_treecanopy2024'
