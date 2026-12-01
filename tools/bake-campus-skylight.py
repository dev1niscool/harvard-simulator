"""Bake sky visibility from the walker's geometry with Blender's BVH.
node tools/capture-light-mesh.cjs /tmp/harvard-light.bin
blender -b -t 1 -P tools/bake-campus-skylight.py -- /tmp/harvard-light.bin /tmp/harvard-light.ppm
python -c "from PIL import Image; Image.open('/tmp/harvard-light.ppm').save('assets/environment/campus-skylight.webp',quality=89,method=6)"
"""
import math
import multiprocessing
import sys
from pathlib import Path
import numpy as np
from mathutils.bvhtree import BVHTree

WEST, NORTH, STEP, WIDTH, HEIGHT = -536, -720, 2.5, 384, 468
LEVELS = [.35, 2.5, 5., 9., 15., 24., 38., 60.]
source, destination = sys.argv[sys.argv.index('--') + 1:]
vertices = np.fromfile(source, '<f4').reshape(-1, 3)
indices = np.arange(len(vertices)).reshape(-1, 3)
tree = BVHTree.FromPolygons(vertices.tolist(), indices.tolist(), all_triangles=True)
# Two azimuths in each of four cardinal sectors. Samples are stratified in
# solid angle, so the vertical component is uniformly spaced across each band.
rays = []
for sector in range(4):
    for azimuth_offset in [-math.pi/8, math.pi/8]:
        angle = sector*math.pi/2 + azimuth_offset
        for vertical in [.13, .38, .63, .88]:
            radius = math.sqrt(1-vertical**2)
            rays.append((sector, (math.cos(angle)*radius, vertical, math.sin(angle)*radius)))

def bake_row(task):
    layer, row = task
    z = NORTH+(row+.5)*STEP
    pixels = np.empty((WIDTH, 3), dtype='uint8')
    for col in range(WIDTH):
        origin = (WEST+(col+.5)*STEP, LEVELS[layer], z)
        visibility = [0.0]*4
        for sector, direction in rays:
            distance = tree.ray_cast(origin, direction, 85)[3]
            # Occluded directions still collect some secondary outdoor bounce.
            visibility[sector] += (1.0 if distance is None else .11+.29*distance/(distance+14))/8
        east, south, west, north = visibility
        pixels[col] = [round(sum(visibility)*255/4),
                       round(127.5+(east-west)*127.5),
                       round(127.5+(south-north)*127.5)]
    return layer, row, pixels

if __name__ == '__main__':
    atlas = np.empty((2*HEIGHT,4*WIDTH,3), dtype='uint8')
    # The immutable tree is inherited by workers after construction.
    with multiprocessing.get_context('fork').Pool(5) as pool:
        rows = ((layer,row) for layer in range(len(LEVELS)) for row in range(HEIGHT))
        for layer, row, pixels in pool.imap_unordered(bake_row, rows, chunksize=5):
            left=(layer%4)*WIDTH
            atlas[(layer//4)*HEIGHT+row,left:left+WIDTH]=pixels
    Path(destination).write_bytes(f'P6\n{atlas.shape[1]} {atlas.shape[0]}\n255\n'.encode()+atlas.tobytes())
    print(f'Baked {WIDTH*HEIGHT*len(LEVELS):,} directional probes from {len(indices):,} triangles.')
