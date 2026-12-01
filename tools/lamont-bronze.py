"""Build four rounded bronze volumes from the contours of the Harvard cast.
Daderot's photograph is read on a 560 by 420 grid. The depth, hollow profiles
and plinth bearing are estimates; see assets/sculpture/lamont-bronze.json.
"""
from pathlib import Path
import gzip
import struct
import numpy as np
from scipy.interpolate import splprep, splev
from scipy.spatial import Delaunay
from shapely.geometry import Point, Polygon

# Points travel around each piece separately, including the open space under the shoulder.
pieces = [
    ([(33,246),(49,224),(62,208),(67,181),(80,176),(99,177),(114,185),(117,216),(120,233),(137,248),(154,247),(168,234),(175,211),(178,193),(188,184),(208,186),(225,185),(237,190),(244,223),(245,252),(238,283),(220,306),(195,325),(167,333),(108,339),(70,332),(48,315),(31,287)], .55, .05, (151,277,65,44,.59)),
    ([(85,65),(100,59),(131,59),(151,62),(157,68),(150,80),(147,99),(154,110),(173,117),(192,122),(204,127),(198,136),(188,141),(194,151),(187,165),(165,177),(135,179),(97,178),(86,162),(82,131),(81,100)], .48,-.01,(120,92,24,33,.49)),
    ([(266,200),(285,179),(316,159),(342,136),(377,118),(412,109),(437,111),(467,122),(492,139),(513,162),(526,191),(536,231),(541,282),(535,327),(523,339),(501,339),(480,325),(471,295),(453,273),(439,244),(419,230),(398,227),(390,238),(380,251),(360,257),(346,251),(330,236),(313,225),(306,217),(279,222),(265,217)], .63,-.11,(373,181,44,48,.76)),
    ([(302,316),(307,289),(319,270),(336,261),(351,260),(379,267),(406,277),(441,288),(470,293),(493,292),(515,295),(525,306),(530,328),(524,342),(509,351),(461,355),(408,357),(357,353),(326,348),(308,337)], .59,.19,(447,319,76,22,.20))
]
def volume(rim,step):
    verts=[]; faces=[]
    for part,(outline,thickness,offset,hollow) in enumerate(pieces):
        samples=np.array(outline+[outline[0]]).T
        spline,_=splprep(samples,s=2.0,per=True)
        ring=np.array(splev(np.linspace(0,1,rim,endpoint=False),spline)).T
        shape=Polygon(ring);boundary=shape.boundary
        xs,ys=ring.T
        xy=list(ring)
        for row,y in enumerate(np.arange(ys.min()+step/2,ys.max(),step)):
            for x in np.arange(xs.min()+step/2+(row%2)*step/2,xs.max(),step):
                pt=Point(x,y)
                if shape.contains(pt) and boundary.distance(pt)>2.0: xy.append((x,y))
        xy=np.asarray(xy); N=len(xy); front=[];back=[];first=len(verts)
        for i,(x,y) in enumerate(xy):
            # Round the lip on both sides, then hollow the broad bronze face.
            d=boundary.distance(Point(x,y))
            roundness=(1-np.exp(-d/16))**.62
            cx,cy,rx,ry,recess=hollow
            dent=np.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2)*1.4)
            plane=offset+(.10*(x-xs.mean())/np.ptp(xs))-(.06*(y-ys.mean())/np.ptp(ys))
            radius=thickness*roundness
            xyz=[(x-282)*4/510,(356-y)*4/510-([.133,.158,.115,0][part])]
            front.append([*xyz,plane+radius-recess*dent*roundness])
            back.append([*xyz,plane-radius*.89+.15*dent*roundness])
        verts.extend(front);verts.extend(back)
        for tri in Delaunay(xy).simplices:
            p=xy[tri]
            if not shape.covers(Polygon(p).representative_point()) or any(not shape.buffer(.22).covers(Point(*((p[k]+p[(k+1)%3])*.5))) for k in range(3)):continue
            a,b,c=(int(k) for k in tri)
            # Triangles face out from each relief. The shared outline welds front to back.
            faces.extend([[first+c,first+b,first+a],
                          [first+a+(N if a>=rim else 0),first+b+(N if b>=rim else 0),first+c+(N if c>=rim else 0)]])
    vertices=np.array(verts,dtype='<f4');indices=np.array(faces,dtype='<u2')
    # Compact unused rear rim vertices and share normals around rounded lips.
    used,remap=np.unique(indices,return_inverse=True)
    return vertices[used],remap.astype('<u2')

root=Path(__file__).resolve().parents[1]/'assets/sculpture'
data=b''
for vertices,indices in (volume(88,9),volume(32,23)):
    data+=struct.pack('<II',len(vertices),indices.size)+vertices.tobytes()+indices.tobytes()
(root/'lamont-bronze.bin').write_bytes(data)
(root/'lamont-bronze.bin.gz').write_bytes(gzip.compress(data,mtime=0))
