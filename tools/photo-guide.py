"""Build the guide's location index from the architectural source ledgers."""
import csv
import json
from pathlib import Path
from collections import defaultdict

root = Path(__file__).resolve().parents[1]
entries = defaultdict(lambda: {'photos': []})
def records(file):
    path = root/file
    if path.suffix == '.csv':
        with path.open(encoding='utf-8-sig',newline='') as stream:
            return list(csv.DictReader(stream))
    return json.loads(path.read_text())
def photo(name, file, source, caption):
    if not file or not (root/file).is_file():
        raise ValueError('Missing photo: '+str(file))
    dest = entries[name]['photos']
    if all(item['file'] != file for item in dest):
        dest.append({'file':file, 'source':source, 'caption':caption})

for r in records('assets/references/kirkland/sources.csv'):
    if r['file']:
        photo('Kirkland House', 'assets/references/kirkland/'+r['file'], r['source_page'], r['subject']+'. '+r['visual_evidence']+' '+r['creator_or_collection']+'.')
for r in records('assets/references/lampoon/sources.csv'):
    if r['file']:
        photo('Harvard Lampoon Castle', 'assets/references/lampoon/'+r['file'], r['source_url'], r['view_and_coverage']+' '+r['photographer']+'.')
for r in records('assets/references/yard-monuments/sources.json'):
    name = 'Widener Library' if r['file'].startswith('widener') else 'Memorial Church'
    photo(name, 'assets/references/yard-monuments/'+r['file'], r['source'], r['observations']+' '+r['author']+'.')
for r in records('assets/references/houses/sources.json'):
    name = r['house'].capitalize()+' House'
    photo(name, 'assets/references/houses/'+r['image'], r['source'], r['subject']+' · '+r['creator'])
for r in records('research/first-year-photos.json'):
    photo(r['name'], r['photo'], r['source'], r['caption']+' '+r['credit']+'.')
    entries[r['name']]['category']='First-year dorms'
for r in records('assets/references/first-year/sources.json'):
    photo(r['building'], 'assets/references/first-year/'+r['file'], r['photo_record'], r['adaptation']+' '+r['author'])
for r in records('research/campus-view-photos.json'):
    photo(r['name'], r['photo'], r['source'], r['caption'])
for r in records('research/street-photo-archive.json'):
    photo(r['address'], r['file'], r['source'], r['address']+' · Cambridge Assessing Department')
for r in records('research/campus-map-crosscheck.csv'):
    entries[r['residence']].update(google=r['google_maps'],osm=r['openstreetmap'])
clubs=records('assets/references/clubs/sources.json')
for club in clubs['clubhouses']:
    base=root/'assets/references/clubs'
    extra=club['additional_photo']
    if extra.get('redistributed_as'):
        file=(base/extra['redistributed_as']).relative_to(root).as_posix()
        photo(club['name'],file,extra['photo_record'],club['name']+' · '+extra.get('author',''))
    record=club['municipal_photo']
    file=(base/record['local_reference']).resolve().relative_to(root).as_posix()
    photo(club['name'], file, record['source_record'], club['address']+' · Cambridge Assessing Department')
for club in clubs['other_documented_clubs']:
    entries[club['name']].update(guideOnly=True,description=club['location_status'],category='Club history',source=club['sources'][0])
for r in records('assets/references/yard-architecture/sources.json'):
    photo(r['name'],r['photo'],r['source'],r['caption']+' '+r['credit'])
classic_names={'johnston':'Johnston Gate','university':'University Hall','harvard':'Harvard Hall','sever':'Sever Hall','boylston':'Boylston Hall'}
for r in records('assets/references/yard-classics/sources.csv'):
    if not r['local_photo']:continue
    name=classic_names[r['local_photo'].split('-')[0].split('.')[0]]
    photo(name,'assets/references/yard-classics/'+r['local_photo'],r['record'],r['evidence_and_derivatives']+' '+r['credit']+'.')
entries['Johnston Gate'].update(category='Harvard Yard',description='The brick and iron gateway on Massachusetts Avenue opens onto the Old Yard.',source=entries['Johnston Gate']['photos'][0]['source'])
square=records('assets/references/square-landmarks/sources.json')
pictures={p['id']:p for p in square['photographs']}
for b in square['buildings']:
    name='Smith Campus Center' if b['id']=='smith' else b['name']
    for key in b['photographs']:
        r=pictures[key]
        photo(name,'assets/references/square-landmarks/'+r['file'],r['photo_record'],r['caption']+' '+r['author']+'.')
for ledger in ['assets/references/corridor-landmarks/sources.json','assets/references/barker-malkin/sources.json']:
    for r in records(ledger):
        photo(r['name'],r['photo'],r['source'],r['caption']+' '+r['credit'])
for r in records('research/corridor-extra-photos.json'):
    where=entries[r['address']]
    where.update(category='Street exterior',guideOnly=True,address=True,description=r['name']+'. '+r['caption'],source=r['source'])
    photo(r['address'],r['file'],r['source'],r['caption']+' '+r['credit']+'.')
    if r['name']!=r['address'] and r['name'] in entries:
        photo(r['name'],r['file'],r['source'],r['caption']+' '+r['credit']+'.')
for r in records('research/street-architecture.csv'):
    if r.get('texture_reference'):
        photo(r['address'],r['texture_reference'],r['texture_reference_page'],r['texture_credit'])
panos=records('research/landmark-panoramas.json')
for landmark,info in panos['landmarks'].items():
    record=entries[info['name']]
    record['panoramas']=[{'label':r['label'],'url':r['url']} for r in panos['views'] if r['landmark']==landmark]
    record['panoramaCoverage']=info['orbit']
for m in panos['directionalPhotos']:
    if m.get('file'):
        photo(panos['landmarks'][m['landmark']]['name'],m['file'],m['url'],m['coverage']+' '+m['creator']+'.')
entries['Currier House']['comparison']='research/currier-comparison.webp'
entries['Dunster House']['comparison']='research/dunster-comparison.webp'
entries['Kirkland House']['comparison']='research/kirkland-comparison.webp'
entries['Harvard Lampoon Castle']['comparison']='research/lampoon-comparison.webp'
for name in ['Harvard Art Museums', 'Gund Hall', 'Barker Center', 'Malkin Athletic Center']:
    entries[name]['comparison']='research/corridor-landmark-comparison.webp'
aerial=records('research/corridor-aerial-views.json')
by_id={r['id']:r['address'] for r in records('research/street-photo-archive.json')+records('research/corridor-extra-photos.json')}
for r in aerial['views']:
    name=by_id.get(r['id']) or (r['name'] if r['name'] in entries else '') or next(iter(r['addresses']),None) or r['name'] or 'Cambridge building '+r['id']
    record=entries[name]
    if not record['photos'] and not record.get('guideOnly'):
        record.update(guideOnly=True,address=True,category='Surveyed building',source=aerial['source'],description=r['streetCoverage']+'.')
    record['buildingIds']=record.get('buildingIds',[])+[r['id']]
    caption=aerial['date']+' north-up aerial. The yellow outline marks Cambridge footprint '+r['id']+'. '+aerial['credit']+'.'
    photo(name,r['file'],aerial['source'],caption)
entries['Kirkland House, JFK entrance']=entries['Kirkland House']
photo('Harvard Yard', 'assets/photos/yard.webp', 'https://commons.wikimedia.org/wiki/File:Harvard_Yard_in_autumn,_Boston,_Massachusetts,_2015.jpg', 'Harvard Yard in autumn · Nina R, CC BY 2.0')
if 'Memorial Church' in entries:
    first=next(r for r in entries['Memorial Church']['photos'] if r['file'].endswith('/church-yard.webp'))
    photo('Harvard Yard', first['file'],first['source'],first['caption'])
(root/'research/photo-guide.json').write_text(json.dumps(entries,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(entries),'locations;',len({p['file'] for r in entries.values() for p in r['photos']}),'local photographs')
