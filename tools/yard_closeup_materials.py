"""Rectify the church entrance and set its documented inscription from the originals."""
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image,ImageDraw,ImageFont,ImageEnhance

assets=Path(__file__).resolve().parents[1]/'assets'
photos=assets/'references'/'yard-closeup'
dest=assets/'monuments'

def crop(source,width,points,size):
    im=Image.open(photos/(source+'.webp')).convert('RGB');scale=im.width/width
    return im.transform(size,Image.Transform.QUAD,tuple(v*scale for pt in points for v in pt),Image.Resampling.BICUBIC)

def church():
    door=crop('church-daylight-door',300,[(70,204),(70,397),(226,397),(226,204)],(360,560))
    door.save(dest/'church-blue-door.webp',quality=91,method=5)
    fan=crop('church-daylight-door',300,[(70,95),(70,179),(226,179),(226,95)],(300,160))
    fan.save(dest/'church-fan-glass.webp',quality=90,method=5)
    cheek=crop('widener-granite-cheek',263,[(184,164),(184,227),(241,217),(241,134)],(260,190))
    cheek.save(dest/'widener-stone-cheek.webp',quality=88,method=5)
    glass=crop('church-entry',302,[(68,340),(62,374),(76,374),(80,340)],(130,300))
    glass.save(dest/'church-sash.webp',quality=88,method=5)
    panel=Image.new('RGB',(700,255),(196,180,150));dr=ImageDraw.Draw(panel)
    font=ImageFont.truetype('DejaVuSerif.ttf',22)
    for j,text in enumerate(('IN GRATEFUL MEMORY','OF THE HARVARD MEN WHO DIED','IN THE WORLD WAR','WE HAVE BUILT THIS CHURCH')):
        dr.text((350,45+49*j),text,font=font,anchor='mm',fill=(127,114,94),stroke_width=0)
    panel.save(dest/'church-memorial-tablet.webp',quality=89,method=5)


def holden():
    # The crest on the blue Holden gable has a warmer stone/paint hue than its field.
    # Limit the extraction to the documented carving to avoid shifting roof or trees.
    source=Image.open(assets/'yard-architecture'/'holden-front.webp').convert('RGB')
    w,h=source.size;u0,u1,v0,v1=.245,.777,.707,.934
    image=source.crop((round(w*u0),round(h*(1-v1)),round(w*u1),round(h*(1-v0))))
    red,_,blue=np.asarray(image).astype(float).transpose(2,0,1)
    y,x=np.indices(red.shape)
    # The 2016 rectification includes the two diagonals of the gable. Keep the
    # wider outer volutes below them and restrict displacement to the carving.
    carving=y>.79*np.abs(x-(red.shape[1]-1)/2)-2
    mask=gaussian_filter(np.clip((red-blue+12)/25,0,1)*carving,.42)
    mask[[0,-1],:]=0;mask[:,[0,-1]]=0
    height=gaussian_filter((.37+.63*np.clip((red-54)/150,0,1))*mask,1.05)
    # Remove the deep shade baked into the winter photograph before scene lighting.
    image=ImageEnhance.Color(image).enhance(.53)
    ImageEnhance.Brightness(image).enhance(1.55).save(dest/'holden-heraldry.webp',quality=93)
    Image.fromarray(np.uint8(mask*255)).save(dest/'holden-heraldry-mask.webp',lossless=True)
    Image.fromarray(np.uint8(height*255)).save(dest/'holden-heraldry-relief.webp',lossless=True)


if __name__=='__main__':
    church()
    holden()
