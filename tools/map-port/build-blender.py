"""Build a native, portable Blender 4.3+ file from a full Harvard Simulator scene capture.

blender -b -t 4 -P tools/map-port/build-blender.py -- CAPTURE_DIR Harvard-Simulator.blend \
    --views /path/to/reference-views.json
"""
import argparse
from collections import Counter
import hashlib
import json
import math
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
TO_BLENDER = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
IDENTITY = Matrix.Identity(4)
WHITE = (1., 1., 1., 1.)


def label(name, fallback):
    """Leave space within Blender's 63-byte ID limit for Unicode and a stable suffix."""
    name = str(name or fallback).replace('\0', ' ').strip() or fallback
    raw = name.encode()
    return name if len(raw) < 61 else raw[:48].decode(errors='ignore') + ' ' + hashlib.sha1(raw).hexdigest()[:8]


def matrix(serial):
    return Matrix(np.asarray(serial).reshape(4, 4).T.tolist())


def vector(serial):
    x, y, z = serial
    return Vector((x, -z, y))


def value(tree, socket, v):
    if isinstance(v, bpy.types.NodeSocket):
        tree.links.new(v, socket)
    else:
        socket.default_value = v


def color_mix(tree, a, b):
    mix = tree.nodes.new('ShaderNodeMixRGB')
    mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = 1
    value(tree, mix.inputs[1], a)
    value(tree, mix.inputs[2], b)
    return mix.outputs['Color']


def scalar_math(tree, operation, a, b):
    node = tree.nodes.new('ShaderNodeMath')
    node.operation = operation
    value(tree, node.inputs[0], a)
    value(tree, node.inputs[1], b)
    return node.outputs[0]


def graph_layout(tree):
    """Make the generated node graphs readable when opened in the Shader Editor."""
    levels = {}
    def visit(node, depth):
        if depth <= levels.get(node.name, -1): return
        levels[node.name] = depth
        for inp in node.inputs:
            for edge in inp.links: visit(edge.from_node, depth + 1)
    for n in tree.nodes:
        if n.type in ('OUTPUT_MATERIAL', 'OUTPUT_WORLD', 'GROUP_OUTPUT'):
            visit(n, 0)
    rows = Counter()
    for n in tree.nodes:
        depth = levels.get(n.name, 0)
        n.location = (-250 * depth, -245 * rows[depth])
        rows[depth] += 1


class Capture:
    def __init__(self, folder, manifest):
        self.root = folder.resolve()
        self.data = json.loads((folder / manifest).read_text())
        if self.data.get('version') != 1:
            raise ValueError('Expected capture version 1')
        self.binary = np.memmap(folder / 'geometry.bin', dtype=np.uint8, mode='r')
        self.images, self.materials, self.meshes, self.collections = {}, {}, {}, {}
        self.tree_modifier = None
        self.geometry_objects = 0
        self.instance_objects = 0
        self.submitted_triangles = 0
        self.texture_files = set()

    def array(self, spec):
        dtype = {'f32': '<f4', 'u32': '<u4', 'u16': '<u2'}[spec['type']]
        return np.ndarray((spec['count'], spec['itemSize']), dtype=dtype,
                          buffer=self.binary, offset=spec['offset'])

    def image(self, path, data=False):
        path = Path(path).resolve()
        key = (str(path), data)
        if key not in self.images:
            img = bpy.data.images.load(str(path), check_existing=False)
            img.name = label(path.stem + (' · Data' if data else ''), 'Campus texture')
            img.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
            img.pack()
            img.filepath = '//' + path.name
            self.images[key] = img
        return self.images[key]

    def tex_node(self, tree, desc, data=False):
        tex = tree.nodes.new('ShaderNodeTexImage')
        path = self.root / desc['file']
        self.texture_files.add(desc['file'])
        tex.image = self.image(path, data)
        wrap = (desc.get('wrapS', 1000), desc.get('wrapT', 1000))
        tex.extension = {1000:'REPEAT', 1001:'EXTEND', 1002:'MIRROR'}.get(wrap[0], 'REPEAT') if wrap[0] == wrap[1] else 'EXTEND'
        # Three's Texture.setUvTransform first rotates by -rotation about center,
        # then scales rows and adds offset. Flip after transformation for images
        # uploaded to WebGL without the ordinary HTML image Y flip.
        rep = np.asarray(desc.get('repeat', [1, 1]), dtype=float)
        center = np.asarray(desc.get('center', [0, 0]), dtype=float)
        offset = np.asarray(desc.get('offset', [0, 0]), dtype=float)
        ang = desc.get('rotation', 0.)
        flip = not desc.get('flipY', True)
        if flip or ang or np.any(rep != 1) or np.any(offset != 0) or wrap[0] != wrap[1]:
            uv = tree.nodes.new('ShaderNodeTexCoord').outputs['UV']
            c, s = math.cos(ang), math.sin(ang)
            A = rep[:, None] * np.asarray(((c, s), (-s, c)))
            b = center + offset - A @ center
            if flip: A[1] *= -1; b[1] = 1 - b[1]
            combine = tree.nodes.new('ShaderNodeCombineXYZ')
            for i in range(2):
                dot = tree.nodes.new('ShaderNodeVectorMath')
                dot.operation = 'DOT_PRODUCT'
                tree.links.new(uv, dot.inputs[0])
                dot.inputs[1].default_value = (float(A[i, 0]), float(A[i, 1]), 0)
                coord = scalar_math(tree, 'ADD', dot.outputs['Value'], float(b[i]))
                if wrap[0] != wrap[1] and wrap[i] == 1000:
                    coord = scalar_math(tree, 'FRACT', coord, 0.)
                if wrap[0] != wrap[1] and wrap[i] == 1002:
                    coord = scalar_math(tree, 'PINGPONG', coord, 1.)
                tree.links.new(coord, combine.inputs[i])
            tree.links.new(combine.outputs[0], tex.inputs['Vector'])
        return tex

    def material(self, index, has_color):
        src = self.data['materials'][index]
        painted = bool(src.get('vertexColors') and has_color)
        key = (index, painted)
        if key in self.materials: return self.materials[key]
        basename = src.get('name') or Path((src.get('map') or {}).get('file', '')).stem or 'Surface'
        mat = bpy.data.materials.new(label(f'{basename} · {index}', 'Surface'))
        mat.use_nodes = True
        self.materials[key] = mat
        color = (*src.get('color', [1., 1., 1.])[:3], 1.)
        mat.diffuse_color = color
        mat['source_material_index'] = index
        tree = mat.node_tree
        tree.nodes.clear()
        out = tree.nodes.new('ShaderNodeOutputMaterial')
        tex = self.tex_node(tree, src['map']) if src.get('map') else None
        rgb = color
        if tex:
            rgb = tex.outputs['Color'] if color == WHITE else color_mix(tree, tex.outputs['Color'], color)
        if painted:
            paint = tree.nodes.new('ShaderNodeVertexColor')
            paint.layer_name = 'Surface tint'
            rgb = color_mix(tree, rgb, paint.outputs['Color'])
        # Three's instanceColor multiplies the linear texture/vertex color.
        # Linked Blender objects keep their own HDR object color.
        info = tree.nodes.new('ShaderNodeObjectInfo')
        rgb = color_mix(tree, rgb, info.outputs['Color'])
        is_basic = src.get('type') in ('MeshBasicMaterial', 'SpriteMaterial')
        if is_basic:
            shader = tree.nodes.new('ShaderNodeEmission')
            value(tree, shader.inputs['Color'], rgb)
        else:
            shader = tree.nodes.new('ShaderNodeBsdfPrincipled')
            value(tree, shader.inputs['Base Color'], rgb)
            shader.inputs['Metallic'].default_value = src.get('metalness', 0.) or 0.
            shader.inputs['Roughness'].default_value = src.get('roughness') if src.get('roughness') is not None else 0.89
            if src.get('type') == 'MeshLambertMaterial':
                shader.inputs['Specular IOR Level'].default_value = 0.025
            em = src.get('emissive') or [0, 0, 0]
            shader.inputs['Emission Color'].default_value = (*em[:3], 1)
            if src.get('emissiveMap'):
                light_tex = self.tex_node(tree, src['emissiveMap'])
                value(tree, shader.inputs['Emission Color'], color_mix(tree, light_tex.outputs['Color'], (*em[:3], 1.)))
            shader.inputs['Emission Strength'].default_value = src.get('emissiveIntensity', 1.) or 0.
            if 'jefes-room' in basename or basename.startswith('taqueria/'):
                # The web renderer supplies warm ambient light in the two rooms
                # via an object-specific shader rather than exterior sunlight.
                fill = color_mix(tree, rgb, (.52, .455, .375, 1.))
                value(tree, shader.inputs['Emission Color'], fill)
                shader.inputs['Emission Strength'].default_value = 1.

            if src.get('normalMap'):
                normal = tree.nodes.new('ShaderNodeNormalMap')
                tree.links.new(self.tex_node(tree, src['normalMap'], True).outputs['Color'], normal.inputs['Color'])
                tree.links.new(normal.outputs['Normal'], shader.inputs['Normal'])
            elif src.get('bumpMap'):
                bump = tree.nodes.new('ShaderNodeBump')
                bump.inputs['Distance'].default_value = max(.0001, float(src.get('bumpScale') or .035))
                tree.links.new(self.tex_node(tree, src['bumpMap'], True).outputs['Color'], bump.inputs['Height'])
                tree.links.new(bump.outputs['Normal'], shader.inputs['Normal'])
        opacity, cutoff = src.get('opacity', 1.), src.get('alphaTest', 0.)
        alpha = None
        if src.get('transparent') or cutoff or opacity != 1.:
            alpha = tex.outputs['Alpha'] if tex else 1.
            if src.get('alphaMap'):
                channels = tree.nodes.new('ShaderNodeSeparateColor')
                tree.links.new(self.tex_node(tree, src['alphaMap'], True).outputs['Color'], channels.inputs[0])
                alpha = scalar_math(tree, 'MULTIPLY', alpha, channels.outputs['Green'])
            if opacity != 1.: alpha = scalar_math(tree, 'MULTIPLY', alpha, opacity)
            if cutoff: alpha = scalar_math(tree, 'GREATER_THAN', alpha, cutoff - 1.e-6)
        side = src.get('side', 0)
        if side in (0, 1):
            face = tree.nodes.new('ShaderNodeNewGeometry').outputs['Backfacing']
            front = scalar_math(tree, 'SUBTRACT', 1., face) if side == 0 else face
            alpha = front if alpha is None else scalar_math(tree, 'MULTIPLY', alpha, front)
            mat.use_backface_culling = side == 0
        result = shader.outputs[0]
        if alpha is not None:
            cutout = tree.nodes.new('ShaderNodeMixShader')
            value(tree, cutout.inputs[0], alpha)
            tree.links.new(tree.nodes.new('ShaderNodeBsdfTransparent').outputs[0], cutout.inputs[1])
            tree.links.new(result, cutout.inputs[2])
            result = cutout.outputs[0]
        tree.links.new(result, out.inputs['Surface'])
        graph_layout(tree)
        return mat

    def mesh(self, gid, matids, name):
        key = (gid, tuple(matids))
        if key in self.meshes: return self.meshes[key]
        geom = self.data['geometries'][gid]
        coords = self.array(geom['position'])
        ix = self.array(geom['index']).ravel().astype(np.int32, copy=False) if geom.get('index') else np.arange(len(coords), dtype=np.int32)
        if len(ix) % 3: raise ValueError(f'Non-triangular geometry {gid}')
        original_ix = ix
        first = None
        has_color = bool(geom.get('color'))
        has_paint = has_color and any(self.data['materials'][m].get('vertexColors') for m in matids)
        if not geom.get('index') and len(coords) > 3:
            # The website batches many surfaces as independent triangles. Weld
            # shared points without altering color boundaries or per-corner UVs.
            values = np.column_stack((coords, self.array(geom['color']))) if has_paint else coords
            stride = values.dtype.itemsize * values.shape[1]
            records = np.ascontiguousarray(values).view('V' + str(stride)).ravel()
            _, first, ix = np.unique(records, return_index=True, return_inverse=True)
            ix = ix.astype(np.int32, copy=False)
        me = bpy.data.meshes.new(label(geom.get('name') or name, f'Geometry {gid}'))
        me['source_geometry_index'] = gid
        used = coords if first is None else coords[first]
        me.vertices.add(len(used))
        me.vertices.foreach_set('co', used.ravel())
        me.loops.add(len(ix))
        me.loops.foreach_set('vertex_index', ix)
        nf = len(ix) // 3
        me.polygons.add(nf)
        me.polygons.foreach_set('loop_start', np.arange(0, len(ix), 3, dtype=np.int32))
        me.update(calc_edges=True)
        if geom.get('uv'):
            uv = self.array(geom['uv'])
            layer = me.uv_layers.new(name='Photographic UV', do_init=False)
            layer.uv.foreach_set('vector', np.ascontiguousarray(uv[original_ix, :2]).ravel())
        if has_paint:
            src = self.array(geom['color'])
            if first is not None: src = src[first]
            rgba = np.ones((len(src), 4), np.float32)
            rgba[:, :src.shape[1]] = src
            attr = me.color_attributes.new(name='Surface tint', type='FLOAT_COLOR', domain='POINT')
            attr.data.foreach_set('color', rgba.ravel())
        if geom.get('normal') and len(ix):
            norm = self.array(geom['normal'])
            # WebGL architectural triangle soups usually already have geometric
            # face normals. Preserve authored smooth normals where they differ.
            sample = original_ix.reshape((-1, 3))[::max(1, nf // 2048)]
            geo_norm = np.cross(coords[sample[:, 1]] - coords[sample[:, 0]], coords[sample[:, 2]] - coords[sample[:, 0]])
            lengths = np.linalg.norm(geo_norm, axis=1)
            valid = lengths > 1.e-8
            if valid.any():
                g = geo_norm[valid] / lengths[valid, None]
                if np.any(np.einsum('...ij,...j->...i', norm[sample[valid]], g) < .9999):
                    me.polygons.foreach_set('use_smooth', np.ones(nf, dtype=bool))
                    if first is None:
                        me.normals_split_custom_set_from_vertices(norm)
                    else:
                        me.normals_split_custom_set(norm[original_ix])
        for mid in matids: me.materials.append(self.material(mid, has_color))
        if len(matids) > 1:
            groups = np.zeros(nf, dtype=np.int32)
            for group in geom.get('groups', []):
                if group['start'] % 3 or group['count'] % 3: raise ValueError(f'Incomplete material group in {gid}')
                start = group['start'] // 3
                groups[start:start + group['count'] // 3] = group['materialIndex']
            me.polygons.foreach_set('material_index', groups)
        if geom.get('stemAxis'):
            axis = me.attributes.new('Surveyed branch axes', 'FLOAT_VECTOR', 'POINT')
            axis.data.foreach_set('vector', self.array(geom['stemAxis']).ravel())
        self.meshes[key] = me
        return me

    def get_collection(self, parts):
        key = tuple(parts)
        if not key: return bpy.context.scene.collection
        if key not in self.collections:
            parent = self.get_collection(key[:-1])
            child = bpy.data.collections.new(label(key[-1], 'Campus detail'))
            parent.children.link(child)
            self.collections[key] = child
        return self.collections[key]

    def stem_group(self):
        if self.tree_modifier is not None: return self.tree_modifier
        tree = bpy.data.node_groups.new('Cambridge · surveyed stem width', 'GeometryNodeTree')
        tree.interface.new_socket(name='Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
        width = tree.interface.new_socket(name='Stem scale', in_out='INPUT', socket_type='NodeSocketFloat')
        width.default_value = 1
        tree.interface.new_socket(name='Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
        inp, out = tree.nodes.new('NodeGroupInput'), tree.nodes.new('NodeGroupOutput')
        point = tree.nodes.new('GeometryNodeInputPosition')
        axis = tree.nodes.new('GeometryNodeInputNamedAttribute')
        axis.data_type = 'FLOAT_VECTOR'
        axis.inputs['Name'].default_value = 'Surveyed branch axes'
        delta = tree.nodes.new('ShaderNodeVectorMath')
        delta.operation = 'SUBTRACT'
        tree.links.new(point.outputs[0], delta.inputs[0])
        tree.links.new(axis.outputs['Attribute'], delta.inputs[1])
        scale = tree.nodes.new('ShaderNodeVectorMath')
        scale.operation = 'SCALE'
        tree.links.new(delta.outputs[0], scale.inputs[0])
        tree.links.new(inp.outputs[width.name], scale.inputs['Scale'])
        position = tree.nodes.new('ShaderNodeVectorMath')
        position.operation = 'ADD'
        tree.links.new(axis.outputs['Attribute'], position.inputs[0])
        tree.links.new(scale.outputs[0], position.inputs[1])
        write = tree.nodes.new('GeometryNodeSetPosition')
        tree.links.new(inp.outputs['Geometry'], write.inputs['Geometry'])
        tree.links.new(position.outputs[0], write.inputs['Position'])
        tree.links.new(write.outputs[0], out.inputs['Geometry'])
        graph_layout(tree)
        self.tree_modifier = tree, width.identifier
        return self.tree_modifier

    def populate(self):
        for n, row in enumerate(self.data['objects']):
            gid = row['geometry']
            group = row.get('path') or []
            if isinstance(group, str):
                group = [x.strip() for x in group.split('/') if x.strip()]
            group = [str(p) for p in group if p]
            name = row.get('name') or (group[-1] if group else 'Campus mesh')
            if group and group[-1] == name: group = group[:-1]
            # The mesh often repeats the landmark/material or grid-tile name.
            # Keep production group ancestry, retaining the full source path
            # on the collection where spatial chunks are added.
            if group and group[0].lower() in ('scene', 'harvard simulator'): group = group[1:]
            if not group: group = ['Campus geometry']
            mats = row.get('materials') or [0]
            mesh = self.mesh(gid, mats, name)
            world = matrix(row['matrix'])
            inst = row.get('instances')
            if inst is None:
                obj = bpy.data.objects.new(label(name, 'Campus geometry'), mesh)
                self.get_collection(group).objects.link(obj)
                obj.matrix_world = TO_BLENDER @ world
                self.geometry_objects += 1
                self.submitted_triangles += len(mesh.polygons)
                continue
            matrices = self.array(inst['matrices'])
            colors = self.array(inst['colors']) if inst.get('colors') else None
            stems = self.array(inst['stemScale']) if inst.get('stemScale') else None
            # Broad spatial partitions keep each Outliner collection manageable.
            # Every lamp, plant, individual tree and furniture piece remains selectable.
            for i, transform in enumerate(matrices):
                pose = world @ matrix(transform)
                tx, tz = pose.translation.x, pose.translation.z
                tile = f'{math.floor(tx / 180)},{math.floor(tz / 180)}'
                obj = bpy.data.objects.new(label(f'{name} {i + 1}', 'Campus instance'), mesh)
                self.get_collection([*group, name, tile]).objects.link(obj)
                obj.matrix_world = TO_BLENDER @ pose
                if colors is not None: obj.color = (*colors[i, :3], 1.)
                if stems is not None:
                    nodes, socket = self.stem_group()
                    modifier = obj.modifiers.new('Measured trunk diameter', 'NODES')
                    modifier.node_group = nodes
                    modifier[socket] = float(stems[i, 0])
            self.instance_objects += len(matrices)
            self.submitted_triangles += len(mesh.polygons) * len(matrices)
            if not n % 400: print('Objects', n, '/', len(self.data['objects']), flush=True)


def setup_light(scene, capture):
    world = bpy.data.worlds.new('Cambridge · daylight')
    world.use_nodes = True
    scene.world = world
    tree = world.node_tree
    tree.nodes.clear()
    out = tree.nodes.new('ShaderNodeOutputWorld')
    sky = tree.nodes.new('ShaderNodeBackground')
    sky.inputs['Strength'].default_value = 1
    lat = tree.nodes.new('ShaderNodeTexCoord').outputs['Generated']
    xyz = tree.nodes.new('ShaderNodeSeparateXYZ')
    tree.links.new(lat, xyz.inputs[0])
    # The same registered Cambridge sky and WebGL azimuth/elevation remap
    # supply the photographic sky seen directly and in glossy windows.
    profile = capture.data.get('extras', {}).get('sky', {})
    source = capture.root / profile['map']['file'] if profile.get('map') else ROOT / 'assets/environment/radcliffe-sky.webp'
    tex = tree.nodes.new('ShaderNodeTexImage')
    tex.image = capture.image(source)
    tex.extension = 'REPEAT'
    atan = scalar_math(tree, 'ARCTAN2', xyz.outputs['X'], xyz.outputs['Y'])
    south = profile.get('azimuth', math.atan2(-100., -115.))
    az = scalar_math(tree, 'SUBTRACT', atan, south)
    u = scalar_math(tree, 'ADD', scalar_math(tree, 'MULTIPLY', az, 1 / math.tau), .185)
    height = scalar_math(tree, 'MAXIMUM', xyz.outputs['Z'], 0.)
    angle = scalar_math(tree, 'ARCSINE', height, 0.)
    sun_angle = profile.get('sunHeight', .88)
    below = scalar_math(tree, 'MINIMUM', angle, sun_angle)
    above = scalar_math(tree, 'MAXIMUM', scalar_math(tree, 'SUBTRACT', angle, sun_angle), 0.)
    v = scalar_math(tree, 'ADD', scalar_math(tree, 'MULTIPLY', below, 1.02 / (sun_angle * math.pi / 2)),
                    scalar_math(tree, 'MULTIPLY', above, (math.pi / 2 - 1.02) / ((math.pi / 2 - sun_angle) * math.pi / 2)))
    uv = tree.nodes.new('ShaderNodeCombineXYZ')
    value(tree, uv.inputs[0], u)
    value(tree, uv.inputs[1], scalar_math(tree, 'MINIMUM', scalar_math(tree, 'MAXIMUM', v, .002), .998))
    tree.links.new(uv.outputs[0], tex.inputs['Vector'])
    tree.links.new(tex.outputs['Color'], sky.inputs['Color'])
    fill = tree.nodes.new('ShaderNodeBackground')
    fill.inputs['Color'].default_value = (.86, .91, 1., 1.)
    fill.inputs['Strength'].default_value = .58
    ray = tree.nodes.new('ShaderNodeLightPath')
    mix = tree.nodes.new('ShaderNodeMixShader')
    tree.links.new(scalar_math(tree, 'MAXIMUM', ray.outputs['Is Camera Ray'], ray.outputs['Is Glossy Ray']), mix.inputs[0])
    tree.links.new(fill.outputs[0], mix.inputs[1])
    tree.links.new(sky.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], out.inputs['Surface'])
    graph_layout(tree)
    data = bpy.data.lights.new('Harvard Square · afternoon sun', 'SUN')
    data.color = profile.get('sunColor', (1., .88, .71))
    data.energy = profile.get('sunEnergy', 2.1)
    data.angle = math.radians(2.75)
    sun = bpy.data.objects.new(data.name, data)
    capture.get_collection(['Lighting']).objects.link(sun)
    sun.location = vector(profile.get('sunDirection', (-100, 185, 115)))
    sun.rotation_euler = (-sun.location).to_track_quat('-Z', 'Y').to_euler()

    # Preserve the standalone Annenberg scene's two directional light sources.
    # Light linking confines those sources to the transferred dining room.
    room = capture.collections.get(('Annenberg dining room',))
    if room:
        for i, lamp in enumerate(capture.data['extras'].get('lights', [])):
            if lamp.get('type') != 'DirectionalLight': continue
            d = bpy.data.lights.new('Annenberg interior ' + str(i), 'SUN')
            d.color = lamp['color']
            d.energy = lamp['intensity']
            d.use_shadow = False
            o = bpy.data.objects.new(d.name, d)
            capture.get_collection(['Lighting']).objects.link(o)
            o.light_linking.receiver_collection = room
            o.location = vector(lamp['position'])
            o.rotation_euler = (vector(lamp['target']) - o.location).to_track_quat('-Z', 'Y').to_euler()
    # The seven fixed shop light centers are the original Three.js shader
    # uniforms in src/el-jefes-light.js. Their local falloff is approximated
    # by finite-range Blender point lights, alongside the indoor fill above.
    centers = [(-244.048,3.55,-254.753),(-246.013,3.32,-249.854),(-244.892,3.32,-245.880),
               (-239.925,3.11,-247.434),(-241.222,4.43,-240.571),(-233.771,3.11,-235.420),(-236.758,3.15,-237.511)]
    if any('taqueria' in name.lower() for path in capture.collections for name in path):
        for i, center in enumerate(centers, 1):
            d = bpy.data.lights.new('El Jefe’s ceiling light ' + str(i), 'POINT')
            d.energy = 46.
            d.color = (1., .82, .62)
            d.shadow_soft_size = .32
            d.use_custom_distance = True
            d.cutoff_distance = 8.
            o = bpy.data.objects.new(d.name, d)
            capture.get_collection(['Lighting']).objects.link(o)
            o.location = vector(center)


def camera(scene, collection, name, point, direction, vfov, camera_id):
    data = bpy.data.cameras.new(name)
    data.type = 'PERSP'
    data.clip_end = 6500
    data.clip_start = .07
    data.sensor_fit = 'VERTICAL'
    data.lens = data.sensor_height / (2 * math.tan(math.radians(vfov) / 2))
    data.display_size = 1.1
    obj = bpy.data.objects.new(label(name, 'View'), data)
    collection.objects.link(obj)
    obj.location = point
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    obj['reference_id'] = camera_id
    obj['source_vertical_fov'] = float(vfov)
    return obj


def setup_cameras(capture, scene, ref_file):
    coll = capture.get_collection(['Campus views'])
    view = camera(scene, coll, 'Campus overview', Vector((370,-865,820)), Vector((-485,1165,-820)), 67, 'overview')
    for rec in capture.data.get('extras', {}).get('cameras', []):
        if 'position' not in rec or 'target' not in rec: continue
        pos, target = vector(rec['position']), vector(rec['target'])
        camera(scene, coll, rec.get('name') or 'Campus view', pos, target-pos, rec.get('fov', 69.), rec.get('id', rec.get('name', '')))
    if ref_file:
        for rec in json.loads(ref_file.read_text()):
            bearing, tilt = map(math.radians, [rec['heading'], rec['pitch']])
            direction = Vector((math.sin(bearing)*math.cos(tilt), math.cos(bearing)*math.cos(tilt), math.sin(tilt)))
            point = vector((rec['x'], rec['y'], rec['z']))
            reference = camera(scene, coll, rec['name'], point, direction, rec['verticalFov'], rec['id'])
            # The production perspective camera clips between .12 and 2000 m.
            # Other native bookmarks retain wide inspection distance.
            reference.data.clip_start = .12
            reference.data.clip_end = 2000
    scene.camera = view
    # Open directly in the map, with enough clip range to orbit from the Yard
    # to the river or Quad. Solid texture mode avoids compiling the whole
    # campus on open; material preview and rendered views use the full graph.
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                space = area.spaces.active
                space.clip_end = 7000
                space.clip_start = .06
                space.overlay.show_overlays = False
                space.shading.color_type = 'TEXTURE'
                space.shading.light = 'STUDIO'
                space.region_3d.view_perspective = 'CAMERA'
                space.region_3d.view_rotation = view.rotation_euler.to_quaternion()
                space.region_3d.view_distance = 1150
                space.region_3d.view_location = (-100, 380, 0)


def render_setup(scene):
    scene.render.engine = 'CYCLES'
    scene.cycles.transparent_max_bounces = 12
    scene.cycles.diffuse_bounces = 2
    scene.cycles.max_bounces = 6
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1
    scene.view_settings.view_transform = 'Standard'
    scene.render.resolution_x, scene.render.resolution_y = 1600, 900
    scene.render.resolution_percentage = 100


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('capture', type=Path)
    p.add_argument('output', type=Path)
    p.add_argument('--views', type=Path)
    p.add_argument('--manifest', default='scene.json', help='For developer tests with an intermediate capture.')
    args = p.parse_args(sys.argv[sys.argv.index('--')+1:])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = 'Harvard Simulator'
    bpy.context.preferences.filepaths.save_version = 0
    capture = Capture(args.capture, args.manifest)
    render_setup(scene)
    capture.populate()
    setup_light(scene, capture)
    setup_cameras(capture, scene, args.views)
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from blender_daylight import configure
    configure(scene, capture.data)
    extras = capture.data.get('extras', {})
    scene['source_revision'] = capture.data.get('revision') or ''
    scene['source_images'] = int(capture.data.get('stats', {}).get('images', len(capture.images)))
    scene['source_trees'] = int(extras.get('treeCount', 0))
    scene['capture_scope'] = 'High-detail static daytime architecture, hardscape, vegetation, street furniture and registered dining room.'
    scene['source_meshes'] = len(capture.data['objects'])
    scene['position_units'] = 'metres; +X east, +Y north, +Z up'
    scene['rendered_triangles_with_instances'] = capture.submitted_triangles
    args.output.parent.mkdir(parents=True, exist_ok=True)
    for img in capture.images.values():
        if not img.packed_file: raise ValueError('Unpacked image: '+img.name)
    print('Saving', len(capture.meshes), 'native meshes,', capture.geometry_objects, 'ordinary objects,',
          capture.instance_objects, 'instances,', capture.submitted_triangles, 'submitted triangles,',
          len(capture.images), 'packed images', flush=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()), compress=True)


if __name__ == '__main__':
    main()
