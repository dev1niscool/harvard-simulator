# Harvard Simulator · Roblox Studio source map

This source scene contains both riverbanks, the River Houses, Harvard Yard, Harvard Square, the Quad, the furnished Annenberg dining room and the two street entrances to El Jefe’s. It is registered to the simulator’s Cambridge coordinate system. The common origin is 42.371° N, 71.117° W. Positive X goes east, positive Z goes south, and Y goes up. One glTF unit is one metre. Roblox uses one stud per 0.28 metres.

## Open the source

1. Extract the archive into one folder. Keep the `buffers`, `textures` and `tiles` directories in their existing relative positions.
2. In Roblox Studio, open **Import 3D**. Select **HarvardCampus.gltf** for the entire scene or one of the **tiles/Campus_X_Z.gltf** files to work on a smaller portion. The whole-city scene contains 37.89 million triangle placements and can take substantial time and memory to open.
3. Set **Scale Unit** to **Meter**, enable **Insert Using Scene Position** and **Set Pivot to Scene Origin**, and leave **Merge Meshes** off. These settings keep the world registration when importing adjoining tiles. Each primitive has at most 12,000 triangles.
4. Inspect the preview, then import. Studio will ask which creator owns new mesh assets when you upload them. To play the packaged game with its controls, spawn locations and collisions, open the release’s Roblox place.

| Starting point | Source tile |
| --- | --- |
| Harvard Yard and Widener | `tiles/Campus_0_-6.gltf` |
| Kirkland House | `tiles/Campus_-6_-1.gltf` |
| Mather House | `tiles/Campus_2_3.gltf` |
| Pforzheimer House | `tiles/Campus_-10_-19.gltf` |
| El Jefe’s on JFK Street | `tiles/Campus_-4_-4.gltf` |

## What was transferred

The capture records 14,610 source mesh objects and 8,210 high-detail tree positions. Its map uses 2,181 buildings with close-window details, including 104,029 window models. The importer preserves window recesses, UVs, image alpha, street markings and furniture placement. Shared tree and street-furniture meshes appear at their individual source transforms. Leaf and trunk color varies per instance. Trunk thickness is grouped in increments of one sixteenth of its original scale to share the underlying geometry efficiently.

The geometry is in its daylight pose. The images retain the resolution of the captured website files. Four height maps become tangent-space normal maps. Standard glTF shading represents the browser materials, including transparency, color and emissive textures. Lighting, reflections, wind, animated characters and the camera-dependent fading of distant detail vary by engine. The glTF stores the El Jefe’s doors in their resting positions. The game animates all three leaves around their captured hinges.

The source includes a 4.6 km grass backdrop beyond the playable boundary. Map tiles use a 64 m grid near campus and group terrain farther out. Individual source triangles that cross broad areas are subdivided to support streaming.

[Roblox 3D importer](https://create.roblox.com/docs/studio/importer) · [Roblox mesh specifications](https://create.roblox.com/docs/art/modeling/specifications) · [Website map sources](https://dev1niscool.github.io/harvard-simulator/stats.html) · [Photographic and architectural credits](https://dev1niscool.github.io/harvard-simulator/credits.html)

## Rebuild the visual map

Run these commands from the repository root. The input directory must contain the full capture's `scene.json`, `scene-base.json`, `geometry.bin` and `textures/`. Install NumPy, SciPy, Pillow and zstandard in the Python environment first.

```sh
python tools/map-port/roblox/pack_geometry.py ../map-capture ../roblox-full
python tools/map-port/roblox/pack_geometry.py ../map-capture ../roblox-base --manifest scene-base.json --base-for ../roblox-full
python tools/map-port/roblox/runtime_profile.py ../map-capture ../roblox-full ../roblox-base ../roblox-publish --budget-mib 63
lune run tools/map-port/roblox/verify_visual_loader.luau ../roblox-full tools/map-port/roblox/VisualCampus.client.luau
lune run tools/map-port/roblox/verify_visual_loader.luau ../roblox-publish tools/map-port/roblox/VisualCampus.client.luau
```

The full Studio imports are in `../roblox-full/Studio/`. Both runtime profiles use Roblox’s EditableMesh and EditableImage APIs. The engine checks API permissions and available device memory. Each accepted cell replaces the visible native geometry when its visual meshes are ready. The photographic textures embedded in the place have a maximum edge length of 384 pixels, with an indexed RGB palette and a separate alpha channel. Both places keep the 1:1 placement of the underlying city map. The `geometry-report.json` in the publishing profile identifies precisely which tiles use the simulator’s base-window geometry. The full publishing kit keeps the high-detail version of every tile in separately uploadable Roblox model assets. [Publishing kit instructions](PUBLISH-KIT.md)
