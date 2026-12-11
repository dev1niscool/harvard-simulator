"""Independently check the complete exported map and its binary attribute ranges."""
import argparse
import collections
import json
import mmap
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image

parser = argparse.ArgumentParser()
parser.add_argument("capture", type=Path)
parser.add_argument("--output", type=Path)
args = parser.parse_args()
with (args.capture / "scene.json").open() as f:
    scene = json.load(f)
assert scene["units"] == "meter" and scene["axis"] == "Y_UP_RIGHT_HANDED"
geometry = scene["geometries"]
materials = scene["materials"]
extras = scene["extras"]
counts = collections.Counter()
texture_files = set()
tree_sites = collections.Counter()

for material in [*materials, extras["sky"]]:
    for desc in material.values():
        if not isinstance(desc, dict) or "file" not in desc:
            continue
        filename = desc["file"]
        if filename in texture_files:
            continue
        with Image.open(args.capture / filename) as im:
            if (im.width, im.height) != (desc["width"], desc["height"]):
                raise ValueError(f"Image dimensions disagree for {filename}")
            im.verify()
        texture_files.add(filename)

sizes = {"f32":"<f4","u32":"<u4"}
with (args.capture / scene["binary"]).open("rb") as f, mmap.mmap(f.fileno(),0,access=mmap.ACCESS_READ) as binary:
    assert len(binary) == scene["stats"]["binaryBytes"]
    def read(desc):
        n, size, offset = desc["count"], desc["itemSize"], desc["offset"]
        assert n >= 0 and size > 0 and offset >= 0
        data = np.frombuffer(binary, dtype=sizes[desc["type"]], count=n*size, offset=offset)
        return data.reshape(n,size)

    faces = []
    for g in geometry:
        for field in ("position", "normal", "uv", "uv1", "color", "stemAxis"):
            if field not in g:
                continue
            a = read(g[field])
            if len(a) != g["position"]["count"] or not np.isfinite(a).all():
                raise ValueError(f"Invalid {field} in {g['name']}")
            del a
        n = g["position"]["count"]
        if "index" in g:
            ix = read(g["index"])
            if ix.size and int(ix.max()) >= n:
                raise ValueError(f"Out-of-range index in {g['name']}")
            n = ix.size
            del ix
        assert n % 3 == 0, g["name"]
        for group in g["groups"]:
            assert group["start"] >= 0 and group["count"] >= 0 and group["start"] + group["count"] <= n, g["name"]
        faces.append(n // 3)

    anchors = {name:False for name in ("Kirkland", "Widener", "Mather", "Annenberg", "El Jefe")}
    for obj in scene["objects"]:
        assert all(0 <= mid < len(materials) for mid in obj["materials"])
        assert len(obj["matrix"]) == 16 and np.isfinite(obj["matrix"]).all()
        for name in anchors:
            anchors[name] |= name.casefold() in obj["path"].casefold()
        instances = obj.get("instances", {})
        copies = instances.get("matrices",{}).get("count",1)
        if obj["name"].startswith("Nearby ") and obj["name"].endswith(" foliage"):
            matrices = read(instances["matrices"])
            local = np.column_stack((matrices[:,12:15],np.ones(len(matrices))))
            world = local @ np.array(obj["matrix"]).reshape(4,4)
            tree_sites.update(map(tuple,np.rint(world[:,[0,2]]*100).astype(int)))
            del matrices
        for key, desc in instances.items():
            a = read(desc)
            assert np.isfinite(a).all() and len(a)==copies, key
            del a
        counts["instancePlacements"] += copies if instances else 0
        counts["trianglesWithInstances"] += faces[obj["geometry"]] * copies
assert counts["trianglesWithInstances"] == scene["stats"]["triangles"]
assert len(texture_files) == scene["stats"]["images"]
assert all(anchors.values()), anchors
root = Path(__file__).resolve().parents[2]
source_roots = subprocess.check_output(["node","--input-type=module","-e", """
import {presentTree,trunkPoint} from './src/canopy.js';
import fs from 'node:fs';
const w=JSON.parse(fs.readFileSync('assets/world.json'));
console.log(JSON.stringify(w.trees.flatMap((p,i)=>presentTree(w.treeData[i])?[trunkPoint(p,w.treeData[i])]:[])));
"""],cwd=root)
expected = collections.Counter(map(tuple,np.rint(np.array(json.loads(source_roots))*100).astype(int)))
assert expected==tree_sites and sum(expected.values())==extras["treeCount"], "Tree roots differ from the website"
assert extras.get("windowDetail",{}).get("windows",0)>0, "Missing close window geometry"
report = {
    "coordinateSystem": scene["axis"], "units": scene["units"],
    "mapBounds": extras["worldBounds"], "objects": len(scene["objects"]),
    "meshGeometries": len(geometry), "uniqueMeshTriangles": sum(faces),
    **counts, "materials":len(materials),"imagesChecked":len(texture_files),
    "sourceTrees":extras["sourceTreeRecords"],"renderedTrees":extras["treeCount"],
    "windowDetail":extras["windowDetail"],"namedLandmarks":anchors
}
out=json.dumps(report,indent=2,ensure_ascii=False)
if args.output:
    args.output.write_text(out+"\n")
print(out)
