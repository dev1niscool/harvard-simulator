"""Draw exterior materials and rectify photographed windows from the cited source images."""
from pathlib import Path
import math
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

DEST = Path(__file__).resolve().parents[1] / "assets" / "dorms"
# Brick, joinery, window arrangement, typical width, and story count.
BUILDINGS = {
    "apley": ("9a6050", "a59d86", "apley", .48, 5),
    "canaday": ("a5725b", "797266", "recess", .52, 4),
    "grays": ("aa6857", "77746c", "segment", .53, 4),
    "greenough": ("8c6759", "a89e85", "pairs", .65, 4),
    "hollis": ("96614e", "c3bfa9", "sash", .38, 4),
    "holworthy": ("9c6453", "bcb9a7", "sash", .39, 4),
    "hurlbut": ("9c7062", "c6bea5", "pairs", .66, 4),
    "lionel": ("946456", "d6cbb5", "sash", .43, 2),
    "massachusetts": ("966653", "c9c6ad", "sash", .44, 3),
    "matthews": ("a36650", "938575", "gothic", .53, 4),
    "mower": ("946257", "cbbda4", "sash", .43, 2),
    "pennypacker": ("996e60", "d9cfb7", "keystone", .46, 4),
    "stoughton": ("95604e", "c9c1a6", "sash", .40, 4),
    "straus": ("95644f", "d2c7af", "sash", .40, 3),
    "thayer": ("a3775c", "aaa18b", "thayer", .46, 5),
    "weld": ("9f604b", "8d8172", "weld", .49, 4),
    "wigglesworth": ("995e50", "d7cbb7", "sash", .44, 2),
}

# Coordinates are recorded in an 800px-wide reference frame, clockwise from
# the upper left as TL, BL, BR, TR for a Pillow quadrilateral transform.
WINDOWS = {
    'straus': [[(396,242),(396,300),(438,300),(438,242)], [(715,158),(717,202),(785,202),(782,157)]],
    'hollis': [[(198,429),(197,473),(222,473),(222,429)],[(372,300),(374,339),(394,340),(392,301)]],
    'thayer': [[(150,400),(141,477),(181,477),(187,402)], [(238,417),(234,476),(262,475),(265,419)]],
    'canaday': [[(204,164),(200,244),(255,253),(258,177)],[(632,335),(636,389),(657,391),(653,337)]],
}

# Source photograph, reference-frame width, then two sash outlines. The
# field-guide image stored in the repository is the reproducible input.
ARCHIVE_WINDOWS = {'apley': ('apley-court-2', 236, [(67, 92), (67, 117), (86, 125), (86, 102)], [(67, 142), (67, 168), (86, 173), (86, 149)]),
 'grays': ('grays-hall-2',
           420,
           [(227, 125), (227, 148), (237, 147), (237, 122)],
           [(259, 121), (259, 146), (270, 145), (270, 119)]),
 'greenough': ('greenough-hall-2',
               420,
               [(103, 151), (103, 179), (117, 183), (117, 156)],
               [(124, 158), (124, 185), (140, 187), (140, 161)]),
 'holworthy': ('holworthy-hall-2',
               420,
               [(296, 124), (296, 144), (306, 143), (306, 121)],
               [(267, 130), (267, 150), (277, 149), (277, 128)]),
 'hurlbut': ('hurlbut-hall-1',
             420,
             [(56, 123), (56, 161), (84, 165), (84, 126)],
             [(277, 104), (277, 128), (297, 129), (297, 105)]),
 'lionel': ('lionel-hall-2',
            420,
            [(206, 158), (206, 179), (220, 180), (220, 157)],
            [(271, 124), (271, 144), (284, 144), (284, 123)]),
 'massachusetts': ('massachusetts-hall-2',
                   420,
                   [(172, 151), (172, 174), (184, 175), (184, 152)],
                   [(222, 113), (222, 133), (232, 136), (232, 115)]),
 'matthews': ('matthews-hall-2',
              420,
              [(152, 108), (152, 119), (160, 119), (160, 108)],
              [(227, 132), (227, 143), (235, 143), (235, 132)]),
 'mower': ('mower-hall-2',
           420,
           [(159, 156), (159, 180), (174, 180), (174, 155)],
           [(224, 122), (224, 144), (237, 144), (237, 122)]),
 'pennypacker': ('pennypacker-hall-2',
                 420,
                 [(219, 101), (219, 128), (230, 131), (230, 105)],
                 [(238, 107), (238, 132), (247, 135), (247, 109)]),
 'stoughton': ('stoughton-hall-2',
               420,
               [(286, 101), (286, 126), (304, 122), (304, 96)],
               [(337, 137), (337, 171), (358, 168), (358, 132)]),
 'weld': ('weld-hall-3',
          420,
          [(213, 172), (213, 196), (222, 197), (222, 173)],
          [(239, 175), (239, 198), (247, 197), (247, 171)]),
 'wigglesworth': ('wigglesworth-hall-1',
                  420,
                  [(261, 156), (261, 193), (278, 193), (278, 154)],
                  [(164, 162), (164, 190), (176, 190), (176, 160)])}

# Remove masonry or branches that meet the outer edge of some oblique crops.
SASH_INTERIORS = {'holworthy': [(0,0,.96,.80),(.08,0,.68,.62)],
    'lionel': [(0,0,.66,.99),(0,0,.68,.94)], 'massachusetts': [(0,0,1,1),(.03,.26,.97,1)],
    'matthews': [(.40,.02,.92,.98),(.40,.02,.92,.98)], 'mower': [(.05,.18,.97,.99),(.06,.10,.97,1)],
    'weld': [(.09,.12,.84,1),(.04,.20,.84,1)], 'apley': [(.01,0,.96,1),(.01,0,.96,1)]}

def photo_panes(name):
    if name in WINDOWS:
        original=Image.open(DEST.parent/'references'/'first-year'/(name+'.jpg')).convert('RGB')
        width=800; quads=WINDOWS[name]
    else:
        archive,width,*quads=ARCHIVE_WINDOWS[name]
        original=Image.open(DEST.parent/'references'/'first-year'/'harvard-planning'/(archive+'.webp')).convert('RGB')
        if name in ('matthews','apley'):
            quads=[quads[0],quads[0]]
    scale=original.width/width
    samples=[original.transform((160,256), Image.Transform.QUAD,
             tuple(coord*scale for point in quad for coord in point), Image.Resampling.BICUBIC)
             for quad in quads]
    if name in SASH_INTERIORS:
        return [im.crop(tuple(round(i*(im.width if n%2==0 else im.height)) for n,i in enumerate(rect)))
                for im,rect in zip(samples,SASH_INTERIORS[name])]
    return samples

def rgb(h):
    return tuple(bytes.fromhex(h))

def tone(c, n):
    return tuple(max(0,min(255,int(v+n))) for v in c)

def draw_facade(name, spec, seed):
    brick,trim,style,frac,stories=spec
    brick=rgb(brick);trim=rgb(trim)
    rng=random.Random(seed); gen=np.random.default_rng(seed)
    W=808; H=round(stories*186+44); bay=W/4
    photographs=photo_panes(name)
    image=Image.new("RGB",(W,H),tone(brick,8)); pen=ImageDraw.Draw(image)
    # Thin, imperfect joints and varying color within each brick bond.
    course=5; unit=17
    for row,y in enumerate(range(0,H,course)):
        for x in range(-unit+(row%2)*unit//2,W,unit):
            rise=rng.choice([-1,0,0,0,1]); color=tone(brick,rng.gauss(0,7.5))
            pen.rectangle((x,y,x+unit-2,y+course-2),fill=color)
            pen.line((x+1,y+course-2,x+unit-3,y+course-2),fill=tone(color,-3+rise))
    bodyTop=10; ground=H-34
    step=(ground-bodyTop)/stories
    plaster=style=="apley"
    for level in range(stories):
        floor=round(ground-step*level); ceiling=round(ground-step*(level+1))
        if plaster and level==0: pen.rectangle((0,ceiling,W,floor),fill=(175,158,139))
        if style in ("segment","gothic","weld","thayer") and (level==0 or level==2 or style=="weld"):
            pen.rectangle((0,floor-1,W,floor+3),fill=tone(trim,9))
            pen.line((0,floor+4,W,floor+4),fill=tone(brick,-22))
        for j in range(4):
            cx=int((j+.5)*bay)
            width=round(bay*frac)
            if name=="straus" and j%2==0:width=round(bay*.7)
            if style=="sash" and level==stories-1 and name in ("holworthy","hollis","stoughton"): height=round(step*.49)
            else: height=round(step*(.67 if style!="recess" else .61))
            bottom=floor-int(step*.15)
            top=bottom-height
            left=cx-width//2;right=left+width
            dark=tone(trim,-33)
            if style=="pairs":
                paneWidth=int(width*.46); spans=[(left,left+paneWidth),(right-paneWidth,right)]
            elif style=="recess":
                spans=[(left,left+round(width*.52)),(left+round(width*.62),right)]
            elif style in ("weld","gothic","segment") and j in (1,3):
                spans=[(left,left+round(width*.46)),(left+round(width*.54),right)]
            else:spans=[(left,right)]
            for index,(a,b) in enumerate(spans):
                ww=b-a
                if style in ("gothic","thayer","segment","keystone","weld","apley"):
                    crown=round(min(ww*.16,9))
                    pen.pieslice((a-3,top-crown,b+3,top+crown+2),180,360,
                        fill=trim if style in ("apley","thayer","keystone") else tone(brick,-22))
                    if style in ('thayer','keystone'):
                        pen.polygon([(cx if len(spans)==1 else (a+b)//2,top+1),((a+b)//2-4,top-9),((a+b)//2+5,top-9)],fill=tone(trim,18))
                bevel=5 if style=="recess" else 3
                pen.rectangle((a-2,top-2,b+2,bottom+2),fill=dark)
                pen.rectangle((a,top,b,bottom),fill=tone(trim,-7 if style!="recess" else -36))
                if style=="recess":
                    pen.polygon([(a,top),(b,top),(b-5,top+7),(a+7,top+8),(a+7,bottom),(a,bottom)],fill=tone(brick,-47))
                else:
                    pen.line((a-2,top,b+2,top),fill=tone(trim,25),width=2)
                    pen.rectangle((a-3,bottom-1,b+3,bottom+2),fill=tone(trim,15))
                aa,bb=a+bevel,b-bevel;tt,bt=top+bevel,bottom-4
                if aa>=bb:continue
                # Glass changes from bluish sky above the meeting rail to warm
                # reflected ground. Each bay has its own foliage silhouette.
                tint=rng.uniform(-13,12); phase=rng.uniform(-2,2)
                for y in range(tt,bt+1):
                    f=(y-tt)/(bt-tt or 1); c=tuple(int(base+v*(1-f)+tint) for base,v in [(43,43),(49,48),(47,60)])
                    pen.line((aa,y,bb,y),fill=c)
                for xx in range(aa,bb,2):
                    v=(xx-aa)/max(1,bb-aa)
                    h=int((bt-tt)*(.19+.20*(1+math.sin(v*5+phase))*.5+0.04*math.sin(v*24+phase)))
                    pen.line((xx,bt-h,xx,bt),fill=(int(37+tint),int(46+tint),int(41+tint)),width=2)
                if rng.random()<.18:
                    shade=tt+int((bt-tt)*rng.uniform(.25,.82));pen.rectangle((aa,tt,bb,shade),fill=tone((166,156,133),rng.uniform(-20,16)))
                    for y in range(tt+2,shade,4):pen.line((aa,y,bb,y),fill=(136,132,117))
                if style=="recess":
                    pen.line(((aa+bb)//2,tt,(aa+bb)//2,bt),fill=(84,81,74),width=2)
                    pen.line((aa,tt+int(.70*(bt-tt)),bb,tt+int(.70*(bt-tt))),fill=(80,81,75),width=2)
                else:
                    cols=3 if style=="sash" and ww>47 else 2
                    rails=6 if style in ("sash","keystone") else 4 if style in ("pairs","gothic") else 2
                    for k in range(1,cols): pen.line((aa+(bb-aa)*k/cols,tt,aa+(bb-aa)*k/cols,bt),fill=tone(trim,-10),width=1)
                    for k in range(1,rails): pen.line((aa,tt+(bt-tt)*k/rails,bb,tt+(bt-tt)*k/rails),fill=tone(trim,-9),width=3 if k*2==rails else 1)
                if photographs:
                    pic=photographs[(1-j%2) if name=='straus' else (j+index+level)%2]
                    image.paste(pic.resize((b-a+1,bottom-top+1),Image.Resampling.LANCZOS),(a,top))
    pen.rectangle((0,ground+3,W,H),fill=(150,145,132) if style!='recess' else tone(brick,-5))
    for j in range(0,W,56):pen.line((j,ground+6,j,H),fill=(125,120,108))
    pen.line((0,ground+3,W,ground+3),fill=tone(trim,20),width=3)
    if style not in ("recess","pairs"):
        for y,c in [(1,tone(trim,-10)),(4,tone(trim,12)),(8,tone(brick,-33))]:pen.line((0,y,W,y),fill=c,width=3)
    ar=np.asarray(image).astype(np.float32)
    fine=gen.normal(0,3.4,(H,W,1))
    mottled=Image.fromarray(gen.integers(0,255,(max(7,H//32),W//32),dtype=np.uint8)).resize((W,H),Image.Resampling.BICUBIC)
    ar+=(np.asarray(mottled).astype(np.float32)[:,:,None]-127)*.038+fine
    return Image.fromarray(np.clip(ar,0,255).astype(np.uint8))

if __name__ == "__main__":
    DEST.mkdir(parents=True,exist_ok=True)
    for i,(name,spec) in enumerate(BUILDINGS.items()):
        draw_facade(name,spec,942+i).save(DEST/(name+".webp"),quality=88,method=5)
