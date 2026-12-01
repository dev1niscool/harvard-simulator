"""Build the four photographed River House details in Blender.

Run from the checkout with blender -b -t 1 -P tools/river-house-ornaments.py.
All authoring coordinates are metres (horizontal, up, out from the facade).
"""
from pathlib import Path
import gzip
import math
import struct

import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parents[1] / 'assets' / 'river-house-ornaments.bin'
TAU = 2 * math.pi
bpy.ops.wm.read_factory_settings(use_empty=True)
objects = {}
part = ''
materials = {}


def material(rgb):
    if rgb not in materials:
        mat = bpy.data.materials.new(f'{rgb:06x}')
        mat.diffuse_color = (*[(rgb >> i & 255) / 255 for i in (16, 8, 0)], 1)
        materials[rgb] = mat
    return materials[rgb]


def solid(name, verts, faces, rgb):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(u, -d, y) for u, y, d in verts], [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material(rgb))
    objects.setdefault(part, []).append(obj)
    return obj


def poly(points, back, front, color, name='moulding'):
    n = len(points)
    mesh = [(x, y, d) for d in (back, front) for x, y in points]
    faces = [list(reversed(range(n))), list(range(n, n * 2))]
    faces.extend((i, (i+1) % n, (i+1) % n+n, i+n) for i in range(n))
    solid(name, mesh, faces, color)


def box(x, y, w, h, d0, d1, color):
    poly([(x-w/2,y),(x+w/2,y),(x+w/2,y+h),(x-w/2,y+h)], d0, d1, color)


def rod(start, end, radius, color, sides=8):
    a, b = Vector(start), Vector(end)
    axis = (b-a).normalized()
    tangent = axis.cross(Vector((0,1,0)) if abs(axis.y) < .9 else Vector((1,0,0))).normalized()
    bitangent = axis.cross(tangent)
    verts = [p+radius*(tangent*math.cos(i*TAU/sides)+bitangent*math.sin(i*TAU/sides))
             for p in (a,b) for i in range(sides)]
    faces = [tuple(reversed(range(sides))),tuple(range(sides,2*sides))]
    for i in range(sides):
        j=(i+1)%sides
        faces.append((i,j,j+sides,i+sides))
    solid('metalwork', verts, faces, color)


def text(body, x, y, depth, size, color, angle=0, font=None):
    curve = bpy.data.curves.new(body,'FONT')
    curve.body = body
    curve.size = size
    curve.align_x = 'CENTER'
    curve.align_y = 'CENTER'
    curve.resolution_u = 2
    curve.extrude = .0015
    if font:
        curve.font = font
    obj = bpy.data.objects.new(body,curve)
    bpy.context.collection.objects.link(obj)
    obj.location = (x,-depth,y)
    obj.rotation_euler = (math.pi/2, -angle, 0)
    curve.materials.append(material(color))
    objects.setdefault(part, []).append(obj)


def ring(x, y, radius, outer, d, elevation, colors, slices=96, flute=0):
    verts = []
    for i in range(slices):
        a=i*TAU/slices
        verts.extend([(x+r*math.sin(a),y+r*math.cos(a),dz) for r,dz in ((radius,d),(outer,d+elevation+flute*(i%2)))])
    faces=[(2*i,2*i+1,2*((i+1)%slices)+1,2*((i+1)%slices)) for i in range(slices)]
    obj=solid('annular relief',verts,faces,colors[0])
    for other in colors[1:]:
        obj.data.materials.append(material(other))
    for i,p in enumerate(obj.data.polygons):
        p.material_index = i%len(colors)


serif = next((bpy.data.fonts.load(str(path)) for path in [
    Path('/usr/share/fonts/truetype/liberation2/LiberationSerif-Regular.ttf'),
    Path('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf')] if path.exists()),None)

part = 'smith'
# The plain parapet below the coping uses Smith’s surveyed masonry material.
box(0,14.76,4.00,1.71,-.13,.019,0x814e3d)
box(0,16.45,4.04,.085,-.15,.06,0xb4a58b)
for u,w in [(-2.4,1.165),(2.3,1.27)]:
    box(u,15.31,w,2.88,-.23,.101,0x814e3d)
    for side in [-1,1]:
        box(u+side*(w/2-.078),15.31,.156,2.88,-.24,.16,0x80513d)
    box(u,15.30,w+.04,.075,-.23,.125,0x7d503d)
    box(u,18.15,w+.06,.065,-.85,.155,0x80513d)
    box(u,18.215,w+.09,.065,-.88,.184,0x63513e)
# White classical frame, with projecting sill, paired pilasters and dentilled pediment.
paint,shade,face=0xe9e6d9,0xcfcabd,0xe5e1d3
box(0,14.49,1.27,1.25,.025,.087,shade)
box(0,14.55,1.20,.96,.087,.119,face)
for u in [-.56,.56]:
    box(u,14.48,.125,1.09,.086,.155,paint)
    for h in (14.46,14.54,15.52):
        box(u,h,.155,.053,.12,.195,paint)
for h,w,depth in [(14.42,1.28,.18),(14.49,1.33,.23),(14.55,1.25,.2),
                  (15.56,1.25,.18),(15.65,1.32,.22)]:
    box(0,h,w,.055,.077,depth,paint)
poly([(-.72,15.72),(.72,15.72),(0,16.10)],.055,.19,paint)
poly([(-.56,15.76),(.56,15.76),(0,16.02)],.191,.20,shade)
for s in (-1,1):
    rod((0,16.105,.204),(.73*s,15.72,.204),.025,paint)
for j in range(14):
    box((j-6.5)*.093,15.685,.046,.045,.16,.207,paint)
text('VERITAS',0,15.46,.13,.094,0x6d6559,font=serif)
for label,u,h in [('VI',-.37,15.30),('VII',-.39,15.09),('VIII',-.37,14.91),
                  ('IX',-.31,14.75),('X',-.17,14.68),('XI',.01,14.66),
                  ('XII',.20,14.69),('I',.33,14.79),('II',.39,14.97),('III',.40,15.20)]:
    text(label,u,h,.126,.084,0x817a6c,font=serif)
rod((-.08,15.35,.14),(.21,15.18,.47),.012,0x2a2a26)
rod((.23,15.24,.14),(.21,15.18,.47),.010,0x373832)

part = 'mather'
# Narrow recessed stair window, panel joints, and paired parapet shoulders.
concrete=(0xbdb399,0xc0b69f,0xbab09a)
def concrete_row(left,right,y,h,i):
    box((left+right)/2,y,right-left-.018,h-.018,-.11,0,concrete[i%3])
for i,(base,top) in enumerate([(0,2.8),(2.8,5.65),(5.65,8.5),(8.5,11.35),
                                (11.35,14.20),(14.2,16.5)]):
    intervals=[(-2.55,-.60),(.60,2.55)]
    if base>=11.35:
        intervals.insert(1,(-.60,.60))
    for j,(a,b) in enumerate(intervals):
        concrete_row(a,b,base,top-base,i+j)
for s in [-1,1]:
    concrete_row(.57 if s>0 else -2.55,2.55 if s>0 else -.57,16.50,.58,2)
box(0,0,1.20,2.80,-.22,-.11,0x413c33)
box(0,.05,1.04,2.24,-.105,-.08,0x493e32)
box(0,.84,.81,1.32,-.08,-.07,0x384340)
box(0,2.36,1.12,.45,-.105,-.08,0x918571)
rod((.40,.88,-.078),(.40,.88,-.022),.019,0xb6aa86,8)
box(0,2.82,1.2,8.56,-.24,-.095,0x343c3a)
for n in range(3):
    bottom=2.91+n*2.78
    box(0,bottom,1.055,2.70,-.095,-.065,[0x555e5c,0x405051,0x586660][n])
    box(0,bottom,1.10,.055,-.07,-.026,0x383933)
for s in [-1,1]:
    box(s*.571,2.82,.06,8.56,-.096,0,0x524e43)
# Raised dial, separate brass relief numerals and fluted reflective central boss.
cy=13.72
ring(0,cy,.001,1.02,.05,.02,[0x76583c])
ring(0,cy,1.02,1.02,.068,.27,[0x654a34,0x6c5039],80)
ring(0,cy,.62,1.025,.35,0,[0x987953,0x977852,0x9a7b54])
ring(0,cy,.001,.62,.42,-.059,[0xc5a460,0xdabd79],112,.030)
ring(0,cy,.61,.64,.378,-.02,[0x6c522e])
for i in range(60):
    t=i*TAU/60
    x,h=.911*math.sin(t),cy+.911*math.cos(t)
    rod((x,h,.349),(x,h,.372),.011 if i%5 else .018,0xc2a066,6)
nums=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI']
for i,label in enumerate(nums):
    t=i*TAU/12
    text(label,.757*math.sin(t),cy+.757*math.cos(t),.368,.193,0xc7a974,-t,font=serif)
for degrees,length,depth in [(296,.49,.477),(120,.83,.503)]:
    a=math.radians(degrees)
    def P(lat,rad):
        return (lat*math.cos(a)+rad*math.sin(a),cy-lat*math.sin(a)+rad*math.cos(a))
    poly([P(-.035,-.09),P(-.052,length*.66),P(0,length),P(.052,length*.66),P(.035,-.09)],
         depth,depth+.022,0x806237)
    poly([P(0,0),P(-.051,length*.66),P(0,length)],depth+.023,depth+.025,0xd9be77)
rod((0,cy,.445),(0,cy,.551),.050,0x51402d,16)

part='stone'
# Surveyed arch face; the two painted black flagstaffs lean up and out of the facade.
rod((0,0,0),(0,.05,.10),.107,0x35352e,16)
rod((0,0,.075),(0,.84,1.21),.025,0x262821)
rod((0,.83,1.21),(0,.87,1.25),.043,0x5f5c42)
verts=[]
for i in range(7):
    t=i/6
    for j in range(5):
        f=j/4
        verts.append((.06*math.sin(2.6*math.pi*t+f)*(.15+f), .32+.48*t-f*(1.11+.15*t),
                      .52+.67*t+.038*math.sin(f*math.pi)))
faces=[(i*5+j,(i+1)*5+j,(i+1)*5+j+1,i*5+j+1) for i in range(6) for j in range(4)]
obj=solid('hanging crimson banner',verts,faces,0x922735)
# The gold letters appear on both faces; rotate planar text into the plane of the cloth.
for side in (-1,1):
    for line,offset in [('STONE',.05),('HALL',-.065)]:
        text(line,0,0,0,.118,0xe0ba70,font=serif)
        label=objects[part][-1]
        label.rotation_euler=(math.pi/2,0,side*math.pi/2)
        label.location=(side*.066,-.875,.09+offset)

part='urn'
# Radially fluted bowl, scalloped ribbons and individually twisted flame lobes.
def vessel(profile, sides, color, modulation=None):
    verts=[]
    for h,r in profile:
        for i in range(sides):
            a=i*TAU/sides
            rr=r+(modulation(h,a) if modulation else 0)
            verts.append((rr*math.cos(a),h,rr*math.sin(a)))
    faces=[(j*sides+i,j*sides+(i+1)%sides,(j+1)*sides+(i+1)%sides,(j+1)*sides+i)
           for j in range(len(profile)-1) for i in range(sides)]
    solid('carved stone',verts,faces,color)
stone=0xb5a88f
vessel([(0,.22),(.025,.224),(.063,.203),(.09,.144),(.115,.098),(.17,.074),(.197,.085),
        (.212,.105),(.225,.102),(.237,.133),(.28,.159),(.34,.171),(.40,.174),(.44,.169),
        (.48,.173),(.54,.19),(.59,.219),(.65,.242),(.663,.266),(.69,.264),(.71,.275),
        (.77,.25),(.80,.205),(.814,.116),(.824,.066),(.85,.070),(.866,.09),(.876,.086)],64,stone,
       lambda h,a: .013*max(0,1-abs(h-.341)/.115)*math.cos(10*a))
for sector in range(8):
    for band in range(2):
        a0=sector*TAU/8
        def point(i):
            f=i/8; sag=math.sin(math.pi*f);a=a0+f*TAU/8
            h=.655-(.06+.014*band)*sag
            r=.242-.023*sag+.004*band
            return (r*math.cos(a),h,r*math.sin(a))
        for i in range(8):
            rod(point(i),point(i+1),.0065,[0xa99c83,0xc1b49a][band],5)
    a=sector*TAU/8
    rod((.24*math.cos(a),.65,.24*math.sin(a)),(.25*math.cos(a),.65,.25*math.sin(a)),.013,stone,8)
for j in range(14):
    a=TAU*j/14
    def wreath(t):
        b=a+t*TAU/14
        r=.26
        return (r*math.cos(b),.736-.021*math.sin(t*math.pi),r*math.sin(b))
    for i in range(4):
        rod(wreath(i/4),wreath((i+1)/4),.010,0xc2b49a,5)
for j in range(5):
    a=TAU*j/5
    rings=[(.866,.03,.027,0),(.91,.052,.052,.15),(.958,.05,.05,.32),
           (1.017,.03,.045,.62),(1.063+.012*math.cos(a),.003,.066,.85)]
    verts=[]
    for h,r,dist,twist in rings:
        verts += [(dist*math.cos(a+twist)+r*math.cos(i*TAU/9),h,
                   dist*math.sin(a+twist)+r*math.sin(i*TAU/9)) for i in range(9)]
    solid('flame lobe',verts,[(k*9+i,k*9+(i+1)%9,(k+1)*9+(i+1)%9,(k+1)*9+i)
                             for k in range(4) for i in range(9)],stone)
vessel([(.927,.049),(.98,.048),(1.043,.029),(1.093,.002)],13,stone)

# Low-detail meshes keep silhouettes at street distance. Native THREE.LOD
# switches before the individual letters, sash and relief become subpixel.
part='smith-lo'
box(0,14.45,1.28,1.25,.025,.17,paint)
poly([(-.72,15.72),(.72,15.72),(0,16.10)],.055,.19,paint)
box(0,14.76,4.00,1.71,-.13,.019,0x814e3d)
box(0,16.45,4.04,.085,-.15,.06,0xb4a58b)
part='matherlo'
box(0,0,5.10,16.50,-.11,0,0xbeb49e)
for s in [-1,1]:
    box(s*1.56,16.50,1.98,.58,-.11,0,0xbeb49e)
box(0,2.85,1.18,8.49,0,.018,0x495351)
box(0,.04,1.04,2.23,0,.018,0x574b3c)
ring(0,cy,.01,1.02,.22,.01,[0x9c7b50],16)
ring(0,cy,.01,.61,.25,0,[0xccac68],16)
part='stone-lo'
rod((0,0,0),(0,.84,1.21),.025,0x262821,5)
solid('banner',[(0,.32,.52),(0,.80,1.19),(0,-.45,1.19),(0,-.79,.52)],[(0,1,2,3)],0x922735)
part='urn-lo'
vessel([(0,.22),(.08,.145),(.17,.074),(.30,.16),(.47,.174),(.69,.27),(.77,.25),
        (.82,.07),(.95,.084),(1.09,.002)],10,stone)

# Evaluate Blender's actual triangulation and font meshes. Each packed vertex has
# millimetre position, signed 8-bit face normal, and source sRGB material colour.
bpy.context.view_layer.update()
graph=bpy.context.evaluated_depsgraph_get()
output=bytearray(b'RHO1')
for key,obs in objects.items():
    verts,faces=[],[]
    cache={}
    for obj in obs:
        ev=obj.evaluated_get(graph)
        mesh=ev.to_mesh()
        mesh.calc_loop_triangles()
        mat=ev.matrix_world
        normalmat=mat.to_3x3().inverted().transposed()
        for tri in mesh.loop_triangles:
            normal=(normalmat @ tri.normal).normalized()
            rgb=int(mesh.materials[tri.material_index].name[:6],16)
            for vertex in tri.vertices:
                p=mat @ mesh.vertices[vertex].co
                v=(*[round(c*1000) for c in (p.x,p.z,-p.y)],
                   *[round(c*127) for c in (normal.x,normal.z,-normal.y)],
                   *[(rgb>>c)&255 for c in (16,8,0)])
                if v not in cache:
                    cache[v]=len(verts)
                    verts.append(v)
                faces.append(cache[v])
        ev.to_mesh_clear()
    assert len(verts)<65536
    output.extend(struct.pack('<8sII',key.encode(),len(verts),len(faces)))
    output.extend(b''.join(struct.pack('<hhhbbbBBB',*v) for v in verts))
    output.extend(struct.pack(f'<{len(faces)}H',*faces))
    print(key,len(verts),len(faces)//3)
OUT.write_bytes(output)
OUT.with_suffix('.bin.gz').write_bytes(gzip.compress(output,mtime=0))
