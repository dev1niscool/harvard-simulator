"""Inspect the saved Blender library and match native landmark objects to the Three.js capture.
Run with blender -b --factory-startup -P this.py -- path.blend capture_directory.
"""
import collections
import json
import runpy
import sys
from pathlib import Path

import bpy
import numpy as np

scheme = runpy.run_path(str(Path(__file__).with_name('verify-architecture.py')))
arguments = sys.argv[sys.argv.index('--')+1:]
blend,capture_dir = map(Path, arguments[:2])
source = json.loads((capture_dir/'scene.json').read_text())
objects = source['objects']
name_counts = collections.Counter(o['name'] for o in objects)
markers = [(n+' House','/'+n.lower()+'/') for n in scheme['HOUSES']]
markers += [(n,key) for n,(key,_) in scheme['LANDMARKS'].items() if n!='Annenberg Hall dining room']
selected = {}
for label,fragment in markers:
    rows = [o for o in objects if fragment in o['path'].lower() and 'instances' not in o and
            len(o['name'].encode())<61 and name_counts[o['name']]==1]
    if not rows:raise ValueError('No unique landmark counterpart for '+label)
    # Prefer a specific material-bearing elevation over the filler in an otherwise merged shell.
    row = min(rows,key=lambda o:(o['name'].endswith('/solid'),len(o['name'])))
    selected[row['name']] = row
with bpy.data.libraries.load(str(blend.resolve()),link=False) as (available,load):
    missing=set(selected)-set(available.objects)
    assert not missing,f'Missing native objects in saved .blend: {missing}'
    assert 'Annenberg dining room' in available.collections
    assert len([name for name in available.cameras if 'Annenberg' in name])>=2
    load.objects=list(selected)
converted = np.array([[1,0,0,0],[0,0,-1,0],[0,1,0,0],[0,0,0,1]])
for obj in load.objects:
    row=selected[obj.name]
    expected=source['geometries'][row['geometry']]
    assert obj.type=='MESH' and obj.data['source_geometry_index']==row['geometry'],row['path']
    expected_faces=(expected.get('index') or expected['position'])['count']//3
    assert len(obj.data.polygons)==expected_faces,(obj.name,len(obj.data.polygons),expected_faces)
    captured=np.array(row['matrix']).reshape(4,4).T
    assert np.allclose(np.asarray(obj.matrix_basis),converted@captured,atol=1e-4),row['path']
    assert len(obj.data.materials)==len(row['materials']),obj.name
print(f'Saved Blender library checked: {len(selected)} native landmark meshes, matching triangle counts, '
      'metre-scale poses and material slots; Annenberg collection and both original interior camera views.')
