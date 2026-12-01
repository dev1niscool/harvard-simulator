"""Rectify courtyard facades from the two spherical Harvard College tour photographs."""
from io import BytesIO
from pathlib import Path
import sys
from urllib.request import urlopen

import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import map_coordinates

assets = Path(__file__).resolve().parents[1] / 'assets'
cache = Path(sys.argv[1]) if len(sys.argv) > 1 else None


def wall(photo, corners, size):
    if cache and (cache / f'{photo}.jpg').exists():
        source = Image.open(cache / f'{photo}.jpg')
    else:
        url = f'https://www.youvisit.com/media/80618/panoramas/{photo}/4096.jpg'
        source = Image.open(BytesIO(urlopen(url, timeout=30).read()))
    pixels = np.asarray(source.convert('RGB'))
    # Recorded corners are in a 900 x 486 rectilinear inspection view, 136°
    # horizontally and tilted eight degrees up from the panorama's horizon.
    a, b = [], []
    for (u,v), (x,y) in zip([(0,0),(1,0),(1,1),(0,1)], corners):
        a.extend([[u,v,1,0,0,0,-u*x,-v*x], [0,0,0,u,v,1,-u*y,-v*y]])
        b.extend([x,y])
    matrix = np.r_[np.linalg.solve(a,b),1].reshape(3,3)
    width,height = size
    py,px = np.indices((height,width)); projected = matrix @ np.stack((px/(width-1),py/(height-1),np.ones_like(px))).reshape(3,-1)
    x,y = projected[:2]/projected[2]; focal = 450/np.tan(np.radians(68)); x=(x-450)/focal; y=(243-y)/focal
    pitch = np.radians(8); z=np.cos(pitch)-y*np.sin(pitch); up=np.sin(pitch)+y*np.cos(pitch)
    sx=(np.arctan2(x,z)/(2*np.pi)+.5)*source.width; sy=(.5-np.arctan2(up,np.hypot(x,z))/np.pi)*source.height
    rgb=np.stack([map_coordinates(pixels[:,:,i],[sy,sx],order=1,mode='wrap') for i in range(3)],axis=-1)
    return Image.fromarray(rgb.reshape(height,width,3))


if __name__ == '__main__':
    matthews=wall(294472,[(136,99),(822,78),(877,292),(93,282)],(1800,550))
    # The projecting porches, stairs and terraced railings have separate 3D
    # meshes. Fill their occluded backing walls with the same masonry course.
    # Oblique side arches occupy more of the projected image than the flat door
    # opening. Feather their clean backing masonry before the true porches are drawn.
    for start,end,source in [(236,603,(17,359)),(1198,1555,(1460,1795))]:
        top=252; base=550
        patch=matthews.crop((source[0],top,source[1],base)).resize((end-start,base-top))
        stencil=Image.new('L',patch.size,0)
        stencil.paste(255,(6,8,patch.width-6,patch.height))
        matthews.paste(patch,(start,top),stencil.filter(ImageFilter.GaussianBlur(4)))
    for start,end in [(570,824),(980,1230)]:
        patch=matthews.crop((38,468,221,543)).resize((end-start,75))
        matthews.paste(patch,(start,468))
    matthews.save(assets/'dorms'/'matthews-courtyard.webp',quality=90,method=5)
    malkin=wall(294469,[(179,24),(685,34),(741,290),(136,291)],(1600,800))
    malkin.save(assets/'barker-malkin'/'malkin-tour-front.webp',quality=90,method=5)
