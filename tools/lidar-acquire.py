"""Extract the USGS spring 2021 classified lidar returns for the game footprint.

Run with NumPy, requests, pyproj and laspy[lazrs]. Raw data stays in --cache.
The NOAA catalog links the USGS Entwine octree used here. Its points are in
Web Mercator horizontally and retain the source NAVD88 (GEOID18) height.
"""
import argparse
from collections import Counter
from datetime import date, timedelta
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
import re
from pathlib import Path
import threading
import time
from urllib.parse import urlencode

import laspy
import numpy as np
from pyproj import Transformer
import requests


PROJECT = "MA_CentralEastern_1_2021"
BASE = f"https://s3-us-west-2.amazonaws.com/usgs-lidar-public/{PROJECT}/"
ALTERNATE = f"https://usgs-lidar-public.s3.us-west-2.amazonaws.com/{PROJECT}/"
CATALOG = "https://www.fisheries.noaa.gov/inport/item/69417"
STATE = "https://www.mass.gov/info-details/massgis-data-lidar-terrain-data"
ROOT = Path(__file__).resolve().parents[1]
WORLD = ROOT / "assets/world.json"
RELEASE_NODES = ROOT / "research/lidar-building-nodes.json"
SESSIONS = threading.local()


def cached_file(folder, relative, digest=None):
    path = folder / relative
    if path.exists() and (digest is None or sha256(path.read_bytes()).hexdigest() == digest):
        return path
    path.parent.mkdir(parents=True, exist_ok=True)
    if not hasattr(SESSIONS, "http"):
        SESSIONS.http = requests.Session()
    for attempt in range(9):
        try:
            base = ALTERNATE if attempt % 2 else BASE
            params = {"retry": time.time_ns()} if attempt else None
            response = SESSIONS.http.get(base + relative, params=params, timeout=45)
            response.raise_for_status()
            if path.suffix == ".laz":
                if not response.content.startswith(b"LASF"):
                    raise ValueError("Missing LAS file header")
            else:
                response.json()
            if digest and sha256(response.content).hexdigest() != digest:
                raise ValueError("Unexpected source hash for " + relative)
            temp = path.with_suffix(path.suffix + f".{threading.get_native_id()}.part")
            temp.write_bytes(response.content)
            temp.replace(path)
            return path
        except (requests.RequestException, ValueError):
            if attempt == 8:
                raise
            time.sleep(min(40, 2**attempt))


def choose_nodes(folder, bounds, region, pool):
    """Include intersecting parent and child nodes. EPT levels hold distinct returns."""
    west, south, east, north = region
    def intersects(key):
        depth, ix, iy, _ = map(int, key.split("-"))
        step = (bounds[3] - bounds[0]) / 2**depth
        x, y = bounds[0] + ix * step, bounds[1] + iy * step
        return x <= east and x + step >= west and y <= north and y + step >= south

    def hierarchy(key):
        data = json.loads(cached_file(folder, f"ept-hierarchy/{key}.json").read_text())
        return [(node, count) for node, count in data.items() if intersects(node)]

    frontier = ["0-0-0-0"]
    nodes = {}
    while frontier:
        tables = list(pool.map(hierarchy, frontier))
        frontier = []
        for table in tables:
            for key, count in table:
                if count == -1:
                    frontier.append(key)
                elif count > 0:
                    nodes[key] = count
    return nodes


def extract(nodes, folder, region, meta, cache):
    fields = {
        "x": np.float32, "z": np.float32, "elevation": np.float32,
        "classification": np.uint8, "return_number": np.uint8,
        "number_of_returns": np.uint8, "withheld": np.uint8, "overlap": np.uint8,
    }
    capacity = sum(nodes.values())
    output = {key: np.empty(capacity, dtype=dtype) for key, dtype in fields.items()}
    to_geographic = Transformer.from_crs(3857, 4326, always_xy=True)
    west, south, east, north = region
    lon0, lat0 = meta["origin"]
    flight_days = Counter()
    pos = 0
    for key, count in sorted(nodes.items()):
        path = folder / "ept-data" / (key + ".laz")
        data = laspy.read(path)
        if len(data.points) != count:
            raise ValueError(f"{key}: expected {count} points, received {len(data.points)}")
        x, y = np.asarray(data.x), np.asarray(data.y)
        use = (west <= x) & (x <= east) & (south <= y) & (y <= north)
        selected = int(use.sum())
        if not selected:
            continue
        out = slice(pos, pos + selected)
        lon, lat = to_geographic.transform(x[use], y[use])
        output["x"][out] = (lon - lon0) * meta["lonMeters"]
        output["z"][out] = (lat0 - lat) * meta["latMeters"]
        output["elevation"][out] = np.asarray(data.z)[use]
        # The original LAS files use Adjusted Standard GPS Time. The EPT
        # preserves those timestamps. GPS led UTC by 18 seconds in spring 2021.
        days = np.floor((np.asarray(data.gps_time)[use] + 1e9 - 18) / 86400).astype(np.int32)
        dates, day_counts = np.unique(days, return_counts=True)
        for day, day_count in zip(dates, day_counts):
            flight_days[(date(1980, 1, 6) + timedelta(days=int(day))).isoformat()] += int(day_count)
        for name in ("classification", "return_number", "number_of_returns"):
            output[name][out] = np.asarray(data[name])[use]
        # EPT's legacy LAS point format stores the LAS 1.4 flags in ClassFlags.
        flags = np.asarray(data["ClassFlags"])[use]
        output["withheld"][out] = (flags & 4) != 0
        output["overlap"][out] = (flags & 8) != 0
        pos += selected
    if not pos:
        raise ValueError("No survey returns inside the map")
    output = {key: array[:pos] for key, array in output.items()}
    counts = np.bincount(output["classification"], minlength=32)
    if counts[2] == 0 or counts[6] == 0:
        raise ValueError("The expected ground and building returns are missing")
    temp = cache / "campus.part.npz"
    np.savez(temp, **output)
    temp.replace(cache / "campus.npz")
    return pos, {int(i): int(n) for i, n in enumerate(counts) if n}, dict(sorted(flight_days.items()))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=Path("/tmp/harvard-lidar"))
    scopes = parser.add_mutually_exclusive_group()
    scopes.add_argument("--full-map", action="store_true", help="Acquire all octree nodes over the playable bounding box")
    scopes.add_argument("--node-set", type=Path, default=RELEASE_NODES, help="Reproduce this versioned source selection")
    parser.add_argument("--workers", type=int, default=5)
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    folder = args.cache / "ept"
    meta = json.loads(WORLD.read_text())["meta"]
    ept = json.loads(cached_file(folder, "ept.json").read_text())
    if ept["srs"]["horizontal"] != "3857" or ept["dataType"] != "laszip":
        raise ValueError("Unexpected EPT coordinate system or encoding")
    mercator = Transformer.from_crs(4326, 3857, always_xy=True)
    bbox = meta["bbox"]
    region = (*mercator.transform(*bbox[:2]), *mercator.transform(*bbox[2:]))
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        digests = {}
        if args.full_map:
            nodes = choose_nodes(folder, ept["bounds"], region, pool)
        else:
            manifest = json.loads(args.node_set.read_text())
            if manifest["collection"] != PROJECT:
                raise ValueError("This node set identifies a different source survey")
            nodes = {}
            for key, entry in manifest["nodes"].items():
                if not re.fullmatch(r"\d+-\d+-\d+-\d+", key):
                    raise ValueError("Invalid EPT key " + key)
                nodes[key], digests[key] = entry
        def download(key):
            return cached_file(folder, f"ept-data/{key}.laz", digests.get(key))
        for _ in pool.map(download, sorted(nodes, key=lambda k: tuple(map(int, k.split("-"))))):
            pass
    index = json.dumps(nodes, sort_keys=True, separators=(",", ":")).encode()
    (args.cache / "node-index.json").write_bytes(index)
    total, classes, dates = extract(nodes, folder, region, meta, args.cache)
    query = urlencode({"datasets": "Lidar Point Cloud (LPC)", "bbox": ",".join(map(str, bbox)), "prodFormats": "LAZ"})
    provenance = {
        "collection": PROJECT, "catalog": CATALOG, "massgis": STATE, "pointCloud": BASE + "ept.json",
        "nationalMapTileIndex": "https://tnmaccess.nationalmap.gov/api/v1/products?" + query,
        "sourceXY": "EPSG:6348", "eptXY": "EPSG:3857", "height": "NAVD88 (GEOID18), metres",
        "world": {key: meta[key] for key in ("bbox", "origin", "lonMeters", "latMeters")},
        "nodes": len(nodes), "nodeIndexSha256": sha256(index).hexdigest(),
        "nodeSetSha256": None if args.full_map else sha256(args.node_set.read_bytes()).hexdigest(),
        "scope": "entire playable bounding box" if args.full_map else "versioned building node set",
        "retainedReturns": total, "classCounts": classes, "flightDatesUTC": dates,
    }
    (args.cache / "provenance.json").write_text(json.dumps(provenance, indent=2) + "\n")
    print(json.dumps(provenance, indent=2))


if __name__ == "__main__":
    main()
