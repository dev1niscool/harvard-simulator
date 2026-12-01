"""Derive small-scale material relief from credited, retained Harvard photographs."""
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter

root=Path(__file__).resolve().parents[1]/'assets'
# Brick has a full photographed bond repeat. Select only masonry in the
# stained concrete panel and the face of Widener's granite stair cheek.
studies=[
 ('brick', 'houses/eliot-brick.webp', (2,4,91,89)),
 ('granite','references/yard-closeup/widener-granite-cheek.webp',(206,188,248,222)),
 ('concrete','houses/concrete-end.webp',(4,66,73,117))]
tiles=[]
for typ,file,area in studies:
    a=np.asarray(Image.open(root/file).convert('L').crop(area).resize((128,128),Image.Resampling.BICUBIC),float)/255
    if typ=='brick':
        # The pale recessed mortar is lower than the darker, fired brick face.
        height=-np.clip((a-gaussian_filter(a,5))*3.8,-.45,.7)
    else:
        height=np.clip((a-gaussian_filter(a,4))*4,-.65,.65)
    # Mirror the photograph at the tile borders to avoid height jumps.
    height=np.block([[height,height[:,::-1]],[height[::-1],height[::-1,::-1]]])
    if typ=='brick':
        detail=gaussian_filter(height,.85)
    else:detail=gaussian_filter(height,.65)
    dy,dx=np.gradient(detail)
    tile=np.stack([.5+np.clip(-dx*1.9,-.48,.48),.5+np.clip(dy*1.9,-.48,.48),.5+.35*detail],axis=2)
    tiles.append(Image.fromarray((tile*255).round().astype('uint8')))
atlas=Image.new('RGB',(256*len(tiles),256))
for k,tile in enumerate(tiles):atlas.paste(tile,(k*256,0))
atlas.save(root/'environment/masonry-relief.webp',quality=89,method=6)
