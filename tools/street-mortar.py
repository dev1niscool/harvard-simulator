"""Recover a shallow mortar relief in the exact UVs used by each brick wall."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter

root = Path(__file__).resolve().parents[1] / 'assets'
# The source tiles are registered in metres by the four elevation models.
walls = {'crimson-office/crimson-bond': 9.27, 'bookshop-fronts/coop-brick': 1.28,
         'garage-fronts/brickwork': 5.1, 'corridor-landmarks/fogg-flemish-brick': 9.7}
for key, width in walls.items():
    tile = Image.open(root / (key+'.webp')).convert('RGB')
    rgb = np.asarray(tile, dtype=float) / 255
    light = rgb @ np.array([.2126, .7152, .0722])
    # Local brightness distinguishes the pale mortar from the face of each
    # brick even where an entire course is lighter or in photographic shadow.
    scale = tile.width / width
    nearby = gaussian_filter(light, max(1.3, .025*scale), mode='wrap')
    contrast = light - nearby
    low, high = np.percentile(contrast, [58, 96])
    joint = np.clip((contrast-low)/max(high-low, .03), 0, 1)
    face = np.clip(.83-.72*joint+.12*(light-nearby), 0, 1)
    m = Image.fromarray((face*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.45))
    m.save(root / (key+'-relief.webp'), quality=86, method=6)
