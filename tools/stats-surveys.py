"""Count the game's survey inputs from versioned source inventories, offline.

After running tools/lidar-acquire.py, --record-cache PATH refreshes the small
acquisition receipt. That optional step uses Blender and the same dependencies
as tools/roof-photography.py. The normal build and --check use only stdlib.
"""
import argparse
import hashlib
import json
import math
import runpy
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RECEIPT = ROOT / 'research/survey-acquisition-receipt.json'
OUTPUT = ROOT / 'research/stats-surveys.json'
NODE_SET = ROOT / 'research/lidar-building-nodes.json'
BLEND = ROOT / 'research/harvard-lidar.blend'


def load(path):
    return json.loads((ROOT / path).read_text())


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def json_text(data):
    return json.dumps(data, ensure_ascii=False, indent=2) + '\n'


def record_cache(cache):
    provenance = load(cache / 'provenance.json')
    nodes = load(NODE_SET)['nodes']
    assert provenance['nodeSetSha256'] == sha(NODE_SET), 'Acquisition is for another source selection'
    compressed_bytes = 0
    for key, (_, expected) in nodes.items():
        tile = cache / 'ept/ept-data' / (key + '.laz')
        assert sha(tile) == expected, f'USGS archive checksum mismatch at {key}'
        compressed_bytes += tile.stat().st_size
    # The geometry build supplies the exact zoom-20 tiles, including photographic
    # parallax correction at tall roofs. A cache folder can include unrelated tiles.
    roof_tool = runpy.run_path(str(ROOT / 'tools/roof-photography.py'))
    _, tiles, _ = roof_tool['roof_image_plan']()
    expression = ("import bpy,json; print('SURVEY_STATS '+json.dumps({k:bpy.context.scene[k] for k in "
                  "['laser_display_samples','laser_comparable_samples_before_display_thinning','city_mesh_count']}))")
    result = subprocess.run(['blender', '-b', str(BLEND), '-t', '1', '--python-exit-code', '1',
                             '--python-expr', expression], check=True, capture_output=True, text=True)
    blender = json.loads(next(line.removeprefix('SURVEY_STATS ') for line in result.stdout.splitlines()
                              if line.startswith('SURVEY_STATS ')))
    receipt = {'acquisition': provenance, 'compressedLazBytes': compressed_bytes,
               'blender': {'sha256': sha(BLEND), **blender},
               'roofImageTileOrder': 'column,row at zoom 20 of the 2025 MassGIS RGB tile service',
               'roofImageTiles': [f'{x},{y}' for x, y in sorted(tiles)]}
    RECEIPT.write_text(json_text(receipt))


def row(key, name, value, unit, note, url):
    return dict(id=key, name=name, value=value, unit=unit, note=note, url=url)


def tile_xy(lon, lat, zoom):
    side = 2**zoom
    return (math.floor((lon + 180) / 360 * side),
            math.floor((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * side))


def collect():
    receipt = load(RECEIPT)
    provenance = receipt['acquisition']
    manifest = load(NODE_SET)
    audit = load('research/lidar-roofs.json')
    inspector = load('research/lidar-sections/index.json')
    world = load('assets/world.json')
    ground = load('assets/ground-meta.json')
    aligned_images = load('research/lidar-roof-registration.json')['buildings']
    roofs = load('assets/references/roof-survey/sources.json')
    corridor = load('research/corridor-aerial-views.json')['views']
    buildings = audit['buildings']
    classes = provenance['classCounts']
    nodes = manifest['nodes']
    terrain = world['terrain']
    returns = sum(m['roofReturns'] for m in buildings.values())
    holdout = audit['registration']['registeredHoldout']
    assert provenance['nodeSetSha256'] == sha(NODE_SET)
    assert receipt['blender']['sha256'] == sha(BLEND)
    assert provenance['nodes'] == len(nodes)
    assert manifest['allIntersectingNodesByDepth'] == manifest['selectedNodesByDepth']
    assert sum(classes.values()) == sum(provenance['flightDatesUTC'].values()) == provenance['retainedReturns']
    assert set(manifest['footprintIds']) == set(buildings) == set(inspector['parts'])
    assert returns == sum(part['returns'] for part in inspector['parts'].values())
    assert len(terrain['values']) == terrain['width'] * terrain['height']
    assert len(set(receipt['roofImageTiles'])) == len(receipt['roofImageTiles'])
    west, south, east, north = ground['bbox']
    left, top = tile_xy(west, north, 18)
    right, bottom = tile_xy(east, south, 18)
    extent = ground['bounds']
    # The low-resolution surround uses the same projected extent and margin
    # as geo_horizon.py. Count the level-16 tiles as their own acquisition.
    margin = 2048
    west16, north16 = tile_xy(west - margin / 82100, north + margin / 111132, 16)
    east16, south16 = tile_xy(east + margin / 82100, south - margin / 111132, 16)
    sample = (extent[2] - extent[0]) / ground['width']
    photographic_corrections = sum('atHeightOffsetM' in r for r in aligned_images)
    excluded = [b for b in world['surveyOnlyBuildings'] if 'spring orthophotos' in b['reason']]
    assert excluded
    for photo in [*roofs, *corridor]:
        assert (ROOT / photo['file']).is_file(), photo['file']
    acquisitions = 'research/survey-acquisition-receipt.json'
    source = provenance['catalog']
    grid_sources = audit['geoidGrids']
    flight_dates = ', '.join(sorted(provenance['flightDatesUTC']))
    laser = [
        row('lidar-files', 'USGS point-cloud archive', len(nodes), 'LAZ files',
            f'The selected files contain {sum(n[0] for n in nodes.values()):,} returns before clipping and total {receipt["compressedLazBytes"]:,} compressed bytes. They cover all {manifest["selectedNodesByDepth"][str(manifest["nativeMaximumDepth"])]:,} intersecting cells at the finest level.', 'research/lidar-building-nodes.json'),
        row('lidar-returns', 'Laser returns inside the map', provenance['retainedReturns'], 'returns',
            f'The selected files cover the audited footprints and nearby ground. The retained GPS timestamps date the local flight to {flight_dates} UTC.', source),
        row('lidar-building-returns', 'Buildings in the extract', classes['6'], 'returns',
            'Class 6 includes nearby structures in the selected cells. The roof comparison applies a further building-footprint and first-return filter.', acquisitions),
        row('lidar-ground-returns', 'Bare earth in the extract', classes['2'], 'returns',
            'Class 2 records ground. These are a subset of the map-clipped total, alongside trees, buildings and other classified surfaces.', acquisitions),
        row('lidar-tested-roofs', 'Laser returns matched to city roofs', returns, 'first returns',
            f'The comparison covers {len(buildings)} municipal records and {sum(len(m["meshes"]) for m in buildings.values())} city mesh components. The open court at underground Pusey Library was checked separately.', 'research/lidar-roofs.json'),
        row('lidar-cross-validation', 'Independent roof-height checks', holdout['cells'], 'one-metre squares',
            f'After aligning the two surveys, their median absolute height difference was {holdout["medianAbsM"]:.3f} m in the reserved squares. Individual buildings vary.', 'research/lidar-roofs.json'),
        row('lidar-visible-browser', 'Laser samples in the web viewer', sum(part['samples'] for part in inspector['parts'].values()), 'laser and roof pairs',
            'Each displayed laser point has a Cambridge roof height at the same position. The web viewer selects a spatially distributed sample.', 'research/lidar.html'),
        row('lidar-visible-blender', 'Laser points in the Blender file', receipt['blender']['laser_display_samples'], 'points',
            f'The editable scene displays one actual point per occupied 0.85 m cell per building, selected from {receipt["blender"]["laser_comparable_samples_before_display_thinning"]:,} comparable building-class returns.', 'research/harvard-lidar.blend'),
    ]
    aerial = [
        row('imagery-ground-tiles', 'Ground and map imagery', (right-left+1)*(bottom-top+1), 'map tiles',
            f'The zoom-18 tiles make a {ground["width"]:,} × {ground["height"]:,} pixel mosaic, about {sample:.2f} m per pixel. The game derives the summer ground texture from it.', ground['item']),
        row('imagery-horizon-tiles', 'Aerial scenery beyond campus', (east16-west16+1)*(south16-north16+1), 'map tiles',
            'A separate zoom-16 mosaic extends the view 2,048 metres beyond the playable map. The Charles River follows Cambridge water and bridge outlines.', ground['item']),
        row('imagery-roof-tiles', 'High-resolution roof imagery', len(receipt['roofImageTiles']), 'map tiles',
            f'Separate zoom-20 tiles supply {len(roofs)} north-up building studies and the photographed roof surfaces. The atlas samples the mosaic at 18 cm per pixel.', 'assets/references/roof-survey/sources.json'),
        row('imagery-corridor', 'Overhead views of street buildings', len(corridor), 'footprint crops',
            'Each view comes from the same map mosaic and identifies an individual building. These saved crops also appear in the photograph inventory.', 'research/corridor-aerial-views.json'),
        row('imagery-registered', 'Roof photographs aligned to the laser survey', len(aligned_images), 'building records',
            f'{photographic_corrections} use a height-dependent correction. These are among the archived roof views above.', 'research/lidar-roof-registration.json'),
    ]
    for year in [2021, 2023]:
        aerial.append(row(f'imagery-yard-{year}', f'{year} spring imagery of Tercentenary Theatre', len(excluded), 'footprints checked',
                         'Together with the other spring aerials, this view shows open lawn at two survey footprints. Both records are retained in the source data.',
                         f'https://www.mass.gov/info-details/massgis-data-{year}-aerial-imagery'))
    ground_rows = [
        row('terrain-samples', 'MassGIS bare-earth elevation grid', len(terrain['values']), 'elevations',
            f'The {terrain["width"]} × {terrain["height"]} NAVD88 grid supplies ground context in the Blender study. The browser uses a flat photographic ground plane with local modeled slopes and steps.', terrain['source']),
        row('nga-geoid', 'NGA EGM96 vertical reference', 1, 'geoid grid',
            'Cambridge stores its city surfaces relative to EGM96. This grid supplies one side of the coordinate conversion used in the laser audit.', grid_sources['us_nga_egm96_15.tif']['url']),
        row('noaa-geoid', 'NOAA GEOID18 vertical reference', 1, 'geoid grid',
            'The second grid converts to the NAVD88 height system used by USGS. The two grids allow the same roof to be compared across surveys.', grid_sources['us_noaa_g2018u0.tif']['url']),
    ]
    return {'sections': [
        {'id':'lidar', 'title':'USGS airborne LiDAR', 'description':'NV5 Geospatial flew the Central and Eastern Massachusetts project for the USGS 3D Elevation Program. Each laser return measures a surface. The steps below follow the same survey from its government archive to the model.', 'rows':laser},
        {'id':'aerial', 'title':'Massachusetts aerial photography', 'description':'MassGIS supplied the spring 2025 color imagery at 15 cm native resolution over Cambridge. Multiple crops can come from one image tile. Two earlier surveys helped check the Yard lawn.', 'rows':aerial},
        {'id':'elevations', 'title':'Terrain and elevation references', 'description':'The state terrain raster measures the ground. Two federal reference grids put the city and federal roof heights on a common vertical scale.', 'rows':ground_rows},
    ]}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--record-cache', type=Path, help='Verify a completed LiDAR acquisition and refresh the offline receipt')
    parser.add_argument('--check', action='store_true', help='Fail when the published counts differ from this checkout')
    args = parser.parse_args()
    if args.record_cache:
        record_cache(args.record_cache.resolve())
    result = json_text(collect())
    if args.check:
        if OUTPUT.read_text() != result:
            sys.exit(f'Stale survey counts. Run {Path(__file__).name}.')
    else:
        OUTPUT.write_text(result)
    print(f'Verified survey contributions in {OUTPUT.name}.')
