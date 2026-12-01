"""Count municipal sources in the released game. Uses standard Python, Node, and the vendored renderer."""
import argparse
from collections import Counter
import json
import math
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "research/stats-city.json"
GIS = "https://www.cambridgema.gov/gis/gisdatadictionary/"
CITY_DATA = "https://github.com/cambridgegis/cambridgegis_data/tree/main/"
SCENE_ITEM = "https://www.arcgis.com/home/item.html?id=ee1756ebea674f2596aeb52d5f80a927"
SCENE_DOC = "https://www.cambridgema.gov/gis/3d/3ddata/scenelayerpackage"
TREE_DOC = GIS + "environmental/environmental_streettrees"

# Read each shell's vertex-array offset through an instrumented property. This
# identifies geometry actually requested by the game, including dedicated builders,
# regardless of duplicate footprint links or a landmark replacing its original shell.
RUNTIME_QUERY = """
import {readFile} from 'node:fs/promises';
import * as T from './vendor/three.module.min.js';
import {addBuildings} from './src/buildings.js';
import {addCorridorLandmarks} from './src/corridor-landmarks.js';
import {addHouseUpgrades} from './src/house-upgrades.js';
import {presentTree} from './src/canopy.js';
import {perimeterSections} from './src/yard-perimeter-data.js';
const world = JSON.parse(await readFile('assets/world.json'));
const used = new Set();
for (const [index, mesh] of world.meshes.entries()) {
    const start = mesh.start;
    Object.defineProperty(mesh, 'start', {get() { used.add(index); return start; }});
}
T.TextureLoader.prototype.load = () => new T.Texture();
globalThis.fetch = async path => new Response(await readFile(path));
for (const assemble of [addBuildings, addCorridorLandmarks, addHouseUpgrades]) {
    await assemble(T, new T.Scene(), world);
}
const visible = world.treeData.map((row, i) => presentTree(row) ? i : null).filter(i => i !== null);
console.log(JSON.stringify({meshes: [...used], trees: visible, sections: perimeterSections}));
"""


def row(name, value, unit, note, url, identifier=None):
    result = dict(name=name, value=value, unit=unit, note=note, url=url)
    if identifier:
        result["id"] = identifier
    return result


def section(identifier, title, description, rows):
    return dict(id=identifier, title=title, description=description, rows=rows)


def calculate():
    world = json.loads((ROOT / "assets/world.json").read_bytes())
    run = subprocess.run(["node", "--input-type=module"], cwd=ROOT, check=True,
                         text=True, input=RUNTIME_QUERY, stdout=subprocess.PIPE)
    runtime = json.loads(run.stdout)
    meshes = world["meshes"]
    vertex_count = sum(m["count"] for m in meshes)
    if vertex_count * 12 != (ROOT / "assets/structures.bin").stat().st_size:
        raise ValueError("Mesh counts do not match the packed XYZ float32 array.")
    linked = {i for b in world["buildings"] for i in b.get("meshes", [])}
    used = set(runtime["meshes"])
    sections = [section("cambridge-3d", "Cambridge’s 3D building model",
        "The City of Cambridge GIS publishes the 3D Active scene layer. CyberCity 3D measured roofs "
        "from overlapping aerial photographs taken on flyovers between 2010 and 2023. Cambridge staff "
        "edited and supplemented some models. The city describes roof features larger than one metre "
        "and a photogrammetric precision of about ten centimetres. These figures describe the city’s source survey.",
        [row("3D model components used by the scene", len(used), "meshes",
             "Distinct city meshes whose vertex coordinates the game reads to construct campus architecture. A single building can have several components.",
             SCENE_DOC, "building-meshes"),
         row("City geometry in the download", len(meshes), "meshes",
             "The simulator imports the city’s ArcGIS scene, converts the coordinates to local metres and removes superimposed duplicates.",
             SCENE_ITEM, "imported-meshes"),
         row("Components matched to building footprints", len(linked), "meshes",
             f"{len(meshes)-len(linked):,} imported components have no active footprint link. "
             f"The scene skips {len(linked-used):,} linked shells where it uses custom architecture or keeps space open.",
             "assets/world.json"),
         row("Source triangles read by the scene", sum(meshes[i]["count"] for i in used) // 3, "triangles",
             f"The full city extract holds {vertex_count//3:,} triangles. The renderer cuts doors, passages and light courts into this geometry and adds details.",
             "assets/structures.bin")])]

    buildings = world["buildings"]
    archived = world["surveyOnlyBuildings"]
    segments = Counter(r["kind"] for r in world["roads"])
    surfaces = Counter(p["source"] for p in world["surfaces"])
    rows = [row("Building outlines on the map", len(buildings), "footprint parts",
                "The city records building outlines, base elevations, eaves and top heights. Several parts can belong to one building.",
                GIS + "basemap/basemap_buildings", "active-footprints"),
            row("Older outlines retained for comparison", len(archived), "footprint parts",
                f"Of {len(buildings)+len(archived):,} footprint parts, two older outbuildings are documented on the lawn by Memorial Church. Aerial photographs guided their omission from the walk.",
                "research/tercentenary-lawn.webp"),
            row("Street centrelines", segments["street"], "segments",
                "Named and unnamed road segments clipped to the map boundary.", CITY_DATA + "Trans/Street_Centerlines"),
            row("Sidewalk centrelines", segments["path"], "segments",
                "The pedestrian network includes junctions and paths. The count is the number of line segments.",
                CITY_DATA + "Trans/Sidewalk_Centerlines")]
    layer_details = {
        "roads": ("Road surfaces", "Roads", "Includes large joined roadway polygons and traffic islands."),
        "sidewalks": ("Sidewalk surfaces", "Sidewalks", "Includes tree wells, ramps, and brick, concrete and asphalt sidewalks."),
        "walkways": ("Private walkways", "Private_Walkways", "Routes on private property, including campus paths."),
        "footpaths": ("Public footpaths", "Public_Footpaths", "Paved and unpaved public paths."),
        "parking": ("Parking lots", "Parking_Lots", "Paved and unpaved parking surfaces."),
        "plazas": ("Plazas", "Plazas", "Paved gathering spaces and plaza edges."),
        "bridges": ("Bridge features", "Bridges", "Includes a tunnel feature stored in the map layer. The outdoor renderer skips the tunnel surface."),
    }
    if set(layer_details) != set(surfaces):
        raise ValueError("A new surface source needs attribution.")
    for layer, (name, directory, note) in layer_details.items():
        rows.append(row(name, surfaces[layer], "polygons", note, CITY_DATA + "Basemap/" + directory))
    rows.extend([row("Open space", len(world["parks"]), "polygons",
                     "City open-space boundaries supply the green areas on the map.", CITY_DATA + "Recreation/Open_Space"),
                 row("Water bodies", len(world["water"]), "polygon" if len(world["water"]) == 1 else "polygons",
                     "The Charles River’s mapped shoreline supplies the water surface inside the playable bounds.",
                     CITY_DATA + "Hydro/Water_Bodies")])
    sections.append(section("cambridge-basemap", "Cambridge streets, footprints and ground",
        "Cambridge GIS publishes these layers in its public data repository. The footprint dictionary credits "
        "WSP with photogrammetric basemap work using the April 12 and 22, 2018 flyovers. The simulator clips "
        f"features at its boundary. Its {len(world['surfaces']):,} ground polygons come from seven city layers.", rows))

    trees = world["treeData"]
    if len(world["trees"]) != len(trees):
        raise ValueError("Tree positions and attributes must correspond.")
    visible = [trees[i] for i in runtime["trees"]]
    matched = sum(t.get("height", 0) > 0 and t.get("radius", 0) > 0 for t in visible)
    species = {t["species"] for t in visible if t["species"]}
    canopy = world["meta"]["canopy"]
    sections.append(section("cambridge-trees", "Trunks and tree crowns",
        "Cambridge Public Works and the city arborist maintain the tree inventory. It includes Harvard trees as well as "
        "city, state and privately maintained trees. Cambridge’s separate 2024 canopy survey estimates crown height "
        "and radius from LiDAR. The game pairs a crown with a nearby inventoried trunk.",
        [row("Trees in the walkthrough", len(visible), "trees",
             "Counts every retained planting position once. Nearby branches and distant tree images represent the same tree.", TREE_DOC, "trees"),
         row("Tree positions from the inventory", len(trees), "records",
             f"The import selects active tree sites. The game omits {len(trees)-len(visible)} older dogwood records where photographs show the new Memorial Church ramp.",
             CITY_DATA + "Environmental/Trees"),
         row("Mapped crowns matched to a rendered tree", matched, "trees",
             "The 2024 canopy layer supplies each matched tree’s estimated height and crown radius. Neighboring crowns can overlap.", canopy),
         row("Crowns sized by the simulator", len(visible)-matched, "trees",
             "Where a tree lacks a crown match, its inventory label and available trunk diameter guide a height and width estimate.",
             "https://github.com/dev1niscool/harvard-simulator/blob/main/research/canopy.md"),
         row("Recorded trunk diameters", sum(t["diameter"] > 0 for t in visible), "trees",
             "The inventory records diameter in inches, usually measured 4.5 feet above ground.", TREE_DOC),
         row("Different inventory names", len(species), "labels",
             "Distinct nonempty common-name or species labels among rendered trees. Some labels identify a genus or a cultivar.",
             TREE_DOC)]))

    perimeter = runtime["sections"]
    length = sum(math.dist(a, b) for part in perimeter for a, b in zip(part["line"], part["line"][1:]))
    sections.append(section("cambridge-boundary", "Harvard Yard’s perimeter",
        "Cambridge fence and wall surveys fix the bends and returns of the boundary. Harvard planning records, "
        "photographs and OpenStreetMap crossings locate individual gate openings.",
        [row("Yard boundary from fence and wall lines", round(length), "metres",
             "Total traced length, including gate openings, inset forecourts and bowed sections.",
             GIS + "basemap/basemap_fences"),
         row("Traced sections of the boundary", len(perimeter), "sections",
             "The city wall lines locate masonry features such as the Canaday semicircle and Lamont terrace. Each section follows its measured alignment.",
             GIS + "basemap/basemap_walls")]))
    return {"sections": sections}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail if the published inventory differs.")
    args = parser.parse_args()
    result = json.dumps(calculate(), ensure_ascii=False, indent=2) + "\n"
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_text() != result:
            parser.exit(1, "Regenerate research/stats-city.json with python tools/stats-city.py.\n")
    else:
        OUTPUT.write_text(result)
    print(f"Verified municipal geometry, basemap layers, trees and Yard boundary in {OUTPUT.name}.")
