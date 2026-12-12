"""Bake Cambridge's surrounding roof surfaces from the local 2025 MassGIS mosaic.

Run with Python 3, NumPy, Pillow and SciPy. The separate high-resolution roof
studies, survey mesh, UV projection and source orthophoto are left untouched.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, maximum_filter, minimum_filter

ASSETS = Path(__file__).resolve().parents[1] / 'assets'


def elevations(world, size):
    west, north, east, south = world['meta']['bounds']
    scale = np.array(size) / (east - west, south - north)

    def pixels(points):
        return list(map(tuple, (np.asarray(points) - (west, north)) * scale))

    # Minor buildings with only a 2D footprint use the same eave as simpleWalls.
    surface = Image.new('F', size)
    draw = ImageDraw.Draw(surface)
    for b in world['buildings']:
        if not b.get('meshes') and len(b['ring']) >= 3:
            draw.polygon(pixels(b['ring']), b['eave'] or b['height'])
            for hole in b.get('holes', []):
                draw.polygon(pixels(hole), 0)

    mesh = np.fromfile(ASSETS / 'structures.bin', '<f4').reshape(-1, 3, 3)
    normals = np.cross(mesh[:, 1] - mesh[:, 0], mesh[:, 2] - mesh[:, 0])
    roof = (abs(normals[:, 1]) > .34 * np.linalg.norm(normals, axis=1)) & (mesh[:, :, 1].max(axis=1) > 2.4)
    faces, normals = mesh[roof], normals[roof]
    # Rasterize triangle IDs, then evaluate the actual inclined surface at each
    # texel centre. Using mean triangle heights would shade the tessellation.
    ids = Image.new('I', size, -1)
    draw = ImageDraw.Draw(ids)
    for i in np.argsort(faces[:, :, 1].mean(axis=1)):
        draw.polygon(pixels(faces[i][:, [0, 2]]), int(i))
    ids = np.asarray(ids)
    row, col = np.nonzero(ids >= 0)
    idx = ids[row, col]
    x, y, z = faces[idx, 0].T
    nx, ny, nz = normals[idx].T
    dx = west + (col + .5) / scale[0] - x
    dz = north + (row + .5) / scale[1] - z
    levels = np.array(surface)
    levels[row, col] = np.clip(y - (nx * dx + nz * dz) / ny,
                               faces[:, :, 1].min(axis=1)[idx], faces[:, :, 1].max(axis=1)[idx])
    return levels


def build():
    world = json.loads((ASSETS / 'world.json').read_text())
    with Image.open(ASSETS / 'ground.jpg') as photo:
        photo.thumbnail((4096, 4096), Image.Resampling.LANCZOS)
        height = elevations(world, photo.size)
        # Keep eaves clear of branches, street pavement and adjacent walls.
        # Extend roof colours outside the footprint for bilinear and mip filtering.
        inside = height > 1
        core = minimum_filter(height, 5) > 1
        core |= inside & ~maximum_filter(core, 7)
        distance, nearest = distance_transform_edt(~core, return_indices=True)
        pixels = np.asarray(photo)[tuple(nearest)].astype(np.float32)
        del nearest
    # Narrow ledge highlights, soft contact shade below raised terraces and
    # mechanical rooms. No fixed sun direction is baked into this relief.
    rise = maximum_filter(height, 5) - height
    drop = height - minimum_filter(height, 3)
    shadow = gaussian_filter(np.clip((rise - 1.25) * .6, 0, 1) * inside, .85)
    lip = gaussian_filter(np.clip(drop - .9, 0, 1), .5)
    pixels *= (1 - .29 * shadow + .11 * lip)[:, :, None]
    pixels[distance > 7] = [114, 112, 108]
    roof = Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8))
    for mode, limit in [('', 4096), ('compact', 2048)]:
        roof.thumbnail((limit, limit), Image.Resampling.LANCZOS)
        target = ASSETS / mode / 'roofs/context.webp'
        roof.save(target, quality=86, method=5)
        print(target, roof.size, target.stat().st_size)


if __name__ == '__main__':
    build()
