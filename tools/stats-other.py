"""Build the source statistics for maps, archives, architecture, materials and sound."""
import argparse
import csv
import json
import math
import re
import struct
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urldefrag

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "research/stats-other.json"
GITHUB = "https://github.com/dev1niscool/harvard-simulator/blob/main/"


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def data(path):
    return json.loads(read(path))


def records(path):
    with (ROOT / path).open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))


def link(label, url):
    return {"label": label, "url": url}


def metric(name, value, unit, note, url, sources=()):
    row = dict(name=name, value=value, unit=unit, note=note, url=url)
    if sources:
        row["sources"] = list(sources)
    return row


def section(id, title, description, rows):
    return dict(id=id, title=title, description=description, rows=rows)


def maps():
    lawn_file = "assets/environment/lawns.json"
    lawn = data(lawn_file)
    route_file = "research/quad-walk.geojson"
    route = data(route_file)
    points = route["geometry"]["coordinates"]
    length = sum(math.hypot((b[0]-a[0])*82100, (b[1]-a[1])*111132) for a,b in zip(points, points[1:]))
    checks_file = "research/campus-map-crosscheck.csv"
    checks = records(checks_file)
    street_file = "research/street-cameras.json"
    street = data(street_file)
    pano_file = "research/landmark-panoramas.json"
    panos = data(pano_file)
    locations = Counter(r["landmark"] for r in panos["views"])
    street_credits = defaultdict(list)
    for camera in street:
        street_credits[camera["credit"]].append(camera)
    return section("map-sources", "Street maps and camera positions",
        "Mapped objects give the lawns their edges, identify residences and put a visitor at a documented street viewpoint.", [
        metric("OpenStreetMap lawn outlines", len({p["way"] for p in lawn["lawns"]}), "mapped lawns",
               "Closed grass polygons inside the game boundary. Each outline retains its original OpenStreetMap way ID.",
               lawn_file, [link("OpenStreetMap contributors · ODbL", lawn["source"])]),
        metric("OpenStreetMap · Tercentenary Theatre", len(lawn["theatrePaths"]), "paved area",
               f"Subtracting the mapped grass leaves {sum(len(p['holes']) for p in lawn['theatrePaths'])} interior cutouts in the walking surface.",
               lawn_file),
        metric("OpenStreetMap · Johnston Gate to the Quad", len(set(route["properties"]["ways"])), "contributing ways",
               f"The {round(length):,} m route follows {len(points)} coordinates along Garden and Shepard streets. Distance uses the game's local metre grid.",
               route_file, [link("Source on OpenStreetMap", route["properties"]["source"])]),
        metric("OpenStreetMap residence records", len({r["openstreetmap"] for r in checks if r["openstreetmap"]}), "linked features",
               "The residence ledger connects first-year dorms and Houses to the mapped features and Cambridge building IDs.", checks_file),
        metric("Google Maps residence pins", len({r["google_maps"] for r in checks if r["google_maps"]}), "place records",
               f"{sum(r['google_pin_check']=='Inside city building outline' for r in checks)} pins fall inside the matching city footprint. The ledger gives the measured distance for each pin just outside.", checks_file),
        metric("Google Street View · Kirkland and the Lampoon", len({r["panoramaId"] for r in panos["views"]}), "camera positions",
               f"The location and viewing direction were checked at {locations['kirkland']} Kirkland and {locations['lampoon']} Lampoon cameras. The game links to the public viewer.", pano_file),
        metric("KartaView street sequences", len({p["id"] for p in street}), "camera locations",
               f"The interactive map uses {len({p['seq'] for p in street})} sequences across {len({p['street'] for p in street})} named streets from {len({p['credit'] for p in street})} credited contributors. Camera records can also have a local photo.",
               street_file, [link(f"{credit} · {len(cameras)} camera positions",
                                  f"https://kartaview.org/details/{cameras[0]['seq']}/{cameras[0]['frame']}/track-info")
                             for credit, cameras in sorted(street_credits.items())]),
    ])


def film_and_archives():
    catalog_file = "research/house-film-archive.json"
    catalog = data(catalog_file)
    films = catalog["records"]
    by_channel = defaultdict(list)
    for film in films:
        by_channel[(film["publisher"], film["publisherUrl"] or film["source"])].append(film)
    previews = sum(r["visualSampleCount"] for r in films)
    watched = sum(r["completeViewing"] for r in films)
    retained = {r["file"] for r in catalog["frames"]}
    sphere_file = "assets/references/college-panoramas/sources.json"
    spheres = data(sphere_file)
    film_file = "assets/references/college-film/sources.json"
    college_film = data(film_file)
    tours_file = "research/tour-views.json"
    tours = data(tours_file)
    frames = [r for r in tours["views"] if r["type"] == "documentary-frame"]
    archive_path = "assets/references/archive-walks/sources.json"
    archive = data(archive_path)
    collections = Counter(r["collection"] for r in archive)
    walks = data("src/campus-walks.json")
    rows = [
        metric("Harvard Undergraduate Data Project", sum(r["catalogSource"] == catalog["primaryCatalog"] for r in films),
               "catalog entries", "The project's 2009–2023 Housing Day inventory supplied these video records to the larger film catalog.",
               catalog["primaryCatalog"], [link("Original catalog spreadsheet", catalog["catalogData"])]),
        metric("House and campus video publishers", len({r["id"] for r in films}), "cataloged titles",
               f"Across {len({r['publisher'] for r in films})} publishers, previews were visually reviewed for {sum(bool(r['visualSampleCount']) for r in films)} videos. The catalog records {watched} complete viewings.",
               catalog_file, [link(f"{name} · {len(videos)}", url)
                              for (name, url), videos in sorted(by_channel.items())]),
        metric("YouTube publisher previews", previews, "reviewed preview slots",
               f"The archive identifies {catalog['distinctSampleImageBytes']} distinct preview images and retains {len(retained)} exterior samples. The platform supplies no exact time for these automatic previews.",
               catalog_file),
        metric("Harvard College Admissions films", len({r["video"] for r in college_film}), "source videos",
               f"The field guide preserves {len(college_film)} time-coded frames. The ledger links the college's original videos and names the visible buildings.", film_file),
        metric("Harvard College and YouVisit", len({r["original"] for r in spheres}), "360° tour photographs",
               "These spheres can be explored in the guide. Radcliffe Yard also supplies the photographed daytime sky.",
               sphere_file, [link("Official virtual tour", spheres[0]["source"])]),
        metric("Internet Archive documentary footage", len({urldefrag(r["source"]).url for r in frames}), "source clips",
               f"These Harvard Square clips supplied {len(frames)} timestamped exterior frames. The ledger credits each film and links its exact time.", tours_file),
        metric("Linked campus and House tours", len(tours["externalTours"]), "tour listings",
               "The tour directory names the original publisher, the destination and whether a frame was retained. An external listing alone supplies no image to the game.", tours_file),
        metric("Campus walk photographs", len(walks), "authored walks",
               f"The routes use {sum(len(w['stops']) for w in walks)} photo-led stops. {sum(bool(s.get('archive')) for w in walks for s in w['stops'])} stops include a historical comparison.",
               "src/campus-walks.json"),
    ]
    for collection, count in sorted(collections.items()):
        entry = next(r for r in archive if r["collection"] == collection)
        note = ("Historical views in the campus walk reference collection, including the individual catalog records and rights statements."
                if entry["archival"] else "Contemporary comparison views in the campus walk reference collection.")
        rows.append(metric(collection, count, "walk reference image" if count == 1 else "walk reference images", note, archive_path,
                           [link("Example collection record", entry["source"])]))
    return section("films-archives", "Films, panoramas and archives",
        "Video titles, reviewed previews and retained files describe successive stages of research. A retained frame or archived image can also appear in the photo inventory.", rows)


def architecture():
    gate_notes = read("research/yard-perimeter.md")
    arrival = read("research/yard-arrival.md")
    chairs = re.search(r"(\d+) upright chairs, (\d+) low armchairs", arrival)
    # The published inventory counts both historic class portals and treats
    # side wickets as parts of the named gates.
    other_gates = int(re.search(r"(\d+) other named gate positions", gate_notes).group(1))
    garage = next(r for r in data("assets/garage-fronts/sources.json")["geometry"] if "pages" in r)
    crimson = [r for r in data("assets/crimson-office/sources.json") if "drawing " in r["title"]]
    lampoon = [r for r in records("assets/references/lampoon/sources.csv") if "case5370_app.pdf#page=" in r["source_url"]]
    pusey = next(r for r in data("assets/references/eastern-yard/sources.json") if r["file"] == "pusey-plan.webp")
    eliot = [r for r in data("assets/references/river-streets/sources.json") if r.get("type") == "Architectural drawing"]
    sculpture = data("assets/sculpture/sources.json")
    _, triangles = struct.unpack_from("<HH", (ROOT/"assets/sculpture/john-harvard.bin").read_bytes())
    moore = data("assets/sculpture/lamont-bronze.json")
    rows = [
        metric("Harvard Planning and the illustrated Yard gate plan", other_gates + 1, "named gate positions",
               "The plan identifies the gates around the Yard. City fence surveys, OpenStreetMap junctions and exterior photographs establish their alignment and ironwork.",
               "https://harvardplanning.emuseum.com/objects/80418/location-of-yard-gates",
               [link("Illustrated plan, page 3", "https://static1.squarespace.com/static/663155d33730196d96438a13/t/665478e91adfd810579b2d3c/1716812010125/cn_2016_May.pdf#page=3"),
                link("Gate modeling notes", GITHUB+"research/yard-perimeter.md")]),
        metric("Harvard Common Spaces · Old Yard chairs", sum(int(chairs[i]) for i in (1, 2)), "modeled seats",
               f"The Gazette, Crimson and Jacqueline Park document the two frame styles. The game places {chairs[1]} side chairs and {chairs[2]} low armchairs in a summer arrangement.",
               GITHUB+"research/yard-arrival.md", [link("Harvard Gazette", "https://news.harvard.edu/gazette/story/2011/04/how-inviting/"), link("The Harvard Crimson", "https://www.thecrimson.com/flyby/article/2020/5/13/flyby-investigates-yard-chairs/"), link("Jacqueline Park", "https://jacquelinehpark.com/vox")]),
        metric("Memorial Church accessibility map", 1, "mapped entrance approach",
               "The church map and two 2025 street photographs locate the switchback ramp on the western side of the south portico. Ramp dimensions are estimated.",
               "https://memorialchurch.harvard.edu/accessibility", [link("Entrance references","assets/references/yard-arrival/sources.json")]),
        metric("ART Architects · Lampoon restoration filing", len({r["source_url"] for r in lampoon}), "cited PDF pages",
               "Restoration photographs, original Wheelwright sketches, an aerial and the Mount Auburn elevation establish the castle's shape.",
               "assets/references/lampoon/sources.csv", [link(r["title"],r["source_url"]) for r in lampoon]),
        metric("Bruner/Cott and Trinity · The Garage", len(set(garage["pages"])), "cited PDF pages",
               "The existing-condition photographs and two street elevations locate arcade openings, stonework, windows and signs.",
               garage["url"], [link("Mount Auburn elevation, page 40", garage["url"]+"#page=40"),link("Dunster elevation, page 43", garage["url"]+"#page=43")]),
        metric("KPMB Architects · The Harvard Crimson", len(crimson), "elevation sheet",
               "Sheet A3.000 in the February 2025 Cambridge filing supplies the gable windows, stacks, steps and entrance proportions.",
               crimson[0]["source"]),
        metric("Architectural Record · Pusey Library", 1, "1976 plan",
               "The first-floor plan, reproduced by the Cambridge Historical Commission, locates the sunken court beside Houghton Library.",
               pusey["source"], [link("Published plan", pusey["original"])]),
        metric("Architecture magazine · Eliot House", len(eliot), "1931 gate drawing",
               "Constantin A. Pertzoff's drawing documents the curved stone pediment, cartouche, niches and railings on Memorial Drive.",
               eliot[0]["source"]),
        metric("Smithsonian American Art Museum · John Harvard", triangles, "triangles in the modeled bronze",
               f"The Smithsonian inventory supplies the inscription transcription. {len(sculpture['photos'])} source photographs document the seated figure and pedestal.",
               sculpture["record"], [link("Sculpture ledger", "assets/sculpture/sources.json")]),
        metric("Henry Moore · Large Four Piece Reclining Figure", 1, "site-specific sculpture",
               "The modeled bronze follows Daderot's contours, an OpenStreetMap position and the published edition length. The bronze artwork is credited to the Henry Moore Foundation.",
               "assets/sculpture/lamont-bronze.json",[link("Museum of Fine Arts site record",moore["artwork"]),link("Published dimensions",moore["dimensions"]),link("OpenStreetMap position",moore["site"])]),
    ]
    return section("drawings-sculpture", "Drawings, site records and sculpture",
        "Original plans and conservation records identify entrances, relief, dimensions and features hidden from an overhead camera.", rows)


def sound_and_materials():
    notes = read("research/campus-sound.md")
    wildlife = []
    for line in notes.splitlines():
        if not line.startswith("| ") or "inaturalist.org/observations/" not in line:
            continue
        species = line.split(", *")[0].strip("| ")
        start, end = re.search(r"(\d+\.\d+) to (\d+\.\d+) seconds", line).groups()
        duration = float(end) - float(start)
        refs = re.findall(r"\[([^]]+)\]\((https://www\.inaturalist\.org/observations/\d+)\)", line)
        wildlife.append(metric("iNaturalist · "+species, round(duration,1), "seconds of field audio",
                               refs[-1][0]+". The observation record provides the location and credits.",
                               refs[-1][1], [link(label,url) for label,url in refs[:-1]]))
    sound_dir = ROOT/"assets/sound"
    samples = list(sound_dir.glob("*.mp3"))
    ambient = [p for p in samples if p.stem.startswith("step-") or p.stem in ("memorial-drive","river-lap")]
    bells = [p for p in samples if p.stem in ("memorial-bell","lowell-peal")]
    canopy = read("research/canopy.md")
    poly = re.findall(r"\[([^]]+)\]\((https://polyhaven\.com/a/[^)]+)\)",canopy)
    return section("materials-sound", "Materials, light and sound",
        "The game uses field recordings, scanned surfaces and original effects based on published observations.", [
        metric("Poly Haven", len({url for _,url in poly}), "scanned assets",
               "Three bark textures and one fir-branch scan supply tree surfaces. The foliage notes credit Rob Tuytel, Charlotte Baglioni, Dimitrios Savva and Rico Cilliers.",
               "https://polyhaven.com/license", [link(label,url) for label,url in poly]),
        metric("Harvard College · Radcliffe Yard sky", 1, "panorama",
               "Clouds come from the upper sky in the Radcliffe Yard lawn sphere. The horizon under the photographed treetops is reconstructed.",
               next(r["original"] for r in data("assets/references/college-panoramas/sources.json") if r["title"]=="Radcliffe Yard lawn")),
        metric("NOAA solar calculations", 1, "solar-position model",
               "Cambridge local time uses the date and campus coordinates to calculate sunlight direction and altitude in the browser.",
               "https://gml.noaa.gov/grad/solcalc/calcdetails.html"),
        metric("Freesound · themfish", int(re.search(r"(\d+)-second mono adaptation",notes)[1]), "seconds of street audio",
               "A loop adapted from the 2007 recording of Harvard Square plays near the recordist's pin.", "https://freesound.org/people/themfish/sounds/33544/"),
        *wildlife,
        metric("Memorial Church and Lowell House",len(bells),"synthesized bell tracks",
               "Published bell histories, recordings and schedules informed two original reconstructions.",
               GITHUB+"research/campus-sound.md", [link("Memorial Church bell", "https://news.harvard.edu/gazette/story/2014/06/sound-technique/"),link("Lowell bells", "https://lowell.harvard.edu/lowell-house-bells")]),
        metric("Original ambient effects and footsteps", len(ambient), "synthesized tracks",
               "Road traffic, water and four footstep surfaces complete the soundscape. Soundwalk reports document the audible conditions along the Charles.",
               GITHUB+"tools/render-campus-audio.py",
               [link("WBUR soundwalk", "https://www.wbur.org/news/2026/04/15/walking-festival-of-sound"),link("Harvard Design Magazine", "https://www.harvarddesignmagazine.org/articles/jacek-smolicki-designers-and-soundwalk-loeb-fellow-2/")]),
    ])


def production():
    sites = data("research/peer-walkthrough-evidence.json")["sites"]
    peers = [link(s["name"],s["url"]) for s in sites]
    peers.extend([link("Stanford Simulator","https://stanfordsimulator.com/"),link("Wisconsin–Madison Simulator","https://uwmadisonsimulator.com/"),link("Yashvir's Harvard Simulator","https://harvard.yashvir.me/")])
    return section("production-tools", "Production and design references",
        "These tools and examples influenced the walkthrough, its rendering or its optional online features.", [
        metric("Three.js", len(list((ROOT/"vendor").glob("three.*.js"))), "runtime modules",
               "The bundled library renders the campus, camera, materials and lighting.", "https://threejs.org/"),
        metric("Blender", len(list((ROOT/"research").glob("*.blend"))), "editable scene",
               "The downloadable project layers measured building shells, a sample of laser returns and reconstructed architectural details.",
               "research/harvard-lidar.blend", [link("Blender project notes",GITHUB+"research/harvard-lidar-blender.md"),link("Blender", "https://www.blender.org/")]),
        metric("Google Fonts", len(list((ROOT/"assets/fonts").glob("*.ttf"))), "locally hosted font files",
               "DM Sans and the roman and italic styles of Instrument Serif supply the interface typography.",
               "credits.html#software", [link("DM Sans license","https://github.com/google/fonts/blob/main/ofl/dmsans/OFL.txt"),link("Instrument Serif license","https://github.com/google/fonts/blob/main/ofl/instrumentserif/OFL.txt")]),
        metric("PeerJS", len(list((ROOT/"vendor").glob("peerjs*.js"))), "optional client library",
               "Invite-only group walks can connect participants over WebRTC.", "https://peerjs.com/"),
        metric("Eclipse Mosquitto",len(set(re.findall(r"wss://test\.mosquitto\.org[^']+", read("src/room-transport.js")))),"optional relay endpoint",
               "The public MQTT broker carries encrypted room messages when players use the relay.", "https://test.mosquitto.org/"),
        metric("Campus simulator creators",len(peers),"reference games",
               "The comparison notes document title screens, maps, touch navigation, discoveries and movement controls.",
               GITHUB+"research/simulators.md", peers),
        metric("CityBLD and WorldBLD",1,"architectural design study",
               "The review examined the tool's public demonstrations, documentation and street renders for façade depth, ground-floor transitions and weathering.",
               GITHUB+"research/city-world-bld.md", [link("WorldBLD studio", "https://worldbld.com/tools")]),
    ])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify the published file without updating it")
    args = parser.parse_args()
    sections = [maps(), film_and_archives(), architecture(), sound_and_materials(), production()]
    result = json.dumps({"sections": sections}, ensure_ascii=False, indent=2) + "\n"
    if args.check:
        if not OUT.is_file() or OUT.read_text(encoding="utf-8") != result:
            raise SystemExit(f"{OUT.name} is stale. Run python3 tools/stats-other.py.")
    else:
        OUT.write_text(result, encoding="utf-8")
    print(f"{sum(len(s['rows']) for s in sections)} statistics in {len(sections)} sections.")


if __name__ == "__main__":
    main()
