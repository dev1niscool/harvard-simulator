"""Photographic samples for the Old Yard. Source coordinates are in original image pixels."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps

assets = Path(__file__).resolve().parents[1] / "assets"
dest = assets / "yard-west"
dest.mkdir(exist_ok=True)

def rectify(path, points, size):
    im = Image.open(assets / "references" / path).convert("RGB")
    return im.transform(size, Image.Transform.QUAD, [v for p in points for v in p], Image.Resampling.BICUBIC)

def bond(name, source, quad, dims, neutral):
    tile = rectify(source, quad, dims)
    data = np.array(tile).astype(float)
    # Remove the photograph's broad light gradient; retain individual bricks and joints.
    rows = data.mean(axis=1, keepdims=True)
    trend = np.linspace(rows[:8].mean(axis=0), rows[-8:].mean(axis=0), dims[1])
    data -= trend - trend.mean(axis=0)
    if neutral:  # The 1930s HABS record is monochrome.
        data = (data.mean(axis=2, keepdims=True) - data.mean()) * .76 + np.array(neutral)
    tile = Image.fromarray(np.uint8(np.clip(data, 0, 255)))
    # Mirror complete masonry fields so neither edge gains a seam when repeated.
    across = Image.new("RGB",(2*dims[0],dims[1]))
    across.paste(tile); across.paste(ImageOps.mirror(tile),(dims[0],0))
    out = Image.new("RGB",(across.width,2*dims[1]))
    out.paste(across); out.paste(ImageOps.flip(across),(0,dims[1]))
    out.save(dest/(name+".webp"),quality=90,method=6)

bond("georgian-bond","yard/wigglesworth-hall.webp",[(887,324),(883,585),(955,585),(955,325)],(78,261),None)
bond("pressed-brick","yard/grays-hall.webp",[(704,465),(708,597),(767,595),(761,457)],(95,185),None)
# Crop recorded on the HABS east doorway enlargement in a 554 x 720 frame.
habs="yard-facade-depth/hollis-entry.webp"
scale=Image.open(assets/"references"/habs).width/554
bond("hollis-bond",habs,[(x*scale,y*scale) for x,y in [(470,166),(470,445),(550,445),(550,159)]],(100,280),(146,91,74))

# The wood rails and muntins come from geometry. These samples lie entirely
# inside a single photographed light, avoiding a second baked frame.
w="yard/wigglesworth-hall.webp"; g="yard/grays-hall.webp"
sky = rectify(g, [(611,484),(612,506),(620,505),(620,483)], (65,92))
tree = rectify(w,[(703,295),(703,330),(712,325),(712,289)],(65,92))
dark = rectify(w,[(704,444),(705,472),(711,470),(710,441)], (65,92))
shaded = rectify(g,[(663,517),(664,531),(672,531),(671,517)],(65,92))
for i,(upper,lower) in enumerate([(tree,dark),(sky,tree),(shaded,dark)]):
    out=Image.new('RGB',(65,184));out.paste(upper);out.paste(lower,(0,92))
    out.save(dest/('sash-glass-'+str(i)+'.webp'),quality=85,method=6)

# The close gable photograph shows the dedication tablet's patina and border.
# At this resolution its inscription is intentionally left unresolved.
rectify('yard/massachusetts-hall.webp',[(803,492),(803,536),(824,536),(824,492)],(42,88)).save(
    dest/'massachusetts-tablet.webp',quality=88,method=6,xmp=b"""<x:xmpmeta xmlns:x="adobe:ns:meta/">
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:cc="http://creativecommons.org/ns#">
<dc:creator><rdf:Seq><rdf:li>Muns</rdf:li></rdf:Seq></dc:creator>
<dc:source>https://commons.wikimedia.org/wiki/File:Harvard_University_Massachusetts_Hall.jpg</dc:source>
<dc:description>Cropped and rectified gable dedication tablet, adapted for Harvard Simulator.</dc:description>
<dc:rights>Source photograph and cropped texture licensed CC BY-SA 3.0.</dc:rights>
<cc:license rdf:resource="https://creativecommons.org/licenses/by-sa/3.0/"/>
</rdf:Description></rdf:RDF></x:xmpmeta>""")
