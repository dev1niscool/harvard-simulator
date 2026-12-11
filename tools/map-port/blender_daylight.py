"""Translate the website's hemispherical canopy light and exponential depth fog."""
import math

import bpy


def connect(tree, value, socket):
    if isinstance(value, bpy.types.NodeSocket):
        tree.links.new(value, socket)
    else:
        socket.default_value = value


def math_node(tree, op, a, b=None, label=''):
    kind = 'CompositorNodeMath' if tree.bl_idname == 'CompositorNodeTree' else 'ShaderNodeMath'
    node = tree.nodes.new(kind)
    node.operation = op
    node.label = label
    connect(tree, a, node.inputs[0])
    if b is not None: connect(tree, b, node.inputs[1])
    return node.outputs[0]


def arrange(tree, out):
    depths = {}
    def upstream(n, depth):
        if depths.get(n.name, -1) >= depth: return
        depths[n.name] = depth
        for input_socket in n.inputs:
            for edge in input_socket.links: upstream(edge.from_node, depth+1)
    upstream(out, 0)
    rows = {}
    for n in tree.nodes:
        d = depths.get(n.name, 0)
        n.location = (-225*d, -188*rows.get(d, 0))
        rows[d] = rows.get(d, 0)+1


def canopy_fill_group(sky):
    name = 'Harvard daylight · hemisphere and leaf transmission'
    existing = bpy.data.node_groups.get(name)
    if existing: return existing
    tree = bpy.data.node_groups.new(name, 'ShaderNodeTree')
    for key, typ in [('Surface tint','NodeSocketColor'), ('Ambient share','NodeSocketFloat'), ('Thin leaves','NodeSocketFloat')]:
        tree.interface.new_socket(name=key, in_out='INPUT', socket_type=typ)
    tree.interface.new_socket(name='Skylight on surface', in_out='OUTPUT', socket_type='NodeSocketColor')
    inputs = tree.nodes.new('NodeGroupInput')
    out = tree.nodes.new('NodeGroupOutput')
    geo = tree.nodes.new('ShaderNodeNewGeometry')
    split = tree.nodes.new('ShaderNodeSeparateXYZ')
    tree.links.new(geo.outputs['Normal'], split.inputs[0])
    # Three explicitly undoes its double-sided normal reversal on the foliage.
    # Correct the camera-facing back normal before comparing it to world up.
    back = math_node(tree, 'MULTIPLY', geo.outputs['Backfacing'], inputs.outputs['Thin leaves'])
    sign = math_node(tree, 'MULTIPLY_ADD', back, -2.)
    sign.node.inputs[2].default_value = 1.
    up = math_node(tree, 'MULTIPLY', split.outputs['Z'], sign)
    weight = math_node(tree, 'MULTIPLY_ADD', up, .5, 'Hemisphere exposure')
    weight.node.inputs[2].default_value = .5
    mix = tree.nodes.new('ShaderNodeMixRGB')
    mix.label = 'Cambridge below / above horizon'
    mix.blend_type = 'MIX'
    tree.links.new(weight, mix.inputs[0])
    amount = sky['hemisphereEnergy'] / math.pi
    mix.inputs[1].default_value = (*[c*amount for c in sky['groundColor']], 1.)
    mix.inputs[2].default_value = (*[c*amount for c in sky['skyColor']], 1.)
    atten = tree.nodes.new('ShaderNodeVectorMath'); atten.operation='SCALE'
    tree.links.new(mix.outputs[0],atten.inputs[0]);tree.links.new(inputs.outputs['Ambient share'],atten.inputs['Scale'])
    transmission = tree.nodes.new('ShaderNodeVectorMath'); transmission.operation='SCALE'
    transmission.label = 'canopy.js · backlit leaf transmission'
    transmission.inputs[0].default_value = (.112,.15,.11)
    tree.links.new(inputs.outputs['Thin leaves'], transmission.inputs['Scale'])
    sum_light = tree.nodes.new('ShaderNodeVectorMath'); sum_light.operation = 'ADD'
    tree.links.new(atten.outputs[0], sum_light.inputs[0])
    tree.links.new(transmission.outputs[0], sum_light.inputs[1])
    tint = tree.nodes.new('ShaderNodeVectorMath'); tint.operation = 'MULTIPLY'
    tree.links.new(inputs.outputs['Surface tint'],tint.inputs[0])
    tree.links.new(sum_light.outputs[0],tint.inputs[1])
    # Limit the additive approximation to visible and reflected light. Bright
    # source foliage is lit by its surroundings; it is not a light source.
    ray = tree.nodes.new('ShaderNodeLightPath')
    seen = math_node(tree, 'MAXIMUM',ray.outputs['Is Camera Ray'],ray.outputs['Is Glossy Ray'])
    observed = tree.nodes.new('ShaderNodeVectorMath'); observed.operation='SCALE'
    tree.links.new(tint.outputs[0],observed.inputs[0]);tree.links.new(seen,observed.inputs['Scale'])
    tree.links.new(observed.outputs[0],out.inputs[0])
    arrange(tree,out)
    return tree


def daylight_materials(source):
    fill = canopy_fill_group(source['extras']['sky'])
    exterior = {mid for o in source['objects'] if o['path'].startswith('Campus architecture/') for mid in o['materials']}
    for mat in bpy.data.materials:
        idx = mat.get('source_material_index')
        if idx is None: continue
        src = source['materials'][idx]
        photo = (src.get('map') or {}).get('source','')
        leaf = photo.endswith('/canopy-boughs.webp')
        bark = photo.endswith('/canopy-bark.webp')
        plain_arch = (idx in exterior and src['type'] == 'MeshLambertMaterial' and
                      not src.get('transparent') and not any(src.get('emissive', [])) and
                      'jefes' not in src['name'] and 'glass' not in src['name'].lower())
        if not (leaf or bark or plain_arch): continue
        tree = mat.node_tree
        if tree.nodes.get('Registered daylight fill'): continue
        shader = next((n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if shader is None or not shader.inputs['Base Color'].links: continue
        tint = shader.inputs['Base Color'].links[0].from_socket
        # The native BSDF already handles local direct light and occlusion.
        # Leaf cards need the full, unoccluded hemisphere used by the website;
        # trunks and masonry retain a smaller soft fill inside their shadows.
        g = tree.nodes.new('ShaderNodeGroup'); g.node_tree = fill
        g.name = 'Registered daylight fill'
        g.label = 'Unoccluded daylight at this surface'
        tree.links.new(tint, g.inputs['Surface tint'])
        g.inputs['Ambient share'].default_value = 1. if leaf else .68 if bark else .17
        g.inputs['Thin leaves'].default_value = 1. if leaf else 0.
        tree.links.new(g.outputs[0], shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value = 1.
        g.location = (shader.location.x-238,shader.location.y-440)
        if hasattr(mat, 'cycles') and hasattr(mat.cycles, 'emission_sampling'):
            mat.cycles.emission_sampling = 'NONE'


def linear(c):
    return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4


def depth_fog(scene):
    scene.use_nodes = True
    tree = scene.node_tree
    tree.nodes.clear()
    layer = tree.nodes.new('CompositorNodeRLayers')
    scene.view_layers[0].use_pass_z = True
    # Equivalent to WebGL FogExp2. The Z pass leaves unhit sky/background at
    # the far sentinel. Preserve those camera rays and their photographic sky.
    density = tree.nodes.new('CompositorNodeValue')
    density.label = 'Harvard Simulator fog density (1/m)'
    density.outputs[0].default_value = .00112
    z = layer.outputs['Depth']
    depth = math_node(tree, 'MINIMUM',z,10000.)
    d = math_node(tree,'MULTIPLY',depth,density.outputs[0])
    d2 = math_node(tree,'MULTIPLY',d,d)
    minus = math_node(tree,'MULTIPLY',d2,-1.)
    clear = math_node(tree,'EXPONENT',minus)
    atten = math_node(tree,'SUBTRACT',1.,clear, '1 − exp(−(density × depth)²)')
    surface = math_node(tree, 'LESS_THAN',z,10000.,'Preserve sky')
    fac = math_node(tree,'MULTIPLY',atten,surface)
    mix = tree.nodes.new('CompositorNodeMixRGB')
    mix.name = 'Harvard daytime haze'; mix.label = 'Daytime haze · mute to inspect clear geometry'
    # Three's built-in materials place fog_fragment after colorspace_fragment.
    # Convert only across this blend, then return the original scene-linear
    # image to Blender. This keeps the sky unchanged and avoids bleaching the
    # middle-distance brick, particularly in a view from above the river.
    def space(socket, src, dest, description):
        converter = tree.nodes.new('CompositorNodeConvertColorSpace')
        converter.label = description
        converter.from_color_space = src
        converter.to_color_space = dest
        tree.links.new(socket, converter.inputs['Image'])
        return converter.outputs['Image']
    rgb = tree.nodes.new('CompositorNodeRGB'); rgb.label = 'Cambridge fog · #BFCED0'
    rgb.outputs[0].default_value = tuple(linear(i/255) for i in (191,206,208))+(1.,)
    tree.links.new(fac, mix.inputs[0])
    tree.links.new(space(layer.outputs['Image'], 'Linear Rec.709', 'sRGB', 'WebGL output transfer'), mix.inputs[1])
    tree.links.new(space(rgb.outputs[0], 'Linear Rec.709', 'sRGB', 'Fog in WebGL output space'), mix.inputs[2])
    out = tree.nodes.new('CompositorNodeComposite')
    tree.links.new(space(mix.outputs[0], 'sRGB', 'Linear Rec.709', 'Restore native linear image'),out.inputs[0])
    arrange(tree,out)
    scene.render.use_compositing = True


def configure(scene, source):
    daylight_materials(source)
    depth_fog(scene)
    scene.cycles.samples = 128
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = .03
    # Set this on machines with a supported denoising backend if desired.
    scene.cycles.use_denoising = False
