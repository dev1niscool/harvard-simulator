"""Generate repeatable slate courses and licensed glazing details used on Memorial Hall."""
from pathlib import Path
import random
from PIL import Image, ImageDraw, ImageEnhance
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
MAPS = ROOT / 'assets/textures'
REFS = ROOT / 'assets/references/north-campus'
COLORS = {'charcoal': (62, 65, 69), 'green': (135, 143, 128),
          'warm': (148, 84, 75), 'light': (160, 156, 131)}

def course(style, t, lateral):
    tooth = 1 - abs((lateral % 1) * 2 - 1)
    if style == 'nave':
        if .55 < t < .55 + .13 * tooth: return 'warm'
        if .55 + .13 * tooth <= t < .79: return 'charcoal'
        if .11 < t < .16 or .83 < t < .89: return 'warm'
        if t < .06 or .17 < t < .21 or .44 < t < .48 or t > .95: return 'charcoal'
        if .39 < t < .41 or .8 < t < .83 or .90 < t < .93: return 'light'
        return 'green'
    if style == 'tower':
        if t < .20 or .24 < t < .265 or .56 < t < .615 or t > .92: return 'charcoal'
        if .265 < t < .305 or .64 < t < .89:
            return 'light' if .758 + .06 * tooth < t < .792 + .06 * tooth else 'warm'
        return 'green'
    if .13 < t < .19 or .46 < t < .52 or .80 < t < .86: return 'warm'
    if .20 < t < .32 or .53 < t < .69 or .87 < t < .93: return 'green'
    return 'charcoal'

def slate(style):
    rng = random.Random(1878)
    width, height = 384, 768
    image = Image.new('RGB', (width,height))
    draw = ImageDraw.Draw(image)
    across, rows = 16, 64
    dx,dy=width//across,height//rows
    for row in range(rows):
        for col in range(-1,across):
            x=col*dx+(row%2)*dx//2
            y=row*dy
            color=COLORS[course(style,1-(y+dy*.5)/height,(x+dx*.5)/width * (5 if style=='tower' else 2))]
            change=rng.randrange(-13,14)
            fill=tuple(v+change for v in color)
            draw.rectangle([x,y,x+dx-1,y+dy-1],fill=fill)
            draw.line([x,y+dy-1,x+dx-1,y+dy-1],fill=tuple(max(0,i-28) for i in fill))
            draw.line([x,y,x,y+dy-1],fill=tuple(max(0,i-18) for i in fill))
            draw.line([x+1,y+dy-2,x+dx-1,y+dy-2],fill=tuple(i+6 for i in fill))
    a=np.array(image).astype(float)
    a+=np.random.default_rng(1878).normal(0,3,(height,width,1))
    Image.fromarray(a.clip(0,255).astype('uint8')).save(MAPS/f'memorial-{style}-slate.webp',quality=90)

for kind in ('nave','apse','tower'):
    slate(kind)

def crop(name, bounds, source_size):
    im=Image.open(REFS/(name+'.webp'))
    scale=[im.width/source_size[0],im.height/source_size[1]]
    return im.crop(tuple(round(v*scale[i%2]) for i,v in enumerate(bounds)))
# Exterior photographer Bestbudbrian, CC BY-SA 4.0, crops under the same license.
# Original photo credits, links and retained frames are in research/memorial-hall-evidence.json.
south='memorial-south-entry'
crop(south,(443,851,625,1110),(1068,1400)).save(MAPS/'memorial-south-glass.webp',quality=94)
crop(south,(470,1043,511,1106),(1068,1400)).save(MAPS/'memorial-lancet-glass.webp',quality=92)
west=Image.open(REFS/'annenberg-west-glass.webp')
west=ImageEnhance.Color(west).enhance(.48)
west=Image.blend(west,Image.new('RGB',west.size,(75,91,91)),.45)
west.resize((512,342),Image.Resampling.LANCZOS).save(MAPS/'memorial-west-rose.webp',quality=90)
crop('memorial-sanders-demosthenes',(168,111,281,222),(450,298)).save(MAPS/'memorial-orator.webp',quality=94)
# Five actual lower lights, from the west-facing view. The source was shot
# inside; reverse it for the exterior and compress transmitted highlights.
west_full=crop('annenberg-looking-west',(301,266,374,355),(675,450))
west_full=west_full.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
west_full=ImageEnhance.Contrast(west_full).enhance(1.65)
west_full=ImageEnhance.Color(west_full).enhance(1.25)
west_full=Image.blend(west_full,Image.new('RGB',west_full.size,(67,72,67)),.50)
west_full.save(MAPS/'memorial-west-glass.webp',quality=94)
# The red and umber brick diaper above the Sanders stone belt. Courses and
# offsets follow the dark diamonds on the restoration photograph (CHC, p. 77).
rng=random.Random(1870)
im=Image.new('RGB',(512,512),(165,122,111))
draw=ImageDraw.Draw(im)
for row in range(32):
    for col in range(-1,16):
        x=col*32+(row%2)*16
        step=(col*2+row%2)%8
        shift=abs((row%8)-4)
        dark=step in (shift,8-shift)
        base=(117,74,69) if dark else (152,97,81)
        value=rng.randrange(-13,14)
        color=tuple(v+value for v in base)
        draw.rectangle((x+1,row*16+1,x+31,row*16+15),fill=color)
        draw.line((x+2,row*16+2,x+31,row*16+2),fill=tuple(v+8 for v in color))
im.save(MAPS/'memorial-diaper.webp',quality=89)
