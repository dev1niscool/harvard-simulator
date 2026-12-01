"""Build the searchable evidence index from the simulator's checked-in citations."""
import argparse
import ast
from collections import defaultdict
import csv
from html import unescape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import quote, unquote, urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parents[1]
REPO = 'https://github.com/dev1niscool/harvard-simulator/blob/main/'
OUTPUT = ROOT / 'research/stats-references.json'
WEB = re.compile(r"""https?://[^\s<>"`|]+""", re.IGNORECASE)
SOURCE_FIELDS = ('title', 'source_title', 'subject', 'name', 'place', 'building', 'street_address',
                 'nearestStreet', 'street', 'location', 'address', 'approach', 'tour_stop', 'house')
DATA_SUFFIXES = {'.json', '.geojson', '.csv', '.md', '.html', '.txt'}
GEO_TOOLS = ('geo_export.py', 'geo_aerial.py', 'geo_landscape.py', 'geo_mesh.py',
             'roof-photography.py', 'lidar-acquire.py', 'lidar-roof-audit.py')
TECH_HOSTS = {'threejs.org', 'peerjs.com', 'test.mosquitto.org', 'mqtt.org', 'www.blender.org'}


def input_paths():
    paths = {ROOT / 'README.md', ROOT / 'credits.html', ROOT / 'src/campus-walks.json',
             ROOT / 'src/places.js', ROOT / 'src/yard-guide.js'}
    for directory in ('assets', 'research'):
        paths.update(p for p in (ROOT / directory).rglob('*') if p.suffix in DATA_SUFFIXES)
    paths.update((ROOT / 'src').glob('*-places.js'))
    paths.update(ROOT / 'tools' / name for name in GEO_TOOLS)
    return sorted(p for p in paths if not p.name.startswith('stats') and p.name != 'survey-acquisition-receipt.json')


def clean_url(value):
    # A prose citation can end with a full stop or Markdown's unpaired bracket.
    raw = unescape(value.strip()).rstrip('.,;')
    while raw.endswith(')') and raw.count(')') > raw.count('('):
        raw = raw[:-1]
    if not raw.startswith(('https://', 'http://')) or any(c in raw for c in '{}<>\r\n"'):
        return None
    parts = urlsplit(raw)
    host = parts.hostname
    if not host or '.' not in host or host in {'127.0.0.1', 'dev1niscool.github.io', 'example.org', 'example.com'}:
        return None
    if host == 'github.com' and parts.path.lower().startswith('/dev1niscool/harvard-simulator'):
        return None
    if host == 'www.w3.org' and parts.path.startswith('/2000/svg'):
        return None
    # Keep functional URL queries and fragments, including map angles and PDF pages.
    query = '&'.join(item for item in parts.query.split('&') if not item.lower().startswith('utm_'))
    path = quote(parts.path or '/', safe="/%:@!$&'()*+,;=-._~")
    return urlunsplit((parts.scheme.lower(), parts.netloc.lower(), path, query, parts.fragment))


def links_in_text(value):
    if not isinstance(value, str) or '://' not in value:
        return
    matches = list(WEB.finditer(value))
    for match in matches:
        raw = match.group(0)
        # External links sometimes share one CSV/JSON field, separated by semicolons.
        for fragment in re.split(r'[;,](?=https?://)', raw):
            url = clean_url(fragment)
            if url:
                yield url


def json_links(node, context=''):
    if isinstance(node, list):
        for child in node:
            yield from json_links(child, context)
    elif isinstance(node, dict):
        label = next((node[k] for k in SOURCE_FIELDS if isinstance(node.get(k), str)
                      and node[k] and '://' not in node[k]), context)
        if {'street', 'seq', 'frame', 'date'} <= node.keys():
            label = f"{node['street']} · {node['date']} · frame {node['frame']} in sequence {node['seq']}"
        for key, value in node.items():
            if isinstance(value, str):
                for url in links_in_text(value):
                    if key == 'publisherUrl' and node.get('publisher'):
                        yield url, node['publisher'], key
                    else:
                        yield url, label, key
            elif isinstance(value, (dict, list)):
                yield from json_links(value, label)


class PageLinks(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
        self.href = None
        self.words = []

    def handle_starttag(self, tag, attrs):
        if tag == 'a':
            self.href = dict(attrs).get('href', '')
            self.words = []

    def handle_data(self, data):
        if self.href:
            self.words.append(data)

    def handle_endtag(self, tag):
        if tag == 'a' and self.href:
            url = clean_url(self.href)
            if url:
                self.links.append((url, ' '.join(' '.join(self.words).split()), 'link text'))
            self.href = None
            self.words = []


def script_links(path, text):
    # Read the catalog constants without running any network or third-party code.
    tree = ast.parse(text)
    literals = {}
    for node in tree.body:
        if isinstance(node, ast.Assign) and len(node.targets) == 1 and isinstance(node.targets[0], ast.Name):
            try:
                literals[node.targets[0].id] = ast.literal_eval(node.value)
            except (TypeError, ValueError):
                pass
    if path.name == 'geo_export.py':
        for name, layer in literals['LAYERS'].items():
            yield literals['SOURCE'] + layer + '.geojson', name.replace('_', ' ').title(), 'dataset'
    for node in ast.walk(tree):
        if not isinstance(node, ast.Constant) or not isinstance(node.value, str):
            continue
        raw = node.value
        if not raw.startswith(('https://', 'http://')):
            continue
        url = clean_url(raw)
        if not url or raw.endswith(('?', 'usgs-lidar-public/', 'us-west-2.amazonaws.com/')):
            continue
        # These strings form prefixes for complete references recorded elsewhere.
        if url == literals.get('SOURCE') and path.name == 'geo_export.py':
            continue
        if urlsplit(url).hostname == 'cdn.proj.org' and urlsplit(url).path == '/':
            continue
        yield url, '', 'dataset'


def document_links(path, text):
    if path.suffix in {'.json', '.geojson'}:
        data = json.loads(text)
        yield from json_links(data)
        if path.relative_to(ROOT).as_posix() == 'assets/environment/lawns.json':
            for way in sorted({item['way'] for item in data['lawns']}):
                yield f'https://www.openstreetmap.org/way/{way}', f'Campus lawn · OpenStreetMap way {way}', 'way'
        if path.name == 'lidar-building-nodes.json':
            directory = data['source'].rsplit('/', 1)[0]
            for key in data['nodes']:
                yield f'{directory}/ept-data/{key}.laz', f'USGS point-cloud file {key}', 'point-cloud file'
    elif path.suffix == '.csv':
        with path.open(newline='', encoding='utf-8-sig') as f:
            for row in csv.DictReader(f):
                yield from json_links(row)
    elif path.suffix == '.html':
        parser = PageLinks()
        parser.feed(text)
        yield from parser.links
    elif path.suffix == '.py':
        yield from script_links(path, text)
    elif path.suffix == '.js':
        # Site source citations in the typed place inventories. Both quote styles occur.
        for match in re.finditer(r"""(['"])(https?://[^\n]+?)\1""", text):
            url = clean_url(match.group(2))
            if url:
                yield url, '', 'source'
    else:
        for line in text.splitlines():
            for match in WEB.finditer(line):
                raw = match.group().rstrip('|')
                url = clean_url(raw)
                if url:
                    label = re.search(r'\[([^\[\]]+)\]\($', line[:match.start()])
                    yield url, label[1] if label else '', 'link text' if label else ''


def list_title(path, text):
    if path.suffix == '.md':
        header = re.search(r'^# (.+)', text, re.M)
        if header:
            return header[1]
    if path.name == 'credits.html':
        return 'Simulator credits'
    stem = path.stem
    if path.parent.parent.name == 'references' or stem in {'sources', 'credits', 'views', 'texture-credits'}:
        stem = path.parent.name + ' · ' + stem
    return stem.replace('_', ' ').replace('-', ' ').capitalize()


def kind(url, fields, paths):
    parts = urlsplit(url)
    host, lower = parts.hostname, unquote(parts.path).lower()
    if lower.endswith('/ofl.txt') or host in {'creativecommons.org', 'opendatacommons.org', 'rightsstatements.org'} or any(
        key in lower for key in ('/copyright', '/licenses/', '/terms-of-use', '/policy-access-', '/rights-and-')):
        return 'Rights and reuse'
    if 'publisherUrl' in fields:
        return 'Publisher'
    if all(p.name in {'peer-walkthroughs.md', 'peer-walkthrough-evidence.json', 'simulators.md',
                      'city-world-bld.md'} for p in paths) or host in {'harvard.yashvir.me',
                      'stanfordsimulator.com', 'uwmadisonsimulator.com'}:
        return 'Design reference'
    if host in TECH_HOSTS or (host == 'github.com' and 'cambridgegis' not in lower):
        return 'Production tools'
    if host in {'kartaview.org', 'api.kartaview.org', 'www.openstreetmap.org', 'www.google.com',
                'maps.google.com', 'map.harvard.edu'} and '/spreadsheet' not in lower:
        return 'Map or camera record'
    if 'point-cloud file' in fields:
        return 'Survey file'
    if ('usgs-lidar-public' in url or '/gis/gisdatadictionary/' in lower or
        any(k in host for k in ('arcgis.', 'massgis', 'proj.org', 'nationalmap.gov'))) or (
            'dataset' in fields or ('cambridgegis' in lower and host.endswith('githubusercontent.com'))):
        return 'Geospatial source'
    if host in {'commons.wikimedia.org', 'www.loc.gov', 'www.digitalcommonwealth.org'}:
        return 'Catalog record'
    if host in {'www.youtube.com', 'youtu.be', 'vimeo.com', 'www.youvisit.com'} and not re.search(r'\.(jpg|png)$', lower):
        return 'Film or virtual tour'
    if re.search(r'\.(jpg|jpeg|webp|tiff?|png|mp[34]|wav|glb|ogg)$', lower) or host in {
        'cdn.kartaview.org', 'upload.wikimedia.org', 'i.ytimg.com', 'tile.loc.gov'
    }:
        return 'Source media'
    return 'Document or record'


def source_label(url, labels):
    parts = urlsplit(url)
    path = unquote(parts.path).rstrip('/')
    host = parts.hostname.removeprefix('www.')
    leaf = path.rsplit('/', 1)[-1]
    if host == 'creativecommons.org':
        license_parts = path.lower().strip('/').split('/')
        if len(license_parts) >= 3 and license_parts[0] == 'licenses':
            return 'Creative Commons ' + license_parts[1].upper() + ' ' + license_parts[2]
        if len(license_parts) >= 3 and license_parts[0] == 'publicdomain':
            return ('CC0' if license_parts[1] == 'zero' else 'Public Domain Mark') + ' ' + license_parts[2]
    if host == 'openstreetmap.org' and path.startswith(('/way/', '/node/', '/relation/')):
        return best_label(labels) or ('OpenStreetMap ' + path.strip('/').replace('/', ' '))
    if host == 'tiles.arcgis.com' and '/services/3D_Active/' in path:
        return 'Cambridge GIS · 3D Active building scene, layer 0'
    if '/Tree_Canopy_2024/' in path:
        return 'Cambridge GIS · 2024 tree crowns'
    if '/ELEVATION_LIDAR_INT_2013to2021/' in path:
        return 'MassGIS · LiDAR terrain elevation image service'
    if '/Massachusetts_Aerial_Imagery_2025/' in path:
        return 'MassGIS · spring 2025 aerial imagery tile service'
    if parts.hostname == 'commons.wikimedia.org' and '/wiki/File:' in path:
        return path.split('/wiki/File:', 1)[1].replace('_', ' ')
    if parts.hostname == 'kartaview.org' and '/details/' in path:
        terms = path.split('/details/', 1)[1].split('/')
        if len(terms) >= 2:
            return f'KartaView sequence {terms[0]} · frame {terms[1]}'
    if parts.hostname == 'api.kartaview.org' and '/photo/' in path:
        return 'KartaView camera record ' + leaf
    if parts.hostname == 'cdn.kartaview.org':
        return (best_label(labels) or 'KartaView') + ' · original street image'
    title = best_label(labels)
    if title:
        return title
    if len(leaf) > 2 and len(leaf) < 110:
        return leaf.replace('_', ' ').replace('-', ' ')
    return host + (' · source record' if path else '')


def best_label(candidates):
    usable = [(rank, text) for rank, text in candidates if text and len(text) <= 160 and not text.startswith('http')]
    if not usable:
        return ''
    return min(usable, key=lambda a: (a[0], -len(a[1]), a[1]))[1]


def build():
    entries = defaultdict(lambda: {'labels': set(), 'fields': set(), 'paths': set()})
    ledgers = []
    paths_by_index = []
    for path in input_paths():
        text = path.read_text(encoding='utf-8')
        if 'http://' not in text and 'https://' not in text:
            continue
        found = list(document_links(path, text))
        if not found:
            continue
        number = len(ledgers)
        paths_by_index.append(path)
        relative = path.relative_to(ROOT).as_posix()
        public = REPO + relative if relative == 'README.md' or relative.startswith('tools/') else relative
        ledgers.append({'url': public, 'title': list_title(path, text)})
        for url, label, field in found:
            row = entries[url]
            row['paths'].add(number)
            row['fields'].add(field)
            if label:
                score = 0 if field == 'link text' else (3 if path.name == 'photo-guide.json' else 1)
                row['labels'].add((score, ' '.join(label.split())))
    sources = []
    for url, entry in entries.items():
        host = urlsplit(url).hostname
        paths = [paths_by_index[n] for n in entry['paths']]
        sources.append({'url': url, 'host': host, 'label': source_label(url, entry['labels']),
                        'kind': kind(url, entry['fields'], paths), 'ledgers': sorted(entry['paths'])})
    sources.sort(key=lambda row: (row['host'], row['label'].casefold(), row['url']))
    return {'totals': {'sources': len(sources), 'ledgers': len(ledgers), 'hosts': len({s['host'] for s in sources})},
            'ledgers': ledgers, 'sources': sources, 'notes': [
                'Each entry is a cited external URL. Its count is the number of distinct local records that link to it. A single study can cite the same URL several times.',
                'An archive record, its downloadable photograph, a map viewpoint and a publisher can each have a different URL. Citation counts describe documentation and can overlap with any model or photograph count.',
                'Inputs include source-bearing asset ledgers, research files, credits, the README, walking routes, place inventories and geographic import scripts. Site navigation, local URLs, tests, vendor code, the statistics page, its generated data and its acquisition receipt are excluded.',
                'The index also resolves explicitly recorded OpenStreetMap lawn way IDs, USGS point-cloud file keys and municipal input layers into their individual source links.',
                'URLs retain meaningful queries and fragments. Hostnames are lowercased, spaces encoded and campaign parameters removed. Names come from the citing records or the source URL.']}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Verify the checked-in bibliography against its sources')
    args = parser.parse_args()
    data = build()
    encoded = json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n'
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_text() != encoded:
            raise SystemExit('Source bibliography is stale. Run python3 tools/stats-references.py')
    else:
        OUTPUT.write_text(encoded)
    print('{sources:,} cited URLs across {hosts} hosts in {ledgers} source records'.format(**data['totals']))


if __name__ == '__main__':
    main()
