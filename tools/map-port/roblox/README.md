# Harvard Simulator for Roblox Studio

Open a released `.rbxl` in Studio and press **Play**. **Places** includes the website's 330 named destinations and addresses, plus an arrival inside Annenberg Hall. The directory, street map and native Roblox player support keyboard, gamepad and touch. The walking controls include run, flight, web swing, a first-person camera and local day or dusk lighting.

## Place files

| File | Use |
| --- | --- |
| Harvard-Simulator-Full.rbxl | Full capture in one Studio place for local viewing. |
| Harvard-Simulator-Publish.rbxl | One-file publishing with the full footprint and a mix of close and distant facade detail. |
| Harvard-Simulator-Full-Publishing-Kit.zip | Publish the full visual dataset using a launch place and ten owner-held models. Follow the [kit instructions](PUBLISH-KIT.md). |

The detailed renderer reads geometry, normals, colors, UVs, instancing and available textures derived from the browser scene. It brings nearby visual cells into the client via Roblox's editable mesh and image APIs. A full local file still streams nearby cells for the player. Studio editing opens with a lightweight native city overview and surveyed geometry at the Yard spawn. Mesh API availability and device memory control how much close detail is visible. Roblox lighting and physics use Roblox's own rendering and character systems.

The place contains high-resolution native collision and fallback records for the whole playable area. The server expands nearby street paving, walls, roofs, tree trunks, passages, El Jefe's and the west nave dining room around players. Courtyard walls and roofs follow their surveyed shapes. The always-available native scenery uses fewer facade and foliage details than the captured layer. Every Roblox position uses the original metre coordinates at **one stud per 0.28 m**.

To expand an editable native cell, run `require(game.ServerStorage.CampusNativeCells).prepareAt(xMeters, zMeters)` in the Studio **Edit** Command Bar. Make a copy before using `require(game.ServerStorage.CampusNativeCells).bake()` to expand all native cells. The entire native set exceeds 370,000 physical and visual primitives. The normal playable file loads only a small part of this set around players.

## Rebuild

Run from the website repository root. The native compiler uses Node.js, Python 3 with NumPy, Shapely 2.1+ (GEOS constrained Delaunay support) and zstandard, plus [Lune 0.11.2](https://github.com/lune-org/lune/releases/tag/v0.11.2) for Roblox binary serialization. The web capture and visual packer supply the two `--visual` directories.

```sh
mkdir -p build/roblox-native
node tools/map-port/roblox/native-layout.mjs build/roblox-native/layout.json
node tools/map-port/roblox/native-specials.mjs build/roblox-native/specials.json
python tools/map-port/roblox/native_geometry.py build/roblox-native
python tools/map-port/roblox/native_overview.py build/roblox-native
python tools/map-port/roblox/build_place.py build/roblox-native build/Harvard-Simulator-Full.rbxl --visual build/roblox-visual --lune lune --source-revision "$(git rev-parse HEAD)"
python tools/map-port/roblox/build_place.py build/roblox-native build/Harvard-Simulator-Publish.rbxl --visual build/roblox-publish --lune lune --source-revision "$(git rev-parse HEAD)"
lune run tools/map-port/roblox/verify_native.luau build/Harvard-Simulator-Publish.rbxl
```

Generate an online full-detail kit with `make_packs.py` and the same source revision. Pass its `Models/packs.json` as `--pack-manifest` to `build_place.py` along with the full `--visual` directory. Keep the resulting launch place alongside the Models folder. Run `verify_publishing_kit.luau` on that directory to deserialize the models and exercise the real mount script locally.
