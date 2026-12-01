# Harvard campus survey in Blender

Open the compressed project in Blender 4.3 or later. The city surface, laser measurements, named cameras and 2025 aerial photograph travel with the file. Visitors can explore the game without downloading the Blender project. [Download the Blender file](harvard-lidar.blend) · [View the rendered comparison](harvard-lidar-blender.webp) · [Open the survey in the browser](lidar.html)

![Yard, Widener Library and Kirkland House rendered in four matching views of city shells, laser returns, the registered overlay and the photographic architectural models.](harvard-lidar-blender.webp)

## Examine a roof

1. Choose **City model**, **Laser on city**, **Laser returns** or **Photo details on city** in the View Layer menu at the upper right. All four columns use the same camera and crop for each location. The fourth view includes photographed architectural details from the game. Switch to Material Preview for their packed surface finishes.
2. Expand **Cameras and lighting** in the Outliner and select a named oblique view, such as **Kirkland House | oblique**. Press **Ctrl + Numpad 0** to make it the camera. With a building selected, **Numpad .** frames its geometry for orbiting.
3. Open a return mesh in the Spreadsheet editor and select **Original**, then **Point**. Each vertex is an original airborne building return in metres. Its Z coordinate is the measured NAVD88 elevation. The source horizontal coordinates, return number, total returns in its pulse, registered city roof height and signed vertical difference have their own columns. Widener’s returns also store the corrected roof height and signed difference, so you can inspect the original and repaired light courts.
4. Expand **Site references** to find Pusey Library’s below-grade entrance and lightwell. The gate station circles appear when **Viewport Overlays → Extras** is enabled. Turn on the optional MassGIS aerial collection and use Material Preview to see the packed image draped over the terrain.

The fourth view includes the game’s complete surfaces at Widener Library, Memorial Church and the four measured Kirkland buildings. Their recessed porticoes, courtyard arches, masonry texture maps and stepped roof geometry can be examined independently of the municipal shell. The geometric detail collection also includes modeled sashes, trim, porticoes and towers at all 12 undergraduate Houses and seven Yard landmarks. These include Widener Library’s physical portico, Memorial Church’s architectural trim and the sashes of Grays, Hollis, Sever, Thayer and University halls. The game’s Blender assets add the Veritas sundial at Kirkland, Mather’s Francis von Stade clock, the Stone Hall court banners at Quincy and the Fly Club Gate flame urns at Winthrop. [House ornament source ledger](../assets/references/river-house-ornament/sources.json) The file groups the city shells by 29 Yard locations and all 12 undergraduate Houses. Cambridge sometimes represents a connected complex with several mesh components. When two Houses share a structure, both collections link to the same editable object. The city object ID, native base, converted base and registered base appear in the object's custom properties.

## Registration and coverage

Blender X points east, Y north and Z up. The local horizontal grid originates at 42.371° N, 71.117° W. Cambridge supplied the municipal triangle surfaces in EGM96. The roof audit converted their bases to NAVD88 and fitted a common translation using the calibration portion of the scan. The original laser elevations are preserved. The fitted translations are recorded on the scene, and each object stores the formal datum conversion separately. To inspect the camera and roof sources, use the public archive and the registration report. [Cambridge GIS 3D building data](https://www.cambridgema.gov/gis/3d/3ddata/scenelayerpackage) · [NOAA project metadata](https://www.fisheries.noaa.gov/inport/item/69417) · [Registration report](lidar-roofs.json)

The authoring file displays one actual class 6 building return per occupied 0.85 m cell per building. It selects the sampled point nearest the cell center. Cells without observations stay empty. The three colors show the distance **above or below the city roof at the return’s horizontal location**. Teal is within 0.75 m, orange is higher and blue is lower. The legend thresholds control display only. A large residual can arise from occlusion, a roof edge, a classification error, a different survey date or a physical change.

Pusey’s entrance and lightwell use the simulator's photo- and plan-based reconstruction. The Yard boundary curves locate mapped fence segments and named gates. The site’s game renderer supplies the detailed ironwork and eye-level façades. [Pusey sources](../assets/references/eastern-yard/sources.json) · [Yard gate survey](yard-perimeter.md) · [Comparison photographs](architecture.html)

The 2025 aerial and terrain context are credited to MassGIS, Commonwealth of Massachusetts. The packed aerial is distributed under the originating dataset’s reuse terms. [Aerial imagery and terms](https://www.arcgis.com/home/item.html?id=a3bbd504c80746ac9aedc7b5ca4e0d00) · [MassGIS LiDAR terrain resources](https://www.mass.gov/info-details/massgis-data-lidar-terrain-data)

## Reproduce the project and its images

Run the acquisition and audit from a checkout with Python, NumPy, SciPy, Shapely, pyproj, requests and laspy with LAZ support. The Blender import also calls Node to read Pusey’s modeled geometry, the gate stations and the photographic architectural details from the same code used by the game. The comparison plate uses Pillow and DejaVu Sans.

```sh
python tools/lidar-acquire.py --cache /tmp/harvard-lidar
python tools/lidar-roof-audit.py --cache /tmp/harvard-lidar
blender -b -t 8 --python-exit-code 1 -P tools/blender-lidar.py -- \
  --cache /tmp/harvard-lidar --render /tmp/harvard-lidar/blender-renders
blender -b research/harvard-lidar.blend --python-exit-code 1 -P tools/check-blender-lidar.py
python tools/blender-lidar-plate.py /tmp/harvard-lidar/blender-renders research/harvard-lidar-blender.webp
```

The fourth view of Widener Library opens the roof across its internal light courts. This removes a duplicate surface in the city model and exposes the surveyed rotunda, glazed roof and stepped decks beneath. The conversion reads the same geometry as the browser game and checks its heights against registered laser probes. Ten additional rooftop forms and two adjusted ridges appear in the fitted details layer. Select one of the forms to see its training and held-out return counts and the roof error before and after fitting. Changing the display spacing rebuilds the inspection sample while retaining the audit's original roof measurements. Where accepted ridge fits or roof surface corrections exist, the fourth view shows the corrected version and the first view preserves the original municipal mesh.
