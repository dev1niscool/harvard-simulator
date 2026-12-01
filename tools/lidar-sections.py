"""Export thin, paired samples for the interactive roof cross-sections.

Run after the roof audit creates subjects.json and residuals/*.npz in its cache.
Each little-endian int16 record is x, z, laser elevation, city roof elevation,
in decimetres. Horizontal coordinates are relative to the building's origin.
"""
import argparse
import json
import math
import runpy
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("cache", type=Path)
parser.add_argument("--residuals", type=Path, help="Directory of datum-aligned and registered audit pairs")
parser.add_argument("--audit-report", type=Path, default=ROOT / "research/lidar-roofs.json")
args = parser.parse_args()
residuals = args.residuals or args.cache / "residuals"
output = ROOT / "research/lidar-sections"
output.mkdir(exist_ok=True)
world = json.loads((ROOT / "assets/world.json").read_text())
subjects = json.loads((args.cache / "subjects.json").read_text())
gallery = json.loads((ROOT / "research/campus-elevations.json").read_text())
report = json.loads(args.audit_report.read_text())
audit = report["buildings"]
components = {}
roof_source = runpy.run_path(str(ROOT / "tools/roof-photography.py"))
registration = json.loads((ROOT / "src/roof-registration.js").read_text().split("roofRegistration=", 1)[1].rstrip(";\n "))
ground_meta = json.loads((ROOT / "assets/ground-meta.json").read_text())
ground_image = Image.open(ROOT / "assets/ground.jpg")
west, north, east, south = ground_meta["bounds"]
res_x, res_z = (east - west) / ground_image.width, (south - north) / ground_image.height


def aerial_image(identifier, pairs):
    if identifier in registration:
        _, x, z, _, _ = registration[identifier]
        shift = roof_source["TOWER_IMAGE_OFFSET"].get(identifier, (0, 0))
        return [f"../assets/references/roof-survey/{identifier}.webp",
                round(x + shift[0], 2), round(z + shift[1], 2), roof_source["RES"], roof_source["RES"]]
    low = np.min(pairs[:, :2], axis=0) - 9
    high = np.max(pairs[:, :2], axis=0) + 9
    left = max(0, math.floor((low[0] - west) / res_x))
    top = max(0, math.floor((low[1] - north) / res_z))
    right = min(ground_image.width, math.ceil((high[0] - west) / res_x))
    bottom = min(ground_image.height, math.ceil((high[1] - north) / res_z))
    file = f"{identifier}-aerial.webp"
    ground_image.crop((left, top, right, bottom)).save(output / file, quality=87, method=6)
    return ["lidar-sections/" + file, round(west + left * res_x, 3),
            round(north + top * res_z, 3), round(res_x, 6), round(res_z, 6)]


for identifier, places in sorted(subjects.items()):
    models = [row for row in world["meshes"] if row["id"] == identifier]
    shapes = [row["ring"] for row in world["buildings"] if row["id"] == identifier]
    component = {"id": identifier, "name": next((m["name"] for m in models if m["name"]), identifier)}
    component_report = audit[identifier]
    if "interiorSampledFraction" in component_report:
        component["sampledFraction"] = component_report["interiorSampledFraction"]
    component["holdout"] = component_report["holdout"]
    components[identifier] = component
    cache_file = residuals / (identifier + ".npz")
    if not cache_file.exists():
        continue
    with np.load(cache_file) as data:
        pairs = np.column_stack([data[key] for key in ("x", "z", "scan", "roof")])
        ground_values = np.broadcast_to(data["ground"], len(pairs))
        roof_sample = (data["roofSample"] if "roofSample" in data else
                       ((data["classification"] == 6) & (data["return_number"] == 1) &
                        (pairs[:, 2] >= ground_values + 2.25)))
        keep = np.isfinite(pairs).all(axis=1) & np.asarray(roof_sample, dtype=bool)
        rendered = data["renderRoof"][keep] if "renderRoof" in data else None
        ground = float(np.median(ground_values[keep])) if np.any(keep) else 0.0
        pairs = pairs[keep]
    component["returns"] = len(pairs)
    if not len(pairs):
        continue
    origin = np.floor(pairs[:, :2].min(axis=0)).astype(int)
    local = pairs[:, :2] - origin
    # One actual measured return closest to the centre of each display cell.
    # Ranking uses only XY so differences in elevation do not bias selection.
    step = max(.65, np.sqrt(np.prod(np.maximum(1, np.ptp(local, axis=0))) / 6000))
    cells = np.floor(local / step).astype(int)
    rank = np.square((cells + .5) * step - local).sum(axis=1)
    order = np.lexsort((rank, cells[:, 1], cells[:, 0]))
    first = np.r_[True, np.any(np.diff(cells[order], axis=0), axis=1)]
    indices = order[first]
    points = pairs[indices].copy()
    points[:, :2] -= origin
    packed = np.rint(points * 10)
    if np.max(np.abs(packed)) >= 32767:
        raise ValueError(f"Profile exceeds packed coordinate range: {identifier}")
    packed.astype("<i2").tofile(output / (identifier + ".bin"))
    if rendered is not None and identifier == report["widenerRepair"]["building"]:
        profile = identifier + "-rendered.i16"
        np.rint(rendered[indices] * 10).astype("<i2").tofile(output / profile)
        component["repair"] = {"profile": profile, **report["widenerRepair"]}
    minimum, maximum = pairs[:, :2].min(axis=0), pairs[:, :2].max(axis=0)
    center_x, center_z = (maximum + minimum) * .5
    radius = max(15.0, float(max(maximum - minimum)) * .75)
    roof_y = float(np.percentile(pairs[:, 2], 70) - ground)
    high_y = float(np.max(pairs[:, 2]) - ground)
    eye_y = max(roof_y + radius * .55, high_y + 7)
    dx, dz = radius * .72, radius * .87
    pose = [center_x - dx, center_z + dz, math.degrees(math.atan2(dx, dz)),
            math.degrees(math.atan2(roof_y - eye_y, math.hypot(dx, dz))), eye_y]
    component.update({
        "flight": [round(float(v), 2) for v in pose],
        "samples": len(points), "origin": origin.tolist(),
        "aerial": aerial_image(identifier, pairs),
        "outline": [[[round(x - int(origin[0]), 1), round(z - int(origin[1]), 1)]
                     for x, z in ring] for ring in shapes],
    })

# A re-run after a survey or footprint revision must drop superseded point files.
for path in output.glob("[0-9]*-[0-9]*.bin"):
    if not components.get(path.stem, {}).get("samples"):
        path.unlink()

sites = [{k: item[k] for k in ("id", "place", "group")} | {
    "parts": [i for i, names in subjects.items() if item["place"] in names]
} for item in gallery]
manifest = {"sites": sites, "parts": components}
(output / "index.json").write_text(json.dumps(manifest, ensure_ascii=False, separators=(",", ":")) + "\n")
print(f"{len(sites)} locations, {sum('samples' in r for r in components.values())} sampled records, "
      f"{sum(r.get('samples', 0) for r in components.values()):,} displayed measurements")
