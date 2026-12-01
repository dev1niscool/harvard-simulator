"""Match the color and cladding seen in additional street photos to local materials."""
from pathlib import Path
import ast
import json
root=Path(__file__).resolve().parents[1]
ledger=json.loads((root/'research/corridor-extra-photos.json').read_text())
tree=ast.parse((root/'tools/street_fronts.py').read_text())
colors=ast.literal_eval(next(n.value for n in tree.body if isinstance(n,ast.Assign) and isinstance(n.targets[0],ast.Name) and n.targets[0].id=='COLORS'))
def rgb(s):
    return bytes.fromhex(s.strip().lstrip('#'))
def distance(a,b):
    return sum(w*(x-y)**2 for w,x,y in zip([.3,.55,.15],a,b))
finishes={}
# The custom architectural models specify their complete wall and roof surfaces.
custom={'333-1','333-2','333-7','299-6','405-20','357-1','357-2','357-3','357-6','357-10','357-11'}
for r in ledger:
    if not r.get('applyFacade') or r['id'] in custom or r['id'] in finishes or not r.get('color') or not r.get('family'):continue
    family=r['family']
    if family=='concrete':
        name='facade-concrete'
    else:
        prefix='facade-street-'+family+'-'
        candidates=[f.stem for f in (root/'assets/textures').glob(prefix+'*.webp') if not f.stem.endswith('-shutters')]
        if not candidates:raise ValueError(family)
        name=min(candidates,key=lambda key:distance(rgb(r['color']),rgb(colors[key[len(prefix):]])))
    finishes[r['id']]=[name,family,r.get('floors')]
(root/'src/corridor-finishes.js').write_text('// Generated from reviewed corridor photographs.\nexport const corridorFinishes='+json.dumps(finishes,indent=2)+';\n')
print(len(finishes),'additional building finishes.')
