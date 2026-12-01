"""Publish count tables into the static statistics page, or verify them with --check.

Run without flags to refresh all five source inventories and the page together.
"""
import argparse
from html import escape
import json
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import urlencode, urlparse

ROOT = Path(__file__).resolve().parents[1]
INVENTORIES = ('city', 'surveys', 'photos', 'other', 'references')


def safe(value):
    return escape(str(value), quote=True)


def numeric(value):
    return f'{value:,}' if isinstance(value, (int, float)) else str(value)


def anchor(label, url, attributes=''):
    if urlparse(url).scheme not in ('', 'https', 'http') or url.startswith('//'):
        raise ValueError(f'Unsupported source link {url!r}')
    return f'<a href="{safe(url)}"{attributes}>{safe(label)}</a>'


def detail(title, content, key, expanded=False):
    state = ' open' if expanded else ''
    return (f'<details class="stats-group" id="{safe(key)}"{state}><summary><h3>{safe(title)}</h3></summary>\n'
            f'{content}\n</details>')


def source_table(section):
    output = ['<table class="counts" aria-label="'+safe(section['title'])+'"><tbody>']
    for index, row in enumerate(section['rows'], start=1):
        key = row.get('id') or f'{section["id"]}-{index}'
        measure = numeric(row['value']) + ' ' + row['unit']
        title = row['name']
        venue = urlparse(row['url']).hostname
        links = [{'label': 'Source ↗' if venue else 'Source record ↗', 'url':row['url']}, *row.get('sources', ())]
        link_html = []
        for position, item in enumerate(links):
            contribution = title+' · '+measure if position == 0 else title+' · '+item['label']
            source_title = title if position == 0 else item['label']
            attr = (f' data-source-url="{safe(item["url"])}" data-source-title="{safe(source_title)}"'
                    f' data-measure="{safe(contribution)}"')
            link_html.append(anchor(item['label'],item['url'],attr))
        source_links = ' '.join(link_html)
        if len(links) > 5:
            source_links = (link_html[0] + '<details class="more-links"><summary>View all '+
                            str(len(links)-1)+' source links</summary><ul>'+
                            ''.join('<li>'+item+'</li>' for item in link_html[1:])+'</ul></details>')
        output.append(f'<tr id="metric-{safe(key)}"><th scope="row">{safe(title)}</th>'
                      f'<td class="measure"><b>{safe(numeric(row["value"]))}</b> {safe(row["unit"])}</td>'
                      f'<td class="explanation">{safe(row["note"])}<div class="source-links">{source_links}</div></td></tr>')
    return '\n'.join(output + ['</tbody></table>'])


def measurement_section(section, expanded=False):
    return detail(section['title'], '<p class="description">'+safe(section['description'])+'</p>\n'+source_table(section), section['id'],expanded)


def basic_table(headers, rows, key=None):
    attrs = f' id="{safe(key)}"' if key else ''
    html = [f'<table class="basic"{attrs}><thead><tr>']
    html.extend(f'<th scope="col">{safe(label)}</th>' for label in headers)
    html.append('</tr></thead><tbody>')
    for cells in rows:
        html.append('<tr>' + ''.join(f'<td>{value}</td>' for value in cells) + '</tr>')
    return '\n'.join(html + ['</tbody></table>'])


def photography(data):
    totals = data['totals']
    output = [f'<p class="summary-line"><strong>{numeric(totals["files"])} distinct files</strong> across '
              f'{numeric(totals["locations"])} field-guide entries. They credit {numeric(totals["sourceUrls"])} source URLs '
              f'on {numeric(totals["hosts"])} hosts. The guide contains {numeric(totals["associations"])} image placements.</p>']
    hosts = []
    for host in data['hosts']:
        target = '?' + urlencode({'host':host['host']}) + '#source-directory'
        publisher = anchor(host['label'], target, f' data-host="{safe(host["host"])}"')
        hosts.append([publisher + '<small class="record-host">' + safe(host['host']) + '</small>',
                      numeric(host['sourceUrls']), numeric(host['files'])])
    output.append(detail('Photo files by source host', '<p class="description">Each file counts once under its credited host. Select a host to browse its source pages and media records.</p>\n'+basic_table(['Credited source','Source URLs','Photo files'], hosts, 'photo-hosts'), 'photo-publishers'))
    if data.get('credits'):
        credits = []
        for row in data['credits']:
            label = row['label']
            target = '?' + urlencode({'creator':label}) + '#source-directory'
            credits.append([anchor(label,target,f' data-creator="{safe(label)}"'),numeric(row['files'])])
        covered = totals['creditFiles']
        intro = (f'<p class="description">Named credit lines are recorded for {numeric(covered)} files. '
                 f'The remaining {numeric(totals["files"]-covered)} have a source URL without a matched creator credit. '
                 'A credit can name a photographer, an organization or a joint byline. A file can appear under more than one credit.</p>')
        output.append(detail('Photographer and organization credits', intro+basic_table(['Recorded credit','Photo files'],credits), 'photo-creators'))
    collections = [[safe(row['label']),numeric(row['files'])] for row in data['collections']]
    output.append(detail('Photo files by collection', basic_table(['Project collection','Photo files'], collections), 'photo-collections'))
    rows = [dict(name=item['label'],value=item['count'],unit=item['unit'],note=item['detail'],url=item['url']) for item in data['supplements']]
    breakdown = '<p class="description">These counts overlap the file inventory. The same film can contribute a listing, preview images and a frame.</p>'
    breakdown += source_table({'title':'Photographic source formats','id':'photo-formats','rows':rows})
    breakdown += '<ul class="section-notes">'+''.join('<li>'+safe(line)+'</li>' for line in data['notes'])+'</ul>'
    output.append(detail('Panoramas, films and additional reference files', breakdown, 'photo-formats'))
    return '\n'.join(output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    catalog = {}
    for group in INVENTORIES:
        cmd = [sys.executable, str(ROOT / 'tools' / ('stats-'+group+'.py'))]
        subprocess.run(cmd + (['--check'] if args.check else []), cwd=ROOT, check=True)
        catalog[group] = json.loads((ROOT/'research'/('stats-'+group+'.json')).read_text())
    city = catalog['city']['sections']
    surveys = catalog['surveys']['sections']
    spatial = [city[0], *surveys[:1], *city[1:], *surveys[1:]]
    other = catalog['other']['sections']
    metrics = {r['id']:r['value'] for section in spatial for r in section['rows'] if r.get('id')}
    headlines = [
        ('photos',catalog['photos']['totals']['files'],'Photo reference files','photography'),
        ('lidar',metrics['lidar-returns'],'LiDAR returns in the map area','metric-lidar-returns'),
        ('buildings',metrics['building-meshes'],'City 3D components used','metric-building-meshes'),
        ('trees',metrics['trees'],'Trees in the walkthrough','metric-trees')]
    refs = catalog['references']['totals']
    methods = (f'<p class="photo-attribution">The bibliography traces {numeric(refs["sources"])} URLs '
               f'on {numeric(refs["hosts"])} hosts to {numeric(refs["ledgers"])} source inventories, studies and import scripts. '
               'The directory also includes links supplied with the contribution tables. A publisher, its archive entry and the original media can each have a URL. A dash means no entry in that column.</p>')
    blocks = {
        'citation-method':methods,
        'headlines':'\n'.join(f'<a class="metric" data-metric="{key}" href="#{target}"><strong>{numeric(count)}</strong><span>{label}</span></a>'
                              for key,count,label,target in headlines),
        'spatial':'\n'.join(measurement_section(section, index==0) for index,section in enumerate(spatial)),
        'photos':photography(catalog['photos']),
        'other':'\n'.join(measurement_section(section) for section in other)
    }
    file = ROOT/'stats.html'
    old = new = file.read_text()
    for key, html in blocks.items():
        pattern = f'(<!-- BEGIN {key} -->).*?(<!-- END {key} -->)'
        new,count = re.subn(pattern, lambda match: match[1]+'\n'+html+'\n'+match[2],new,flags=re.S)
        if count != 1:
            raise ValueError('Expected one block for '+key)
    if args.check and new != old:
        parser.exit(1,'Stats page is stale. Run python tools/stats-page.py.\n')
    if not args.check:
        file.write_text(new)
    print('Verified the source inventories and the tables for stats.html.')


if __name__ == '__main__':
    main()
