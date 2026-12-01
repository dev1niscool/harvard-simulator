# Reconstructing the roof surfaces

![MassGIS roof photographs beside game views of Sever Hall and Leverett F Tower before and after survey refinement](lidar-roof-comparison.webp)

At Sever Hall, the 2021 laser returns support a higher cap on the east chimney. The spring 2025 roof photograph also displaced that chimney farther from its true position than the lower parts of the roof. At Leverett F Tower the calibrated photograph and the vents traced from it now share the surveyed deck position. The screen captures use the same camera and game lighting as the earlier simulator at revision `f74a062`. [Fly over Sever Hall](https://dev1niscool.github.io/harvard-simulator/?spot=140,-393,242.8,-43.8,39,fly&camera=first&light=day&play=1) · [Fly over Leverett F Tower](https://dev1niscool.github.io/harvard-simulator/?spot=44,143,158.2,-26.3,42,fly&camera=first&light=day&play=1) · [MassGIS aerial imagery](https://www.arcgis.com/home/item.html?id=a3bbd504c80746ac9aedc7b5ca4e0d00)

## Vertical geometry

Ten photo-reviewed rectangular roof structures now have measured upper faces and sidewalls down to the existing roof. They include a chimney cap at Sever, a narrow raised section at Robinson, three structures beside Widener's glazed courts, three at Lamont Library and one each at Quincy and Dunster. We fitted the planes to 1,114 building-class single returns from the March 20, 2021 flight. Across 385 returns reserved in separate spatial cells, mean absolute height error fell from 1.115 m on the playable roof to 0.081 m on the fitted structures. Those figures describe the ten selected surfaces. They also enter the same collision and web-anchor index as the surrounding buildings. [Reviewed features and source photographs](lidar-roof-review.csv) · [USGS project catalog](https://www.fisheries.noaa.gov/inport/item/69417)

The roof of Pforzheimer's long Quad wing rises 0.738 m along its ridge after fitting both pitches to the scan while holding the eaves fixed. A shorter Wadsworth House ridge drops 0.247 m. Their mean errors on independent returns improved from 0.567 to 0.211 m and 0.446 to 0.335 m respectively. All triangles sharing the revised endpoints move together. [Ridge photo review](lidar-ridge-review.json) · [City of Cambridge 3D models](https://www.cambridgema.gov/gis/3d/3ddata)

## Registering the aerial photographs

Spring 2025 aerial images supplied the roof colors, seams and shadows. At some sites the cap appeared both as actual 3D geometry and in the texture of the roof several metres away. We sampled municipal roof edges supported by laser returns, sought edges of the same orientation in the photograph and checked whether a second set of six-metre blocks independently recovered the same translation.

Thirty-nine roof photographs passed the displacement, edge-strength and held-out error checks. Thirteen also passed a separate height-dependent image correction. Across 26,489 held-out edge samples on these records, mean distance to a similarly oriented photographed edge fell from 0.691 m to 0.459 m. This is a texture-registration measurement in the horizontal plane. The archival roof images retain the original pixels. Rendering uses a separately rebuilt local atlas. Where a higher object hid a strip of lower roofing in the original aerial, the height-aware atlas samples nearby visible material at the same elevation. [Offsets and measurements by building](lidar-roof-registration.json) · [Original roof photographs](../assets/references/roof-survey/sources.json) · [Campus-wide survey comparison](lidar-roofs.md)

## Reproduce

Acquire the point cloud and run the roof audit first. Install Blender 4, Pillow, SciPy, Shapely, NumPy, and Playwright with Chromium for the subsequent steps. The first command below exports roof triangles from the running local simulator. The exporter omits the later LiDAR overlay and resets calibrated ridgelines and tower equipment to their baseline positions. Blender then casts vertical rays against the complete existing architecture, including its photomodeled additions. Candidate fits must improve on that visible surface. The two fitting scripts also support `--inspect` to export candidates before applying the checked-in photo review. [Point cloud acquisition](lidar-acquisition.md) · [Roof audit](lidar-roofs.md)

```sh
TEST_URL=http://127.0.0.1:8765/ node tools/capture-light-mesh.cjs /tmp/harvard-lidar/runtime-roofs.bin --roofs
python tools/lidar-roof-forms.py --cache /tmp/harvard-lidar
python tools/lidar-roof-ridges.py --cache /tmp/harvard-lidar
python tools/lidar-roof-registration.py --cache /tmp/harvard-lidar --publish
python tools/roof-photography.py
python tools/roof-ridges.py
node tools/check-lidar-roof-model.mjs
```
