"""Reopen a generated campus .blend and check its scene against the source manifest.

blender -b Harbor.blend -P tools/map-port/verify-blender.py -- scene.json verification.json
"""
from collections import Counter
import argparse
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector


def check():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('manifest', type=Path)
    p.add_argument('report', type=Path)
    p.add_argument('--views', type=Path)
    args = p.parse_args(sys.argv[sys.argv.index('--') + 1:])
    src = json.loads(args.manifest.read_text())
    scene = bpy.context.scene
    revision = src.get('revision')
    if revision:
        assert scene['source_revision'] == revision
    expected = Counter()
    for row in src['objects']:
        expected[row['geometry']] += (row['instances']['matrices']['count'] if 'instances' in row else 1)
    actual = Counter()
    triangles = stems = 0
    mesh_ids, materials = set(), set()
    for obj in scene.objects:
        if obj.type != 'MESH': continue
        gid = obj.data['source_geometry_index']
        actual[gid] += 1
        mesh_ids.add(gid)
        triangles += len(obj.data.polygons)
        for m in obj.data.materials:
            materials.add(m['source_material_index'])
        for mod in obj.modifiers:
            if mod.type == 'NODES' and mod.node_group.name == 'Cambridge · surveyed stem width': stems += 1
    assert actual == expected, 'Source geometry/instance cardinality mismatch'
    assert triangles == src['stats']['triangles'], (triangles, src['stats']['triangles'])
    assert len(mesh_ids) == src['stats']['geometries']
    expected_materials = {m for o in src['objects'] for m in o['materials']}
    assert materials == expected_materials
    assert stems == src['stats']['trees']
    files = [i for i in bpy.data.images if i.source == 'FILE']
    assert files and all(i.packed_file and i.packed_file.size > 0 for i in files)
    sources = {d['file'] for m in src['materials'] for d in m.values() if isinstance(d, dict) and 'file' in d}
    sources.add(src['extras']['sky']['map']['file'])
    included = {Path(i.filepath).name for i in files}
    absent = [f for f in sorted(sources) if Path(f).name not in included]
    assert not absent, ('Unpacked or missing source images', absent)
    cams = {o['reference_id']:o for o in scene.objects if o.type == 'CAMERA' and o.get('reference_id')}
    if args.views:
        for v in json.loads(args.views.read_text()):
            cam = cams[v['id']]
            assert abs(cam.data.clip_start - .12) < .00001 and cam.data.clip_end == 2000.
            assert (cam.location - Vector((v['x'], -v['z'], v['y']))).length < .0002
            assert abs(2 * math.degrees(math.atan(cam.data.sensor_height / (2 * cam.data.lens))) - v['verticalFov']) < .0002
            fwd = cam.rotation_euler.to_quaternion() @ Vector((0., 0., -1.))
            bearing = math.degrees(math.atan2(fwd.x, fwd.y)) % 360
            assert abs((bearing - v['heading'] + 180) % 360 - 180) < .0002
            assert abs(math.degrees(math.asin(fwd.z)) - v['pitch']) < .0002
    assert scene.cycles.samples == 128 and scene.cycles.use_adaptive_sampling
    assert scene.use_nodes and scene.view_layers[0].use_pass_z and scene.render.use_compositing
    fog = next(n for n in scene.node_tree.nodes if n.label == 'Harvard Simulator fog density (1/m)')
    density = fog.outputs[0].default_value
    assert abs(density-.00112) < 1.e-9
    conversions = Counter((n.from_color_space, n.to_color_space) for n in scene.node_tree.nodes
                          if n.bl_idname == 'CompositorNodeConvertColorSpace')
    assert conversions == {('Linear Rec.709', 'sRGB'):2, ('sRGB', 'Linear Rec.709'):1}
    leaves = [m for m in bpy.data.materials if 'canopy-boughs' in m.name]
    assert leaves and all(m.node_tree.nodes['Registered daylight fill'].inputs['Thin leaves'].default_value == 1. for m in leaves)
    result = dict(revision=revision, blender=bpy.app.version_string,
                  geometries=len(mesh_ids), sceneMeshObjects=sum(actual.values()), sourceDrawObjects=len(src['objects']),
                  submittedTriangles=triangles, sourceMaterials=len(materials), packedImages=len(files),
                  distinctPackedSourceImages=len(sources), measuredTreeStems=stems, registeredCameras=sorted(cams),
                  daylightFogDensityPerMetre=round(density, 8), fogBlendingSpace='sRGB', referenceClippingMetres=[.12, 2000],
                  adaptiveRenderSamples=scene.cycles.samples)
    args.report.write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps(result, ensure_ascii=False), flush=True)


check()
