"""Build the downloadable campus survey workspace with Blender 4.3+.
Run with blender -b -t 4 -P tools/blender-lidar.py -- --help.
"""
import argparse
from base64 import b64decode
import json
import math
from pathlib import Path
import subprocess
import sys

import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--cache', type=Path, default=Path('/tmp/harvard-lidar'))
parser.add_argument('--output', type=Path, default=ROOT/'research/harvard-lidar.blend')
parser.add_argument('--spacing', type=float, default=.85, help='Horizontal metres per laser display cell')
parser.add_argument('--report', type=Path, default=ROOT/'research/lidar-roofs.json')
parser.add_argument('--samples', type=Path, help='Roof intersections written by the audit; defaults to CACHE/residuals')
parser.add_argument('--render', type=Path, help='Directory for twelve comparison renders')
parser.add_argument('--model-preview', action='store_true', help='Test geometry before measurement data is available')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
world = json.loads((ROOT/'assets/world.json').read_text())
subjects = json.loads((args.cache/'subjects.json').read_text())
triangles = np.memmap(ROOT/'assets/structures.bin', '<f4', 'r').reshape(-1, 3)
context = json.loads(subprocess.check_output(['node', str(ROOT/'tools/blender-yard-context.mjs')]))
yard_names = {item['place'] for item in json.loads((ROOT/'research/campus-elevations.json').read_text())
              if item['group'] == 'Harvard Yard'}
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.name = 'Harvard | Cambridge survey and laser returns'
scene.unit_settings.system = 'METRIC'
scene.unit_settings.length_unit = 'METERS'
scene['origin_longitude'] = world['meta']['origin'][0]
scene['origin_latitude'] = world['meta']['origin'][1]
scene['coordinates'] = 'Metres east, north, NAVD88 orthometric elevation. Horizontal axes match the local simulator grid.'
scene['lidar_display_grid_m'] = args.spacing
if args.spacing <= 0: raise ValueError('Display cell size must be positive')
scene['city_source'] = 'https://www.cambridgema.gov/gis/3d/3ddata/scenelayerpackage'
scene['lidar_source'] = 'USGS Central/Eastern Massachusetts 2021 B21'
scene['aerial_source'] = 'MassGIS 2025 spring aerial; ArcGIS item a3bbd504c80746ac9aedc7b5ca4e0d00'


def collection(name, parent=None):
    result = bpy.data.collections.new(name)
    (parent or scene.collection).children.link(result)
    return result


def material(name, rgb):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*rgb, 1)
    shader.inputs['Roughness'].default_value = .84
    return mat


def mesh_object(name, verts, faces, owner):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    owner.objects.link(obj)
    return obj


def model_xyz(x, south, elevation):
    return np.stack([x, -south, elevation], axis=-1)


def height(x, south):
    terrain = world['terrain']
    west,north,east,south_limit = terrain['bounds']
    nx,ny = terrain['width'],terrain['height']
    u = np.clip((np.asarray(x)-west)/(east-west)*nx-.5, 0, nx-1)
    v = np.clip((np.asarray(south)-north)/(south_limit-north)*ny-.5, 0, ny-1)
    ix,iz = u.astype(int),v.astype(int)
    jx,jz = np.minimum(ix+1,nx-1),np.minimum(iz+1,ny-1)
    a,b = u-ix,v-iz
    dtm = np.array(terrain['values']).reshape(ny,nx)
    return (1-b)*((1-a)*dtm[iz,ix]+a*dtm[iz,jx])+b*((1-a)*dtm[jz,ix]+a*dtm[jz,jx])


def region(subject):
    if subject in yard_names: return 'Harvard Yard'
    if subject in ['Cabot House','Currier House','Pforzheimer House']: return 'Radcliffe Quad'
    return 'River Houses'


city = collection('Cambridge | municipal building shells')
laser = collection('USGS | measured roof returns')
fits = collection('Simulator | fitted roof details')
photo_details = collection('Simulator | photographed architectural details')
refs = collection('Site references | library, gates and aerial')
views = collection('Cameras and lighting')
roots = {key:{name:collection(name+' | '+key, root) for name in ('Harvard Yard','River Houses','Radcliffe Quad')}
         for key,root in [('City',city),('Laser',laser),('Fit',fits)]}
owners = {key:{} for key in roots}
def subject_collection(key, name):
    if name not in owners[key]:
        owners[key][name] = collection(name+' | '+key, roots[key][region(name)])
    return owners[key][name]


stone = material('Survey walls | limestone', (.60,.46,.31))
slate = material('Survey roofs | slate', (.115,.16,.22))
soffit = material('Survey undersides', (.21,.21,.205))
reference_mat = material('Architectural reference | sandstone', (.51,.34,.21))
iron = material('Fence alignment | dark bronze', (.24,.12,.07))
fitted_mat = material('Laser-fitted rooftop geometry | copper', (.56,.24,.08))
scan_palette = [
    ('below',material('Laser | more than 0.75 m below city roof', (.13,.28,.88))),
    ('close',material('Laser | within 0.75 m of city roof', (.05,.80,.62))),
    ('above',material('Laser | more than 0.75 m above city roof', (1.00,.21,.035))),
]


def point_style(mat):
    """Represent actual mesh vertices as small instanced icosahedral survey markers."""
    tree = bpy.data.node_groups.new('Return markers | '+mat.name, 'GeometryNodeTree')
    tree.interface.new_socket(name='Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    tree.interface.new_socket(name='Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    n,l = tree.nodes,tree.links
    source,target = n.new('NodeGroupInput'),n.new('NodeGroupOutput')
    sphere = n.new('GeometryNodeMeshIcoSphere')
    sphere.inputs['Radius'].default_value = .28
    sphere.inputs['Subdivisions'].default_value = 1
    assign = n.new('GeometryNodeSetMaterial')
    assign.inputs['Material'].default_value=mat
    instances = n.new('GeometryNodeInstanceOnPoints')
    l.new(sphere.outputs['Mesh'],assign.inputs['Geometry'])
    l.new(assign.outputs['Geometry'],instances.inputs['Instance'])
    l.new(source.outputs['Geometry'],instances.inputs['Points'])
    l.new(instances.outputs['Instances'],target.inputs['Geometry'])
    return tree


point_styles = [point_style(mat) for _,mat in scan_palette]
bounds = {}
baselines = {}
city_buildings = {building['id']: building for building in world['buildings']}
num_records = num_shells = num_returns = raw_returns = 0
sample_counts = {}
corrected_sources=[]
playable_ids={'318-24','318-13','437-1','437-3','437-9','437-12'}
def isolate_source(obj,record,names):
    name='Municipal source | '+record
    source=bpy.data.collections.get(name)
    if source is None:
        source=collection(name,subject_collection('City',names[0]))
        for extra in names[1:]:subject_collection('City',extra).children.link(source)
        corrected_sources.append(source)
    for parent in tuple(obj.users_collection):parent.objects.unlink(obj)
    source.objects.link(obj)

ridge_shells=0
def js_data(path, declaration):
    if not path.is_file(): return {}
    return json.loads(path.read_text().split('export const '+declaration+'=',1)[1].strip().removesuffix(';'))
ridges=js_data(ROOT/'src/lidar-ridge-data.js','lidarRidges')
widener_file=args.cache/'widener-corrected.bin'
subprocess.run(['node',str(ROOT/'tools/check-widener-lidar.mjs'),str(widener_file)],check=True)
widener_triangles=np.fromfile(widener_file,dtype='<f4').reshape(-1,3,3)

def city_geometry(title,tri,base,owner):
    p=model_xyz(tri[:,:,0],tri[:,:,2],tri[:,:,1]+base)
    unique,inv=np.unique(p.reshape(-1,3),axis=0,return_inverse=True)
    obj=mesh_object(title,unique,inv.reshape(-1,3),owner)
    for mat in [stone,slate,soffit]: obj.data.materials.append(mat)
    cross=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
    # Winding varies in the original municipal surface. Classify undersides
    # and roofs by local elevation and steepness together.
    nz=np.abs(cross[:,2])/np.maximum(1e-9,np.linalg.norm(cross,axis=1))
    tilted=nz>.26
    idx=np.select([tilted & (tri[:,:,1].mean(axis=1)<.20),tilted],[2,1],default=0).astype('i')
    obj.data.polygons.foreach_set('material_index',idx)
    return obj,unique,inv

# Per-object formal conversion and subsequent campus registration come from
# the same fit as the residuals, including for objects with no usable returns.
survey = json.loads(args.report.read_text()) if args.report.is_file() else {}
if not survey and not args.model_preview:
    raise ValueError('The building registration report is required')
registration=survey.get('registration',{})
for key in ('verticalAddToModelM','xAddToScanM','zAddToScanM'):
    if key in registration: scene[key]=registration[key]
print('Preparing Blender model from',len(subjects),'subject records',flush=True)
for record, names in subjects.items():
    measured = (args.samples or args.cache/'residuals')/(record+'.npz')
    cloud = np.load(measured) if measured.is_file() else None
    shells = [(i,world['meshes'][i]) for i in city_buildings[record]['meshes']]
    for i,model in shells:
        record_data=survey.get('buildings',{}).get(record,{})
        registration_data=next((item for item in record_data.get('meshes',[]) if item['mesh']==i),None)
        if registration_data is None and not args.model_preview:
            raise ValueError(f'Missing vertical registration for {record}, scene mesh {i}')
        base=registration_data['registeredBaseM'] if registration_data else model['ground']
        baselines.setdefault(record,{})[i] = base
        start,n = model['start'],model['count']
        tri = np.asarray(triangles[start:start+n]).reshape(-1,3,3)
        title = (model.get('name') or names[0])+' | '+record
        obj,unique,inv=city_geometry(title,tri,base,subject_collection('City',names[0]))
        for extra in names[1:]:
            subject_collection('City',extra).objects.link(obj)
        obj['cambridge_id']=record; obj['city_object_id']=model['objectId']; obj['world_mesh_index']=i
        obj['city_ground_native_m']=model['ground']; obj['registered_base_m']=base
        if registration_data: obj['formal_base_navd88_m']=registration_data['formalNavd88BaseM']
        if record in ridges or record=='318-24':
            repaired=widener_triangles if record=='318-24' else tri
            name=' | corrected light courts' if record=='318-24' else ' | corrected ridge'
            fit,fu,fi=city_geometry(title+name,repaired,base,subject_collection('Fit',names[0]))
            tags=np.floor(repaired.reshape(-1,3).astype('f8')*100+.5).astype('i')
            displacement=np.zeros(len(fu),'f')
            for ridge in ridges.get(record,[]):
                for v in ridge['vertices']:
                    wanted=np.floor(np.array(v)*100+.5).astype('i')
                    displacement[fi[np.all(tags==wanted,axis=1)]]=ridge['delta']
            if np.any(displacement):
                fu[:,2]+=displacement
                fit.data.vertices.foreach_set('co',fu.astype('f').ravel());fit.data.update()
                attr=fit.data.attributes.new('lidar_ridge_displacement_m','FLOAT','POINT')
                attr.data.foreach_set('value',displacement)
                ridge_shells+=1
            if record=='318-24' or np.any(displacement):
                for extra in names[1:]:subject_collection('Fit',extra).objects.link(fit)
                if record not in playable_ids: isolate_source(obj,record,names)
                if record in playable_ids:
                    # The complete game surface already incorporates this correction.
                    # Store the isolated survey fix as an optional clean inspection mesh.
                    ref=collection('Isolated roof repair | '+record,subject_collection('Fit',names[0]))
                    for parent in tuple(fit.users_collection):parent.objects.unlink(fit)
                    ref.objects.link(fit);corrected_sources.append(ref)
                fit['cambridge_id']=record;fit['source_world_mesh_index']=i
                if record=='318-24':fit['widener_corrected_courts']=True
            else:
                unused=fit.data
                bpy.data.objects.remove(fit,do_unlink=True)
                bpy.data.meshes.remove(unused)
        if record in playable_ids: isolate_source(obj,record,names)
        for subject in names:
            bounds.setdefault(subject,[]).append(np.array([unique.min(axis=0),unique.max(axis=0)]))
        num_shells+=1
    if not shells: continue
    num_records+=1
    if cloud is None or not len(cloud['scan']): continue
    x,s,elev,roof = [cloud[k] for k in ('x','z','scan','roof')]
    keep = np.flatnonzero((cloud['classification']==6)&np.isfinite(x)&np.isfinite(s)&np.isfinite(elev)&np.isfinite(roof))
    raw_returns += len(keep)
    cell = np.floor(np.column_stack((x[keep],s[keep]))/args.spacing).astype(np.int32)
    # Nearest measured return to the cell centre; no interpolated point coordinates.
    delta = np.column_stack((x[keep],s[keep]))/args.spacing-cell-.5
    ordered = np.argsort((delta**2).sum(axis=1),kind='stable')
    _,first = np.unique(cell[ordered],axis=0,return_index=True)
    keep = keep[ordered[first]]
    sample_counts[record] = int(len(keep))
    dz = elev[keep]-roof[keep]
    for j,mask in enumerate([dz<-.75,np.abs(dz)<=.75,dz>.75]):
        subset = keep[mask]
        if not len(subset):continue
        label,mat=scan_palette[j]
        obj = mesh_object(record+' | returns '+label,model_xyz(x[subset],s[subset],elev[subset]),[],
                          subject_collection('Laser',names[0]))
        for extra in names[1:]:
            subject_collection('Laser',extra).objects.link(obj)
        obj['cambridge_id']=record
        obj.data.materials.append(mat)
        fields=[('city_roof_registered_m',roof[subset]),('scan_minus_city_m',dz[mask]),
                ('source_x_east_m',cloud['sourceX'][subset]),('source_z_south_m',cloud['sourceZ'][subset])]
        if 'renderRoof' in cloud:
            repaired=cloud['renderRoof'][subset]
            fields.extend([('corrected_roof_registered_m',repaired),('scan_minus_corrected_m',elev[subset]-repaired)])
        for field,values in fields:
            attr=obj.data.attributes.new(field,'FLOAT','POINT')
            attr.data.foreach_set('value',values.astype('f'))
        for field in ('return_number','number_of_returns'):
            attr=obj.data.attributes.new(field,'INT','POINT')
            attr.data.foreach_set('value',cloud[field][subset].astype('i'))
        obj['las_classification']=6
        mod=obj.modifiers.new('Display original returns','NODES')
        mod.node_group=point_styles[j]
        num_returns+=len(subset)
    cloud.close()

if not args.model_preview and num_returns==0:
    raise RuntimeError('No registered laser returns; run LiDAR acquisition and roof audit first.')

# Runtime fitted rooftop elements have the browser's per-building base removed.
# Apply the same registered city base as the shell before bringing them into view.
forms_file = ROOT/'src/lidar-roof-data.js'
num_fits = 0
if forms_file.is_file():
    forms = js_data(forms_file,'lidarRoofForms')
    for record, items in forms.items():
        if record not in subjects: continue
        names=subjects[record]
        sample_path=(args.samples or args.cache/'residuals')/(record+'.npz')
        for number,item in enumerate(items,1):
            ring=np.array(item['ring'])
            if ring.shape!=(4,4): raise ValueError(f'Invalid fitted roof polygon on {record}')
            bases=baselines[record]
            if len(bases)==1:
                base=next(iter(bases.values()))
            else:
                # Nearby traced roofs identify the component shell below the fit.
                with np.load(sample_path) as traces:
                    idx=np.flatnonzero(np.isfinite(traces['roof']))
                    centre=ring[:,:2].mean(axis=0)
                    dist=(traces['x'][idx]-centre[0])**2+(traces['z'][idx]-centre[1])**2
                    base=bases[int(traces['mesh'][idx[np.argmin(dist)]])]
            faces=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
            vertices=np.vstack([model_xyz(ring[:,0],ring[:,1],ring[:,i]+base) for i in (2,3)])
            obj=mesh_object(f'{record} | fitted roof {number}',vertices,faces,subject_collection('Fit',names[0]))
            for extra in names[1:]: subject_collection('Fit',extra).objects.link(obj)
            obj.data.materials.append(fitted_mat)
            obj['cambridge_id']=record
            obj['training_returns']=item['training'];obj['independent_returns']=item['holdout']
            obj['previous_mean_abs_error_m']=item['before'];obj['fitted_mean_abs_error_m']=item['after']
            num_fits+=1
scene['fitted_roof_elements']=num_fits
scene['shells_with_fitted_ridges']=ridge_shells

# Physical details from the game retain their original UVs and packed diffuse
# crops. Keep this layer independently selectable for comparisons with the survey.
detail_groups={}
detail_materials={}
def game_material(file):
    if file in detail_materials: return detail_materials[file]
    mat=material('Game | '+(Path(file).stem if file else 'solid tints'),(.68,.63,.54))
    graph=mat.node_tree
    bsdf=graph.nodes.get('Principled BSDF')
    tint=graph.nodes.new('ShaderNodeVertexColor');tint.layer_name='tint'
    if file:
        image=graph.nodes.new('ShaderNodeTexImage')
        image.image=bpy.data.images.load(str(ROOT/file),check_existing=True)
        image.image.pack()
        multiply=graph.nodes.new('ShaderNodeMixRGB');multiply.blend_type='MULTIPLY'
        multiply.inputs[0].default_value=1
        graph.links.new(tint.outputs['Color'],multiply.inputs[1])
        graph.links.new(image.outputs['Color'],multiply.inputs[2])
        graph.links.new(multiply.outputs[0],bsdf.inputs['Base Color'])
        graph.links.new(image.outputs['Alpha'],bsdf.inputs['Alpha'])
    else: graph.links.new(tint.outputs['Color'],bsdf.inputs['Base Color'])
    detail_materials[file]=mat
    return mat

details=json.loads(subprocess.check_output(['node',str(ROOT/'tools/blender-photo-details.mjs')]))
for detail in details:
    bid=detail['id']; subject=subjects[bid][0]
    if subject not in detail_groups: detail_groups[subject]=collection(subject+' | game detail',photo_details)
    game=np.frombuffer(b64decode(detail['positions']),dtype='<f4').reshape(-1,3)
    # Named principal hall here; a tower may also own a separate minor mesh.
    main=max(baselines[bid],key=lambda i:world['meshes'][i]['count'])
    base=baselines[bid][main]
    xyz=model_xyz(game[:,0],game[:,2],game[:,1]+base)
    unique,inv=np.unique(xyz,axis=0,return_inverse=True)
    obj=mesh_object(detail['name']+' | '+bid,unique,inv.reshape(-1,3),detail_groups[subject])
    obj['cambridge_id']=bid;obj['source']='Game reconstruction using survey geometry and photographic reference.'
    obj.data.materials.append(game_material(detail['image']))
    colors=np.frombuffer(b64decode(detail['tint']),dtype='u1').reshape(-1,3).astype('f')/255
    rgba=np.column_stack((colors,np.ones(len(colors),'f')))
    attr=obj.data.color_attributes.new(name='tint',type='BYTE_COLOR',domain='CORNER')
    attr.data.foreach_set('color_srgb',rgba.ravel())
    if detail['uv']:
        uv=np.frombuffer(b64decode(detail['uv']),dtype='<f4')
        obj.data.uv_layers.new(name='Photographic UV').data.foreach_set('uv',uv)
# Photo-identified castwork and roof ornament authored in Blender for this revision.
sys.path.insert(0,str(ROOT/'tools'))
from blender_river_ornaments import add_river_ornaments
main_bases={record:bases[max(bases,key=lambda i:world['meshes'][i]['count'])] for record,bases in baselines.items()}
scene['photo_ornaments']=add_river_ornaments(detail_groups,main_bases)
scene['photo_detail_subjects']=len(detail_groups)
scene['photo_detail_triangles']=sum(len(obj.data.polygons) for cols in detail_groups.values() for obj in cols.objects)

pusey = collection('Pusey Library | underground architecture',refs)
for item in context['pusey']:
    xyz=np.asarray(item['vertices']).reshape(-1,3)
    # Flat relative game datum is registered once per independent assembly.
    base=float(height(xyz[:,0].mean(),xyz[:,2].mean()))
    pp=model_xyz(xyz[:,0],xyz[:,2],xyz[:,1]+base)
    unique,inv=np.unique(pp.round(4),axis=0,return_inverse=True)
    obj=mesh_object(item['name'],unique,inv[np.asarray(item['indices']).reshape(-1,3)],pusey)
    obj.data.materials.append(reference_mat)
    obj['source']='Simulator model based on Cambridge street survey and 1976 architectural plan; underground depths reconstructed.'
    bounds.setdefault('Pusey Library',[]).append(np.array([pp.min(axis=0),pp.max(axis=0)]))

alignment=collection('Yard fences and gates | plan references',refs)
for section in context['perimeterSections']:
    line=section['line']
    curve=bpy.data.curves.new(section['name'],'CURVE');curve.dimensions='3D';curve.bevel_depth=.095;curve.bevel_resolution=0
    path=curve.splines.new('POLY');path.points.add(len(line)-1)
    for node,(x,s) in zip(path.points,line):node.co=(x,-s,float(height(x,s))+.18,1)
    obj=bpy.data.objects.new(section['name']+' | survey line',curve);alignment.objects.link(obj);obj.data.materials.append(iron)
    for name,x,s,width,style,is_open in section.get('gates',[]):
        marker=bpy.data.objects.new(name,None);alignment.objects.link(marker)
        marker.empty_display_type='CIRCLE';marker.empty_display_size=width/2
        marker.location=(x,-s,float(height(x,s))+.28)
        marker['simulated_open']=is_open;marker['opening_width_m']=width;marker['gate_style']=style
j=context['johnston'];marker=bpy.data.objects.new(j['name'],None);alignment.objects.link(marker);marker.empty_display_type='CIRCLE';marker.empty_display_size=3.5
marker.location=(j['x'],-j['z'],float(height(j['x'],j['z']))+.28)

# Drape the actual aerial on the same reduced 65×65 terrain grid. Hide it from
# the clean survey renders. It remains packed for optional material-preview use.
ortho=collection('2025 MassGIS aerial | optional ground context',refs)
terrain=world['terrain'];west,north,east,south=terrain['bounds'];nx,ny=terrain['width'],terrain['height']
xx,ss=np.meshgrid(np.linspace(west,east,nx+2),np.linspace(north,south,ny+2))
pp=model_xyz(xx.ravel(),ss.ravel(),height(xx,ss).ravel()-.12)
faces=[(i,i+nx+2,i+nx+3,i+1) for iz in range(ny+1) for ix in range(nx+1) for i in [iz*(nx+2)+ix]]
surface=mesh_object('Spring 2025 orthophoto | MassGIS',pp,faces,ortho)
ortho_mat=material('MassGIS imagery | packed color aerial',(.18,.22,.17))
texture=ortho_mat.node_tree.nodes.new('ShaderNodeTexImage');texture.image=bpy.data.images.load(str(ROOT/'assets/ground.jpg'));texture.image.pack()
ortho_mat.node_tree.links.new(texture.outputs['Color'],ortho_mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
surface.data.materials.append(ortho_mat)
uv=np.column_stack(((pp[:,0]-west)/(east-west),(pp[:,1]+south)/(south-north)))
indices=np.empty(len(surface.data.loops),dtype='i');surface.data.loops.foreach_get('vertex_index',indices)
surface.data.uv_layers.new(name='Georeferenced imagery').data.foreach_set('uv',uv[indices].astype('f').ravel())
ortho.hide_render=True
# Ground can obscure Pusey's below-grade surfaces; it starts off in every layer.


def make_camera(name,bbox,direction=(.72,-1.08,.83),margin=1.11):
    lo,hi=bbox
    centre=Vector((lo+hi)/2)
    extent=max(np.linalg.norm(hi-lo),30.)
    direction=Vector(direction).normalized()
    cam=bpy.data.cameras.new(name);cam.type='ORTHO';camera=bpy.data.objects.new(name,cam);views.objects.link(camera)
    camera.location=centre+direction*max(160,extent*1.6)
    camera.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler()
    q=camera.rotation_euler.to_quaternion().inverted()
    projected=[q @ (Vector((x,y,z))-centre) for x in (lo[0],hi[0]) for y in (lo[1],hi[1]) for z in (lo[2],hi[2])]
    ratio=1.6
    cam.ortho_scale=max((max(p.x for p in projected)-min(p.x for p in projected))*margin,
                        (max(p.y for p in projected)-min(p.y for p in projected))*ratio*margin,30.)
    cam.clip_start=.05;cam.clip_end=5000
    return camera


def encompass(boxes):
    boxes=np.asarray(boxes).reshape(-1,2,3)
    return np.array([boxes[:,0].min(axis=0),boxes[:,1].max(axis=0)])


# Widener's principal approach faces north across Tercentenary Theatre.
directions={'Widener Library':(.78,1.14,.77),'Memorial Church':(-1.12,-.57,.68),
            'Houghton Library':(.65,-1.03,.68)}
cameras={name:make_camera(name+' | oblique',encompass(boxes),directions.get(name,(.72,-1.08,.83)))
         for name,boxes in sorted(bounds.items())}
for name,camera in cameras.items():
    ids=[bid for bid,names in subjects.items() if name in names]
    camera['subject']=name
    camera['footprint_ids']=', '.join(ids)
    camera['displayed_laser_returns']=sum(sample_counts.get(bid,0) for bid in ids)
for name in ('Harvard Yard','River Houses','Radcliffe Quad'):
    ext=encompass([box for who,boxes in bounds.items() if region(who)==name for box in boxes])
    cameras[name]=make_camera(name+' | overview',ext)
scene.camera=cameras['Harvard Yard']
world_mat=bpy.data.worlds.new('Soft daylight');world_mat.use_nodes=True
world_mat.node_tree.nodes.get('Background').inputs[0].default_value=(.60,.68,.77,1)
world_mat.node_tree.nodes.get('Background').inputs[1].default_value=.8
scene.world=world_mat
sun_data=bpy.data.lights.new('Directional daylight','SUN');sun_data.energy=2.2;sun_data.angle=math.radians(14)
sun=bpy.data.objects.new('Sun | southwest',sun_data);views.objects.link(sun)
sun.rotation_euler=Vector((.45,.55,-.80)).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False;scene.cycles.max_bounces=3
scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage=960,600,100
scene.view_settings.view_transform='AgX'
scene.render.film_transparent=True


def layer_node(view_layer, col):
    def visit(node):
        if node.collection==col:return node
        return next((hit for child in node.children if (hit:=visit(child))),None)
    return visit(view_layer.layer_collection)


model_layer=scene.view_layers[0];model_layer.name='City model'
overlay=scene.view_layers.new('Laser on city')
laser_layer=scene.view_layers.new('Laser returns')
game_layer=scene.view_layers.new('Photo details on city')
for layer in scene.view_layers:
    layer_node(layer,ortho).exclude=True
    layer_node(layer,photo_details).exclude=(layer!=game_layer)
layer_node(game_layer,laser).exclude=True
layer_node(model_layer,laser).exclude=True
layer_node(model_layer,fits).exclude=True
layer_node(overlay,fits).exclude=True
layer_node(laser_layer,city).exclude=True
layer_node(laser_layer,fits).exclude=True
layer_node(laser_layer,refs).exclude=True
def exclude_source_shells(layer):
    def visit(node):
        if node.collection in corrected_sources:
            node.exclude=True
        else:
            for child in node.children: visit(child)
    visit(layer.layer_collection)
exclude_source_shells(game_layer)
scene.render.use_single_layer=True
bpy.context.window.view_layer=overlay
bbox=encompass([box for who,boxes in bounds.items() if region(who)=='Harvard Yard' for box in boxes])
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.region_3d.view_location=Vector(bbox.mean(axis=0))
        space.region_3d.view_distance=420;space.clip_end=6000
        space.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
        space.region_3d.view_perspective='ORTHO'
        space.shading.color_type='MATERIAL'
        space.overlay.show_floor=False;space.overlay.show_axis_x=False;space.overlay.show_axis_y=False
        space.overlay.show_extras=False  # hide camera wires and gate markers until requested

scene['surface_record_count']=num_records
scene['city_mesh_count']=num_shells
scene['city_records_with_displayed_returns']=sum(n>0 for n in sample_counts.values())
scene['laser_display_samples']=num_returns
scene['laser_comparable_samples_before_display_thinning']=raw_returns
info=bpy.data.texts.new('READ ME | Harvard survey')
info.write("""HARVARD CAMPUS SURVEY STUDY

Switch view layers in the upper-right corner: City model, Laser on city, Laser returns,
or Photo details on city. The fourth adds photographed landmark and House
geometry from the browser game, with packed diffuse materials.
Use Material Preview or Rendered shading to see the photographic finishes.
The named cameras frame each Yard site and House. In the Outliner select a camera,
then press Ctrl–Numpad 0. Numpad 0 toggles the active camera view. Select a building
and press Numpad . to orbit it. The optional aerial collection is excluded
initially; enable it in a view layer and switch to Material Preview to see it.
Each subject camera's custom properties list the included city footprint IDs
and the number of displayed laser points.
The Overlays > Extras switch displays the Yard gate station circles.

The editable city shells come from Cambridge GIS. Each object has its original
city object ID, formal datum conversion and registered base in Custom Properties.
The registration applies a fitted campus-wide vertical translation to the mapped
city roofs, plus horizontal shifts to scan XY. Translation parameters are
stored in Scene Custom Properties. Each measurement
vertex is a class 6 (building) USGS 2021 return in the local horizontal grid and NAVD88
metres. Geometry Nodes displays it as a small marker. The point attributes give
the original source_x_east_m and source_z_south_m, city_roof_registered_m, and
scan_minus_city_m. Laser elevations themselves are unshifted. Teal falls within
0.75 m of the local
city roof; orange is higher and blue is lower. Markers are thinned by horizontal
cell for legibility. They do not include every original LiDAR point. Disagreement
can also indicate foliage, sampling at an edge, a datum or model discrepancy,
or a change between surveys. It does not establish that a building changed.

The underground Pusey Library is represented by its documented entry and planted
lightwell. Its depths are reconstructed. The fence lines and gate positions are
plan references. The packed 2025 aerial and terrain context are from MassGIS.
Coordinates are Blender metres east, north and up; the game uses east, up and
south. The authoring scene preserves absolute NAVD88 heights. The browser uses
local building bases for its walkable ground.

Source notes and build commands: research/harvard-lidar-blender.md
""")
args.output.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()),compress=True)
print(f'Saved {num_shells} shell objects, {num_records} city records, {num_returns:,} displayed laser samples, {len(cameras)} cameras',flush=True)
if args.render:
    args.render.mkdir(parents=True,exist_ok=True)
    for subject in ('Kirkland House','Harvard Yard','Widener Library'):
        scene.camera=cameras[subject]
        # Isolate the subject for the comparison plate; the saved authoring
        # scene retains its full city context and all inspectable objects.
        for layer in (model_layer,overlay,laser_layer,game_layer):
            layer_node(layer,photo_details).exclude=(layer!=game_layer)
            if layer==game_layer:
                for name,col in detail_groups.items():
                    layer_node(layer,col).exclude=(region(name)!=subject if subject=='Harvard Yard' else name!=subject)
            for key,group,show in [('City',city,layer!=laser_layer),('Laser',laser,layer in (laser_layer,overlay)),
                                   ('Fit',fits,layer==game_layer)]:
                layer_node(layer,group).exclude=not show
                if show:
                    for name,col in owners[key].items():
                        layer_node(layer,col).exclude=(region(name)!=subject if subject=='Harvard Yard' else name!=subject)
            layer_node(layer,refs).exclude=(subject!='Harvard Yard' or layer==laser_layer)
            if layer==game_layer: exclude_source_shells(game_layer)
        for layer in (model_layer,laser_layer,overlay,game_layer):
            bpy.context.window.view_layer=layer
            for candidate in scene.view_layers: candidate.use=candidate==layer
            scene.render.filepath=str((args.render/(subject.lower().replace(' ','-')+'-'+layer.name.lower().replace(' ','-')+'.png')).resolve())
            bpy.ops.render.render(write_still=True,layer=layer.name)
