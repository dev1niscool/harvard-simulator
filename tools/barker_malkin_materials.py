"""Rectify modern Cambridge and Harvard photographs of Malkin and Barker."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageOps

ROOT=Path(__file__).resolve().parents[1]/'assets';REF=ROOT/'references'/'barker-malkin';OUT=ROOT/'barker-malkin'
def quad(im,size,src,refwidth):
    w,h=size;scale=im.width/refwidth;points=[(x*scale,y*scale)for x,y in src];A=[];b=[]
    for (x,y),(u,v) in zip([(0,0),(w,0),(w,h),(0,h)],points):
        A.extend([[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]]);b.extend([u,v]);
    return im.transform(size,Image.Transform.PERSPECTIVE,np.linalg.solve(A,b),Image.Resampling.BICUBIC)
def save(f,image):image.save(OUT/(f+'.webp'),quality=91,method=5)
def materials():
    OUT.mkdir(exist_ok=True)
    m=Image.open(REF/'malkin-assessor.webp').convert('RGB');b=Image.open(REF/'barker-2.webp').convert('RGB')
    front=quad(m,(1050,540),[(19,154),(195.5,24),(198.8,276),(10,264)],413)
    side=quad(m,(850,520),[(197,24),(368,147),(379,268),(198,275)],413)
    # The photo's far-side construction lift is outside these closer bays.
    # Through the steep perspective at the far corner, many openings occupy
    # only a handful of original pixels. Reconstruct the regular elevation
    # with the nearest clear photographed sash, arch, and entry. Thirteen sash
    # bays sit above nine arcade bays, with five doors in the center.
    f=front.resize((700,360),Image.Resampling.LANCZOS);master=Image.new('RGB',(1260,646));k=646/360
    cut=round(193*k);upper=f.crop((623,0,674,193));entry=f.crop((464,193,531,359));arched=f.crop((620,193,677,359))
    for i in range(13):
        x0=round(i*1260/13);x1=round((i+1)*1260/13)
        master.paste(upper.resize((x1-x0,cut),Image.Resampling.LANCZOS),(x0,0))
    for i in range(9):
        x0=i*140;sample=entry if 2<=i<=6 else arched
        master.paste(sample.resize((140,646-cut),Image.Resampling.LANCZOS),(x0,cut))
    label=ImageDraw.Draw(master);font=ImageFont.truetype('DejaVuSans.ttf',9)
    for i,line in enumerate(('MALKIN','ATHLETIC','CENTER')):
        label.text((981,541+i*10),line,font=font,fill=(66,50,40),stroke_width=0)
    save('malkin-front',master);save('malkin-bay',side.crop((85,0,183,495)))
    # Barker's south elevation includes two projecting end wings and a separate
    # glazed rotunda, whose measured circular model is textured independently.
    left=quad(b,(250,410),[(55,166),(139,153),(139,272),(55,272)],640)
    right=quad(b,(260,410),[(444,121),(609,105),(609,257),(444,268)],640)
    main=quad(b,(240,410),[(323,139),(387,132),(387,261),(323,264)],640)
    regular=quad(b,(160,410),[(326,138),(370,134),(370,264),(326,264)],640)
    street=Image.new('RGB',(1050,410));street.paste(left.resize((251,410)),(0,0));street.paste(right.resize((251,410)),(799,0))
    for x in range(251,799,137):street.paste(main.resize((137,410)),(x,0))
    # The street-level photo is partly blocked by parked vehicles: reproduce
    # the limestone plinth from clear courses between the upper portions.
    d=ImageDraw.Draw(street);d.rectangle((0,394,1050,409),fill=(150,140,122));d.line((0,394,1050,394),fill=(171,159,136),width=2)
    save('barker-street',street);save('barker-bay',regular)
    rotunda=quad(b,(132,315),[(214,171),(244,171),(243,248),(214,248)],640)
    save('barker-rotunda',rotunda)
    save('barker-pediment',quad(b,(320,160),[(445,81),(600,66),(600,104),(445,121)],640))
if __name__=='__main__':materials()
