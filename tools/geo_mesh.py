"""Decode the City's public 3D building layer, preserving complete survey geometry."""
import gzip
import json
import math
import struct
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen

import numpy as np
from shapely import Point, Polygon, STRtree

from geo_export import CACHE, ROOT, BBOX, project, MX, MZ, LON, LAT

SERVICE = 'https://tiles.arcgis.com/tiles/WnzC35krSYGuYov4/arcgis/rest/services/3D_Active/SceneServer/layers/0/'


def fetch(path, metadata=False):
    cache_dir = CACHE / 'municipal-3d'
    cache_dir.mkdir(parents=True, exist_ok=True)
    cache = cache_dir / path.replace('/', '_')
    if cache.exists():
        blob = cache.read_bytes()
    else:
        for attempt in range(3):
            try:
                blob = urlopen(SERVICE + path + ('?f=json' if metadata else ''), timeout=40).read()
                break
            except OSError:
                if attempt == 2:
                    raise
                time.sleep(attempt + 1)
        if blob.startswith(b'\x1f\x8b'):
            blob = gzip.decompress(blob)
        cache.write_bytes(blob)
    return json.loads(blob) if metadata else blob


def near_region(node):
    x, z = project(*node['obb']['center'][:2])
    left, top = project(BBOX[0], BBOX[3])
    right, bottom = project(BBOX[2], BBOX[1])
    r = math.hypot(*node['obb']['halfSize'])
    return left - r <= x <= right + r and top - r <= z <= bottom + r


def leaf_nodes():
    pages, leaves, queue = {}, [], [0]
    while queue:
        index = queue.pop()
        page, offset = divmod(index, 64)
        if page not in pages:
            pages[page] = fetch(f'nodepages/{page}', True)['nodes']
        node = pages[page][offset]
        if not near_region(node):
            continue
        if node.get('children'):
            queue.extend(node['children'])
        elif node.get('mesh'):
            leaves.append(node)
    return sorted(leaves, key=lambda row: row['index'])


def strings(resource, key):
    buf = fetch(f'nodes/{resource}/attributes/{key}/0')
    n = struct.unpack_from('<I', buf)[0]
    sizes = np.frombuffer(buf, '<u4', n, 8)
    pos = 8 + n * 4
    result = []
    for size in sizes:
        end = pos + int(size)
        result.append(buf[pos:end].strip(b'\x00 ').decode('utf-8').strip())
        pos = end
    return result


def extract_node(node):
    mesh = node['mesh']
    resource = mesh['geometry']['resource']
    raw = fetch(f'nodes/{resource}/geometries/0')
    nverts, nfeatures = struct.unpack_from('<II', raw)
    positions = np.frombuffer(raw, '<f4', nverts * 3, 8).reshape((-1, 3))
    # I3S v1.7 uncompressed geometry stores UInt64 feature IDs, then inclusive face ranges.
    faces = np.frombuffer(raw, '<u4', nfeatures * 2, len(raw) - nfeatures * 8).reshape((-1, 2))
    feature_ids = np.frombuffer(raw, '<u8', nfeatures, len(raw) - nfeatures * 16)
    bldg_ids = strings(mesh['attribute']['resource'], 'f_2')
    names = strings(mesh['attribute']['resource'], 'f_3')
    baselon, baselat, baseheight = node['obb']['center']
    result = []
    for i, (start, end) in enumerate(faces):
        v = positions[int(start) * 3:(int(end) + 1) * 3, :]
        lo = v.min(axis=0).astype(float)
        hi = v.max(axis=0).astype(float)
        lon, lat = baselon + (lo[0] + hi[0]) / 2, baselat + (lo[1] + hi[1]) / 2
        if not (BBOX[0] <= lon <= BBOX[2] and BBOX[1] <= lat <= BBOX[3]):
            continue
        out = np.empty_like(v, dtype='<f4')
        # Offset before float32 conversion to preserve centimeter-scale features.
        out[:, 0] = (v[:, 0].astype(float) + (baselon - LON)) * MX
        out[:, 1] = v[:, 2] - lo[2]
        out[:, 2] = ((LAT - baselat) - v[:, 1].astype(float)) * MZ
        name = names[i] if names[i].lower() not in {'unassigned', '<null>', 'null', 'unknown', 'n/a'} else ''
        if bldg_ids[i] == '318-27' and name == 'Loeb':
            name = 'Loeb House'
        meta = {'id': bldg_ids[i], 'objectId': int(feature_ids[i]), 'name': name,
                'ground': round(baseheight + lo[2], 2), 'height': round(hi[2] - lo[2], 2),
                'center': project(lon, lat)}
        result.append((meta, out))
    return result


def attach_city_mesh(world):
    items = []
    with ThreadPoolExecutor(max_workers=10) as pool:
        for models in pool.map(extract_node, leaf_nodes()):
            items.extend(models)
    buildings = world['buildings']
    footprints = [Polygon(b['ring'], b.get('holes', [])) for b in buildings]
    lookup = STRtree(footprints)
    by_id = {}
    for i, b in enumerate(buildings):
        by_id.setdefault(b['id'], []).append(i)
    position = 0
    seen = set()
    geometries = set()
    world['meshes'] = []
    dest = ROOT / 'assets' / 'structures.bin'
    with dest.with_suffix('.tmp').open('wb') as file:
        for meta, vertices in sorted(items, key=lambda item: item[0]['objectId']):
            # The city service carries some perfectly superimposed duplicate objects,
            # including Dunster House. Draw only one to keep roof and wall depth stable.
            key = (meta['id'], *meta['center'], meta['height'], len(vertices))
            if meta['objectId'] in seen or key in geometries:
                continue
            seen.add(meta['objectId'])
            geometries.add(key)
            meta['start'], meta['count'] = position, len(vertices)
            position += len(vertices)
            indices = by_id.get(meta['id'], [])
            if not indices:
                center = Point(*meta['center'])
                neighbors = [int(i) for i in lookup.query(center.buffer(2)) if footprints[i].distance(center) < 2]
                if neighbors:
                    indices = [min(neighbors, key=lambda i: footprints[i].distance(center))]
            for i in indices:
                building = buildings[i]
                building.setdefault('meshes', []).append(len(world['meshes']))
                if meta['name'] and not building['name']:
                    building['name'] = meta['name']
            world['meshes'].append(meta)
            file.write(vertices.tobytes())
    dest.with_suffix('.tmp').replace(dest)
    world['meta']['structures'] = {
        'url': 'https://www.cambridgema.gov/gis/3d/3ddata/scenelayerpackage',
        'layer': SERVICE, 'format': 'Little-endian float32 triangle vertices, x/y/z in meters. Per-model y starts at its lowest modeled point.',
        'asset': 'assets/structures.bin',
    }
