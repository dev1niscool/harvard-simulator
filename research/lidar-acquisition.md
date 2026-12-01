# The Cambridge point cloud

A spring 2021 airborne laser survey covers the entire simulator footprint, including Harvard Yard, the nine River Houses and the three Quad Houses. The U.S. Geological Survey contracted NV5 Geospatial through the 3D Elevation Program, with Massachusetts agencies and the Cape Cod Commission providing matching funds. MassGIS lists a nominal pulse spacing of 0.35 m or less and a 10 cm vertical RMSE specification. Those figures describe the survey. The accuracy of an inferred roof plane, a steeple tip or a modeled window depends on what the aircraft could see. [MassGIS project description and specifications](https://www.mass.gov/info-details/massgis-data-lidar-terrain-data) · [NOAA Digital Coast acquisition and processing record](https://www.fisheries.noaa.gov/inport/item/69417)

## Source and coordinates

The original National Map tiles use NAD83(2011) / UTM zone 19N (EPSG:6348) for horizontal position, with elevations in metres above NAVD88 using GEOID18 (EPSG:5703). The four source-tile identifiers are 19TCG324692, 19TCG324693, 19TCG325692 and 19TCG325693 in project MA_CentralEastern_2021_B21. The U.S. public point-cloud archive also publishes the same acquisition as spatially addressable Entwine Point Tiles. That edition expresses horizontal coordinates in EPSG:3857 and retains the original orthometric elevations. [USGS National Map tile index for this map](https://tnmaccess.nationalmap.gov/api/v1/products?datasets=Lidar%20Point%20Cloud%20%28LPC%29&bbox=-71.1283,42.3644,-71.1098,42.3847&max=100&outputFormat=JSON) · [USGS point-cloud schema and coverage](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/MA_CentralEastern_1_2021/ept.json)

As a coordinate check, we compared the Entwine data with the original UTM LAS records in tile 19TCG324692. Matching by GPS time, return number, source flight line and position identified 1,537 common returns. All had the same centimetre-rounded NAVD88 elevation and classification. Reprojected horizontal coordinates matched to within 0.005 m on each Web Mercator axis, consistent with the archive’s centimetre quantization. This checks the conversion between the two editions of the survey.

The release uses a versioned selection of octree nodes over the modeled buildings. The optional full-map extraction visits every node intersecting the game’s bounding box at every available level. Entwine stores a different subset of the original measurements at each level, so parent and leaf returns are both included. The tool checks every decoded node against the government's hierarchy count, clips to the exact playable bounding box, and retains the class, return numbers, withheld and overlap flags. For each retained point it converts Web Mercator to longitude and latitude, then applies the same east and south coordinate scales and origin as the existing city mesh. The vertical coordinate remains absolute in metres. Building analysis must establish the local ground reference before comparing it to heights above a modeled building base.

Class 2 identifies ground, and class 6 identifies building returns. The classified points can establish measured roof shape, terrain and larger objects. Airborne sampling is sparse on vertical walls and fine ironwork. Foliage and awnings can hide the surface below, and construction after spring 2021 can differ from the scan. Street, oblique and archival photographs supply evidence for those details.

## Reproduce the local extract

Use Python 3 with NumPy, requests, pyproj and laspy's lazrs backend. From the repository root, run the following commands in a Python environment.

```sh
python -m pip install numpy requests pyproj 'laspy[lazrs]'
python tools/lidar-acquire.py --cache /tmp/harvard-lidar
```

The release selection contains all 229 octree nodes intersecting 79 city building footprints and their small exterior margin, including all 134 nodes at the finest available level. Clipping those cells to the game boundary leaves 8,291,039 survey returns, including 2,140,826 class-6 building returns and 3,443,739 class-2 ground returns. These totals include nearby structures and landscape in the selected cells. The roof audit applies further footprint, classification, visibility and validation filters. Every retained GPS timestamp dates the flight over Harvard to March 20, 2021 UTC. [lidar-building-nodes.json](lidar-building-nodes.json) records the exact octree keys, expected return counts and SHA-256 hashes of the original compressed files. To acquire all nodes over the larger map instead, supply `--full-map` and a separate cache directory.

The cache contains USGS EPT metadata and compressed LAS chunks, a source manifest in `provenance.json`, and a `campus.npz` point table. The arrays `x` and `z` are game metres east and south, and `elevation` is NAVD88 metres. The other arrays are `classification`, `return_number`, `number_of_returns`, `withheld` and `overlap`. These source files stay on the modeling workstation. Returning visitors download the derived game assets. Interrupted downloads resume from the locally validated chunks.

After running the roof audit in the same cache, run `python tools/lidar-sections.py /tmp/harvard-lidar` to build the profiles for the interactive viewer. Each displayed point is an actual first building return selected by horizontal proximity to the centre of a display cell. The browser downloads one building at a time. Widener has a second profile for the repaired game roof at those same coordinates. [Browse the sections](lidar.html)
