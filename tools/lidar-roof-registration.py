"""Register the published 2025 roof photos to laser-supported roof edges.

Calibrate a translation on alternate 6 m blocks. Score the offset on the other
blocks and check how far both partitions independently locate the photograph.
All image measurements are made on the original north-up photo crops.
"""
import argparse
from collections import defaultdict
import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, maximum_filter, sobel
from scipy.spatial import cKDTree

ROOT=Path(__file__).resolve().parents[1]
RES=.18
SPAN=21


def edge_points(tris,row,model_index):
    mask=(row['mesh']==model_index)&(row['classification']==6)&(row['number_of_returns']==1)
    if np.sum(mask)<80:return []
    cloud=np.column_stack((row['x'][mask],row['z'][mask]))
    tree=cKDTree(cloud)
    height=row['scan'][mask]-row['ground'][mask]
    edges=defaultdict(list)
    for tri in tris:
        normal=np.cross(tri[1]-tri[0],tri[2]-tri[0])
        norm=np.linalg.norm(normal)
        if norm<.05:continue
        normal/=norm
        for j in range(3):
            a,b=tri[j],tri[(j+1)%3]
            if min(a[1],b[1])<3.2 or np.linalg.norm((b-a)[[0,2]])<1.10:continue
            key=tuple(sorted((tuple(a.round(3)),tuple(b.round(3)))))
            edges[key].append(normal)
    result=[]
    for key,normals in edges.items():
        if len(normals)<2 or max(abs(n[1]) for n in normals)<.40:continue
        if min(abs(n@normals[0]) for n in normals)>.92:continue
        a,b=np.array(key);d=b-a
        length=np.linalg.norm(d[[0,2]])
        unit=np.array([d[2],-d[0]])/length
        count=max(2,round(length/.36))
        pts=a+(np.arange(count)[:,None]+.5)/count*d
        ds,idx=tree.query(pts[:,[0,2]],k=min(6,len(cloud)))
        support=np.any((ds<.58)&(abs(height[idx]-pts[:,1,None])<.52),axis=1)
        angle=int(np.floor((np.arctan2(unit[1],unit[0])%np.pi)*8/np.pi+.5))%8
        result.extend((x,z,angle,y) for x,y,z in pts[support])
    return result


def fit(building,points,reg):
    if len(points)<150:return
    _,x0,z0,_,_=reg
    im=np.asarray(Image.open(ROOT/f'assets/references/roof-survey/{building}.webp').convert('RGB'),dtype=np.float32)/255
    img=gaussian_filter(im,(.75,.75,0))
    gx=sobel(img,axis=1)/8;gz=sobel(img,axis=0)/8
    # Directional gradients avoid registering a ridge to an unrelated
    # perpendicular edge. Local normalization balances darker and lighter bays.
    energy=[];dist=[]
    for b in range(8):
        angle=np.pi*b/8
        g=np.sqrt(np.mean((np.cos(angle)*gx+np.sin(angle)*gz)**2,axis=2))
        v=g/(gaussian_filter(g,8)+.018)
        energy.append(gaussian_filter(np.minimum(4.,v),.9))
        maxima=(v>=maximum_filter(v,size=3)-1e-6)&(v>1.38)
        dist.append(distance_transform_edt(~maxima)*RES)
    # Distances use undilated local edge maxima; scores use the broader gradient.
    energy=np.asarray(energy);dist=np.asarray(dist)
    p=np.asarray(points)
    px=np.rint((p[:,0]-x0)/RES-.5).astype(int);pz=np.rint((p[:,1]-z0)/RES-.5).astype(int);ang=p[:,2].astype(int)
    valid=(px>=SPAN+1)&(pz>=SPAN+1)&(px<im.shape[1]-SPAN-1)&(pz<im.shape[0]-SPAN-1)
    p,px,pz,ang=p[valid],px[valid],pz[valid],ang[valid]
    if len(p)<120:return
    hold=(np.floor(p[:,0]/6)+np.floor(p[:,1]/6))%2==1
    if min(hold.sum(),(~hold).sum())<40:return
    if min(np.ptp(p[:,0]),np.ptp(p[:,1]))<6:return
    shifts=np.arange(-SPAN,SPAN+1)
    scores=np.empty((2,len(shifts),len(shifts)))
    for j,dz in enumerate(shifts):
        sampled=energy[ang[None,:],pz[None,:]+dz,px[None,:]+shifts[:,None]]
        scores[0,j]=np.mean(sampled[:,~hold],axis=1)
        scores[1,j]=np.mean(sampled[:,hold],axis=1)
    def peak(grid):
        j,i=np.unravel_index(np.argmax(grid),grid.shape)
        return i-SPAN,j-SPAN
    dx,dz=peak(scores[0]);hx,hz=peak(scores[1])
    if max(abs(dx),abs(dz))==SPAN or np.hypot(dx,dz)<1.0 or np.hypot(hx-dx,hz-dz)>3.2:return
    gain=scores[:,dz+SPAN,dx+SPAN]/scores[:,SPAN,SPAN]-1
    if min(gain)<.11:return
    old=dist[ang[hold],pz[hold],px[hold]]
    new=dist[ang[hold],pz[hold]+dz,px[hold]+dx]
    if np.mean(old-new)<.08:return
    # A tall chimney can carry more residual ortho parallax than the eave.
    # Permit a height-dependent displacement only when it beats the constant
    # offset on the disjoint image blocks as well.
    relief={}
    tower=np.array({'513-4':(-2.25,2.20),'498-2':(-2.43,-1.05),'498-6':(-2.10,-.49)}.get(building,(0.,0.))) / RES
    h0=float(np.median(p[~hold,3]))
    if h0>4 and np.ptp(p[:,3])>2.0:
        ratio=p[:,3]/h0
        options=[]
        for vz in range(dz-4,dz+5):
            for vx in range(dx-4,dx+5):
                xx=np.clip(px+np.rint((vx+tower[0])*ratio-tower[0]).astype(int),0,im.shape[1]-1)
                zz=np.clip(pz+np.rint((vz+tower[1])*ratio-tower[1]).astype(int),0,im.shape[0]-1)
                val=energy[ang,zz,xx]
                options.append((float(np.mean(val[~hold])),float(np.mean(val[hold])),vx,vz))
        best=max(options);vtest=max(options,key=lambda r:r[1])
        vx,vz=best[2:]
        xx=np.clip(px+np.rint((vx+tower[0])*ratio-tower[0]).astype(int),0,im.shape[1]-1)
        zz=np.clip(pz+np.rint((vz+tower[1])*ratio-tower[1]).astype(int),0,im.shape[0]-1)
        vr=dist[ang[hold],zz[hold],xx[hold]]
        if (best[0]>1.025*scores[0,dz+SPAN,dx+SPAN] and best[1]>1.025*scores[1,dz+SPAN,dx+SPAN] and
                np.mean(new-vr)>.025 and np.hypot(vx-vtest[2],vz-vtest[3])<3.6):
            relief={'referenceHeightM':round(h0,3),'atHeightOffsetM':[round(vx*RES,2),round(vz*RES,2)],
                    'afterWithRelief':round(float(vr.mean()),3)}
    return {**relief,'id':building,'photoOffsetM':[round(dx*RES,2),round(dz*RES,2)],
            'independentOffsetM':[round(hx*RES,2),round(hz*RES,2)],
            'training':int((~hold).sum()),'holdout':int(hold.sum()),
            'brightnessEdgeGain':round(float(gain[1]),3),'before':round(float(old.mean()),3),'after':round(float(new.mean()),3)}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache',type=Path,default=Path('/tmp/harvard-lidar'))
    parser.add_argument('--publish',action='store_true',help='Write the validated offsets used by the roof atlas build')
    args=parser.parse_args()
    reg=json.loads((ROOT/'src/roof-registration.js').read_text().split('roofRegistration=')[1].strip().rstrip(';'))
    world=json.loads((ROOT/'assets/world.json').read_text());mesh=world['meshes']
    coords=np.fromfile(ROOT/'assets/structures.bin','<f4').reshape(-1,3)
    fits=[];samples={}
    for file in sorted((args.cache/'residuals').glob('*.npz')):
        if file.stem not in reg:continue
        row=dict(np.load(file));points=[]
        for i in np.unique(row['mesh']):
            m=mesh[i];tri=coords[m['start']:m['start']+m['count']].reshape(-1,3,3)
            points.extend(edge_points(tri,row,i))
        if len(points):
            samples[file.stem]=np.array(points)
        result=fit(file.stem,points,reg[file.stem])
        if result:fits.append(result)
    np.savez_compressed(args.cache/'photo-edge-samples.npz',**samples)
    (args.cache/'photo-alignments.json').write_text(json.dumps(fits,indent=1)+'\n')
    if args.publish:
        record={'source':'USGS MA CentralEastern 2021 B21 building returns and spring 2025 MassGIS orthophotography',
                'method':'Translations are measured east and south from the archived crop. An offset tells which source pixel to sample at the true model XY. Calibration and validation use alternating 6 m blocks of city roof edges supported by at least one airborne building return within 0.58 m horizontally and 0.52 m vertically. Edge distances are image discrepancies in metres at roof scale.',
                'buildings':fits}
        (ROOT/'research/lidar-roof-registration.json').write_text(json.dumps(record,indent=2)+'\n')
        # Equipment XY was originally traced against these archived image
        # crops. Translate the same traces when their photograph moves.
        deck_offsets={}
        for r in fits:
            deck={'513-4':(56.85,-2.25,2.20),'498-2':(34.63,-2.43,-1.05),'498-6':(34.87,-2.10,-.49)}.get(r['id'])
            if not deck:continue
            offset=np.array(r['photoOffsetM'])
            if 'referenceHeightM' in r:
                previous=np.array(deck[1:])
                offset=(np.array(r['atHeightOffsetM'])+previous)*deck[0]/r['referenceHeightM']-previous
            deck_offsets[r['id']]=np.round(offset,3).tolist()
        (ROOT/'src/lidar-tower-offsets.js').write_text('// Generated by tools/lidar-roof-registration.py for the photographed tower decks.\nexport const towerPhotoOffsets='+json.dumps(deck_offsets,separators=(',',':'))+';\n')
    print(f'{len(fits)} photograph offsets independently reproduced from disjoint roof blocks.')

if __name__=='__main__':main()
