"""Cut north-up, georegistered roof views for the audited Cambridge footprints."""
import csv
import json
from pathlib import Path
from PIL import Image,ImageDraw

root=Path(__file__).resolve().parents[1]
assets=root/'assets'
meta=json.loads((assets/'ground-meta.json').read_text())
world=json.loads((assets/'world.json').read_text())
footprints={b['id']:b for b in world['buildings']}
source=Image.open(assets/'ground.jpg').convert('RGB')
l,t,r,b=meta['bounds']
def pixel(x,z):
    return ((x-l)*source.width/(r-l),(z-t)*source.height/(b-t))
def draw_view(bid,building,out):
    bounds=[pixel(x,z) for x,z in building['ring']]
    xs,zs=zip(*bounds);cx=(min(xs)+max(xs))*.5;cy=(min(zs)+max(zs))*.5
    w=max(95,(max(xs)-min(xs))*1.38+28,(max(zs)-min(zs))*1.75+36)
    h=w*.75;left=round(cx-w*.5);top=round(cy-h*.5)
    right=round(cx+w*.5);bottom=round(cy+h*.5)
    im=source.crop((left,top,right,bottom)).resize((416,312),Image.Resampling.LANCZOS)
    draw=ImageDraw.Draw(im)
    for ring in [building['ring'],*building.get('holes',[])]:
        points=[((x-left)*im.width/(right-left),(z-top)*im.height/(bottom-top)) for x,z in (pixel(x,z) for x,z in ring)]
        points.append(points[0]);draw.line(points,fill='#1e2526',width=3);draw.line(points,fill='#ffdf76',width=1)
    im.save(out,quality=77,method=4)
folder=assets/'references/corridor-aerials';folder.mkdir(exist_ok=True)
audit=list(csv.DictReader((root/'research/corridor-photo-audit.csv').open()))
ledger=[]
for row in audit:
    bid=row['city_id'];building=footprints[bid];out=folder/(bid+'.webp')
    draw_view(bid,building,out)
    ledger.append({'id':bid,'name':row['municipal_name'],'addresses':row['street_address'].split(' | ') if row['street_address'] else [],'file':out.relative_to(root).as_posix(),'streetCoverage':row['photo_status']})
(root/'research/corridor-aerial-views.json').write_text(json.dumps({'source':meta['item'],'credit':meta['source'],'date':meta['date'],'views':ledger},ensure_ascii=False,separators=(',',':'))+'\n')
print(len(ledger),'aerial footprint views')
