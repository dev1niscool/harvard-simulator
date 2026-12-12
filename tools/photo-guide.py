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
    for item in dest:
        if item['file']==file:return item
    item={'file':file,'source':source,'caption':caption}
    dest.append(item)
    return item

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
for r in records('assets/references/food-storefronts/sources.json'):
    for name in r['names']:
        photo(name,r['photo'],r['source'],r['caption']+' '+r['credit']+'.')
for name,slug in [('Mr. Bartley’s Burger Cottage','mr-bartleys'),('Hong Kong Restaurant','hong-kong')]:
    entries[name]['comparison']='research/food-storefront-comparisons/'+slug+'.webp'
for r in records('assets/references/square-shops/sources.json'):
    for name in r['names']:
        photo(name,r['photo'],r['source'],r['caption']+' '+r['credit']+'.')
for name,slug in [('Pinocchio’s Pizza & Subs','pinocchios'),('Grendel’s Den','grendels'),('Felipe’s Taqueria','felipes'),('Cardullo’s Gourmet Shoppe','cardullos')]:
    entries[name]['comparison']='research/square-shop-comparisons/'+slug+'.webp'
for r in records('assets/references/storefronts/sources.json'):
    for name in r['names']:
        photo(name,r['photo'],r['source'],r['caption']+' '+r['credit']+'.')
entries['Playa Bowls']['comparison']='research/storefront-comparison.webp'
for name, side in [('El Jefe’s Taqueria','brattle'), ('El Jefe’s Taqueria · JFK entrance','jfk')]:
    entries[name]['comparison']=f'research/el-jefes-comparisons/{side}.webp'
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
for ledger in ['assets/references/corridor-landmarks/sources.json', 'assets/references/barker-malkin/sources.json',
               'assets/references/club-exteriors/sources.json', 'assets/references/yard-closeup/sources.json']:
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
for match in records('research/storefront-photo-matches.json'):
    address=match['address'];name=match['name'];by_id[match['id']]=address
    record=entries[address]
    record.update(category='Street exterior',guideOnly=True,address=True,source=entries[name]['photos'][0]['source'],description=name+' street frontage at '+address+'.',walkName=name)
    for p in entries[name]['photos']:
        photo(address,p['file'],p['source'],p['caption'])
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
tour_archive=records('research/tour-views.json')
for view in tour_archive['views']:
    for name in view['places']:
        if name not in entries:
            entries[name].update(guideOnly=True,category='Street-level archive',source=view['source'])
        photo(name,view['file'],view['source'],view['caption'])
        image=next(p for p in entries[name]['photos'] if p['file']==view['file'])
        if view.get('licenseUrl'):
            image['licenseUrl']=view['licenseUrl']
        if view.get('sourceRecord'):
            image['sourceRecord']=view['sourceRecord']
for tour in tour_archive['externalTours']:
    for name in tour['places']:
        entries[name].setdefault('tours',[]).append({
            'title':tour['title'],'url':tour['source'],'description':tour['description']
        })
house_films=records('research/house-film-archive.json')
for frame in house_films['frames']:
    for name in frame['places']:
        if name not in entries:
            entries[name].update(guideOnly=True,category='Street-level archive',source=frame['source'])
        photo(name,frame['file'],frame['source'],frame['caption'])
for film in house_films['records']:
    name=film['location']
    if name not in entries:
        entries[name].update(guideOnly=True,category='Film archive',source=house_films['primaryCatalog'])
    entries[name].setdefault('films',[]).append({
        'title':film['title'],'url':film['source'],'year':film['year'],'publisher':film['publisher']
    })
for film in records('assets/references/college-film/sources.json'):
    for place in film['places']:
        record=entries[place]
        if not record['photos']:
            record.update(guideOnly=True, category='College films', source=film['source'], description=film['caption'])
        watch=film['video']+'#t='+str(film['seconds'])
        photo(place,film['photo'],watch,film['caption']+f" Film frame at {film['seconds']:.2f} s. {film['credit']}.")
for v in records('research/street-cameras.json'):
    name=v['street'];entry=entries[name]
    url=f"https://kartaview.org/details/{v['seq']}/{v['frame']}/track-info"
    if not entry['photos']:
        entry.update(guideOnly=True, category='Street photographs', source=url, description='GPS-located exterior camera views along '+name+'.')
    caption=f"{name} · {v['date']} · {v['h']}°{(' estimated from travel' if v['est'] else ' camera heading')}. {v['credit']} · CC BY-SA 4.0."
    photo(name,'assets/references/street-cameras/'+v['id']+'.webp',url,caption)
    entry['photos'][-1]['licenseUrl']='https://creativecommons.org/licenses/by-sa/4.0/'
for r in records('assets/references/college-panoramas/sources.json'):
    for name in r['locations']:
        entry=entries[name]
        if not entry['photos']:
            entry.update(guideOnly=True, category='College tour', source=r['source'],description=r['caption'])
        sphere={k:r[k] for k in ['title','file','source','credit','heading','pitch','fov']}
        if r['stopId']==288245 and name=='Memorial Church': sphere['heading']=0
        entry.setdefault('spheres',[]).append(sphere)
        photo(name,r['thumbnail'],r['source'],r['caption']+' '+r['credit']+'.')
for club in records('assets/references/club-exteriors/sources.json'):
    entries[club['name']]['comparison']=f"research/club-comparisons/{club['id']}.webp"
for name in ['Widener Library','Memorial Church','Houghton Library','Holden Chapel']:
    entries[name]['comparison']='research/yard-closeup-comparison.webp'
for name in ['Matthews Hall','Malkin Athletic Center']:
    entries[name]['comparison']='research/official-tour-exterior-comparison.webp'
for asset in records('assets/references/archive-walks/sources.json'):
    name=asset['name']
    if not entries[name]['photos']:
        entries[name].update(guideOnly=True, category='Architectural archive',source=asset['source'],
                             description='Photographs, postcards and architectural records of this location.')
    date=asset.get('date') or 'Undated'
    label='Archival view' if asset.get('archival') else 'Exterior study'
    caption=f"{label}. {asset['title']}. {date}. {asset['credit']}. {asset['rights']}"
    photo(name,asset['file'],asset['source'],caption)
    if asset.get('licenseUrl'):
        entries[name]['photos'][-1]['licenseUrl']=asset['licenseUrl']
# Add the outdoor details at the approach where each can be observed.
for directory in ['yard-arrival','river-streets','canopy','portico-bell','roof-survey','yard-facade-depth','river-west-fronts']:
    for asset in records('assets/references/'+directory+'/sources.json'):
        names=asset.get('locations') or asset.get('places') or [asset.get('place','Memorial Church')]
        for name in names:
            record=photo(name,asset['file'],asset['source'],asset['caption']+' '+asset['credit']+'.')
            if asset.get('licenseUrl'):
                record['licenseUrl']=asset['licenseUrl']
boundaries=records('assets/references/kirkland-boundaries/sources.json')
for name in ['Kirkland House','Kirkland annex fence']:
    for asset in boundaries['photos']:
        photo(name,asset['file'],asset['source'],asset['caption']+' '+asset['credit'])
    entries[name].setdefault('panoramas',[]).extend(boundaries['streetViews'])
    previous=entries[name].get('panoramaCoverage','')
    entries[name]['panoramaCoverage']=' '.join(filter(None,[previous,boundaries['limits']]))
entries['Kirkland annex fence']['comparison']='research/kirkland-annex-comparison.webp'
# The two walkable interiors have their own entrance views. Preserve all
# source, credit and license fields from the full Kirkland House gallery.
kirkland_photos={Path(item['file']).name:item for item in entries['Kirkland House']['photos']}
for name,building,aliases,views in [
    ('Kirkland House Dining Hall','437-1',['Smith Halls','Kirkland JCR','Finnegan Family Junior Common Room'],
     ['kirkland-evening.webp','wm-53461841.webp','smith-court-jfk-wing.webp','smith-court-dunster-wing.webp']),
    ('Hicks House Library','437-9',['John Hicks House','Kirkland House Library'],
     ['south-street-approach.webp','dc-xg94mh66p.webp','hicks-1907-former-site.webp','437-9.webp','kirkland-ortho-2025.webp']),
]:
    entries[name].update(category='River Houses',buildingIds=[building],aliases=aliases,
                         photos=[kirkland_photos[view] for view in views])
entries['John Harvard statue']['comparison']='research/john-harvard-comparison.webp'
for name in ['Eliot House river gate','Winthrop Gate, Mill Street','Fly Club Gate, Memorial Drive']:
    entries[name]['comparison']='research/river-gate-comparison.webp'
for asset in records('assets/references/archive-walks/sources.json'):
    if asset['name']=='University Hall' and 'john harvard' in asset['title'].lower():
        photo('John Harvard statue',asset['file'],asset['source'],asset['title']+'. '+(asset.get('date') or 'Undated')+'. '+asset['credit']+'.')
for view in records('research/architecture-views.json'):
    entries[view['place']]['exteriorStudy']='research/architecture.html#'+view['id']
for view in records('assets/references/river-east-fronts/views.json'):
    photo(view['house'],view['photo'],view['source'],view['observations']+' '+view['credit']+'.')
for item in records('assets/references/street-fronts/sources.json'):
    caption=f"{item['caption']} {item['credit']}. {item['license']}."
    # Show the larger study in place of a tour thumbnail of the same exposure.
    gallery=entries[item['place']]['photos']
    gallery[:]=[existing for existing in gallery if existing['source']!=item['source']]
    record=photo(item['place'],item['file'],item['source'],caption)
    record['licenseUrl']=item['licenseUrl']
for item in records('assets/references/yard-perimeter/sources.json'):
    record=photo(item['place'],item['file'],item['source'],item['caption']+' '+item['credit']+'.')
    if item.get('licenseUrl'):
        record['licenseUrl']=item['licenseUrl']
for collection in ['river-house-ornament', 'yard-architecture-details', 'northwest-building', 'beren-hall', 'rosovsky-hall']:
    for item in records(f'assets/references/{collection}/sources.json'):
        record=photo(item['place'],item['file'],item['source'],item['caption']+' '+item['credit']+'.')
        if item.get('licenseUrl'):
            record['licenseUrl']=item['licenseUrl']
bronze=records('assets/sculpture/lamont-bronze.json')
photo('Lamont Library',bronze['photo'],bronze['source'],'Four separate bronze forms on the low plinth opposite Lamont. Photograph by Daderot. Sculpture by Henry Moore.')
for study in records('research/campus-elevations.json'):
    entries[study['place']]['exteriorStudy']='research/architecture.html#campus/'+study['id']
    photo(study['place'],study['photo'],study['source'],study['caption']+' '+study['credit']+'.')
for name,view in [('The Harvard Crimson','crimson'),('Harvard Book Store','book-store'),
                  ('The Harvard Coop','coop'),('The Garage','garage-dunster'),('Harvard Art Museums','fogg')]:
    entries[name]['exteriorStudy']='research/street-facade-depth.html#'+view
# North campus photo studies use distinct records for films and still photographs.
# The dining room and its exterior can both cite the same original exposure.
for ledger, place in [('memorial-hall-evidence.json', 'Memorial Hall'),
                      ('science-center-evidence.json', 'Science Center')]:
    study = records('research/'+ledger)
    for item in study['photographs']:
        if not item.get('localImage'):
            continue
        targets = [place]
        if place == 'Memorial Hall' and item['id'].startswith('annenberg-'):
            targets.append('Annenberg Hall')
        for target in targets:
            item_photo = photo(target, item['localImage'], item['sourcePage'],
                               item['observed']+' '+item['credit']+'.')
            if item.get('licenseUrl'):
                item_photo['licenseUrl'] = item['licenseUrl']
    for film in study.get('films', []):
        for frame in film.get('frames', []):
            if frame.get('localImage'):
                item_photo = photo(place, frame['localImage'], film['mediaUrl']+'#t='+str(frame['seconds']),
                                   frame['timecode']+' · '+frame['observation']+' '+film['credit']+'.')
                item_photo.update(sourceRecord=film['sourcePage'], licenseUrl=film['licenseUrl'])
# The tour archive used the longer name before Science Center was a game start.
former = entries.pop('Harvard Science Center')
science = entries['Science Center']
for image in former['photos']:
    if all(image['file'] != existing['file'] for existing in science['photos']):
        science['photos'].append(image)
science['spheres'] = former['spheres']
science['aliases'] = ['Harvard Science Center', 'Zimmer Hall']
entries['Harvard Hillel · Rosovsky Hall'].update(aliases=['Harvard Hillel', '59 Plympton Street'], buildingIds=['424-7'])
for item in entries['59 Plympton St']['photos']:
    photo('Harvard Hillel · Rosovsky Hall', item['file'], item['source'], item['caption'])
entries['Winthrop Grille'].update(aliases=['Beren Hall', 'Plympton Street', 'Mill Street'], buildingIds=['437-10'])
entries['Northwest Building'].update(
    aliases=['Northwest Labs', 'Northwest Science Building', '52 Oxford Street'], buildingIds=['241-65'])
for name in ('Memorial Hall', 'Annenberg Hall', 'Science Center', 'Northwest Building'):
    entries[name]['category'] = 'North campus'
(root/'research/photo-guide.json').write_text(json.dumps(entries,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(entries),'locations;',len({p['file'] for r in entries.values() for p in r['photos']}),'local photographs')
