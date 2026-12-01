"""Open the saved .blend before running this check with Blender --python-exit-code 1."""
import argparse
import json
from pathlib import Path
import sys

import bpy
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--report',type=Path,default=ROOT/'research/lidar-roofs.json')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
survey=json.loads(args.report.read_text())
scene=bpy.context.scene
assert bpy.data.filepath and Path(bpy.data.filepath).suffix=='.blend'
assert {'Laser on city','Laser returns','City model','Photo details on city'}==set(scene.view_layers.keys())
assert scene.render.use_single_layer
assert scene['photo_ornaments']==6
assert scene['photo_detail_subjects']==19 and scene['photo_detail_triangles']>120000
records=survey['buildings']
registered={record:{m['mesh']:m for m in details['meshes']} for record,details in records.items()}
study=json.loads((ROOT/'research/campus-elevations.json').read_text())
for view in study:
    camera=bpy.data.objects[view['place']+' | oblique']
    assert camera.type=='CAMERA' and camera.data.type=='ORTHO'
for camera in ['Harvard Yard','River Houses','Radcliffe Quad']:
    assert bpy.data.objects[camera+' | overview'].type=='CAMERA'

def released(name,declaration):
    source=(ROOT/'src'/name).read_text()
    return json.loads(source.split('export const '+declaration+'=',1)[1].strip().removesuffix(';'))
expected_forms=released('lidar-roof-data.js','lidarRoofForms')
expected_ridges=released('lidar-ridge-data.js','lidarRidges')
forms=sum(obj.get('cambridge_id') is not None and 'independent_returns' in obj for obj in bpy.data.objects)
assert forms==scene['fitted_roof_elements']==sum(len(rows) for record,rows in expected_forms.items() if record in registered)
ridge_replacements=[o for o in bpy.data.objects if o.type=='MESH' and 'lidar_ridge_displacement_m' in o.data.attributes]
assert len(ridge_replacements)==scene['shells_with_fitted_ridges']
assert {o['cambridge_id'] for o in ridge_replacements}==set(expected_ridges).intersection(registered)
widener=next(o for o in bpy.data.objects if o.get('widener_corrected_courts'))
original=next(o for o in bpy.data.objects if o.get('world_mesh_index')==widener['source_world_mesh_index'])
assert original.name in scene.view_layers['City model'].objects and original.name not in scene.view_layers['Photo details on city'].objects
assert widener.name not in scene.view_layers['City model'].objects
assert any(o.get('cambridge_id')=='318-24' and 'source' in o for o in scene.view_layers['Photo details on city'].objects)
samples=0
seen=set()
for obj in bpy.data.objects:
    if 'world_mesh_index' in obj:
        key=(obj['cambridge_id'],obj['world_mesh_index'])
        assert key not in seen; seen.add(key)
        reference=registered[key[0]][key[1]]
        assert abs(obj['registered_base_m']-reference['registeredBaseM'])<1e-4
        assert abs(obj['formal_base_navd88_m']-reference['formalNavd88BaseM'])<1e-4
        assert len(obj.data.polygons)>0
    if obj.type!='MESH' or 'scan_minus_city_m' not in obj.data.attributes: continue
    n=len(obj.data.vertices)
    coords=np.empty(n*3,'f');obj.data.vertices.foreach_get('co',coords);coords=coords.reshape(-1,3)
    def attr(key):
        out=np.empty(n,'f');obj.data.attributes[key].data.foreach_get('value',out)
        return out
    # JSON stores a millimetre-rounded fit; NPZ holds the original precision.
    assert max(abs(coords[:,0]-attr('source_x_east_m')-scene['xAddToScanM']))<.0011
    assert max(abs(-coords[:,1]-attr('source_z_south_m')-scene['zAddToScanM']))<.0011
    assert max(abs(coords[:,2]-attr('city_roof_registered_m')-attr('scan_minus_city_m')))<.00004
    if obj.get('cambridge_id')=='318-24':
        repaired=attr('corrected_roof_registered_m')
        valid=np.isfinite(repaired)
        if np.any(valid): assert max(abs(coords[valid,2]-repaired[valid]-attr('scan_minus_corrected_m')[valid]))<.00004
    assert any(m.type=='NODES' and m.node_group for m in obj.modifiers)
    samples+=n
expected={(key,i) for key,meshes in registered.items() for i in meshes}
assert seen==expected,(seen^expected)
assert samples==scene['laser_display_samples'] and samples>0
assert bpy.data.images['ground.jpg'].packed_file
assert bpy.data.objects['Pusey Library · principal entrance'].type=='MESH'
assert bpy.data.objects['Johnston Gate'].type=='EMPTY'
assert bpy.data.objects['Class of 1885'].type=='EMPTY'
print(f'Blender reopened {len(seen)} city meshes, {forms} fitted roof elements and {samples:,} registered class 6 returns across the {len(study)} camera subjects.')
