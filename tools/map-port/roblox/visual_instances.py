"""Attach the offline, server-held visual tile database to a Roblox XML place."""
import base64
from pathlib import Path
import xml.etree.ElementTree as ET

def attach_visual(root, visual_dir, include_data=True):
    visual_dir=Path(visual_dir);src=Path(__file__).parent
    def child(parent,kind,name):
        el=ET.SubElement(parent,'Item',{'class':kind})
        props=ET.SubElement(el,'Properties')
        ET.SubElement(props,'string',{'name':'Name'}).text=name
        return el,props
    def service(name,parent=root):
        el=parent.find(f"./Item[@class='{name}']")
        if el is None:
            el,_=child(parent,name,name)
        return el
    def add_script(parent,kind,filename,name):
        el,props=child(parent,kind,name)
        ET.SubElement(props,'ProtectedString',{'name':'Source'}).text=(src/filename).read_text()
        ET.SubElement(props,'bool',{'name':'Disabled'}).text='false'
        return el
    directory=child(service('ServerStorage'),'Folder','CampusVisualData')[0] if include_data else None
    files=sorted((visual_dir/'payload').glob('*.zst'))
    if not files or not (visual_dir/'payload/catalog.zst').is_file():
        raise ValueError(f'Incomplete Roblox visual payload at {visual_dir}')
    for path in (files if include_data else []):
        el,_=child(directory,'Folder',path.stem)
        blob=base64.b64encode(path.read_bytes()).decode('ascii')
        for i,offset in enumerate(range(0,len(blob),116000),1):
            val,props=child(el,'StringValue',f'{i:03d}')
            ET.SubElement(props,'string',{'name':'Value'}).text=blob[offset:offset+116000]
    add_script(service('ServerScriptService'),'Script','VisualCampus.server.luau','Campus detail service')
    add_script(service('StarterPlayerScripts',service('StarterPlayer')),'LocalScript','VisualCampus.client.luau','Campus visual detail')
    return len(files)
