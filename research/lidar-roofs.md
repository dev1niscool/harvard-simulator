# How the roof comparison works

The federal survey measured the tops of buildings with airborne laser pulses. Cambridge publishes triangulated building surfaces, and the simulator uses those surfaces for its principal roof shapes. We compared heights where the two surveys overlap. A window reveal, an iron gate or the underside of a porch is usually invisible from an aircraft. Those features continue to use exterior photographs, plans and the municipal geometry. [USGS 3D Elevation Program](https://www.usgs.gov/3d-elevation-program) · [MassGIS lidar data](https://www.mass.gov/info-details/massgis-data-lidar-dem-and-shaded-relief) · [Cambridge 3D city model](https://www.cambridgema.gov/gis/3d/3ddata)

## Measurements across campus

The release covers 79 above-ground municipal building records associated with 40 named Yard and House sites. Pusey Library has a separate lightwell check. The 229 source octree nodes contain **8,291,039 returns** across the target neighborhoods. Of those, 1,076,816 qualified as first building returns above the modeled roofs’ bases, and 828,930 fell inside the inset footprints. The calibration used 33,491 one-metre cells. Of the 79 records, 78 had distributed validation coverage. The small Winthrop residence at 101 Plympton Street had 1,579 qualifying roof echoes but only 12 paired held-out cells. [Source tile ledger](lidar-building-nodes.json) · [Building-by-building observations](lidar-roofs.json)

| Height comparison on the same 31,949 held-out roof cells | Median absolute difference | 90th percentile absolute difference |
| --- | ---: | ---: |
| Cambridge surface after formal vertical datum conversion | 0.762 m | 1.691 m |
| Cambridge surface after local horizontal and vertical registration | 0.138 m | 0.425 m |

The fitted registration moves scan coordinates 0.305 m west and 0.912 m north in the game frame and adds 0.672 m to the modeled NAVD88 height. These figures describe alignment between two surveys. A repaired building can be tested separately by comparing its original and rendered surfaces at identical laser observations.

## Widener Library

Widener’s Cambridge model already contains the sloping glass roofs over the two reading rooms, a central dome and square skylights. A sheet of triangles at 22.66 m above the model base obscured those shapes. We used the original lower deck polygon to cut back that sheet and removed a second cap over the dome. Harvard documents the two reading rooms built into the library’s former light courts in its account of the 2004 renovation. Both appear in the spring 2025 aerial photograph. [Harvard Gazette renovation report](https://news.harvard.edu/gazette/story/2004/09/widener-library-renovations-on-time-on-budget/) · [MassGIS aerial photograph](../assets/references/roof-survey/318-24.webp)

Of the first building echoes within the library footprint, 7,132 fell directly above surfaces lowered by more than 0.10 m. In the 362 occupied test-block cells over those surfaces, the median absolute difference between the roof and the laser observations dropped from **3.169 m to 0.081 m**. The 90th percentile dropped from 5.738 m to 0.604 m. These blocks were held out of the campus registration fit. The choice of where to repair Widener used the roof observations and the photograph.

![Two fixed-camera flight views of Widener, the spring aerial photograph with the lower deck outlined, and measured laser hits following a transect across the restored roof.](widener-lidar-comparison.webp)

[Fly to the pictured view](https://dev1niscool.github.io/harvard-simulator/?spot=62,-256.5,295,-25,31,fly&camera=first&light=day&play=1) · [Inspect Widener’s roof](https://dev1niscool.github.io/harvard-simulator/research/lidar.html#widener-library/318-24)

## Pusey Library

At Pusey’s sunken lightwell, 2,354 classified ground echoes put the surrounding grade at **12.30 m NAVD88**. Only 20 clean single returns reached a plausible lower outdoor surface. They occupied seven one-metre squares in a strip 6.29 m long and 1.31 m wide. Those observations leave the rest of the lightwell floor unmeasured, so the simulation keeps its existing estimated depth.

## Coordinates and ground

The game maps longitude and latitude to metres east and south of its local origin. Each Cambridge mesh starts at its own lowest vertex. To recover the city's elevation for a roof, we add the source base of that particular mesh. This matters when two wings of one hall have different lowest vertices.

The Cambridge scene service declares EGM96 gravity-related heights. The USGS laser heights use NAVD88. PROJ transforms the city heights through the NGA EGM96 and NOAA GEOID18 geoid grids. At Harvard this step reduces the numerical city height by about 0.79 m. The script verifies both downloaded grid files by checksum. A second, empirical fit registers the two surveys locally. Its translations, positive directions and independent test scores are recorded in the JSON report. These local translations apply to the comparison and to the placement of laser-supported model detail. A geodetic elevation from the original flight keeps its original value. [City layer metadata](https://tiles.arcgis.com/tiles/WnzC35krSYGuYov4/arcgis/rest/services/3D_Active/SceneServer/layers/0/?f=pjson) · [NGA EGM96 grid](https://cdn.proj.org/us_nga_egm96_15.tif) · [NOAA GEOID18 grid](https://cdn.proj.org/us_noaa_g2018u0.tif) · [Per-building results](lidar-roofs.json)

## Which observations count

For every retained ASPRS building-class return, the audit projects the laser's horizontal position into the Cambridge triangle mesh. It computes a barycentric intersection with the roof and selects the highest intersection. It excludes nearly vertical faces, supporting geometry less than 2.25 m above a mesh base, withheld returns and returns flagged as flight-line overlap. The numerical comparison uses first echoes classified as buildings and at least 2.25 m above the relevant mesh base. On glass tower façades some second or third echoes lie close to street level despite their building classification. The numerical roof scores also exclude the outermost metre of each footprint, where an aircraft can sample the adjoining ground.

Each occupied one-metre square contributes one median height difference. This limits the influence of unusually dense patches. Alternating eight-metre blocks across the campus supply the calibration data or the held-out data. Roof slopes in the calibration blocks estimate a single horizontal and vertical translation shared across sites. The program then intersects the surfaces again at those translated coordinates. Both the original and registered scores use the same held-out square within the same building. A score is an agreement between the laser observations and the municipal roof surface at those locations. It does not measure the accuracy of a façade or of every architectural detail within that building.

The field survey records the number of returns and the density of coverage separately. A group of isolated laser hits can establish a height at a few points while leaving much of a roof unobserved. An individual record qualifies as distributed when at least 20 held-out cells have both comparisons and its occupied squares cover at least one fifth of the inset footprint area. The court of underground Pusey Library receives a separate grade and lightwell check.

## Building associations

The 79 city building records include both sections of Wigglesworth, all three Canaday ranges, and the linked buildings of the River Houses and the Quad. Shared facilities retain their individual building IDs. The official Winthrop inventory includes its scholars' residence at 101 Plympton. Mather publishes floor plans for its accommodation at 10 DeWolfe, and Dunster lists housing at 20 DeWolfe. These are shared annexes. [Winthrop buildings](https://winthrop.harvard.edu/buildings) · [Mather building inventory](https://mather.harvard.edu/floor-plans) · [Dunster housing lottery](https://dunster.harvard.edu/housing-lottery-dunster)

## Reproduce the comparison

Run `python tools/lidar-acquire.py` and then `python tools/lidar-roof-audit.py` from the repository. The acquisition script documents its Python dependencies. The audit also uses NumPy, SciPy, Shapely 2 and pyproj. Both tools default to `/tmp/harvard-lidar` and accept an alternative cache path. The audit writes the public results to `research/lidar-roofs.json`. Its local `residuals/` directory contains aligned X/Z coordinates, the original scan X/Z coordinates, observed and modeled heights, source mesh index, return classification and core-footprint mask. For Widener it also records the actual post-repair roof height in `renderRoof`. The full point cloud stays off the public site.

To export Widener’s restored triangle mesh for a modeling application, run `node tools/check-widener-lidar.mjs widener.bin`. Its coordinates follow the original city mesh’s unindexed, little-endian float32 X/Y/Z layout. Y is height above the mesh base. The figure generator accepts the audit-cache directory and the before/after game captures in that order, for example `python tools/widener-lidar-plate.py /tmp/harvard-lidar before.jpg after.jpg`.
