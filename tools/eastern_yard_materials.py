"""Sample single architectural parts from the credited photographs in assets/references."""
from pathlib import Path
from PIL import Image, ImageOps, ImageFilter, ImageDraw, ImageFont
import numpy as np

root = Path(__file__).resolve().parents[1] / 'assets'
target = root / 'eastern-yard'
target.mkdir(exist_ok=True)

def part(source, coords, size):
    source = Image.open(root / 'references' / (source + '.webp')).convert('RGB')
    if len(coords) == 4:
        return source.crop(coords).resize(size, Image.Resampling.LANCZOS)
    return source.transform(size, Image.Transform.QUAD, coords, Image.Resampling.BICUBIC)

def save(name, im):
    im.save(target / (name + '.webp'), quality=90, method=6)

for name, src, bounds, size in [
    ('canaday-door','first-year/harvard-planning/canaday-hall-3',(113,386,124,431),(48,112)),
    ('emerson-door', 'yard-architecture/emerson-hall-3', (372,381,416,446), (120,196)),
    ('houghton-door', 'yard-architecture/houghton-library-1', (407,278,432,322), (92,164)),
    ('robinson-door', 'yard-architecture/robinson-hall-1', (373,394,421,498), (120,248)),
    ('loeb-door','yard/loeb-house', (409,295,570,626), (152,320)),
    ('pusey-lives','yard/pusey-library', (182,216,204,354,300,333,289,212), (142,225)),
    ('pusey-exhibit','yard/pusey-library', (449,216,454,312,505,303,501,214), (138,239)),
    ('pusey-brick-paving','eastern-yard/pusey-art',(353,493,318,542,439,551,446,500),(142,88)),
    ('pusey-court-glass','eastern-yard/pusey-court',(744,274,732,326,759,334,772,281),(68,133)),
    ('pusey-glass','yard/pusey-library', (515,222,512,300,550,294,551,221), (94,204)),
    ('loeb-hedge','yard-architecture/loeb-house-1',(506,441,563,479),(112,72)),
    ('loeb-shutter','yard/loeb-house', (58,0,108,63), (64,96)),
    ('sever-relief','yard-classics/sever-side', (554,407,641,472), (128,92)),
    ('emerson-capital','yard-architecture/emerson-hall-2', (339,214,356,227), (64,42)),
    ('loeb-porch-lettering','yard/loeb-house', (410,193,562,218), (217,35)),
    ('canaday-blind','yard/canaday-hall', (263,227,260,298,278,297,281,230), (60,133)),
]:
    image=part(src,bounds,size)
    if name=='loeb-hedge':
        rgb=np.asarray(image,dtype=float)
        image=Image.fromarray(np.clip(rgb*1.16+[28,43,19],0,255).astype('uint8'))
    save(name,image)

# A running-bond tile from Loeb's sunlit doorway return, and the narrower,
# warm brick from Sever's east window pier. Remove daylight falloff, retaining
# the actual mortar and mottling on the brick faces at their photographed scale.
for name,src,bounds,size in [
    ('loeb-walk','yard-architecture/loeb-house-1',(369,491,350,540,443,540,426,491),(144,132)),
    ('loeb-brick','yard/loeb-house',(2,112,246,341),(256,240)),
    ('sever-brick','yard-classics/sever-side',(3,555,208,1005),(208,448)),
    ('lamont-brick','yard-architecture/lamont-library-1',(112,160,111,392,225,404,225,194),(160,256)),
    ('pusey-granite','yard/pusey-library',(181,101,185,189,300,197,296,114),(154,112))
]:
    patch=part(src,bounds,size)
    rgb=np.asarray(patch,dtype=float)
    large=np.asarray(patch.filter(ImageFilter.GaussianBlur(16)),dtype=float)
    # Neutralize the shadow cast on the photographed return. The renderer
    # supplies sunlight and sky occlusion again at each real window.
    color={'loeb-brick':[149,108,102],'lamont-brick':[146,99,85],'loeb-walk':[127,111,105]}.get(name,np.median(large,axis=(0,1)))
    patch=Image.fromarray(np.clip(rgb-large+color,0,255).astype('uint8'))
    w,h=patch.size
    result=Image.new('RGB',(w*2,h*2))
    result.paste(patch);result.paste(ImageOps.mirror(patch),(w,0))
    result.paste(ImageOps.flip(result.crop((0,0,w*2,h))),(0,h))
    save(name,result)

# The Gazette transcribes the inscription over Emerson's north entrance.
# https://news.harvard.edu/gazette/story/2003/04/an-abiding-presence/
im=Image.new('RGB',(1024,52),'white')
draw=ImageDraw.Draw(im);font=ImageFont.truetype('/usr/share/fonts/truetype/liberation2/LiberationSerif-Regular.ttf',35)
words='WHAT IS MAN THAT THOU ART MINDFUL OF HIM?'
spacing=2.4
x=(im.width-sum(font.getlength(c)+spacing for c in words)+spacing)/2
for c in words:
    draw.text((x,5),c,font=font,fill=(154,147,132),stroke_width=0)
    x+=font.getlength(c)+spacing
save('emerson-frieze',im)
