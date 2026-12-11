"""Build Studio glTF scenes and on-demand Roblox mesh packets from one captured Three.js scene.

Run: python pack_geometry.py CAPTURE_DIR OUTPUT_DIR
Requires numpy, Pillow and zstandard. The glTF is in metres, with +Y up.
"""
import argparse, base64, collections, json, math, os, shutil, struct, tempfile
from pathlib import Path
import numpy as np
from PIL import Image
import zstandard as zstd

TILE = 64
FACE_CAP = 12000
RGB = slice(8,11)
COMP = zstd.ZstdCompressor(level=9)

def json_write(path, data):
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')

def srgb(v):
    v=np.clip(v,0,1)
    return np.where(v<=.0031308,12.92*v,1.055*v**(1/2.4)-.055)

def unit_norm(v):
    return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)

def repair_normals(xyz,normals,faces):
    normals=unit_norm(normals)
    bad=np.linalg.norm(normals,axis=1)<.01
    if bad.any():
        hits=faces[bad[faces].any(axis=1)]
        edges=np.cross(xyz[hits[:,1]]-xyz[hits[:,0]],xyz[hits[:,2]]-xyz[hits[:,0]])
        accum=np.zeros_like(normals)
        for j in range(3):np.add.at(accum,hits[:,j],edges)
        norms=unit_norm(accum);norms[np.linalg.norm(norms,axis=1)<.01]=[0,1,0]
        normals[bad]=norms[bad]
    return normals

def point_cell(p):
    return math.floor(p[0]/TILE),math.floor(p[2]/TILE)

def chunk_cells(ids):
    ix=np.argsort(ids,kind='stable'); split=np.flatnonzero(np.diff(ids[ix]))+1
    for group in np.split(ix,split):
        if len(group): yield int(ids[group[0]]),group

def cell_key(x,z):
    return f't_{x}_{z}'

def record_array(scene, a):
    types={'f32':'<f4','u32':'<u4','u16':'<u2','u8':'u1','i16':'<i2','i8':'i1','float32':'<f4','uint32':'<u4'}
    return np.ndarray((a['count'],a['itemSize']),dtype=types[a['type']],offset=a['offset'],buffer=scene.binary)

def readers(scene, geom, group, material):
    pos=record_array(scene,geom['position'])
    raw=record_array(scene,geom['index']).ravel() if geom.get('index') else np.arange(len(pos),dtype=np.uint32)
    begin=group['start']; count=group['count']
    tri=raw[begin:begin+count].reshape(-1,3)
    if material.get('side',0)==1: tri=tri[:,[0,2,1]]
    attrs=np.ones((len(pos),11),dtype=np.float32);attrs[:,0:3]=pos
    if geom.get('normal'): attrs[:,3:6]=record_array(scene,geom['normal'])[:,:3]
    else:
        attrs[:,3:6]=0
        fn=unit_norm(np.cross(pos[tri[:,1]]-pos[tri[:,0]],pos[tri[:,2]]-pos[tri[:,0]]))
        for j in range(3):np.add.at(attrs[:,3:6],tri[:,j],fn)
        attrs[:,3:6]=unit_norm(attrs[:,3:6])
    if material.get('side')==1:attrs[:,3:6]*=-1
    attrs[:,6:8]=0
    if geom.get('uv'):
        uv=np.array(record_array(scene,geom['uv'])[:,:2],copy=True)
        tex=material.get('map') or {}
        cx,cy=tex.get('center',[0,0]);rx,ry=tex.get('repeat',[1,1]);ox,oy=tex.get('offset',[0,0])
        angle=tex.get('rotation',0);co,si=math.cos(angle),math.sin(angle)
        u,v=uv[:,0]-cx,uv[:,1]-cy
        attrs[:,6]=rx*(co*u+si*v)+cx+ox
        vv=ry*(-si*u+co*v)+cy+oy
        attrs[:,7]=1-vv if tex.get('flipY',True) else vv
    if geom.get('color') and material.get('vertexColors'):
        attrs[:,RGB]=record_array(scene,geom['color'])[:,:3]
    return attrs,tri

def transform(attrs,matrix,tint):
    a=attrs.copy()
    a[:,:3]=a[:,:3]@matrix[:3,:3].T+matrix[:3,3]
    a[:,3:6]=unit_norm(a[:,3:6]@np.linalg.pinv(matrix[:3,:3]))
    a[:,RGB]*=tint
    return a

def split_large(triangles):
    # Large ground/water polygons must remain visible outside their centroid cell.
    # Bisect only oversized triangles, linearly interpolating every vertex attribute.
    todo=[triangles]
    while todo:
        t=todo.pop()
        p=t[:,:,:3]; edges=np.roll(p,-1,axis=1)-p
        length=(edges[:,:,0]**2+edges[:,:,2]**2)
        mask=length.max(axis=1)>TILE**2
        if (~mask).any():yield t[~mask]
        if mask.any():
            t=t[mask];which=length[mask].argmax(axis=1)
            if len(t)>200000:todo.extend([t[:len(t)//2],t[len(t)//2:]]);continue
            idx=np.arange(len(t))
            a,b,c=t[idx,which],t[idx,(which+1)%3],t[idx,(which+2)%3]
            mid=(a+b)*.5;mid[:,3:6]=unit_norm(mid[:,3:6])
            todo.append(np.stack((a,mid,c),axis=1));todo.append(np.stack((mid,b,c),axis=1))

def tight(vertices,tri):
    used,reverse=np.unique(tri.ravel(),return_inverse=True)
    return np.ascontiguousarray(vertices[used]),reverse.astype('<u2').reshape(-1,3)

class Capture:
    def __init__(self,root):
        self.root=root;self.doc=json.loads((root/'scene.json').read_text())
        self.binary=np.memmap(root/'geometry.bin',mode='r',dtype=np.uint8)
        self.materials=self.doc['materials'];self.geometries=self.doc['geometries']

class Studio:
    """Every spatial scene can open on its own. Materials and templates share files."""
    def __init__(self,out):
        self.root=out/'Studio';self.root.mkdir(parents=True,exist_ok=True)
        for d in ['buffers','textures','tiles']:(self.root/d).mkdir(exist_ok=True)
        self.meshes=[];self.mats=[];self.images=[];self.samplers=[];self.textures=[]
        self.images_by_key={};self.samplers_by_key={};self.textures_by_key={};self.tintmap={}
        self.nodes=collections.defaultdict(list)
    def add_mat(self,m,texture_name):
        p=dict(baseColorFactor=[*np.clip(m.get('color',[1]*3),0,1).tolist(),float(np.clip(m.get('opacity',1),0,1))],
               roughnessFactor=float(np.clip(m.get('roughness',1),0,1)),metallicFactor=float(np.clip(m.get('metalness',0),0,1)))
        em=np.clip(np.asarray(m.get('emissive',[0,0,0]))*min(1,m.get('emissiveIntensity',1)),0,1)
        mat={'name':m.get('name','Surface'),'pbrMetallicRoughness':p,'doubleSided':m.get('side',0)==2,'emissiveFactor':em.tolist()}
        if texture_name:
            tex=m['map'];wrap=lambda k:{1000:10497,1001:33071,1002:33648}.get(k,10497)
            ss=(wrap(tex.get('wrapS',1001)),wrap(tex.get('wrapT',1001)))
            if ss not in self.samplers_by_key:
                self.samplers_by_key[ss]=len(self.samplers);self.samplers.append({'wrapS':ss[0],'wrapT':ss[1],'magFilter':9729,'minFilter':9987})
            if texture_name not in self.images_by_key:
                self.images_by_key[texture_name]=len(self.images);self.images.append({'uri':'textures/'+texture_name})
            key=(self.images_by_key[texture_name],self.samplers_by_key[ss])
            if key not in self.textures_by_key:
                self.textures_by_key[key]=len(self.textures);self.textures.append({'source':key[0],'sampler':key[1]})
            p['baseColorTexture']={'index':self.textures_by_key[key]}
        if m.get('alphaTest',0)>0:mat.update(alphaMode='MASK',alphaCutoff=m['alphaTest'])
        elif m.get('transparent') or m.get('opacity',1)<1:mat['alphaMode']='BLEND'
        self.mats.append(mat)
    def tinted(self,mat,tint):
        if all(abs(v-1)<.001 for v in tint):return mat
        rgb=tuple(round(float(np.clip(v,0,1))*255) for v in tint);key=(mat,rgb)
        if key in self.tintmap:return self.tintmap[key]
        orig=self.mats[mat];data=dict(orig);p=dict(orig['pbrMetallicRoughness']);rgba=p['baseColorFactor']
        p['baseColorFactor']=[rgba[i]*rgb[i]/255 for i in range(3)]+[rgba[3]]
        data['pbrMetallicRoughness']=p
        self.tintmap[key]=len(self.mats);self.mats.append(data)
        return self.tintmap[key]
    def mesh(self,v,t,mat,center,name):
        n=len(self.meshes);uri=f'buffers/m{n:05d}.bin';path=self.root/uri
        views=[];accessors=[];offset=0
        with path.open('wb') as f:
            def write(arr,typ,comp,target,normalized=False):
                nonlocal offset
                # glTF requires VEC3 vertex attributes on a four-byte stride.
                if offset%4:f.write(b'\0'*(4-offset%4));offset+=4-offset%4
                arr=np.ascontiguousarray(arr);raw=memoryview(arr).cast('B');f.write(raw)
                views.append({'byteOffset':offset,'byteLength':len(raw),'target':target});offset+=len(raw)
                ac={'bufferView':len(views)-1,'componentType':comp,'count':len(arr),'type':typ}
                if normalized:ac['normalized']=True
                accessors.append(ac);return len(accessors)-1
            xyz=v[:,:3]-center
            attrs={'POSITION':write(xyz.astype('<f4'),'VEC3',5126,34962)}
            accessors[-1].update(min=xyz.min(axis=0).tolist(),max=xyz.max(axis=0).tolist())
            attrs['NORMAL']=write(unit_norm(v[:,3:6]).astype('<f4'),'VEC3',5126,34962)
            if 'baseColorTexture' in self.mats[mat]['pbrMetallicRoughness']:
                attrs['TEXCOORD_0']=write(v[:,6:8].astype('<f4'),'VEC2',5126,34962)
            if not np.allclose(v[:,RGB],1,atol=.002):
                rgba=np.empty((len(v),4),dtype=np.uint8);rgba[:,:3]=np.clip(v[:,RGB]*255+.5,0,255);rgba[:,3]=255
                attrs['COLOR_0']=write(rgba,'VEC4',5121,34962,True)
            ind=write(t.astype('<u2').reshape(-1),'SCALAR',5123,34963)
        self.meshes.append((uri,offset,views,accessors,attrs,ind,mat,name))
        return n
    def finish(self):
        for cell,nodes in sorted(self.nodes.items()):
            self.write(self.root/'tiles'/f'Campus_{cell[0]}_{cell[1]}.gltf',nodes,'../')
        self.write(self.root/'HarvardCampus.gltf',(n for group in self.nodes.values() for n in group),'')
    def write(self,path,nodes,prefix):
        doc={'asset':{'version':'2.0','generator':'Harvard Simulator scene port'},'scene':0,'scenes':[{'nodes':[]}],
             'nodes':[],'materials':[],'meshes':[],'accessors':[],'bufferViews':[],'buffers':[]}
        mids={};meshes={};geometry={};textures={};images={};samplers={}
        def local_material(mid):
            if mid in mids:return mids[mid]
            mat=dict(self.mats[mid]);p=dict(mat['pbrMetallicRoughness'])
            if 'baseColorTexture' in p:
                tid=p['baseColorTexture']['index']
                if tid not in textures:
                    t=dict(self.textures[tid]);im=t['source'];sam=t['sampler']
                    if im not in images:
                        a=doc.setdefault('images',[]);images[im]=len(a);a.append({'uri':prefix+self.images[im]['uri']})
                    if sam not in samplers:
                        a=doc.setdefault('samplers',[]);samplers[sam]=len(a);a.append(self.samplers[sam])
                    a=doc.setdefault('textures',[]);textures[tid]=len(a);a.append({'source':images[im],'sampler':samplers[sam]})
                p['baseColorTexture']={'index':textures[tid]}
            mat['pbrMetallicRoughness']=p;mids[mid]=len(doc['materials']);doc['materials'].append(mat);return mids[mid]
        for gid,matrix,mid in nodes:
            uri,size,views,acc,attrs,ind,_,name=self.meshes[gid]
            if gid not in geometry:
                vi=len(doc['bufferViews']);ai=len(doc['accessors']);bi=len(doc['buffers'])
                doc['buffers'].append({'uri':prefix+uri,'byteLength':size})
                doc['bufferViews'].extend(dict(v,buffer=bi) for v in views)
                doc['accessors'].extend(dict(a,bufferView=a['bufferView']+vi) for a in acc)
                geometry[gid]=(ai+ind,{k:ai+v for k,v in attrs.items()})
            key=(gid,mid)
            if key not in meshes:
                i,a=geometry[gid];meshes[key]=len(doc['meshes']);doc['meshes'].append({'name':name,'primitives':[{'indices':i,'attributes':a,'material':local_material(mid)}]})
            node={'mesh':meshes[key],'name':name,'matrix':np.asarray(matrix).T.flatten().tolist()}
            doc['scenes'][0]['nodes'].append(len(doc['nodes']));doc['nodes'].append(node)
        json_write(path,doc)

class Builder:
    def __init__(self,s,out,temp):
        self.s=s;self.out=out;self.temp=temp;self.studio=Studio(out);self.payload_only=False
        self.payload=out/'payload';self.payload.mkdir(exist_ok=True)
        self.tex_cache={};self.texture_defs=[];self.material_defs=[]
        self.sections=collections.defaultdict(list);self.instance_nodes=collections.defaultdict(list)
        self.prototypes={};self.template_cache={};self.primitive_count=0
        self.account=collections.Counter();self.cell_defs={};self.stats_by_cell={}
    def blob(self,key,raw):
        data=COMP.compress(raw);(self.payload/(key+'.zst')).write_bytes(data)
        self.account['compressedBytes']+=len(data)
    def textures(self):
        converted={}
        for m in self.s.materials:
            tex=m.get('map') or {};source=tex.get('file');texture_name=None
            record=dict(color=tuple(np.clip(srgb(m.get('color',[1,1,1]))*255+.5,0,255).astype(int).tolist()),
                        opacity=round(float(m.get('opacity',1)),4),double=m.get('side')==2)
            if source:
                source_path=self.s.root/source
                alpha_source=(m.get('alphaMap') or {}).get('file')
                texture_key=(source,alpha_source)
                if texture_key not in converted:
                    out=Path(source).stem+('-masked' if alpha_source else '')+'.png';dst=self.studio.root/'textures'/out
                    with Image.open(source_path) as im:
                        color=im.convert('RGBA' if alpha_source or 'A' in im.getbands() or 'transparency' in im.info else 'RGB')
                        if alpha_source:
                            with Image.open(self.s.root/alpha_source) as mask:
                                channel=mask.convert('RGB').getchannel('G').resize(color.size,Image.Resampling.LANCZOS)
                                color.putalpha(Image.fromarray((np.asarray(color.getchannel('A'),dtype='u2')*np.asarray(channel)//255).astype('u1')))
                        color.save(dst,compress_level=4)
                    converted[texture_key]=out
                texture_name=converted[texture_key]
                cutoff=m.get('alphaTest',0);key=(texture_key,round(cutoff,2))
                if key not in self.tex_cache:
                    tid=len(self.texture_defs);self.tex_cache[key]=tid
                    with Image.open(self.studio.root/'textures'/texture_name) as im:
                        im=im.convert('RGBA');im.thumbnail((384,384),Image.Resampling.LANCZOS)
                        arr=np.array(im)
                    if cutoff>.001:
                        arr[:,:,3]=np.where(arr[:,:,3]>=cutoff*255,255,0)
                    w,h=im.size
                    pal=im.convert('RGB').quantize(colors=256,method=Image.Quantize.MEDIANCUT)
                    rgb=bytes(pal.getpalette()).ljust(768,b'\0')[:768];alpha_channel=arr[:,:,3]
                    flag=bool(np.any(alpha_channel<255))
                    self.blob('i_'+str(tid),bytes([int(flag)])+rgb+pal.tobytes()+(alpha_channel.tobytes() if flag else b''))
                    alpha=arr[:,:,3]>128
                    ave=arr[:,:,:3][alpha].mean(axis=0) if alpha.any() else [168]*3
                    self.texture_defs.append([w,h,*np.uint8(ave).tolist()])
                record['texture']=self.tex_cache[key]
            self.material_defs.append(record);self.studio.add_mat(m,texture_name)
        print('Prepared',len(self.material_defs),'materials and',len(self.texture_defs),'runtime images',flush=True)
    def spool(self,cell,mat,t):
        if not len(t):return
        # Separate material runs allow single-pass loading one cell at a time.
        dest=self.temp/('%d_%d.raw'%cell)
        with dest.open('ab') as f:
            off=f.tell();np.ascontiguousarray(t,dtype='<f4').tofile(f)
        self.sections[cell].append((mat,off,len(t)))
    def disperse(self,t,mat):
        for batch in split_large(t):
            xz=batch[:,:,[0,2]].mean(axis=1)
            ids=np.floor(xz/TILE).astype(np.int64)
            # The website's decorative grass skirt continues 4.6 km off campus.
            # Wide peripheral tiles keep that distant plane without thousands of empty folders.
            west,north,east,south=self.s.doc['extras']['worldBounds']
            exterior=(xz[:,0]<west-TILE)|(xz[:,0]>east+TILE)|(xz[:,1]<north-TILE)|(xz[:,1]>south+TILE)
            ids[exterior]=np.floor_divide(ids[exterior],7)*7+3
            groups=ids[:,0]*10000+ids[:,1]+5000
            for val,indices in chunk_cells(groups):
                cell=(val//10000,val%10000-5000)
                self.spool(cell,mat,batch[indices])
    def make_primitive(self,vertices,tri,mat,name):
        v,t=tight(vertices,tri)
        v[:,3:6]=repair_normals(v[:,:3],v[:,3:6],t)
        lo=v[:,:3].min(axis=0);hi=v[:,:3].max(axis=0);center=(hi+lo)*.5;size=(hi-lo)
        gid=(self.primitive_count if self.payload_only else self.studio.mesh(v,t,mat,center,name));self.primitive_count+=1
        # Position precision is at worst width/65535 and UV precision is float32.
        qpos=np.rint((v[:,:3]-lo)/np.maximum(size,1e-9)*65535).clip(0,65535).astype('<u2')
        norm=np.rint(unit_norm(v[:,3:6])*127).clip(-127,127).astype('i1')
        cols=(np.clip(srgb(v[:,RGB])*255+.5,0,255)).astype('u1')
        uvflag=self.material_defs[mat].get('texture') is not None
        colorflag=not np.all(cols==255)
        flag=int(uvflag)+2*int(colorflag)
        header=struct.pack('<IHHB3x3f3f',mat,len(v),len(t),flag,*size,*center)
        raw=header+qpos.tobytes()+norm.tobytes()
        if uvflag:raw+=v[:,6:8].astype('<f4').tobytes()
        if colorflag:raw+=cols.tobytes()
        raw+=t.tobytes()
        self.account['uniquePackedTriangles']+=len(t)
        return gid,raw,center
    def templates(self,geom_id,attrs,tri,mat,stem,stem_axis,neg,name):
        key=(geom_id,mat,len(tri),int(tri[0,0]),int(tri[-1,-1]),float(stem),neg)
        if key in self.template_cache:return self.template_cache[key]
        if stem_axis is not None and abs(stem-1)>1e-6:
            attrs=attrs.copy();attrs[:,:3]=stem_axis+(attrs[:,:3]-stem_axis)*stem
        # Mirrored instances use a positive-scale native clone of a mirrored base.
        if neg:
            attrs=attrs.copy();attrs[:,0]*=-1;attrs[:,3]*=-1;tri=tri[:,[0,2,1]]
        parts=[]
        for start in range(0,len(tri),FACE_CAP):
            gid,raw,center=self.make_primitive(attrs,tri[start:start+FACE_CAP],mat,name)
            tid=len(self.prototypes);self.blob('m_'+str(tid),raw)
            self.prototypes[tid]=(gid,center,mat)
            self.account['templateTriangles']+=len(tri[start:start+FACE_CAP]);parts.append(tid)
        self.template_cache[key]=parts;return parts
    def collect(self):
        for oi,o in enumerate(self.s.doc['objects']):
            gidx=o['geometry'];g=self.s.geometries[gidx];base=np.array(o['matrix'],dtype='f4').reshape(4,4).T
            inst=o.get('instances');count=(g.get('index') or g['position'])['count']
            if not count:continue
            groups=g.get('groups') or [dict(start=0,count=count,materialIndex=0)]
            mats=o['materials']
            if inst:
                matrices=(base@record_array(self.s,inst['matrices']).reshape(-1,4,4).transpose(0,2,1))
                colors=record_array(self.s,inst['colors']) if inst.get('colors') else np.ones((len(matrices),3),dtype='f4')
                thickness=record_array(self.s,inst['stemScale']).ravel() if inst.get('stemScale') else np.ones(len(matrices))
            for gi,group in enumerate(groups):
                if not group['count']:continue
                mid=mats[group.get('materialIndex',0)] if len(mats)>1 else mats[0]
                material=self.s.materials[mid]
                attrs,tri=readers(self.s,g,group,material)
                if not len(tri):continue
                self.account['sourcePlacedTriangles']+=len(tri)*(len(matrices) if inst else 1)
                if inst:
                    stem_axis=record_array(self.s,g['stemAxis']) if g.get('stemAxis') else None
                    for mx,tint,thick in zip(matrices,colors,thickness):
                        if abs(np.linalg.det(mx[:3,:3]))<1e-10:
                            self.account['degenerateInstances']+=1;continue
                        neg=np.linalg.det(mx[:3,:3])<0
                        stem=round(float(thick)*16)/16 if stem_axis is not None else 1
                        protos=self.templates((gidx,gi),attrs,tri,mid,stem,stem_axis,neg,o['name'])
                        if neg:mx=mx.copy();mx[:,0]*=-1
                        cm=point_cell(mx[:3,3]);self.account['placedInstances']+=1
                        for tid in protos:
                            gid,center,mid=self.prototypes[tid];xf=mx.copy();xf[:3,3]=mx[:3,:3]@center+mx[:3,3]
                            if not self.payload_only:self.studio.nodes[cm].append((gid,xf,self.studio.tinted(mid,tint)))
                            tint8=np.uint8(np.clip(srgb(tint)*255+.5,0,255))
                            self.instance_nodes[cm].append(struct.pack('<I12f3Bx',tid,*xf[:3,:].ravel(),*tint8))
                else:
                    world=transform(attrs,base,1);neg=np.linalg.det(base[:3,:3])<0
                    if neg:tri=tri[:,[0,2,1]]
                    for j in range(0,len(tri),60000):self.disperse(world[tri[j:j+60000]],mid)
            if oi%1000==999:print('Spatialized',oi+1,'objects',flush=True)
    def finalize(self):
        cells=sorted(self.sections.keys()|self.instance_nodes.keys())
        for ci,cell in enumerate(cells):
            runs=self.sections.get(cell,[]);items=[]
            if runs:
                grouped=collections.defaultdict(list)
                for mat,off,num in runs:grouped[mat].append((off,num))
                fn=self.temp/('%d_%d.raw'%cell);source=np.memmap(fn,dtype='<f4',mode='r')
                for mat,records in sorted(grouped.items()):
                    arr=np.concatenate([source[off//4:off//4+n*33] for off,n in records]).reshape(-1,3,11)
                    for start in range(0,len(arr),FACE_CAP):
                        src=arr[start:start+FACE_CAP].reshape(-1,11)
                        v,idx=np.unique(src,axis=0,return_inverse=True)
                        gid,raw,center=self.make_primitive(v,idx.reshape(-1,3),mat,'Campus %d %d · %s'%(*cell,self.s.materials[mat]['name']))
                        mx=np.identity(4);mx[:3,3]=center
                        if not self.payload_only:self.studio.nodes[cell].append((gid,mx,mat))
                        items.append(raw)
                        self.account['placedStaticTriangles']+=len(src)//3
                del source;fn.unlink()
            ins=self.instance_nodes.get(cell,[])
            packet=struct.pack('<4sII',b'HSV1',len(items),len(ins))+b''.join(items)+b''.join(ins)
            key=cell_key(*cell)
            self.blob(key,packet);self.cell_defs[key]=True
            self.stats_by_cell[key]=[len(items),len(ins)]
            if ci%200==199:print('Encoded cell',ci+1,'of',len(cells),flush=True)
        if not self.payload_only:
            self.studio.finish()
            from studio_materials import apply_material_details
            apply_material_details(self.s,self.out)
        catalog={'version':1,'metresPerStud':.28,'cellSize':TILE,'materials':self.material_defs,
                 'images':self.texture_defs,'cells':self.cell_defs}
        raw=json.dumps(catalog,ensure_ascii=True,separators=(',',':')).encode();self.blob('catalog',raw)
        result={'version':1,'input':self.s.doc.get('stats',{}),'cells':len(cells),'uniqueMeshes':self.primitive_count,
                'sharedTemplates':len(self.prototypes),'partsByTile':self.stats_by_cell,**self.account}
        json_write(self.out/'geometry-report.json',result)
        print(json.dumps({k:v for k,v in result.items() if k!='partsByTile'},indent=2),flush=True)

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('capture',type=Path);p.add_argument('output',type=Path)
    p.add_argument('--manifest',default='scene.json');p.add_argument('--base-for',type=Path,help='Build runtime base cells against this full export’s materials/textures');args=p.parse_args()
    capture=Capture.__new__(Capture);capture.root=args.capture
    capture.doc=json.loads((args.capture/args.manifest).read_text());capture.binary=np.memmap(args.capture/'geometry.bin',mode='r',dtype=np.uint8)
    capture.materials=capture.doc['materials'];capture.geometries=capture.doc['geometries']
    args.output.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=args.output,prefix='.sort-') as temp:
        builder=Builder(capture,args.output,Path(temp))
        if args.base_for:
            builder.payload_only=True
            catalog_file=args.base_for/'payload'/'catalog.zst'
            catalog=json.loads(zstd.ZstdDecompressor().decompress(catalog_file.read_bytes()))
            builder.material_defs=catalog['materials'][:len(capture.materials)]
            builder.texture_defs=catalog['images']
        else:builder.textures()
        builder.collect();builder.finalize()
if __name__=='__main__':main()
