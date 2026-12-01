"""Fit small roof structures that independently improve on the playable mesh.

Input files are the per-building returns from lidar-roof-audit.py and a roof
export from capture-light-mesh.cjs --roofs. Use --inspect to write every
geometrically supported candidate in the working cache before image review.
Only independently photo-checked positions in the review CSV enter the game.
"""
import argparse
import csv
import json
import subprocess
from pathlib import Path

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from shapely.geometry import MultiPoint, Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1]


def spatial_holdout(xz):
    # Reserve whole patches, independent of flight-line order and return height.
    cells = np.floor(xz / .65).astype(np.int64)
    return (cells[:, 0] + 3 * cells[:, 1]) % 4 == 0


def connected(positions, height):
    pairs = cKDTree(positions).query_pairs(.82, output_type='ndarray')
    if len(pairs):
        pairs = pairs[np.abs(height[pairs[:, 0]] - height[pairs[:, 1]]) < .26]
    rows, cols = pairs.T
    graph = coo_matrix((np.ones(len(rows)), (rows, cols)), shape=(len(height), len(height)))
    count, labels = connected_components(graph, directed=False)
    groups = np.argsort(labels, kind='stable')
    for ids in np.split(groups, np.cumsum(np.bincount(labels, minlength=count))[:-1]):
        if len(ids) >= 9:
            yield ids


def cap_plane(pos, height):
    """Find one well-sampled near-level face without smoothing unrelated returns."""
    mid = pos.mean(axis=0)
    design = np.column_stack((pos - mid, np.ones(len(pos))))
    rng = np.random.default_rng(301)
    best = None
    for _ in range(65):
        subset = rng.choice(len(pos), 3, replace=False)
        if abs(np.linalg.det(design[subset])) < .18:
            continue
        coeff = np.linalg.solve(design[subset], height[subset])
        if np.linalg.norm(coeff[:2]) > .85:
            continue
        close = np.abs(design @ coeff - height) < .14
        if best is None or np.sum(close) > np.sum(best):
            best = close
    if best is None or np.sum(best) < max(9, .40 * len(height)):
        return None
    coeff = np.linalg.lstsq(design[best], height[best], rcond=None)[0]
    inliers = np.abs(design @ coeff - height) < .18
    return mid, coeff, inliers


def frame(pos):
    hull = MultiPoint(pos).convex_hull
    if hull.area < .44:
        return None
    box = hull.minimum_rotated_rectangle
    if hull.area / box.area < .62:
        return None
    coords = np.array(box.exterior.coords)[:4]
    edge = coords[1] - coords[0]
    u = edge / np.linalg.norm(edge)
    axes = np.array([u, [-u[1], u[0]]])
    coords = pos @ axes.T
    a, b = np.percentile(coords, [1, 99], axis=0)
    # Captured return centers bound the fitted surface. Do not extrapolate
    # an unsampled outside edge or snap it to a convenient architectural grid.
    size = b - a
    if np.min(size) < .56 or np.max(size) / np.min(size) > 5.3 or np.prod(size) > 105:
        return None
    local = np.array([[a[0], a[1]], [a[0], b[1]], [b[0], b[1]], [b[0], a[1]]])
    return axes, a, b, local @ axes


def fit_mesh(row):
    xy = np.column_stack((row['x'], row['z']))
    scan = row['scan'] - row['ground']
    roof = row['roof'] - row['ground']
    select = np.isfinite(scan) & np.isfinite(roof) & (roof > 3)
    if 'classification' in row:
        select &= row['classification'] == 6
    if 'core' in row:
        select &= row['core'].astype(bool)
    if 'return_number' in row and 'number_of_returns' in row:
        select &= row['number_of_returns'] == 1
    xy, roof, scan = xy[select], roof[select], scan[select]
    if len(xy) < 35:
        return
    tree = cKDTree(xy)
    hold = spatial_holdout(xy)
    residual = scan - roof
    elevated = np.flatnonzero(~hold & (residual > .61) & (residual < 9.0))
    if len(elevated) < 9:
        return
    for members in connected(xy[elevated], scan[elevated]):
        idx = elevated[members]
        if len(idx) > 2800:
            continue
        fit = cap_plane(xy[idx], scan[idx])
        if fit is None:
            continue
        mid, coeff, inliers = fit
        idx = idx[inliers]
        fitted = frame(xy[idx])
        if fitted is None:
            continue
        axes, low, high, corners = fitted
        center = corners.mean(axis=0)
        around = np.array(tree.query_ball_point(center, np.linalg.norm(high - low)/2 + 4))
        local = xy[around] @ axes.T
        # Neighboring roof points from the training partition estimate local
        # datum/alignment bias. A discontinuous roof is not a reliable support.
        distance = np.maximum(low - local, local - high).max(axis=1)
        collar = around[(distance > .6) & (distance < 3.8) & (~hold[around])]
        if len(collar) < 14:
            continue
        bias = float(np.median(residual[collar]))
        if abs(bias) > .48 or np.median(abs(residual[collar] - bias)) > .34:
            continue
        inside = around[(distance <= 0) & hold[around]]
        if len(inside) < 4 or len(np.unique(np.floor(xy[inside]/.65), axis=0)) < 2:
            continue
        def predict(xz):
            return (xz-mid) @ coeff[:2] + coeff[2] - bias
        top = predict(corners)
        wanted = scan[inside] - bias
        original = np.abs(roof[inside] - wanted)
        updated = np.abs(predict(xy[inside]) - wanted)
        if np.mean(updated) > .20 or np.quantile(updated,.85) > .29 or np.mean(original-updated) < .60:
            continue
        # The actual built scene is a second baseline, including later custom
        # belfries, fixtures and dormers absent from the municipal mesh file.
        t = np.linspace(.08,.92,4)
        probe = np.array([[i,j] for i in t for j in t])*(high-low)+low
        probe = np.concatenate((corners, probe@axes, xy[inside]))
        yield dict(center=center, corners=corners, top=top, probes=probe,
                   probeTop=predict(probe), target=wanted, inside=inside,
                   count=len(idx), after=float(np.mean(updated)), bias=bias)


def measured_city_caps(row, triangles):
    # A chimney cap or rooftop enclosure often already has a good measured
    # footprint. Use its existing boundary, then ask whether its height fits.
    xy = np.column_stack((row['x'],row['z']))
    scan,roof = row['scan']-row['ground'],row['roof']-row['ground']
    mask = (row['classification']==6)&(row['number_of_returns']==1)&row['core']&(roof>3)
    xy,scan,roof=xy[mask],scan[mask],roof[mask]
    if len(xy)<20:return
    tree=cKDTree(xy)
    hold=spatial_holdout(xy)
    plane_groups={}
    for tri in triangles:
        delta=np.cross(tri[1]-tri[0],tri[2]-tri[0])
        if abs(delta[1])<.06 or np.min(tri[:,1])<3.5:continue
        sl=-delta[[0,2]]/delta[1]
        if np.linalg.norm(sl)>.20:continue
        # Work relative to the first triangle endpoint on near-horizontal caps.
        coeff=tuple(np.round(sl,3))
        y0=round(float(tri[0,1]-tri[0,[0,2]]@np.array(coeff)),2)
        plane_groups.setdefault((*coeff,y0),[]).append(Polygon(tri[:,[0,2]]))
    for parts in plane_groups.values():
        merged=unary_union(parts)
        polygons=[merged] if merged.geom_type=='Polygon' else list(merged.geoms)
        for polygon in polygons:
            if polygon.geom_type!='Polygon' or not .60<=polygon.area<=160 or len(polygon.interiors):continue
            rect=polygon.minimum_rotated_rectangle
            if polygon.area/rect.area<.94:continue
            ring=np.array(rect.exterior.coords)[:4]
            u=ring[1]-ring[0];u/=np.linalg.norm(u);axes=np.array([u,[-u[1],u[0]]])
            uv=ring@axes.T;low=uv.min(axis=0)+.035;high=uv.max(axis=0)-.035
            if min(high-low)<.50 or max(high-low)/min(high-low)>7:continue
            corners=np.array([[low[0],low[1]],[low[0],high[1]],[high[0],high[1]],[high[0],low[1]]])@axes
            center=corners.mean(axis=0)
            ids=np.array(tree.query_ball_point(center,.5*np.linalg.norm(high-low)+3.8),dtype=int)
            if len(ids)<20:continue
            local=xy[ids]@axes.T;d=np.maximum(low-local,local-high).max(axis=1)
            inside=ids[d<-.025];train=inside[~hold[inside]];validate=inside[hold[inside]]
            if len(train)<7 or len(validate)<3 or len(np.unique(np.floor(xy[validate]/.65),axis=0))<2:continue
            if MultiPoint(xy[train]).convex_hull.area<.26*polygon.area:continue
            collar=ids[(d>.45)&(d<3.2)&(~hold[ids])]
            if len(collar)<10 or np.median(roof[inside])-np.median(roof[collar])<.42:continue
            residual=scan[collar]-roof[collar];bias=float(np.median(residual))
            if abs(bias)>.42 or np.median(abs(residual-bias))>.27:continue
            A=np.column_stack((xy[train]-center,np.ones(len(train))))
            coeff=np.linalg.lstsq(A,scan[train]-bias,rcond=None)[0]
            if np.linalg.norm(coeff[:2])>.5:continue
            def predict(xz):return (xz-center)@coeff[:2]+coeff[2]
            # Demand coherent coverage over the whole pre-existing roof plane.
            if np.quantile(abs(predict(xy[train])-(scan[train]-bias)),.85)>.20:continue
            target=scan[validate]-bias
            after=np.mean(abs(predict(xy[validate])-target))
            if after>.16 or np.quantile(abs(predict(xy[validate])-target),.85)>.22:continue
            if np.mean(abs(roof[validate]-target))-after<.32:continue
            t=np.linspace(.08,.92,4)
            probe=np.array([[i,j] for i in t for j in t])*(high-low)+low
            probe=np.concatenate((corners,probe@axes,xy[validate]))
            yield dict(center=center,corners=corners,top=predict(corners),probes=probe,
                       probeTop=predict(probe),target=target,count=len(train),after=float(after),
                       bias=bias,kind='cap')


def candidates(cache):
    items = []
    mesh_index=json.loads((ROOT/'assets/world.json').read_text())['meshes']
    triangles=np.fromfile(ROOT/'assets/structures.bin','<f4').reshape(-1,3)
    for path in sorted((cache/'residuals').glob('*.npz')):
        data = dict(np.load(path))
        for mesh in np.unique(data['mesh']):
            mask = data['mesh'] == mesh
            group = {key: data[key][mask] for key in data if data[key].shape==mask.shape}
            record=mesh_index[int(mesh)]
            start,count=record['start'],record['count']
            city_caps=measured_city_caps(group,triangles[start:start+count].reshape(-1,3,3))
            for item in [*fit_mesh(group),*city_caps]:
                item.update(id=path.stem, mesh=int(mesh))
                items.append(item)
    if not items:
        return []
    queries = cache/'roof-query.npy'
    answers = cache/'roof-heights.npy'
    np.save(queries,np.concatenate([item['probes'] for item in items]))
    subprocess.run(['blender','-b','--factory-startup','--python-exit-code','1','--python',
                    str(ROOT/'tools/lidar-roof-bvh.py'),'--',str(cache/'runtime-roofs.bin'),
                    str(queries),str(answers)],check=True)
    heights = np.load(answers)
    selected = []
    offset = 0
    for item in items:
        n = len(item['probes'])
        actual = heights[offset:offset+n]
        offset += n
        relief = item['probeTop'] - actual
        if not np.isfinite(actual).all() or relief.min() < (.19 if item.get('kind')=='cap' else .32) or np.max(relief)>8:
            continue
        before = float(np.mean(np.abs(actual[20:] - item['target'])))
        if before - item['after'] < (.32 if item.get('kind')=='cap' else .60):
            continue
        # Four bottom edges extend a few cm into the supporting roof. They
        # are obscured by that roof, and cast no spurious skirt below eaves.
        corners = item['corners']
        ring = np.column_stack((corners,actual[:4]-.06,item['top'])).round(3).tolist()
        selected.append(dict(kind=item.get('kind','new'),id=item['id'], mesh=item['mesh'], center=item['center'].round(2).tolist(),
                             ring=ring, training=item['count'], holdout=len(item['target']),
                             before=round(before,3), after=round(item['after'],3),
                             localBias=round(item['bias'],3)))
    return sorted(selected, key=lambda i:(i['id'],*i['center']))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache',type=Path,default=Path('/tmp/harvard-lidar'))
    parser.add_argument('--inspect',action='store_true')
    args = parser.parse_args()
    all_forms = candidates(args.cache)
    (args.cache/'roof-candidates.json').write_text(json.dumps(all_forms,indent=1)+'\n')
    print(f'{len(all_forms)} well-supported geometric candidates on {len(set(i["id"] for i in all_forms))} survey IDs.')
    if args.inspect:
        return
    forms = {}
    with (ROOT/'research/lidar-roof-review.csv').open() as f:
        for row in csv.DictReader(f):
            target = [float(row['x']),float(row['z'])]
            matches = [item for item in all_forms if item['id']==row['model'] and np.linalg.norm(item['center']-np.array(target))<.20]
            if len(matches)!=1:
                raise ValueError(f'Photo-reviewed roof feature at {target} on {row["model"]} no longer matches.')
            item = matches[0]
            output = {k:item[k] for k in ('ring','training','holdout','before','after')}
            forms.setdefault(item['id'],[]).append(output)
    js_output = '// Generated by tools/lidar-roof-forms.py from photo-reviewed USGS returns.\n'
    (ROOT/'src/lidar-roof-data.js').write_text(js_output+'export const lidarRoofForms='+json.dumps(forms,separators=(',',':'))+';\n')

if __name__=='__main__':
    main()
