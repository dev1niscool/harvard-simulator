"""Render the saved Blender scene from the same cameras as the web comparison."""
import argparse
import sys
from pathlib import Path

import bpy

parser = argparse.ArgumentParser()
parser.add_argument("outdir", type=Path)
parser.add_argument("views", nargs="+", help="Reference IDs stored on camera objects")
parser.add_argument("--width", type=int, default=768)
parser.add_argument("--samples", type=int, default=8)
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
args.outdir.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
cameras = {ob.get("reference_id"):ob for ob in scene.objects if ob.type == "CAMERA" and ob.get("reference_id")}
missing = set(args.views) - cameras.keys()
if missing:
    raise ValueError(f"Scene is missing the requested reference cameras: {sorted(missing)}")
scene.render.resolution_x = args.width
scene.render.resolution_y = round(args.width * 9/16)
scene.render.resolution_percentage = 100
scene.render.use_persistent_data = False
scene.render.image_settings.file_format = "PNG"
if scene.render.engine == "CYCLES":
    scene.cycles.samples = args.samples
    scene.cycles.use_denoising = False
for reference in args.views:
    scene.camera = cameras[reference]
    scene.render.filepath = str((args.outdir / f"{reference}.png").resolve())
    bpy.ops.render.render(write_still=True)
