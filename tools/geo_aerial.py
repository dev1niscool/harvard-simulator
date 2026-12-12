"""Crop the official 2025 MassGIS RGB tile cache to the simulator bounds."""
import io
import json
import math
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen

import numpy as np
from PIL import Image, ImageFilter

from geo_export import BBOX, CACHE, ROOT, project

SERVICE = 'https://tiles.arcgis.com/tiles/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Aerial_Imagery_2025/MapServer'
LEVEL = 18


def pixel(lon, lat, level=LEVEL):
    n = 256 * 2 ** level
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n


def tile(position, level=LEVEL):
    x, y = position
    path = CACHE / 'ortho' / f'{level}-{x}-{y}.jpg'
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists():
        for attempt in range(3):
            try:
                data = urlopen(f'{SERVICE}/tile/{level}/{y}/{x}', timeout=30).read()
                with Image.open(io.BytesIO(data)) as im:
                    im.verify()
                path.write_bytes(data)
                break
            except OSError:
                if attempt == 2:
                    raise
                time.sleep(attempt + 1)
    with Image.open(path) as im:
        return x, y, im.convert('RGB')


def summer_ground(aerial):
    # The ground plane uses a softer summer palette. Roofs retain the dated RGB photo.
    image = aerial.copy()
    image.thumbnail((2600, 3400))
    pixels = np.asarray(image.filter(ImageFilter.GaussianBlur(.75)), dtype=np.float32)
    red, green, blue = pixels[:, :, 0], pixels[:, :, 1], pixels[:, :, 2]
    luminance = .23 * red + .65 * green + .12 * blue
    vegetation = np.clip((np.minimum(red, green) - blue - 2) / 17, 0, 1)
    vegetation = .8 * vegetation + .2 * np.clip((green - red + 4) / 15, 0, 1)
    grass = np.stack([107 + luminance * .14, 124 + luminance * .14, 67 + luminance * .15], axis=-1)
    urban = pixels * .59 + np.array([59, 59, 50], dtype=np.float32)
    mixed = urban + vegetation[:, :, None] * (grass - urban)
    return Image.fromarray(np.clip(mixed, 0, 255).astype('uint8'))


def crop(bbox, level=LEVEL):
    west, south, east, north = bbox
    x1, y1 = pixel(west, north, level)
    x2, y2 = pixel(east, south, level)
    tx, ty, ex, ey = (math.floor(p / 256) for p in (x1, y1, x2, y2))
    base = Image.new('RGB', ((ex - tx + 1) * 256, (ey - ty + 1) * 256))
    positions = [(x, y) for y in range(ty, ey + 1) for x in range(tx, ex + 1)]
    with ThreadPoolExecutor(max_workers=12) as pool:
        for x, y, im in pool.map(lambda p: tile(p, level), positions):
            base.paste(im, ((x - tx) * 256, (y - ty) * 256))
    box = (x1 - tx * 256, y1 - ty * 256, x2 - tx * 256, y2 - ty * 256)
    dimensions = (round(x2 - x1), round(y2 - y1))
    return base.resize(dimensions, resample=Image.Resampling.LANCZOS, box=box)


def build():
    west, south, east, north = BBOX
    aerial = crop(BBOX)
    dimensions = aerial.size
    assets = ROOT / 'assets'
    aerial.save(assets / 'ground.jpg', 'JPEG', quality=85, optimize=True, progressive=True)
    summer_ground(aerial).save(assets / 'environment' / 'terrain.webp', quality=78, method=6)
    meta = {'bbox': BBOX, 'bounds': [*project(west, north), *project(east, south)],
            'width': dimensions[0], 'height': dimensions[1], 'topEdge': 'north',
            'source': 'MassGIS (Bureau of Geographic Information), Commonwealth of Massachusetts EOTSS',
            'date': 'Spring 2025', 'item': 'https://www.arcgis.com/home/item.html?id=a3bbd504c80746ac9aedc7b5ca4e0d00',
            'license': 'Item terms permit unrestricted use. Acknowledgement of MassGIS requested.'}
    (assets / 'ground-meta.json').write_text(json.dumps(meta, indent=2) + '\n')
    print(meta)


if __name__ == '__main__':
    build()
