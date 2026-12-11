"""Make a side-by-side sheet from actual reference and Blender renders."""
import sys
import os
import subprocess
import tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
root, output = map(Path,sys.argv[1:3])
picks = sys.argv[3:] or ["river-to-yard","widener-library","el-jefes-jfk"]
import json
names = {r["id"]:r["name"] for r in json.loads((root/"web/reference-views.json").read_text())}
fontroot = Path("/usr/share/fonts/truetype/dejavu")
def font(name, size):
    try:
        return ImageFont.truetype(str(fontroot/f"DejaVu{name}.ttf"),size)
    except OSError:
        return ImageFont.load_default(size=size)
def display_render(image):
    tool=os.environ.get("OIDN_DENOISE")
    if not tool:
        return image.convert("RGB")
    import numpy as np
    rgb=np.asarray(image.convert("RGB"),dtype=np.float32)/255.0
    with tempfile.TemporaryDirectory() as work:
        original=Path(work)/"source.pfm"
        final=Path(work)/"filtered.pfm"
        with original.open("wb") as f:
            f.write(f"PF\n{image.width} {image.height}\n-1.0\n".encode())
            np.flipud(rgb).astype("<f4").tofile(f)
        subprocess.run([tool,"-d","cpu","--threads","2","--maxmem","512",
                        "--ldr",str(original),"--srgb","-o",str(final)],check=True,stdout=subprocess.DEVNULL)
        with final.open("rb") as f:
            assert f.readline().strip()==b"PF"
            assert tuple(map(int,f.readline().split()))==image.size
            assert float(f.readline())<0
            filtered=np.flipud(np.fromfile(f,"<f4").reshape(rgb.shape))
    return Image.fromarray((np.clip(filtered,0,1)*255+.5).astype("uint8"))
width,gutter,margin = 730,18,32
height = round(width*9/16)
canvas = Image.new("RGB", (2*margin+2*width+gutter, 134+len(picks)*(height+60)), "#F4F0E8")
draw = ImageDraw.Draw(canvas)
draw.text((margin,20),"Harvard Simulator",font=font("Serif",43),fill="#251D1C")
draw.line((margin,81,canvas.width-margin,81),fill="#A99B8F")
for col,label in enumerate(["Website","Blender"]):
    draw.text((margin+col*(width+gutter),91),label,font=font("Sans-Bold",19),fill="#4A3534")
for i,ref in enumerate(picks):
    y=130+i*(height+60)
    for col,name in enumerate(["web","blender"]):
        p=root/name/(ref+(".jpg" if name=="web" else ".png"))
        with Image.open(p) as img:
            frame=display_render(img) if col else img.convert("RGB")
            canvas.paste(frame.resize((width,height),Image.Resampling.LANCZOS),(margin+col*(width+gutter),y))
    draw.text((margin,y+height+10),names[ref],font=font("Sans",20),fill="#312526")
canvas.save(output,quality=89,method=6)
