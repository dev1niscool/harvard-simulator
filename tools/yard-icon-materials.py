"""Isolate granite, clapboards, glass and a door leaf from the cited Yard photographs."""
from pathlib import Path
from PIL import Image, ImageOps, ImageEnhance

assets = Path(__file__).resolve().parents[1] / 'assets'
dest = assets / 'yard-architecture'

def sample(source, grid_width, corners, size):
    im = Image.open(assets / 'references' / (source + '.webp')).convert('RGB')
    k = im.width / grid_width
    return im.transform(size, Image.Transform.QUAD, [k*v for point in corners for v in point], Image.Resampling.BICUBIC)

def mirror_tile(image):
    w,h = image.size
    out = Image.new('RGB',(2*w,2*h))
    for x,img in enumerate([image,ImageOps.mirror(image)]):
        out.paste(img,(x*w,0))
        out.paste(ImageOps.flip(img),(x*w,h))
    return out

granite = sample('yard-classics/university-entry',773,[(1,161),(1,284),(85,285),(85,183)],(128,144))
# Neutralize the afternoon cast while retaining the cut joints and stone grain.
granite = ImageEnhance.Color(granite).enhance(.35)
# The source wall was shaded. Match the pale granite under neutral illumination.
granite = ImageEnhance.Brightness(granite).enhance(1.32)
mirror_tile(granite).save(dest/'university-ashlar.webp',quality=91)
siding = sample('yard/wadsworth-house',850,[(701,348),(701,398),(720,398),(720,348)],(64,128))
# Opposing vertical flips would invert the weatherboard shadow. Repeat a full
# course vertically with its overhanging lower edge in the same direction.
paired = Image.new('RGB',(128,128))
paired.paste(siding,(0,0))
paired.paste(ImageOps.mirror(siding),(64,0))
paired.save(dest/'wadsworth-clapboards.webp',quality=91)
leaf=sample('yard/wadsworth-house',850,[(432,352),(432,445),(478,445),(477,351)],(72,144))
leaf.save(dest/'wadsworth-leaf.webp',quality=93)
pane=Image.open(assets/'textures/university-sash.webp').crop((66,84,90,110)).convert('RGB')
pane=ImageEnhance.Color(pane).enhance(.7)
pane.resize((72,96),Image.Resampling.BICUBIC).save(dest/'yard-pane.webp',quality=92)
