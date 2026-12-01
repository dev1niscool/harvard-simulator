"""Rebuild the glazing's two small Harvard photographic atlases."""
from pathlib import Path
from PIL import Image, ImageOps, ImageEnhance, ImageFilter
import numpy as np

assets = Path(__file__).resolve().parents[1] / 'assets'
panoramas = assets / 'references/college-panoramas'
dest = assets / 'environment'

def view(identifier, heading, pitch, fov, size=192):
    """Rectilinear square from the full College panorama, north unspecified."""
    image = Image.open(panoramas / f'{identifier}.webp').convert('RGB')
    axis = ((np.arange(size) + .5) * 2 / size - 1) * np.tan(np.radians(fov / 2))
    x, y = np.meshgrid(axis, -axis)
    h, p = np.radians([heading, pitch])
    dz = np.cos(p) - y * np.sin(p)
    dy = y * np.cos(p) + np.sin(p)
    longitude = np.arctan2(x, dz) + h
    latitude = np.arctan2(dy, np.hypot(x, dz))
    u = ((longitude / (2*np.pi) + .5) % 1 * (image.width-1)).astype(int)
    v = np.clip((.5 - latitude / np.pi) * (image.height-1), 0, image.height-1).astype(int)
    return Image.fromarray(np.asarray(image)[v, u])

def build():
    # Octahedral direction encoding keeps the three photographic environments
    # in one lookup and avoids spherical trigonometry in every window pixel.
    size=320
    sky=Image.new('RGB',(size,size*3))
    axis=(np.arange(size)+.5)*2/size-1
    x,z=np.meshgrid(axis,-axis)
    y=1-np.abs(x)-np.abs(z)
    dx=np.where(y<0,(1-np.abs(z))*np.sign(x),x)
    dz=np.where(y<0,(1-np.abs(x))*np.sign(z),z)
    norm=np.sqrt(dx*dx+dz*dz+y*y)
    for i,identifier in enumerate([297771,294471,320468]):
        image=Image.open(panoramas / f'{identifier}.webp').convert('RGB').resize((768,384),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(1.6))
        u=((.5+np.arctan2(dx,-dz)/(2*np.pi))%1*image.width).astype(int)
        v=np.clip((.5-np.arcsin(y/norm)/np.pi)*(image.height-1),0,image.height-1).astype(int)
        tile=Image.fromarray(np.asarray(image)[v,u])
        sky.paste(ImageEnhance.Color(tile).enhance(.76),(0,i*size))
    sky.save(dest / 'glass-surroundings.webp',quality=77,method=6)

    photos = [Image.open(assets / f'references/glazing/dorm-{name}.webp').convert('RGB')
              for name in ['desk','bookshelf','window-seat','dresser']]
    angles = [(193688,112,-6,80),(193688,-88,-3,70),(19648,-42,-6,77),(19648,98,-5,71),
              (19510,89,-5,79),(19510,-98,-6,76),(19512,144,-1,72),(19509,-26,0,72)]
    photos.extend(view(*pose) for pose in angles)
    rooms = Image.new('RGB',(768,576))
    for i, photo in enumerate(photos):
        tile=ImageOps.fit(photo,(192,192),Image.Resampling.LANCZOS,centering=(.51,.52))
        rooms.paste(ImageEnhance.Color(tile).enhance(.78),(i%4*192,i//4*192))
    rooms.save(dest / 'harvard-window-interiors.webp',quality=80,method=6)

if __name__ == '__main__':
    build()
