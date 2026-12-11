"""Complete the glTF appearance of the few simulator materials with secondary maps."""
import json
from pathlib import Path
import numpy as np
from PIL import Image


def apply_material_details(scene,out):
    root=out/'Studio'
    by_name={}
    for mat in scene.materials:
        if mat.get('type')=='MeshBasicMaterial' or mat.get('bumpMap') or mat.get('emissiveMap'):
            by_name.setdefault(mat['name'],[]).append(mat)
    relief={}
    for mats in by_name.values():
        for m in mats:
            if not m.get('bumpMap'):continue
            src=m['bumpMap']['file'];out_name=Path(src).stem+'-normal.png'
            if src in relief:continue
            with Image.open(scene.root/src) as im:
                h=np.asarray(im.convert('L'),dtype='f4')/255.
            # Three samples the height derivative in a fragment shader. A tangent
            # space normal map carries the same relief in a standard 3-D importer.
            dx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5*h.shape[1]*m.get('bumpScale',.008)
            dy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5*h.shape[0]*m.get('bumpScale',.008)
            n=np.dstack((-dx,dy,np.ones_like(h)));n/=np.maximum(np.linalg.norm(n,axis=2,keepdims=True),1e-8)
            Image.fromarray(np.clip(((n+1)*127.5).round(),0,255).astype('u1')).save(root/'textures'/out_name)
            relief[src]=out_name
    count=0
    for path in [root/'HarvardCampus.gltf',*sorted((root/'tiles').glob('*.gltf'))]:
        doc=json.loads(path.read_text());modified=False
        for m in doc['materials']:
            options=by_name.get(m['name'],[])
            if not options:continue
            bi=m['pbrMetallicRoughness'].get('baseColorTexture',{}).get('index')
            tex=doc['textures'][bi] if bi is not None else None
            uri=doc['images'][tex['source']]['uri'] if tex else None
            selected=None
            for q in options:
                original=(q.get('map') or {}).get('file')
                if original and (not uri or not Path(uri).stem.startswith(Path(original).stem)):continue
                selected=q;break
            if selected is None:continue
            if selected.get('type')=='MeshBasicMaterial':
                m.setdefault('extensions',{})['KHR_materials_unlit']={}
                ext=doc.setdefault('extensionsUsed',[])
                if 'KHR_materials_unlit' not in ext:ext.append('KHR_materials_unlit')
                modified=True
            if selected.get('emissiveMap') and tex and selected['emissiveMap']['file']==selected['map']['file']:
                m['emissiveTexture']={'index':bi};modified=True
            if selected.get('bumpMap') and tex:
                prefix='../' if path.parent.name=='tiles' else ''
                image=prefix+'textures/'+relief[selected['bumpMap']['file']]
                image_id=next((i for i,r in enumerate(doc['images']) if r['uri']==image),None)
                if image_id is None:image_id=len(doc['images']);doc['images'].append({'uri':image})
                extra=dict(tex,source=image_id)
                ix=next((i for i,r in enumerate(doc['textures']) if r==extra),None)
                if ix is None:ix=len(doc['textures']);doc['textures'].append(extra)
                m['normalTexture']={'index':ix};modified=True
        if modified:path.write_text(json.dumps(doc,separators=(',',':'),ensure_ascii=False)+'\n');count+=1
    return count
