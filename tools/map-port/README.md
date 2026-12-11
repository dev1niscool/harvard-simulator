# Harvard Simulator map ports

[Download the Blender project and Roblox places](https://github.com/dev1niscool/harvard-simulator/releases/tag/campus-ports-v1). The geometry comes from the playable Harvard Simulator scene, including detail that the website constructs only when a visitor approaches. This release uses the website revision [81f8db0](https://github.com/dev1niscool/harvard-simulator/tree/81f8db01f4eb1f39ddeecdf0e5ee0c2ffb70c6d1).

## Open the map in Blender

Open `Harvard-Simulator.blend` in Blender 4.3.2 or later. The startup view overlooks the campus. [Compare the website with the saved Blender scene](https://github.com/dev1niscool/harvard-simulator/releases/download/campus-ports-v1/Website-and-Blender.webp). The **Campus views** collection contains the registered website viewpoints and two Annenberg interior viewpoints. To look through one, select its camera in the Outliner and choose **View → Cameras → Set Active Object as Camera** in the 3D Viewport. Press **F12** for the finished materials and lighting.

One Blender unit represents one metre. The map has positive X east, positive Y north and Z up. Texture images live inside the file. Repeated tree and furniture objects share editable meshes. The saved daylight scene includes native materials, a photographed sky and an editable distance-haze effect. Browser-only animation and view-dependent shaders have different behavior in Blender.

## Play in Roblox Studio

Download `Harvard-Simulator-Full.rbxl`, open it from **File → Open from File** in Studio and press **Play**. Move with the standard Roblox controls. Press **G** for named destinations, **M** for the map, and **1–4** to walk, run, fly or swing. The map and movement controls also appear on touch devices. [Roblox setup, controls and build instructions](roblox/README.md)

The editor initially shows the campus overview and the Yard spawn. During Play, nearby detail loads at the player's position. Under **Experience Settings → Security**, enable **Allow Mesh / Image APIs** for the detailed meshes and streamed textures when available to your creator account. The native buildings, ground and player controls work independently of these APIs. Roblox measures positions in studs at 0.28 metres per stud.

The compact `Harvard-Simulator-Publish.rbxl` fits Roblox’s single-place upload limit. It uses the website’s distant-window meshes in 464 of 1,485 cells. All 42 checked House and landmark cells retain close-up detail. For the complete geometry online, follow the [full publishing kit instructions](roblox/PUBLISH-KIT.md) to register the map’s ten model files under your Roblox creator account. The game's saved place and the 3D import ZIP are separate downloads. The ZIP contains geometry, materials and images for editing districts in a modeling tool or the Studio Importer. [3D import guide](roblox/IMPORT.md) · [Roblox publishing documentation](https://create.roblox.com/docs/production/publishing/publish-games-and-places) · [Official Studio agent plugin](https://github.com/Roblox/roblox-studio-agent-plugin)

## Rebuild the full Blender scene

Use the repo checkout, Node.js with Playwright and Chromium, Python with NumPy and Pillow, and Blender 4.3.2. Run these commands from the repository root. The output directory holds more than 1 GB of shared geometry and texture data.

```sh
node tools/map-port/capture.cjs ../map-capture
python tools/map-port/verify-capture.py ../map-capture
python tools/map-port/verify-architecture.py ../map-capture
blender -b --python-exit-code 1 -P tools/map-port/build-blender.py -- ../map-capture ../Harvard-Simulator.blend --views tools/map-port/reference-views.json
```

Set `CHROMIUM_PATH` if Playwright should use a system Chromium executable. The included `reference-views.json` registers the seven comparison cameras. To recapture them, run `reference-views.cjs` against the running website and pass the new file with `--views`. The source capture also includes the indoor cameras registered to the surveyed Memorial Hall nave.

## Source credits and scope

The public website credits the Cambridge survey data, street and tree inventories, photography, artwork and contributing archives. The conversion keeps the simulator's reconstructed geometry, including its existing approximations to real-world architecture. It does not change the license of the underlying imagery. [Source statistics](https://dev1niscool.github.io/harvard-simulator/stats.html) · [Full credits](https://dev1niscool.github.io/harvard-simulator/credits.html)
