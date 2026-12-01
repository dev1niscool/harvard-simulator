"""Blender 4.x. Intersect vertical samples with the actual playable architecture.

Called by lidar-roof-forms.py. Coordinates stay in the game's metre axes
throughout: Y is up and the rays point down. No coordinate swap is required
inside this geometry-only calculation.
"""
import sys
from pathlib import Path

import numpy as np
from mathutils.bvhtree import BVHTree

mesh_path, queries_path, result_path = map(Path, sys.argv[sys.argv.index('--') + 1:])
triangles = np.fromfile(mesh_path, dtype='<f4').reshape(-1, 3, 3)
vertices = triangles.reshape(-1, 3)
tree = BVHTree.FromPolygons(vertices.tolist(), np.arange(len(vertices)).reshape(-1, 3).tolist(), all_triangles=True)
heights = []
for x, z in np.load(queries_path):
    point, _, _, _ = tree.ray_cast((float(x), 160., float(z)), (0., -1., 0.), 161.)
    heights.append(point.y if point else np.nan)
np.save(result_path, np.asarray(heights, dtype='<f4'))
print(f'Checked {len(heights):,} vertical rays against {len(triangles):,} game roof triangles.')
