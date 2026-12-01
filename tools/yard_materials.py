"""Rectify the cited principal elevations and repeatable wall bays for the Yard."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageOps,ImageDraw

ASSETS=Path(__file__).resolve().parents[1]/'assets'
DEST=ASSETS/'yard-architecture'
# Points follow top-left, bottom-left, bottom-right, top-right at a 400px reference width.
# A clean half of a symmetrical elevation can stand in for the half concealed by a tree.
VIEWS={
 'emerson':('yard-architecture/emerson-hall-2',[(11,66),(11,185),(201,186),(201,65)],'left',[(47,65),(47,181),(83,181),(83,65)]),
 'holden':('yard/holden-chapel',[(91,73),(91,286),(302,286),(302,73)],'',None),
 'houghton':('yard-architecture/houghton-library-1',[(42,79),(42,173),(361,173),(361,79)],'',[(68,79),(68,169),(116,169),(116,79)]),
 'lamont':('yard-architecture/lamont-library-2',[(6,69),(6,151),(389,151),(389,69)],'',[(239,69),(239,148),(268,148),(268,69)]),
 'lehman':('yard-architecture/lehman-hall-2',[(208,54),(208,187),(374,187),(374,54)],'right',[(303,78),(303,186),(333,186),(333,78)]),
 'loeb':('yard-architecture/loeb-house-1',[(77,66),(77,203),(195,203),(195,66)],'left',[(92,67),(92,194),(136,194),(136,67)]),
 'phillips':('yard-architecture/phillips-brooks-house-1',[(147,84),(147,245),(344,266),(344,50)],'right',[(240,75),(240,256),(268,260),(268,69)]),
 'robinson':('yard-architecture/robinson-hall-1',[(197,72),(197,264),(374,263),(374,69)],'right',[(269,73),(269,263),(309,263),(309,71)]),
 'wadsworth':('yard/wadsworth-house',[(81,99),(81,204),(348,202),(348,96)],'',[(145,98),(145,200),(184,201),(184,97)]),
}

def photo(path):
    return Image.open(ASSETS/'references'/(path+'.webp')).convert('RGB')

def rectify(im,points,width,height):
    f=im.width/400
    return im.transform((width,height),Image.Transform.QUAD,[v*f for p in points for v in p],Image.Resampling.BICUBIC)

def lamont_front():
    # The photographed trees conceal most of the left half. Use the library's
    # clear window, curtain-wall, and brick samples to reconstruct those bays.
    broad=photo('yard-architecture/lamont-library-2');corner=photo('yard-architecture/lamont-library-1')
    brick=rectify(corner,[(89,93),(89,142),(119,150),(119,101)],132,132)
    win=rectify(broad,[(251,83),(251,101),(271,101),(271,83)],44,94)
    glass=rectify(broad,[(305,119),(305,146),(344,146),(344,119)],90,148)
    front=Image.new('RGB',(1024,512))
    for x in range(0,1024,132):
        for y in range(0,512,132):front.paste(brick,(x,y))
    d=ImageDraw.Draw(front)
    d.rectangle((0,4,1024,18),fill=(145,141,127));d.rectangle((0,19,1024,24),fill=(78,77,69))
    for i in range(12):front.paste(win,(96+i*80,93))
    for i in range(5):front.paste(glass,(566+i*86,342))
    for i in range(3):front.paste(glass.resize((77,185),Image.Resampling.LANCZOS),(183+i*77,314))
    d.rectangle((0,494,1024,512),fill=(149,145,135))
    return front

def elevation(key,record):
    src,q,mirror,bay=record;im=photo(src)
    w=1024 if key!='holden' else 512;h=512 if key!='holden' else 640
    part=rectify(im,q,w//2 if mirror else w,h)
    if mirror:
        panel=Image.new('RGB',(w,h));other=ImageOps.mirror(part)
        panel.paste(part if mirror=='left' else other,(0,0));panel.paste(other if mirror=='left' else part,(w//2,0))
    else:panel=part
    if key=='wadsworth':
        # The lamp on Massachusetts Avenue projects across the door molding.
        # The opposite half of this symmetrical doorway supplies the hidden trim.
        x0,x1=int(w*.539),int(w*.592)
        mirrored=ImageOps.mirror(panel);panel.paste(mirrored.crop((x0,0,x1,h)),(x0,0))
    if key=='holden':
        # Restore the brick plinth obscured by snow along the lowest few courses.
        ar=np.array(panel);y,x=np.indices(ar.shape[:2]);white=(ar.min(axis=2)>134)&(ar.max(axis=2)-ar.min(axis=2)<49)&(y>h*.90)
        ar[white]=ar[np.maximum(0,y[white]-int(h*.12)),x[white]];panel=Image.fromarray(ar)
    if key=='lamont':panel=lamont_front()
    panel.save(DEST/(key+'-front.webp'),quality=90,method=5)
    if bay:
        tile=rectify(im,bay,220,432)
    else:
        # The armorial end has no side windows. The three tall chapel windows
        # are visible in the second Planning photograph, facing the east end.
        im=photo('yard-architecture/holden-chapel-2');tile=rectify(im,[(250,89),(250,211),(290,211),(290,85)],220,432)
    tile.save(DEST/(key+'-bay.webp'),quality=89,method=5)

if __name__=='__main__':
    DEST.mkdir(exist_ok=True)
    for key,record in VIEWS.items():elevation(key,record)
