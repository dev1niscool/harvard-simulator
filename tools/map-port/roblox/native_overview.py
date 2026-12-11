"""Editable overview of the whole map, visible as soon as Studio opens."""
import json, math, sys
from pathlib import Path
import numpy as np
from shapely import affinity
from shapely.geometry import Polygon, LineString
from native_geometry import Parts, REPO, NO_SHADOW, add_trees, polygon_for, polygons, split_large, wall_palette

work=Path(sys.argv[1])
world=json.loads((REPO/'assets/world.json').read_text())
layout=json.loads((work/'layout.json').read_text())
p=Parts(work/'overview.bin')
for b in world['buildings']:
    if b['id'] in ('318-8','424-2','438-8','999-559'):continue
    color,material=wall_palette(b); label=b.get('name') or b['id'] or 'Cambridge building'
    for polygon in polygon_for(b,.7):
        if polygon.area<1:continue
        r=np.asarray(polygon.minimum_rotated_rectangle.exterior.coords[:4])
        edge=r[1]-r[0];scale=np.linalg.norm(edge)
        if scale<.25:continue
        tx,tz=edge/scale;angle=math.atan2(tz,tx);rot=np.array([[tx,0,-tz],[0,1,0],[tz,0,tx]])
        poly=affinity.rotate(polygon,-angle,origin=(0,0),use_radians=True);x0,z0,x1,z1=poly.bounds
        # Trace the footprint with strips aligned to its principal direction.
        # This keeps courtyard voids open in the editable distant silhouette.
        strip=6 if polygon.interiors else 12
        n=max(1,min(20,math.ceil((z1-z0)/strip)));width=(z1-z0)/n
        pending=[]
        def emit(xa,xb,za,zb):
            if min(xb-xa,zb-za)<.08:return
            x,z=(xa+xb)*.5,(za+zb)*.5; h=max(.35,b.get('eave') or b['height'])
            p.box(label,(tx*x-tz*z,h*.5,tz*x+tx*z),(xb-xa,h,zb-za),color,material,0,rot)
            if h>4: p.box(label+' · roof',(tx*x-tz*z,h+.045,tz*x+tx*z),(xb-xa,.09,zb-za),(97,98,96),3,0,rot)
        for j in range(n):
            za=z0+j*width;zb=za+width
            section=poly.intersection(LineString([(x0-1,(za+zb)/2),(x1+1,(za+zb)/2)]))
            lines=section.geoms if section.geom_type.startswith('Multi') or section.geom_type=='GeometryCollection' else [section]
            spans=sorted((l.bounds[0],l.bounds[2]) for l in lines if not l.is_empty and l.length>.06)
            current=[]
            for xa,xb in spans:
                match=next((item for item in pending if max(abs(item[0]-xa),abs(item[1]-xb))<.55),None)
                if match:pending.remove(match);current.append((match[0],match[1],match[2],zb))
                else:current.append((xa,xb,za,zb))
            for item in pending:emit(*item)
            pending=current
        for item in pending:emit(*item)
for ring in world['water']:
    for poly in polygon_for({'ring':ring},1.3):
        for piece in split_large(poly): p.plate('Charles River',piece,lambda x,z:(x,.009,z),(79,125,143),0,NO_SHADOW,.025)
for park in world['parks']:
    for poly in polygon_for(park,1.5):
        for piece in split_large(poly): p.plate(park.get('name') or 'Lawn',piece,lambda x,z:(x,.001,z),(104,139,80),5,NO_SHADOW,.018)
for road in world['roads']:
    if len(road['line'])<2:continue
    line=LineString(road['line']).simplify(1.6)
    wide=road['kind']=='street'
    if not wide and line.length<8:continue
    for a,b in zip(line.coords,list(line.coords)[1:]):
        dx,dz=b[0]-a[0],b[1]-a[1];span=math.hypot(dx,dz)
        if span<.05:continue
        tx,tz=dx/span,dz/span;rot=np.array([[tx,0,-tz],[0,1,0],[tz,0,tx]])
        step=max(1,math.ceil(span/350))
        for i in range(step):
            f=(i+.5)/step
            p.box(road.get('name') or 'Path',(a[0]+f*dx,.034 if wide else .019,a[1]+f*dz),
                  (span/step+.04,.025,road.get('width') or (7 if wide else 2.1)),(76,77,75) if wide else (167,155,136),
                  4 if wide else 2,NO_SHADOW,rot)
add_trees(p,layout['trees'],overview=True);p.close()
(work/'overview-index.json').write_text(json.dumps({'names':list(p.names),'parts':sum(p.counts.values())},separators=(',',':')))
print('Editable overview',sum(p.counts.values()),'parts,',len(p.tiles),'spatial cells')
