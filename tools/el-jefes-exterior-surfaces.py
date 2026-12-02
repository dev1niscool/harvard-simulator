"""Rebuild El Jefe’s exterior materials and the 16 raised fascia outlines."""
from pathlib import Path
import json
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
from scipy.ndimage import label,find_objects
from shapely.geometry import box
from shapely.ops import unary_union
from itertools import groupby
def rectify(im,quad,w,h):
    # Source quadrilateral in destination left-top, right-top, right-bottom, left-bottom order.
    dest=[(0,0),(w,0),(w,h),(0,h)];A=[];v=[]
    for (x,y),(u,t) in zip(dest,quad):
        A.extend([[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-t*x,-t*y]]);v.extend([u,t])
    coeff=np.linalg.solve(A,v)
    return im.transform((w,h),Image.Transform.PERSPECTIVE,coeff,Image.Resampling.BICUBIC)

root=Path(__file__).resolve().parents[1]
base=root/'assets/storefronts';src=root/'assets/references/storefronts';j=Image.open(src/'jefe-jfk-supplied.webp').convert('RGB')
flat=rectify(j,[(52,256),(718,412),(736,680),(7,753)],1080,480)
def web(name,im):im.save(base/(name+'.webp'),quality=94,method=6)
# Polished granite is sampled from the fully exposed piers and fascia only.
atlas=Image.new('RGB',(224,176))
for k,region in enumerate([(27,39,156,82),(850,38,1010,83),(465,236,553,288),(465,309,551,351)]):
    p=flat.crop(region).resize((112,88),Image.Resampling.LANCZOS)
    p=ImageEnhance.Contrast(p).enhance(.70)
    atlas.paste(p,((k%2)*112,(k//2)*88))
web('jefe-cut-granite',atlas)
# Isolate actual applied white vinyl; leave all other panes transparent.
for name,q in [('jefe-white-decal',(156,284,227,341)),('jefe-hours-decal',(247,298,310,343))]:
 im=flat.crop(q);a=np.array(im).astype(float);m=(a.min(2)-108)*2.25
 if name=='jefe-white-decal':
  yy,xx=np.indices(m.shape); valid=((xx-36)**2/32**2+(yy-33)**2/24**2<1)|((yy>39)&(yy<54)&(xx>2))|((xx>18)&(xx<41)&(yy>3)&(yy<32)); m=np.where(valid,m,0)
 rgb=Image.new('RGBA',im.size,(252,249,237));rgb.putalpha(Image.fromarray(m.clip(0,255).astype('uint8')));web(name,rgb)
web('jefe-jfk-poster',rectify(j,[(716,558),(735,556),(740,608),(719,610)],96,158))
web('jefe-comedy-sign',rectify(j,[(727,424),(781,410),(785,449),(730,462)],178,98))
a=np.array(Image.open(base/'jefe-letters.webp')).mean(2);a[:24]=a[88:]=0
comp,_=label(a>173);letters=[]
for idx,r in enumerate(find_objects(comp)):
 y,x=r
 if x.stop-x.start<4 or y.stop-y.start<6:continue
 shape=comp[r]==idx+1;rects=[]
 for row,rowdata in enumerate(shape):
  for val,run in groupby(enumerate(rowdata),key=lambda v:v[1]):
   seq=list(run)
   if val:rects.append(box(x.start+seq[0][0],row+y.start,x.start+seq[-1][0]+1,row+y.start+1))
 poly=unary_union(rects).simplify(1.08,preserve_topology=True)
 loops=[poly.exterior,*poly.interiors];letters.append([[[int(v[0]),int(v[1])] for v in g.coords[:-1]] for g in loops])
text='// Contours of the raised fascia lettering in the photographed Brattle shopfront.\nexport const elJefesLetters='+json.dumps(letters,separators=(',',':'))+'\n'
(root/'src/el-jefes-lettering.js').write_text(text)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf',34)
menu=Image.new('RGBA',(900,74));draw=ImageDraw.Draw(menu)
for i,t in enumerate(['BURRITOS','QUESADILLAS','TAQUERIA']):draw.text((150+i*300,37),t,font=font,fill=(236,44,39,253),anchor='mm',stroke_width=0)
web('jefe-window-menu',menu)
print('sign letters',len(letters),len(text))
for name,label in [('jefe-door-number','7'),('jefe-door-number-brattle','14')]:
 im=Image.new('RGBA',(150,84)); g=ImageDraw.Draw(im)
 g.text((75,44),label,anchor='mm',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf',66),fill=(234,233,217))
 web(name,im)

# The exposed left brick pilaster and two sky-filled upper panes in the user's
# JFK photograph supply the colors and reflected cloud detail. Crop inside the
# bronze framing. Mirror at the border to avoid visible seams in repeating UVs.
cloud_quads=[
    [(134,138),(169,146),(158,222),(123,211)],
    [(206,165),(263,178),(254,255),(196,241)],
    [(325,191),(365,200),(363,279),(317,267)],
    [(394,206),(421,214),(419,286),(390,281)]
]
panorama=Image.new('RGB',(432,160))
for i,points in enumerate(cloud_quads):
    pane=rectify(j,points,132,160).crop((8,8,125,152)).resize((120,160),Image.Resampling.LANCZOS)
    pane=ImageEnhance.Color(pane).enhance(.84)
    pane=Image.blend(pane,Image.new('RGB',pane.size,(105,127,143)),.22)
    opacity=np.tile(np.clip(np.arange(120)/16,0,1)*255,(160,1)).astype('uint8')
    panorama.paste(pane,(i*104,0),None if not i else Image.fromarray(opacity))
web('jefe-upper-reflection',panorama)
brick=rectify(j,[(9,14),(103,42),(88,192),(0,167)],144,190)
# Sample the full range of photographed brick colors. Match the slim running
# bond with a lighter recessed joint; the small original sample is oblique.
rng=np.random.default_rng(147)
arr=np.asarray(brick)
tile=Image.new('RGB',(576,320),(173,151,147))
d=ImageDraw.Draw(tile)
for row in range(16):
    for col in range(-1,8):
        x=col*72+36*(row%2);y=row*20
        px=arr[rng.integers(6,184),rng.integers(5,138)].astype(float)
        body=np.clip((px-np.mean(px))*.84+np.mean(px)*.38+76,20,213).astype(int)
        d.rectangle((x+1,y+1,x+70,y+18),fill=tuple(body))
        d.line((x+1,y+1,x+70,y+1),fill=tuple((body*.91).astype(int)))
grain=rng.normal(0,2.8,(320,576,1))
web('jefe-pilaster-brick',Image.fromarray(np.clip(np.asarray(tile)+grain,0,255).astype('uint8')))
