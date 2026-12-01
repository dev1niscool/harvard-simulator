"""Build the photo / game comparison from two sets of the same production fly views."""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('before', type=Path)
parser.add_argument('after', type=Path)
args = parser.parse_args()
registration = json.loads((ROOT/'src/roof-registration.js').read_text().split('roofRegistration=')[1].rstrip(';\n'))
paper = Image.new('RGB', (1472, 854), '#f5f2eb')
draw = ImageDraw.Draw(paper)

def font(name, size):
    return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/'+name+'.ttf', size)

serif = font('DejaVuSerif', 34)
title = font('DejaVuSans-Bold', 19)
small = font('DejaVuSans', 16)
caps = font('DejaVuSans-Bold', 14)
draw.text((32, 20), 'Aligning the photographed roofs', fill='#292c2b', font=serif)
draw.text((32, 72), 'MassGIS 2025 aerial images and matched first-person views from the simulator.', fill='#505753', font=small)
for x,label in [(32,'SOURCE PHOTOGRAPH'),(311,'PREVIOUS MODEL'),(885,'SURVEY-REFINED MODEL')]:
    draw.text((x, 118), label, fill='#4e5d55', font=caps)
views=[
    ('Sever Hall', 'The chimney cap gains measured height and its photograph follows the elevation of each roof plane.',
     '318-17','sever-roof',(125,-380),35),
    ('Leverett House · F Tower','The deck samples the aerial image 0.18 m farther east and 0.90 m farther south. The modeled vents follow the registered photograph.',
     '498-2','leverettF',(50,157.7),29)
]
for n,(name,note,building,filename,(x,z),width) in enumerate(views):
    top=148+n*353
    _,ax,az,*_=registration[building]
    cx,cy=(x-ax)/.18,(z-az)/.18
    radius=width/(2*.18)
    pic=Image.open(ROOT/f'assets/references/roof-survey/{building}.webp')
    thumb=pic.transform((254,244),Image.Transform.EXTENT,(cx-radius,cy-radius*244/254,cx+radius,cy+radius*244/254),resample=Image.Resampling.BICUBIC)
    paper.paste(thumb,(32,top))
    for col,folder in [(311,args.before),(885,args.after)]:
        im=Image.open(folder/(filename+'.jpg')).convert('RGB')
        tile=ImageOps.fit(im,(555,244),method=Image.Resampling.LANCZOS,centering=(.5,.48))
        paper.paste(tile,(col,top))
    draw.text((32,top+258),name,font=title,fill='#272c29')
    draw.text((32,top+293),note,font=small,fill='#4d534e')
    if not n:draw.line((32,top+333,1440,top+333),fill='#c7cbc2',width=1)
paper.save(ROOT/'research/lidar-roof-comparison.webp',quality=90,method=6)
