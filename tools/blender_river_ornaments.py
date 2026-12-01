"""Link the game's photo-modeled River House details into the survey workbench."""

import json
import math
from pathlib import Path
import struct
import subprocess

import bpy

ROOT = Path(__file__).resolve().parents[1]
REGISTRATION = {
    'smith': ('Kirkland House', '437-1'),
    'mather': ('Mather House', '513-3'),
    'stone': ('Quincy House', '438-6'),
    'urn': ('Winthrop House', '437-5'),
}


def add_river_ornaments(collection_for_subject, registered_base_for_record):
    """Return number of instances linked. Collection/base arguments are mappings."""
    query = "import {ornamentSites} from './src/river-house-ornaments.js'; console.log(JSON.stringify(ornamentSites))"
    sites = json.loads(subprocess.check_output(['node','--input-type=module','-e',query],cwd=ROOT))
    data = (ROOT/'assets/river-house-ornaments.bin').read_bytes()
    assert data[:4] == b'RHO1'
    offset, meshes, paints = 4, {}, {}
    while offset < len(data):
        key, n, k = struct.unpack_from('<8sII',data,offset)
        key = key.rstrip(b'\0').decode()
        offset += 16
        vi = offset
        ii = vi + 12*n
        offset = ii + 2*k
        if key not in REGISTRATION:
            continue
        verts = list(struct.iter_unpack('<hhhbbbBBB',data[vi:ii]))
        idx = struct.unpack_from(f'<{k}H',data,ii)
        faces = [idx[i:i+3] for i in range(0,k,3)]
        mesh = bpy.data.meshes.new('Photographed '+key+' ornament')
        mesh.from_pydata([(x/1000,-z/1000,y/1000) for x,y,z,*_ in verts],[],faces)
        mesh.update()
        colors = list(dict.fromkeys(tuple(v[-3:]) for v in verts))
        slots = {}
        for color in colors:
            if color not in paints:
                rgb = [c/255 for c in color]
                rgb = [v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb]
                paint = bpy.data.materials.new('House ornament '+''.join('%02X'%c for c in color))
                paint.diffuse_color = (*rgb,1)
                paints[color] = paint
            slots[color] = len(mesh.materials)
            mesh.materials.append(paints[color])
        mesh.polygons.foreach_set('material_index',[slots[tuple(verts[f[0]][-3:])] for f in faces])
        meshes[key] = mesh
    count = 0
    for site in sites:
        key = site['model']
        house, record = REGISTRATION[key]
        if house not in collection_for_subject or record not in registered_base_for_record:
            continue
        angle = math.atan2(site['nx'],site['nz'])
        u,d = site.get('u',0), site.get('depth',0)
        x = site['x'] + math.cos(angle)*u + math.sin(angle)*d
        z = site['z'] - math.sin(angle)*u + math.cos(angle)*d
        obj = bpy.data.objects.new(site['name'],meshes[key])
        obj.location = (x,-z,site['y']+registered_base_for_record[record])
        obj.rotation_euler.z = angle
        obj['cambridge_id'] = record
        obj['evidence'] = 'Photographic reconstruction. Projection depths estimated from exterior images.'
        obj['photograph_ledger'] = 'assets/references/river-house-ornament/sources.json'
        collection_for_subject[house].objects.link(obj)
        count += 1
    return count
