"""Downsample large scene textures for low-memory and small-screen GPUs."""
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]/'assets'
sources=[(root/'ground.jpg',2560),(root/'environment/terrain.webp',1536)]
sources.extend((f,320) for f in sorted((root/'textures').glob('facade-street-*.webp')))
for source,limit in sources:
    im=Image.open(source)
    im.thumbnail((limit,limit),Image.Resampling.LANCZOS)
    target=(root/'compact'/source.relative_to(root)).with_suffix('.webp')
    target.parent.mkdir(parents=True,exist_ok=True)
    im.save(target,quality=81,method=4)
print(len(sources),'compact textures')
