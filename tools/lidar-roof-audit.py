"""Audit Cambridge's roof triangles against the federal 2021 airborne building returns.

Run tools/lidar-acquire.py first, then this program (NumPy, SciPy, Shapely 2,
pyproj). Both default to /tmp/harvard-lidar. Official geoid grids are cached
there and checked by SHA-256. Intermediate per-return data stays off the site.
"""

import argparse
from hashlib import sha256
import json
import re
import subprocess
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from pyproj import Transformer, datadir
from scipy.optimize import least_squares
from shapely import Polygon, intersects_xy
from shapely.validation import make_valid

ROOT = Path(__file__).resolve().parents[1]
GRID_HASHES = {
    'us_nga_egm96_15.tif': 'db493027562c9b004d7220fa881f5603adada4e1c5029b933fa7de4547b0e78d',
    'us_noaa_g2018u0.tif': 'fa9a407ac7ee3f5a3694008e4bcd09ce9cc250452f0c3b11700a4960340abce2',
}


def subjects(world):
    """Share the established photo/ID associations; retain shared buildings."""
    rows = json.loads((ROOT / 'assets/references/roof-survey/sources.json').read_text())
    sites = {
        r['building']: r['locations']
        for r in rows
        if r['building'].startswith('318-') or r['locations'][0].endswith(' House')
    }
    for b in world['buildings']:
        if b['id'].startswith('206-'):
            for name in ('Cabot', 'Currier', 'Pforzheimer'):
                if name in b['name']:
                    sites[b['id']] = [name + ' House']
    sites['437-7'] = ['Winthrop House']  # Blyth
    sites['437-8'] = ['Winthrop House']  # Scholars' residence, 101 Plympton
    sites['437-12'] = ['Kirkland House', 'Eliot House']  # Shared service link
    # Harvard lists rooms for Mather at 10 DeWolfe and Dunster at 20 DeWolfe.
    # These are shared overflow facilities. The associations are nonexclusive.
    sites['457-7'] = ['Mather House']
    sites['457-13'] = ['Dunster House']
    return dict(sorted(sites.items()))


def vertical_transform(cache):
    folder = cache / 'grids'
    folder.mkdir(parents=True, exist_ok=True)
    for name, expected in GRID_HASHES.items():
        path = folder / name
        if not path.exists():
            with urlopen('https://cdn.proj.org/' + name, timeout=60) as source:
                data = source.read()
            if sha256(data).hexdigest() != expected:
                raise ValueError('Geoid download checksum mismatch: ' + name)
            path.write_bytes(data)
        elif sha256(path.read_bytes()).hexdigest() != expected:
            raise ValueError('Cached geoid checksum mismatch: ' + name)
    datadir.append_data_dir(str(folder))
    return Transformer.from_crs(
        'EPSG:4326+5773', 'EPSG:6318+5703', always_xy=True, allow_ballpark=False, only_best=True
    )


def rounded(v):
    return round(float(v), 3)


def metrics(values):
    if not len(values):
        return {'cells': 0}
    return {
        'cells': len(values),
        'medianSignedM': rounded(np.median(values)),
        'medianAbsM': rounded(np.median(np.abs(values))),
        'p90AbsM': rounded(np.quantile(np.abs(values), 0.90)),
    }


def cell_samples(x, z, residual, sx, sz):
    """One median per occupied 1 m square; reserve entire 8 m checkerboard blocks."""
    cols = np.floor(x).astype('i4')
    rows = np.floor(z).astype('i4')
    keys = ((cols + 2000) * 10000 + rows + 2000).astype('i4')
    order = np.argsort(keys)
    groups = np.flatnonzero(np.diff(keys[order])) + 1
    # Most cells contain several points; vectorized grouped median via lexsort.
    starts = np.r_[0, groups]
    sizes = np.diff(np.r_[starts, len(order)])

    def medians(values):
        ordered = values[np.lexsort((values, keys))]
        return (ordered[starts + (sizes - 1) // 2] + ordered[starts + sizes // 2]) / 2

    cols = cols[order[starts]]
    rows = rows[order[starts]]
    holdout = (np.floor_divide(cols, 8) + np.floor_divide(rows, 8)) % 2 == 1
    return np.column_stack(
        (medians(residual), medians(sx), medians(sz), holdout, keys[order[starts]])
    )


class PointIndex:
    """Approximate bounding-box search with 24 m squares, followed by exact tests."""

    def __init__(self, cloud):
        self.cloud = cloud
        cls = cloud['classification']
        keep = np.flatnonzero(
            ((cls == 6) | (cls == 1))
            & ~cloud['withheld'].astype(bool)
            & ~cloud['overlap'].astype(bool)
        )
        self.data = {
            k: cloud[k][keep]
            for k in ['x', 'z', 'elevation', 'classification', 'return_number', 'number_of_returns']
        }
        x, z = self.data['x'], self.data['z']
        keys = self.key(x, z)
        order = np.argsort(keys)
        sorted_keys, at = np.unique(keys[order], return_index=True)
        self.tiles = {k: chunk for k, chunk in zip(sorted_keys, np.split(order, at[1:]))}

    @staticmethod
    def key(x, z):
        return (np.floor(x / 24).astype('i4') + 500) * 1000 + np.floor(z / 24).astype('i4') + 500

    def ids(self, bounds):
        x0, z0, x1, z1 = bounds
        xs, zs = np.meshgrid(
            np.arange(np.floor(x0 / 24), np.floor(x1 / 24) + 1),
            np.arange(np.floor(z0 / 24), np.floor(z1 / 24) + 1),
        )
        keys = ((xs + 500) * 1000 + zs + 500).astype('i4').ravel()
        matches = [self.tiles[k] for k in keys if k in self.tiles]
        return np.concatenate(matches) if matches else np.array([], dtype=int)


def trace(b, world, vertices, points, transform, out=None, alignment=(0.0, 0.0, 0.0)):
    dv, dx, dz = alignment
    meta = world['meta']
    mesh_bounds = []
    for i in b['meshes']:
        m = world['meshes'][i]
        v = vertices[m['start'] : m['start'] + m['count']]
        mesh_bounds.append((v[:, 0].min(), v[:, 2].min(), v[:, 0].max(), v[:, 2].max()))
    bbox = np.array(mesh_bounds)
    # Query in the original scan coordinates before moving samples into the city frame.
    ids = points.ids(
        (bbox[:, 0].min() - dx, bbox[:, 1].min() - dz, bbox[:, 2].max() - dx, bbox[:, 3].max() - dz)
    )
    q = {k: v[ids] for k, v in points.data.items()}
    x, z = q['x'].astype('f8') + dx, q['z'].astype('f8') + dz
    roof = np.full(len(x), -np.inf)
    base = np.zeros(len(x))
    part = np.full(len(x), -1, 'i4')
    sx = np.zeros(len(x))
    sz = np.zeros(len(x))
    datums = []
    for i in b['meshes']:
        m = world['meshes'][i]
        cx, cz = m['center']
        lon = meta['origin'][0] + cx / meta['lonMeters']
        lat = meta['origin'][1] - cz / meta['latMeters']
        geoid_base = transform.transform(lon, lat, m['ground'])[2]
        ground = geoid_base + dv
        datums.append(
            {
                'mesh': i,
                'cityBaseM': m['ground'],
                'formalNavd88BaseM': rounded(geoid_base),
                'registeredBaseM': rounded(ground),
            }
        )
        tris = vertices[m['start'] : m['start'] + m['count']].reshape(-1, 3, 3)
        for a, c, d in tris:
            n = np.cross(c - a, d - a)
            if abs(n[1]) < 0.13 or abs(n[1]) < 0.18 * np.linalg.norm(n):
                continue
            if max(a[1], c[1], d[1]) <= 2.25:
                continue
            xx = (a[0], c[0], d[0])
            zz = (a[2], c[2], d[2])
            near = np.flatnonzero((x >= min(xx)) & (x <= max(xx)) & (z >= min(zz)) & (z <= max(zz)))
            if not len(near):
                continue
            ax, az = x[near] - a[0], z[near] - a[2]
            u = (ax * (d[2] - a[2]) - az * (d[0] - a[0])) / -n[1]
            v = ((c[0] - a[0]) * az - (c[2] - a[2]) * ax) / -n[1]
            inside = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1.000001)
            near = near[inside]
            slope_x, slope_z = -n[0] / n[1], -n[2] / n[1]
            h = ground + a[1] + slope_x * ax[inside] + slope_z * az[inside]
            visible = h > roof[near]
            dest = near[visible]
            roof[dest] = h[visible]
            base[dest] = ground
            part[dest] = i
            sx[dest] = slope_x
            sz[dest] = slope_z
    hit = np.isfinite(roof)
    q = {k: v[hit] for k, v in q.items()}
    x, z = x[hit], z[hit]
    roof, base, part, sx, sz = (a[hit] for a in (roof, base, part, sx, sz))
    interior = make_valid(Polygon(b['ring'], b.get('holes', []))).buffer(-1)
    core = intersects_xy(interior, x, z)
    roof_sample = (
        (q['classification'] == 6) & (q['return_number'] == 1) & (q['elevation'] > base + 2.25)
    )
    eval_mask = roof_sample & core
    delta = q['elevation'] - roof
    samples = (
        cell_samples(
            q['x'][eval_mask], q['z'][eval_mask], delta[eval_mask], sx[eval_mask], sz[eval_mask]
        )
        if eval_mask.any()
        else np.empty((0, 5))
    )
    if out is not None:
        tmp = out / (b['id'] + '.part.npz')
        np.savez_compressed(
            tmp,
            x=x.astype('f4'),
            z=z.astype('f4'),
            scan=q['elevation'],
            roof=roof.astype('f4'),
            ground=base.astype('f4'),
            mesh=part,
            classification=q['classification'],
            return_number=q['return_number'],
            number_of_returns=q['number_of_returns'],
            sourceX=q['x'],
            sourceZ=q['z'],
            core=core,
            roofSample=roof_sample,
            slope_x=sx.astype('f4'),
            slope_z=sz.astype('f4'),
        )
        tmp.replace(out / (b['id'] + '.npz'))
    return {
        'name': b['name'],
        'meshes': datums,
        'buildingClassReturns': int((q['classification'] == 6).sum()),
        'roofReturns': int(roof_sample.sum()),
        'interiorFootprintM2': round(float(interior.area), 1),
        'occupiedInteriorCells': len(samples),
        'interiorSampledFraction': round(
            min(1.0, len(samples) / max(float(interior.area), 1.0)), 3
        ),
        'interiorRoofReturns': int(eval_mask.sum()),
        'holdout': metrics(samples[samples[:, 3] == 1, 0]),
        'calibration': metrics(samples[samples[:, 3] == 0, 0]),
    }, samples


def widener_effect(world, building, index, datum, alignment, out):
    """Test the actual game triangles at the same locations as the original city roof."""
    assert len(building['meshes']) == 1
    (mesh_id,) = building['meshes']
    scratch = out.parent / 'widener-render'
    scratch.mkdir(exist_ok=True)
    path = scratch / 'widener.bin'
    subprocess.run(['node', str(ROOT / 'tools/check-widener-lidar.mjs'), str(path)], check=True)
    repaired = np.fromfile(path, '<f4').reshape(-1, 3).astype('f8')
    meshes = list(world['meshes'])
    meshes[mesh_id] = dict(meshes[mesh_id], start=0, count=len(repaired))
    trace(building, dict(world, meshes=meshes), repaired, index, datum, scratch, alignment)
    source = out / (building['id'] + '.npz')
    with np.load(source) as old, np.load(scratch / source.name) as new:
        for key in ('sourceX', 'sourceZ', 'scan', 'mesh'):
            if not np.array_equal(old[key], new[key]):
                raise ValueError('Original and repaired Widener casts did not match at ' + key)
        data = dict(old)
        data['renderRoof'] = new['roof']
    # Eligibility depends only on geometric change; no residual decides which hits enter.
    mask = data['core'] & data['roofSample'] & ((data['roof'] - data['renderRoof']) > 0.1)
    scan = data['scan'][mask]
    x, z = data['sourceX'][mask], data['sourceZ'][mask]
    zeros = np.zeros_like(x)
    result = {
        'building': building['id'],
        'mesh': mesh_id,
        'method': 'First building returns over portions of the source roof lowered by more than 0.10 m. Original and rendered models are compared to identical occupied squares. These block assignments are independent of the survey registration fit; the correction was identified by inspecting the survey.',
        'changedSurfaceReturns': int(mask.sum()),
    }
    for field, key in [('cityRoof', 'roof'), ('renderedRoof', 'renderRoof')]:
        obs = cell_samples(x, z, scan - data[key][mask], zeros, zeros)
        result[field] = metrics(obs[obs[:, 3] == 1, 0])
    tmp = source.with_suffix('.part.npz')
    np.savez_compressed(tmp, **data)
    tmp.replace(source)
    return result


def pusey_lightwell(cloud_file, alignment):
    """Seek a visible outdoor lowering. Do not extrapolate the underground stacks."""
    text = (ROOT / 'src/pusey-court.js').read_text()
    coords = json.loads(re.search(r'const rim=(\[\[.*?\]\])', text, re.S)[1])
    court = Polygon(coords)
    inner = court.buffer(-1.3)
    # The grade band lies outside the rail and excludes the building on either side.
    grade_band = court.buffer(4.5).difference(court.buffer(1.0))
    with np.load(cloud_file) as cloud:
        x, z = cloud['x'], cloud['z']
        keep = (abs(x - court.centroid.x) < 17) & (abs(z - court.centroid.y) < 17)
        x = x[keep] + alignment[1]
        z = z[keep] + alignment[2]
        y, c = cloud['elevation'][keep], cloud['classification'][keep]
        unflagged = (cloud['withheld'][keep] == 0) & (cloud['overlap'][keep] == 0)
        single = (cloud['return_number'][keep] == 1) & (cloud['number_of_returns'][keep] == 1)
    grade = unflagged & (c == 2) & intersects_xy(grade_band, x, z)
    inside = unflagged & intersects_xy(inner, x, z)
    counts = {str(int(k)): int(n) for k, n in zip(*np.unique(c[inside], return_counts=True))}
    result = {
        'place': 'Pusey Library',
        'reason': 'Underground stacks have no aerial roof surface. The separate open lightwell can return laser hits.',
        'insideClasses': counts,
        'outsideGroundReturns': int(grade.sum()),
    }
    if grade.sum() < 12:
        result['floorFit'] = 'Too few classified exterior grade returns.'
        return result
    grade_y = float(np.median(y[grade]))
    result['nearbyGradeNavd88M'] = rounded(grade_y)
    # Class 7/18 are noise; vegetation and intermediate branch returns are excluded.
    lower = inside & single & np.isin(c, [1, 2, 6]) & (y < grade_y - 3) & (y > grade_y - 13)
    result['lowSurfaceSingleReturns'] = int(lower.sum())
    if lower.sum() < 15:
        result['floorFit'] = 'Insufficient clean low returns below the canopy.'
        return result
    hx, hz, hy = x[lower], z[lower], y[lower]
    cells = cell_samples(hx, hz, hy, np.zeros(len(hy)), np.zeros(len(hy)))
    result.update(
        lowSurfaceCells=len(cells), lowSurfaceSpanM=[rounded(np.ptp(hx)), rounded(np.ptp(hz))]
    )
    if len(cells) < 8:
        result['floorFit'] = 'Too few independently occupied floor cells.'
        return result
    # A broad low horizontal mode is consistent with paving; planter, shrub
    # and tree returns at another height are left out of its median.
    peaks = np.arange(np.min(cells[:, 0]), np.max(cells[:, 0]) + 0.25, 0.1)
    supports = np.sum(np.abs(cells[:, 0, None] - peaks[None, :]) < 0.18, axis=0)
    band = np.abs(cells[:, 0] - peaks[np.argmax(supports)]) < 0.18
    select = np.abs(hy - np.median(cells[band, 0])) < 0.2
    span = np.ptp(hx[select]), np.ptp(hz[select])
    result.update(floorBandCells=int(band.sum()), floorBandSpanM=[rounded(a) for a in span])
    if band.sum() < 8 or min(span) < 3 or band.sum() < 0.45 * len(cells):
        result['floorFit'] = 'No coherent lower surface across a sufficiently wide area.'
        return result
    floor = float(np.median(cells[band, 0]))
    result.update(
        floorFit='Broad visible low surface, depth relative to adjacent bare ground.',
        floorNavd88M=rounded(floor),
        depthBelowGradeM=rounded(grade_y - floor),
    )
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, default=Path('/tmp/harvard-lidar'))
    parser.add_argument('--report', type=Path, default=ROOT / 'research/lidar-roofs.json')
    parser.add_argument(
        '--samples-dir', type=Path, help='Intermediate output, defaults to CACHE/residuals'
    )
    args = parser.parse_args()
    world = json.loads((ROOT / 'assets/world.json').read_text())
    vertices = np.fromfile(ROOT / 'assets/structures.bin', '<f4').reshape(-1, 3).astype('f8')
    sites = subjects(world)
    args.cache.mkdir(exist_ok=True, parents=True)
    (args.cache / 'subjects.json').write_text(json.dumps(sites, indent=2) + '\n')
    datum = vertical_transform(args.cache)
    out = args.samples_dir or args.cache / 'residuals'
    out.mkdir(exist_ok=True)
    with np.load(args.cache / 'campus.npz') as cloud:
        index = PointIndex(cloud)
    buildings = {b['id']: b for b in world['buildings']}
    records = {}
    groups = {}
    for bid, locations in sites.items():
        record, samples = trace(buildings[bid], world, vertices, index, datum)
        records[bid] = dict(locations=locations, **record)
        groups[bid] = samples
    pooled = np.vstack(list(groups.values()))
    train = pooled[pooled[:, 3] == 0]
    holdout = pooled[pooled[:, 3] == 1]
    # This is a registration diagnosis, never an adjustment to the source meshes.
    # A vertical mismatch is confounded with a horizontal displacement on one
    # sloped roof. Both axes and flat faces are pooled before estimating it.
    train = train[np.hypot(train[:, 1], train[:, 2]) < 1.7]
    X = np.column_stack((np.ones(len(train)), train[:, 1:3]))
    abc = least_squares(lambda p: X @ p - train[:, 0], np.zeros(3), loss='soft_l1', f_scale=0.22).x
    # Recast the actual stepped roofs at aligned positions; a linearized fit
    # alone would project across ridges, dormers and abrupt changes in height.
    paired_nominal = []
    aligned_groups = []
    for bid, locations in sites.items():
        rec, samples = trace(buildings[bid], world, vertices, index, datum, out, abc)
        nominal = groups[bid][groups[bid][:, 3] == 1]
        aligned = samples[samples[:, 3] == 1]
        _, ni, ai = np.intersect1d(
            nominal[:, 4], aligned[:, 4], assume_unique=True, return_indices=True
        )
        rec['availableRegisteredHoldoutCells'] = len(aligned)
        rec['coverage'] = (
            'distributed' if len(ai) >= 20 and rec['interiorSampledFraction'] >= 0.20 else 'sparse'
        )
        rec['nominalHoldout'] = metrics(nominal[ni, 0])
        rec['holdout'] = metrics(aligned[ai, 0])
        records[bid] = dict(locations=locations, **rec)
        paired_nominal.append(nominal[ni, 0])
        aligned_groups.append(aligned[ai, 0])
    corrected = np.concatenate(aligned_groups)
    paired = np.concatenate(paired_nominal)
    report = {
        'source': 'USGS MA CentralEastern 2021 B21',
        'cityModel': 'https://tiles.arcgis.com/tiles/WnzC35krSYGuYov4/arcgis/rest/services/3D_Active/SceneServer/layers/0/',
        'coordinateUnits': 'metres',
        'cityVertical': 'EGM96 (EPSG:5773)',
        'lidarVertical': 'NAVD88 (EPSG:5703)',
        'geoidGrids': {
            k: {'url': 'https://cdn.proj.org/' + k, 'sha256': v} for k, v in GRID_HASHES.items()
        },
        'method': 'Topmost above-ground surveyed surface at each first-return building-class observation above 2.25 m relative to the mesh base, within the city footprint inset by one metre. One median observation per 1 m square. Holdout results compare the identical building-and-cell cohort in alternate 8 m blocks that supplied no fit data.',
        'baselineHoldout': metrics(paired),
        'coverageRule': 'Distributed means at least 20 paired held-out 1 m cells and occupied cells equivalent to at least 20% of the inset footprint area; sparse hits do not verify a complete exterior.',
        'registration': {
            'method': 'Global Huber-like soft-L1 fit of vertical and two horizontal translations to roof-plane slopes in calibration blocks, followed by an exact triangle intersection at aligned XY. Held-out blocks are assigned in original laser coordinates. This fits the scan to the local game model and does not establish a new geodetic datum.',
            'fittedOnCells': len(train),
            'verticalAddToModelM': rounded(abc[0]),
            'xAddToScanM': rounded(abc[1]),
            'zAddToScanM': rounded(abc[2]),
            'registeredHoldout': metrics(corrected),
        },
        'underground': pusey_lightwell(args.cache / 'campus.npz', abc),
        'widenerRepair': widener_effect(world, buildings['318-24'], index, datum, abc, out),
        'buildings': records,
    }
    args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(
        len(sites),
        'city records;',
        len(paired),
        'paired held-out cells;',
        report['baselineHoldout'],
    )
    print(report['registration'])


if __name__ == '__main__':
    main()
