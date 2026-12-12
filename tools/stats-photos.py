"""Count field-guide image files and their citations. Run with --check in CI."""
import argparse
import csv
import hashlib
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import unquote, urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parents[1]
PUBLISHED = ROOT / "research/stats-photos.json"
REFERENCES = ROOT / "assets/references"

# Preserve the original citation host, so even separate Harvard collections
# and the Crimson's image service can be accounted for independently.
NAMES = {
    "kartaview.org": "KartaView",
    "commons.wikimedia.org": "Wikimedia Commons",
    "www.arcgis.com": "MassGIS aerial imagery on ArcGIS",
    "www.cambridgema.gov": "City of Cambridge",
    "www.digitalcommonwealth.org": "Digital Commonwealth",
    "harvardplanning.emuseum.com": "Harvard Planning and Design",
    "news.harvard.edu": "Harvard Gazette",
    "www.thecrimson.com": "The Harvard Crimson",
    "thumbnails.thecrimson.com": "The Harvard Crimson image service",
    "www.loc.gov": "Library of Congress",
    "www.youtube.com": "House and student film publishers on YouTube",
    "www.youvisit.com": "Harvard College virtual tour on YouVisit",
    "college.harvard.edu": "Harvard College",
    "archive.org": "Internet Archive",
    "www.huhousing.harvard.edu": "Harvard University Housing",
    "graduatecommons.huhousing.harvard.edu": "Harvard Graduate Commons",
    "memorialchurch.harvard.edu": "The Memorial Church",
    "calendar.college.harvard.edu": "Harvard College Calendar",
    "www.loopnet.com": "LoopNet",
    "cambridgehistoricalcommission.blog": "Cambridge Historical Commission",
    "library.harvard.edu": "Harvard Library",
    "www.hmdb.org": "Historical Marker Database",
    "www.shawmut.com": "Shawmut Design and Construction",
    "www.faainc.com": "Finegold Alexander Architects",
    "dso.college.harvard.edu": "Harvard College Dean of Students Office",
    "www.bu.edu": "Boston University",
    "grendelsden.com": "Grendel’s Den",
    "bostonrealestatetimes.com": "Boston Real Estate Times",
    "construction.harvard.edu": "Harvard Construction Mitigation",
    "www.usmodernist.org": "USModernist",
    "turnerconstruction.com": "Turner Construction",
    "winthrop.harvard.edu": "Winthrop House",
    "jacquelinehpark.com": "Jacqueline H. Park",
    "www.bostonhiddengems.com": "Boston Hidden Gems",
    "www.annestravels.net": "Anne’s Travels",
    "www.ehs.harvard.edu": "Harvard Environmental Health and Safety",
    "alumni.harvard.edu": "Harvard Alumni Association",
    "gsas.harvard.edu": "Harvard Griffin GSAS",
    "www.nps.gov": "National Park Service",
    "www.verani.com": "Verani Realty",
    "www.timeout.com": "Time Out",
    "www.harvardsquare.com": "Harvard Square Business Association",
    "topdrawershop.com": "Topdrawer",
    "www.districtadvisors.com": "District Real Estate Advisors",
    "images1.showcase.com": "Showcase property documents",
    "www.scenicshopping.com": "Scenic Shopping",
    "www.studiotyak.com": "Studio Tyak",
    "invest.jll.com": "JLL",
    "www.cambridgeday.com": "Cambridge Day",
    "www.postcard.inc": "Postcard",
    "abbotbuilding.com": "Abbot Building Restoration",
    "www.harvardmagazine.com": "Harvard Magazine",
    "niclehoux.com": "Nic Lehoux",
    "www.stashrewards.com": "Stash Hotel Rewards",
    "www.bostonglobe.com": "The Boston Globe",
    "www.zillow.com": "Zillow",
    "www.flickr.com": "Flickr",
}
COLLECTION_NAMES = {
    "street-cameras": "Mapped street cameras", "corridor-aerials": "Corridor footprint aerials",
    "tour-views": "Street and documentary archive", "archive-walks": "Historical and modern archive walks",
    "streets": "Cambridge assessor exteriors", "roof-survey": "Roof survey aerials",
    "street-views": "Street viewpoints", "housing-films": "House film previews",
    "corridor-extra": "Additional corridor exteriors", "first-year/harvard-planning": "Harvard Planning dormitory records",
    "glazing": "Dormitory glazing", "river-house-ornament": "River House ornaments",
    "yard-architecture-details": "Yard entrances, gates and ornaments",
    "north-campus": "Memorial Hall and Science Center references",
    "streets/updates": "Updated street exteriors", "assets/photos": "Harvard Yard title photograph",
    "assets/sculpture": "Lamont sculpture reference", "college-panoramas": "College tour panorama previews",
    "college-film": "College Admissions film stills",
}


def read(path):
    return json.loads((ROOT / path).read_text())


def records(data):
    if isinstance(data, dict):
        yield data
        for child in data.values():
            yield from records(child)
    elif isinstance(data, list):
        for child in data:
            yield from records(child)


def is_url(value):
    return isinstance(value, str) and value.startswith(("https://", "http://"))


def media_url(value):
    """Identify an image/video/document payload, including publisher image services."""
    if not is_url(value):
        return None
    link = urlsplit(value)
    if link.path.startswith("/wiki/"):
        return None
    suffixes = (".jpg", ".jpeg", ".png", ".webp", ".gif", ".tif", ".tiff", ".avif", ".mp4", ".pdf")
    if not (link.path.lower().endswith(suffixes) or link.hostname == "cdn.kartaview.org"
            or "/internal/media/dispatcher/" in link.path):
        return None
    query = "&".join(x for x in link.query.split("&")
                     if not x.startswith(("utm_", "_=")))
    return urlunsplit((link.scheme, link.netloc, link.path, query, ""))


def ledger_evidence(files):
    """Collect explicit media links separately from the guide's landing pages."""
    result = defaultdict(set)
    credits = defaultdict(set)
    ledgers = sorted(REFERENCES.glob("*/sources.json"))
    ledgers += sorted(REFERENCES.glob("*/sources.csv"))
    ledgers += [REFERENCES / "river-east-fronts/views.json", ROOT / "assets/sculpture/lamont-bronze.json"]
    ledgers += [ROOT / "research" / name for name in (
        "first-year-photos.json", "corridor-landmark-photos.json", "corridor-extra-photos.json",
        "street-photo-archive.json", "street-cameras.json", "house-film-archive.json",
        "tour-views.json", "street-architecture.csv", "architecture-views.json", "campus-elevations.json",
        "memorial-hall-evidence.json", "science-center-evidence.json",
    )]
    for ledger in ledgers:
        if ledger.suffix == ".csv":
            with ledger.open(encoding="utf-8-sig", newline="") as stream:
                rows = list(csv.DictReader(stream))
        else:
            rows = records(read(ledger))
        for item in rows:
            paths = set()
            for field in ("file", "photo", "image", "redistributed_as", "local_reference",
                          "local_photo", "localImage", "thumbnail", "texture_reference"):
                value = item.get(field)
                if not isinstance(value, str) or not value or is_url(value):
                    continue
                local = (ROOT if value.startswith("assets/") else ledger.parent) / value
                path = local.resolve().relative_to(ROOT).as_posix()
                if path in files:
                    paths.add(path)
            if ledger.name == "street-cameras.json" and "id" in item:
                paths.add(f"assets/references/street-cameras/{item['id']}.webp")
            keys = ["original", "original_url", "originalPhoto", "image_url", "image",
                    "thumbnailSource", "direct_image", "imageUrl", "video"]
            if ledger.parent.name == "archive-walks":
                keys.append("url")
            urls = {url for k in keys if (url := media_url(item.get(k)))}
            labels = {item[k].strip() for k in ("credit", "author", "photographer", "creator",
                                                "creator_or_collection", "texture_credit")
                      if isinstance(item.get(k), str) and item[k].strip()}
            for path in paths:
                if path in files:
                    result[path].update(urls)
                    credits[path].update(labels)
    # A film timecode identifies a displayed frame. Count its source media once.
    for path, record in files.items():
        url = record["url"]
        if direct := media_url(url):
            result[path].add(direct)
    aerial = read("research/corridor-aerial-views.json")
    for row in aerial["views"]:
        credits[row["file"]].add(aerial["credit"])
    # The field-guide builder assigns this collection-wide institutional credit.
    for row in read("research/street-photo-archive.json"):
        credits[row["file"]].add("Cambridge Assessing Department")
    clubhouses = read("assets/references/clubs/sources.json")["clubhouses"]
    for club in clubhouses:
        record = club["municipal_photo"]
        path = (REFERENCES / "clubs" / record["local_reference"]).resolve().relative_to(ROOT).as_posix()
        credits[path].add("Cambridge Assessing Department")
    # The title photograph has an explicit byline in the site's photography credits.
    credits["assets/photos/yard.webp"].add("Nina R")
    return result, credits


def guide_credits(raw):
    """Preserve credited bylines and organizations; reconcile explicitly documented aliases."""
    camera_accounts = {
        "KartaView contributor " + str(r["contributorId"]): r["credit"]
        for r in read("research/tour-views.json")["views"]
        if r["type"] == "street-sequence" and r.get("contributorId")
    }
    aliases = {
        "Unknown photographer, Harvard University Archives": "Harvard University Archives (photographer unknown)",
        "City of Cambridge Assessing Department": "Cambridge Assessing Department",
        "ajay_suresh": "Ajay Suresh", "User:Ingfbruno": "Ingfbruno",
        "(User: Wgreaves )": "Wgreaves", "Detroit Publishing Company": "Detroit Publishing Co.",
        "Harvard College / YouVisit": "Harvard College · YouVisit virtual tour",
        "Harvard College · YouVisit official tour": "Harvard College · YouVisit virtual tour",
        **camera_accounts,
    }
    # These are explicit joint creator credits on a composite or a film.
    joint = {
        "Kristin Kiley and Aaron Skotland": ["Kristin Kiley", "Aaron Skotland"],
        "Michael Van Valkenburgh (earlier view) and Charles Mayer (later view), published by the Harvard Gazette.":
            ["Michael Van Valkenburgh", "Charles Mayer"],
    }
    by_file = defaultdict(set)
    for path, labels in raw.items():
        for label in labels:
            if (label == "User-supplied photograph, photographer unidentified" or
                label.lower().replace(" ", "").startswith("unknownauthor") or
                label.startswith(("Artwork by ", "No machine-readable author", "Image supplied by source publisher",
                                  "Newbury Street and Harvard Square portfolio"))):
                continue
            if label in joint:
                by_file[path].update(joint[label])
                continue
            label = aliases.get(label, label)
            if label.startswith("MassGIS"):
                label = "MassGIS (Bureau of Geographic Information)"
            elif label.startswith("City of Cambridge, Assessing Department,"):
                label = "Cambridge Assessing Department"
            elif label.startswith("Harvard University Planning and Project Management"):
                label = "Harvard University Planning and Project Management"
            elif label.startswith("Harvard University Planning and Design"):
                label = "Harvard University Planning and Design"
            # Retain archival labels that identify both a creator and a holding
            # collection. Remove publishers and license annotations only in the
            # explicit staff, press and Commons credit forms used in these ledgers.
            label = re.split(r"\s*(?:/|,)\s*(?:The Harvard Crimson|Harvard (?:Staff Photographer|University|Gazette)|Wikimedia Commons|CC BY)\b", label, flags=re.I)[0]
            label = re.split(r" · (?:Wikimedia Commons|CC0|CC BY|Flickr\b)", label)[0]
            label = label.rstrip(".") if label == "Daderot." else label
            by_file[path].add(aliases.get(label, label))
    return by_file


def source_label(url, names):
    link = urlsplit(url)
    if link.netloc == "www.arcgis.com":
        return "MassGIS spring 2025 aerial imagery"
    if "/wiki/File:" in link.path:
        return unquote(link.path.partition("/wiki/File:")[2]).replace("_", " ")
    if link.netloc == "kartaview.org" and "/details/" in link.path:
        sequence, frame, *_ = link.path.split("/details/")[1].split("/")
        return f"{names[0]} · sequence {sequence}, frame {frame}"
    return names[0] if len(names) == 1 else f"{names[0]} and {len(names) - 1} other guide entries"


def supplementary(files):
    def metric(label, count, unit, url, detail):
        return dict(label=label, count=count, unit=unit, url=url, detail=detail)

    films = read("research/house-film-archive.json")
    tours = read("research/tour-views.json")
    spheres = read("assets/references/college-panoramas/sources.json")
    external = read("research/landmark-panoramas.json")["views"]
    external += read("assets/references/kirkland-boundaries/sources.json")["streetViews"]
    river = read("assets/references/river-streets/street-observations.json")
    guide_viewpoints = {r["url"] for r in external}
    all_viewpoints = guide_viewpoints | {r["url"] for r in river}
    panorama_ids = {url.split("!1s")[1].split("!")[0] for url in all_viewpoints}
    glazing = read("assets/references/glazing/sources.json")
    eastern = read("assets/references/eastern-yard/sources.json")
    clips = read("assets/references/college-film/sources.json")
    documentary = [row for row in tours["views"] if row["type"] == "documentary-frame"]
    archive = {f.relative_to(ROOT).as_posix() for f in REFERENCES.rglob("*")
               if f.suffix.lower() in {".webp", ".jpg", ".jpeg", ".png"}}
    extra = archive - files.keys()
    # The four detail collections keep rectified materials beside their references.
    materials = {"kirkland-boundaries", "portico-bell", "river-house-ornament", "river-streets"}
    material_count = sum(Path(f).parent.name in materials for f in extra)
    comparison_count = sum(f.endswith(("-comparison.webp", "-game.webp")) for f in extra)
    pano_count = len(extra & {r["file"] for r in spheres})
    field_count = len(extra & {
        (REFERENCES / "eastern-yard" / r["file"]).relative_to(ROOT).as_posix() for r in eastern
    }) + len(extra & {
        (REFERENCES / "glazing" / r["file"]).resolve().relative_to(ROOT).as_posix() for r in glazing
    } - {r["file"] for r in spheres})
    room_credits = read("assets/references/annenberg-interior/credits.json")
    room_crops = {"assets/references/annenberg-interior/"+f for item in room_credits for f in item["files"]}
    if not room_crops <= extra:
        raise ValueError("Annenberg material credits must identify local texture crops outside the photo guide.")
    material_count += len(room_crops)
    jefes_photos = read("research/el-jefes-frontages.json")["architectGallery"]["photographs"]
    jefes_interiors = {r["imageUrl"] for r in jefes_photos if not r.get("existingLocalImage")}
    jefes_interiors.update(r["imageUrl"] for r in read("research/el-jefes-frontages.json")["additionalLinkedViews"] if r["view"]=="interior")
    north_ledgers = [read("research/"+name+"-evidence.json") for name in ("memorial-hall", "science-center")]
    accounted = material_count + comparison_count + pano_count + field_count
    if accounted != len(extra):
        raise ValueError("Classify the new out-of-guide files under assets/references.")
    return [
        metric("Files in the reference image directory", len(archive), "image files on disk",
               "https://github.com/dev1niscool/harvard-simulator/tree/main/assets/references",
               f"{len(archive & files.keys()):,} appear in the guide. The other {len(extra)} are "
               f"{pano_count} full panoramas, {field_count} additional photos and plans, "
               f"{material_count} cropped surface details and {comparison_count} game views or comparison plates."),
        metric("El Jefe’s interior photographs", len(jefes_interiors), "externally linked photographs",
               "research/el-jefes-frontages.json", "Four Studio Tyak views, six customer photographs and one Crimson photograph informed the split-level seating, stair and serving counter. The architect’s exterior photograph and both supplied street views appear in the local guide image count."),
        metric("House and student film catalog", len(films["records"]), "video listings",
               "research/house-film-archive.json",
               f"{films['videosWithReviewedSamples']} videos supplied reviewable previews. The project inspected "
               f"{films['sampledPreviewSlots']} preview slots and retained {len(films['frames'])} guide files. "
               f"The catalog records {films['wholeVideosWatched']} complete screenings."),
        metric("Harvard College Admissions", len(clips), "film stills",
               "assets/references/college-film/sources.json",
               f"Timestamped frames from {len({r['video'] for r in clips})} source films, included in the guide total."),
        metric("Harvard Square documentary footage", len(documentary), "film stills",
               "research/tour-views.json", f"Timestamped frames from {len({r['sourceRecord'] for r in documentary})} "
               "Internet Archive records, including Playing in the Streets and Digital Tipping Point footage."),
        metric("Linked walking and virtual tours", len(tours["externalTours"]), "catalog links",
               "research/tour-views.json", "These external catalog entries contributed no retained frames in this ledger."),
        metric("Harvard College and YouVisit", len({r["file"] for r in spheres}), "full panorama files",
               "assets/references/college-panoramas/sources.json",
               "The guide file count includes the cropped previews. These spherical images show the same scenes."),
        metric("Google Street View", len(all_viewpoints), "documented viewing directions",
               "research/landmark-panoramas.json", f"{len(guide_viewpoints)} linked views at Kirkland and the Lampoon "
               f"and {len(river)} approaches at River House gates draw on {len(panorama_ids)} distinct panorama IDs. "
               "The simulator links to Google imagery."),
        metric("Harvard College dorm interiors", sum("/" not in r["file"] for r in glazing), "additional reference photos",
               "assets/references/glazing/sources.json", "These reference files informed the furnished window views. "
               "The same ledger also credits reused College tour panoramas."),
        metric("Memorial Hall and Science Center", sum(len(r["photographs"]) for r in north_ledgers),
               "reviewed photographic works", "research/north-campus/index.html#sources",
               "The building ledgers count still photographs once within each building study. Films, panoramas and material crops are recorded separately."),
        metric("North campus film evidence", sum(len(f["frames"]) for r in north_ledgers for f in r["films"]),
               "examined timestamps", "research/north-campus/index.html#sources",
               "Three moving films supply these frame observations. Repeat timestamps within one film are separately identifiable in each ledger."),
        metric("Annenberg dining room", len(room_crops), "photographic texture crops",
               "assets/references/annenberg-interior/credits.json",
               "Crops of three original photographs supply glass, portraits, roof and timber finishes in the playable room."),
        metric("Pusey Library", len(eastern), "additional architectural references",
               "assets/references/eastern-yard/sources.json", "Two Harvard HOLLIS photographs and one Architectural Record floor plan, "
               "reproduced by the Cambridge Historical Commission."),
    ]


def census():
    guide = read("research/photo-guide.json")
    files = {}
    associations = 0
    sites_with_images = 0
    for place, entry in guide.items():
        associations += len(entry["photos"])
        sites_with_images += bool(entry["photos"])
        for row in entry["photos"]:
            path = row["file"]
            item = files.setdefault(path, {"url": row.get("source", ""), "places": set()})
            if item["url"] != row.get("source", ""):
                raise ValueError(f"Conflicting primary citations for {path}. Review the guide ledger.")
            item["places"].add(place)
    media, raw_credits = ledger_evidence(files)
    credits = guide_credits(raw_credits)
    by_source, by_host = defaultdict(list), defaultdict(list)
    by_collection = Counter()
    digests = set()
    for path, item in sorted(files.items()):
        digests.add(hashlib.sha256((ROOT / path).read_bytes()).digest())
        host = urlsplit(item["url"]).hostname or ""
        by_source[item["url"]].append(path)
        by_host[host].append(path)
        key = str(Path(path).parent).removeprefix("assets/references/")
        by_collection[key] += 1
    def media_count(paths):
        return len({url for p in paths for url in media.get(p, ())})

    sources = []
    for url, paths in by_source.items():
        if not is_url(url):
            continue
        places = sorted({name for path in paths for name in files[path]["places"]})
        sources.append(dict(url=url, host=urlsplit(url).hostname, label=source_label(url, places),
                            files=len(paths), mediaUrls=media_count(paths), paths=sorted(paths),
                            credits=sorted({label for p in paths for label in credits.get(p, ())})))
    hosts = []
    for host, paths in by_host.items():
        if not host:
            continue
        linked = Counter(files[p]["url"] for p in paths)
        example, _ = sorted(linked.items(), key=lambda pair: (-pair[1], pair[0]))[0]
        hosts.append(dict(host=host, label=NAMES.get(host, host), files=len(paths),
                          sourceUrls=len(linked), mediaUrls=media_count(paths), url=example))
    collections = []
    for key, count in by_collection.items():
        label = COLLECTION_NAMES.get(key, key.replace("-", " ").capitalize())
        collections.append(dict(key=key, label=label, files=count))
    by_credit = Counter(label for path in files for label in credits.get(path, ()))
    credited_files = sum(bool(credits.get(path)) for path in files)
    totals = dict(creditFiles=credited_files, filesWithoutCredits=len(files) - credited_files,
                  creditLabels=len(by_credit), files=len(files), uniqueContents=len(digests), associations=associations,
                  locations=sites_with_images, guideEntries=len(guide), sourceUrls=len(sources), hosts=len(hosts),
                  collections=len(collections), unassigned=len(by_host.get("", [])), mediaUrls=media_count(files),
                  filesWithMediaUrls=sum(bool(media.get(path)) for path in files))
    by_count = lambda row: (-row["files"], row["label"], row.get("url", ""))
    return {
        "totals": totals, "hosts": sorted(hosts, key=by_count), "collections": sorted(collections, key=by_count),
        "credits": sorted((dict(label=k, files=v) for k, v in by_credit.items()), key=by_count),
        "sources": sorted(sources, key=by_count), "supplements": supplementary(files),
        "notes": [
            "Each local guide image path counts once, including images listed at several places. SHA-256 hashes check byte-for-byte copies. A crop, panorama preview or film still can share its underlying photograph or film with another file.",
            "The source is the primary citation stored with each guide file. The host identifies its publisher, collection or hosting platform. The field guide and linked ledgers credit photographers and other rights holders.",
            "Creator and organization counts use recorded bylines, archive credits and explicit collection-wide credits. Each label gets one count per file. A joint work or a file credited in several ledgers can appear under more than one label. A named collection or uploader can be credited even when the camera operator is unknown. Files without an identifiable structured credit still appear under their citation host.",
            "Exact cited URLs preserve page numbers, query strings and film timecodes. An article, panorama tour or imagery dataset can supply many files. Direct image, video and scanned-document links are counted separately where identifiable in the ledgers. This count drops tracking parameters and media fragments. Different encodings, resized links and crops can share an original exposure.",
            "The guide includes still photographs, archival scans, orthophoto extracts, panorama previews and film samples. Extra texture crops, game renders, maps drawn by the simulator and compressed editions of the same asset are outside its file count.",
        ],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    data = census()
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"
    if args.check:
        if not PUBLISHED.exists() or text != PUBLISHED.read_text():
            raise SystemExit("Photo statistics are stale. Run python tools/stats-photos.py.")
    else:
        PUBLISHED.write_text(text)
    print(f"{data['totals']['files']:,} local guide image files, {len(data['sources']):,} cited URLs, "
          f"{len(data['hosts'])} citation hosts.")
