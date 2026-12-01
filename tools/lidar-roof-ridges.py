"""Adjust a supported ridge line without translating its eaves or footprint.

Learn one change in ridge height from the two opposing pitches. A residual
constant on an entire roof, or one with opposite signs on the two faces, does
not establish a change in pitch. Validate separately on both sides and raycast
against the decorated scene before writing the small shared-vertex patches.
"""
import argparse
from collections import defaultdict
import json
from pathlib import Path
import subprocess

import numpy as np
from scipy.optimize import least_squares
from scipy.spatial import cKDTree

ROOT=Path(__file__).resolve().parents[1]


def ridge_groups(tris):
    edges=defaultdict(list)
    for i,tri in enumerate(tris):
        n=np.cross(tri[1]-tri[0],tri[2]-tri[0])
        length=np.linalg.norm(n)
        if length<.15:continue
        n=n*np.sign(n[1])/length
        if not .48<n[1]<.985:continue
        for j in range(3):
            a,b=tri[j],tri[(j+1)%3]
            if np.linalg.norm(b-a)<2.3 or min(a[1],b[1])<4 or abs(a[1]-b[1])>.20:continue
            key=tuple(sorted((tuple(np.round(a.astype(float),2)),tuple(np.round(b.astype(float),2)))))
            edges[key].append((n,tri[(j+2)%3]))
    lines=[]
    for (a,b),sides in edges.items():
        if len(sides)!=2:continue
        n,op=sides[0];m,oq=sides[1]
        if n@m>.92 or min(a[1],b[1])-max(op[1],oq[1])<.85:continue
        lines.append({a,b})
    linked=[]
    while lines:
        group=lines.pop();changed=True
        while changed:
            changed=False
            for i in range(len(lines)-1,-1,-1):
                if group & lines[i]:
                    group.update(lines.pop(i));changed=True
        linked.append(sorted(group))
    return linked


def weight_samples(verts,tris,row):
    vset=set(verts)
    xy=np.column_stack((row['x'],row['z']))
    roof=row['roof']-row['ground'];scan=row['scan']-row['ground']
    mask=row['core']&(row['classification']==6)&(row['number_of_returns']==1)&(roof>3)
    xy,roof,scan=xy[mask],roof[mask],scan[mask]
    if len(xy)<60:return
    tree=cKDTree(xy)
    vertices=np.array(verts);p=vertices[0,[0,2]]
    ax=vertices[-1,[0,2]]-p;length=np.linalg.norm(ax)
    if length<3:return
    ax/=length;perp=np.array([-ax[1],ax[0]])
    if np.max(np.abs((vertices[:,[0,2]]-p)@perp))>.12:return
    weights=np.zeros(len(xy));sides=np.zeros(len(xy),dtype='int8')
    for tri in tris:
        w=np.array([tuple(np.round(v.astype(float),2)) in vset for v in tri])
        if not w.any():continue
        coords=tri[:,[0,2]];center=coords.mean(axis=0)
        cross=center-p;side=cross@perp
        if abs(side)<.3:continue
        # Exclude hips perpendicular to the ridge from the two-pitch fit.
        diff=coords[1:]-coords[0];area=np.linalg.det(diff)
        if abs(area)<.25:continue
        slope=np.linalg.solve(diff,(tri[1:,1]-tri[0,1]))
        if np.linalg.norm(slope)<.17 or abs(slope@ax)>.28*np.linalg.norm(slope):continue
        ids=np.array(tree.query_ball_point(center,np.linalg.norm(coords-center,axis=1).max()+.01),dtype=int)
        if not len(ids):continue
        b,c=((xy[ids]-coords[0])@np.linalg.inv(diff)).T
        a=1-b-c
        keep=(a>=-.0001)&(b>=-.0001)&(c>=-.0001)&(abs(a*tri[0,1]+b*tri[1,1]+c*tri[2,1]-roof[ids])<.04)
        ids=ids[keep]
        if len(ids):
            weights[ids]=a[keep]*w[0]+b[keep]*w[1]+c[keep]*w[2]
            sides[ids]=np.sign(side)
    mask=sides!=0
    if mask.sum()<54:return
    return xy[mask],scan[mask],roof[mask],weights[mask],sides[mask]


def robust(X,y):
    return least_squares(lambda b:X@b-y,np.zeros(X.shape[1]),loss='soft_l1',f_scale=.11).x


def estimate(vertices,tris,row):
    samples=weight_samples(vertices,tris,row)
    if samples is None:return
    xy,scan,roof,w,side=samples
    hold=np.mod(np.floor(xy[:,0]/1.5)+2*np.floor(xy[:,1]/1.5),3)==0
    if hold.sum()<16:return
    err=scan-roof
    # Avoid identifying a translated pitch as a ridge-height change. Fit each
    # plane separately with its own intercept; their slopes must agree.
    slopes=[]
    for sign in (-1,1):
        train=(~hold)&(side==sign)
        if train.sum()<18 or (train&(w<.3)).sum()<3 or (train&(w>.65)).sum()<3:return
        if (hold&(side==sign)).sum()<5:return
        bias,slope=robust(np.column_stack((np.ones(train.sum()),w[train])),err[train])
        if abs(bias)>.35:return
        slopes.append(slope)
    delta=float(np.mean(slopes))
    if not .23<abs(delta)<1.85 or np.prod(slopes)<=0 or abs(slopes[0]-slopes[1])>max(.30,.39*abs(delta)):return
    before=abs(err[hold]);after=abs(err[hold]-delta*w[hold])
    for sign in (-1,1):
        subset=side[hold]==sign
        if np.mean(before[subset]-after[subset])<.038 or np.median(before[subset])-np.median(after[subset])<.028:return
    if np.mean(before-after)<.06 or np.median(after)>.83*np.median(before):return
    return dict(vertices=np.asarray(vertices).tolist(),delta=round(delta,3),training=int((~hold).sum()),
                slopes=np.round(slopes,3).tolist(),xy=xy[hold],roof=roof[hold],scan=scan[hold],weight=w[hold],side=side[hold])


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache',type=Path,default=Path('/tmp/harvard-lidar'))
    parser.add_argument('--inspect',action='store_true')
    args=parser.parse_args();cache=args.cache
    mesh=json.loads((ROOT/'assets/world.json').read_text())['meshes']
    coords=np.fromfile(ROOT/'assets/structures.bin','<f4').reshape(-1,3)
    fits=[]
    for path in sorted((cache/'residuals').glob('*.npz')):
        points=dict(np.load(path))
        for i in np.unique(points['mesh']):
            row={k:v[points['mesh']==i] for k,v in points.items() if v.shape==points['mesh'].shape}
            m=mesh[i];tris=coords[m['start']:m['start']+m['count']].reshape(-1,3,3)
            for vertices in ridge_groups(tris):
                result=estimate(vertices,tris,row)
                if result:
                    result.update(id=path.stem,mesh=int(i)); fits.append(result)
    if fits:
        xyfile=cache/'ridge-query.npy';yfile=cache/'ridge-heights.npy'
        np.save(xyfile,np.concatenate([s['xy'] for s in fits]))
        subprocess.run(['blender','-b','--factory-startup','--python-exit-code','1','--python',str(ROOT/'tools/lidar-roof-bvh.py'),'--',str(cache/'runtime-roofs.bin'),str(xyfile),str(yfile)],check=True)
        game=np.load(yfile)
    out=[];offset=0
    for f in fits:
        n=len(f['xy']);actual=game[offset:offset+n];offset+=n
        visible=np.isfinite(actual)&(abs(actual-f['roof'])<.13)
        if visible.mean()<.72:continue
        old=abs(actual-f['scan']);new=abs(actual+f['weight']*f['delta']-f['scan'])
        if any((visible&(f['side']==s)).sum()<5 or np.mean((old-new)[visible&(f['side']==s)])<.034 for s in (-1,1)):continue
        result={k:v for k,v in f.items() if k not in ('xy','roof','scan','weight','side')}
        result.update(holdout=int(visible.sum()),before=round(float(np.mean(old[visible])),3),after=round(float(np.mean(new[visible])),3))
        out.append(result)
    (cache/'ridge-candidates.json').write_text(json.dumps(out,indent=1)+'\n')
    print(f'{len(out)} mutually supported ridge changes across {len(set(f["id"] for f in out))} city records.')
    if args.inspect:return
    selected={}
    # The allow-list records the matching current roof appearance after the
    # training, held-out and existing-game comparisons have all passed.
    refs=json.loads((ROOT/'research/lidar-ridge-review.json').read_text())
    for row in refs:
        matches=[s for s in out if s['id']==row['id'] and np.linalg.norm(np.array(s['vertices'][0])-row['vertex'])<.12]
        if len(matches)!=1:raise ValueError(f'Unmatched reviewed ridge {row}')
        r=matches[0]
        selected.setdefault(r['id'],[]).append({k:r[k] for k in ('vertices','delta','training','holdout','before','after')})
    (ROOT/'src/lidar-ridge-data.js').write_text('// Generated by tools/lidar-roof-ridges.py from the USGS roof survey.\nexport const lidarRidges='+json.dumps(selected,separators=(',',':'))+';\n')

if __name__=='__main__':main()
