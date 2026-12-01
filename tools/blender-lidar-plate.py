"""Compose the four matching Blender renders per subject into a reading plate."""
from pathlib import Path
import argparse
from PIL import Image,ImageDraw,ImageFont

p=argparse.ArgumentParser()
p.add_argument('renders',type=Path)
p.add_argument('output',type=Path)
args=p.parse_args()
def font(size,bold=False):
    name='DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf'
    return ImageFont.truetype(name,size)
paper='#f7f6f0'
ink='#1c292b'
sub='#4b5a5c'
margin,gap,col=40,18,448
row=305
width=2*margin+4*col+3*gap
sheet=Image.new('RGB',(width,1165),paper)
draw=ImageDraw.Draw(sheet)
draw.text((margin,30),'Harvard roof survey',font=font(43,True),fill=ink)
draw.text((margin,91),'Cambridge building geometry with 2021 USGS airborne laser returns',font=font(21),fill=sub)
for j,label in enumerate(['Municipal model','Laser returns','Registered overlay','Photo-modeled details']):
    x=margin+j*(col+gap)
    draw.text((x,155),label,font=font(23,True),fill=ink)
    draw.line((x,191,x+col,191),fill='#acb7b1',width=2)
for i,(slug,label) in enumerate([('harvard-yard','Harvard Yard'),('widener-library','Widener Library'),('kirkland-house','Kirkland House')]):
    y=198+i*row
    files=[args.renders/(slug+'-'+layer+'.png') for layer in ['city-model','laser-returns','laser-on-city','photo-details-on-city']]
    imgs=[Image.open(f).convert('RGBA') for f in files]
    boxes=[im.getchannel('A').getbbox() for im in imgs]
    bounds=(min(b[0] for b in boxes),min(b[1] for b in boxes),max(b[2] for b in boxes),max(b[3] for b in boxes))
    draw.text((margin,y+4),label,font=font(18,True),fill=ink)
    for j,im in enumerate(imgs):
        crop=im.crop(bounds)
        crop.thumbnail((col-8,255),Image.Resampling.LANCZOS)
        left=margin+j*(col+gap)
        if j==1: draw.rounded_rectangle((left,y+35,left+col,y+290),radius=4,fill='#223032')
        x=left+(col-crop.width)//2
        sheet.paste(crop,(x,y+35+(255-crop.height)//2),crop.getchannel('A'))
    draw.line((margin,y+row-2,width-margin,y+row-2),fill='#d7dcd3',width=1)
legend=[('#348d84','within 0.75 m'),('#cf6e3c','more than 0.75 m above'),('#506fb4','more than 0.75 m below')]
x=margin
draw.text((x,1122),'Laser height relative to the model',font=font(18),fill=ink);x+=321
for color,label in legend:
    draw.ellipse((x,1127,x+12,1139),fill=color)
    draw.text((x+21,1122),label,font=font(17),fill=sub)
    x+=int(draw.textlength(label,font=font(17)))+53
sheet.save(args.output,quality=90,method=6)
