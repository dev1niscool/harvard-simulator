"""Rectify individual joinery and stonework from the credited local House photographs."""
from pathlib import Path

from PIL import Image

assets = Path(__file__).resolve().parents[1] / "assets"
source = assets / "references" / "houses"
destination = assets / "house-west-refinements"
# Clockwise corners on copies fitted into the recorded display dimensions.
parts = [
    ("cabot4", (900, 675), [(540, 220), (565, 210), (568, 264), (544, 274)]),
    ("cabot4", (900, 675), [(548, 451), (578, 446), (583, 530), (553, 531)]),
    ("pfoho1", (900, 603), [(373, 209), (492, 209), (491, 411), (373, 411)]),
    ("pfoho1", (900, 603), [(164, 230), (222, 230), (222, 286), (164, 286)]),
    ("pfoho1", (900, 603), [(59, 111), (692, 126), (691, 153), (58, 140)]),
    ("currier12", (900, 603), [(343, 325), (350, 324), (349, 369), (341, 370)]),
    ("eliot10", (510, 680), [(144, 167), (184, 178), (181, 234), (140, 223)]),
    ("eliot10", (510, 680), [(250, 313), (286, 321), (287, 386), (251, 378)]),
]
cell = (320, 224)
atlas = Image.new("RGB", (cell[0]*4, cell[1]*2))
for i, (name, (width, height), corners) in enumerate(parts):
    with Image.open(source / (name + ".webp")) as photo:
        points = [(x*photo.width/width, y*photo.height/height) for x, y in corners]
        quad = tuple(v for k in (0, 3, 2, 1) for v in points[k])
        crop = photo.transform(cell, Image.Transform.QUAD, quad, Image.Resampling.BICUBIC)
        atlas.paste(crop, ((i % 4)*cell[0], (i // 4)*cell[1]))
atlas.save(destination / "residential-joinery.webp", quality=90, method=6)


# Sun and shade shift steel and brick differently in the Daniels photograph.
# Two separate crops retain its dark clinker colour and weathered lintel.
with Image.open(source / "currier12.webp") as photo:
    scale_x, scale_y = photo.width/900, photo.height/603
    material = Image.new("RGB", (192, 192))
    for corners, y, height in [
        ([(242, 341), (270, 334), (269, 383), (241, 388)], 0, 144),
        ([(396, 304), (447, 295), (447, 303), (396, 312)], 144, 48),
    ]:
        coords = [(x*scale_x, v*scale_y) for x, v in corners]
        quad = tuple(v for k in (0, 3, 2, 1) for v in coords[k])
        crop = photo.transform((192, height), Image.Transform.QUAD, quad, Image.Resampling.BICUBIC)
        red, green, blue = crop.split()
        crop = Image.merge("RGB", (red.point(lambda v: v*1.15+4), green.point(lambda v: v*1.06+4), blue.point(lambda v: v*.91+4)))
        material.paste(crop, (0, y))
    material.save(destination / "daniels-spandrels.webp", quality=91, method=6)
