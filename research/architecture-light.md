# Roofs and light around Harvard

The pale roof of Widener encloses an open light court. Sever’s roof is red clay. Leverett’s towers have light-colored mechanical enclosures, while the older Houses have pitched wings with dormers. These differences are visible from the simulator’s fly and swing modes. Each photographed roof uses the outline and pitches of its own Cambridge building mesh. [Compare the elevations in the game](architecture.html) · [MassGIS imagery record](https://www.arcgis.com/home/item.html?id=a3bbd504c80746ac9aedc7b5ca4e0d00) · [Cambridge 3D buildings](https://www.cambridgema.gov/gis/3d/3ddata/scenelayerpackage)

## Roof photography

We registered 61 roof studies from the spring 2025 Massachusetts orthophotography, covering buildings in the nine River Houses, Harvard Yard and the four first-year residences beyond the Yard. The north-up archive retains the aerial views. The game uses a separate atlas sampled at 18 cm per pixel. At eaves, the sampler extends the nearest interior roof color to keep pavement and tree branches from bleeding onto the wall. At three tall towers the photographed deck is offset by roughly two metres in the source imagery. Matching the deck outlines before sampling keeps the ducts and fan housings on the correct side of the parapet. A sloped roof receives a raised ridge cap where a convex surveyed edge coincides with a visible seam in the photograph. Cap profiles and equipment heights are estimates. [Photograph records](../assets/references/roof-survey/sources.json) · [Rooftop structures and comparisons](roof-equipment.md)

The surrounding buildings use a second north-up roof image derived from the same MassGIS survey. `python3 tools/roof-context.py` samples the local mosaic, extends interior colours at eaves and shades height changes calculated from the city's roof triangles. The renderer aligns fine slate courses to each inclined plane and retains the original photographic colours. These courses and the soft contact shading are visual estimates. The detailed studies keep their own registrations. The full aerial photograph is still available in the map.

## Beyond the campus survey

The view from the air continues 2,048 metres beyond each edge of the playable map. A north-up mosaic of 210 tiles from the same spring 2025 MassGIS survey covers Cambridge and Boston at about 3.1 metres per pixel. Its centre is cut out to preserve the detailed campus terrain. Cambridge GIS road and sidewalk colours fade into the photograph over the first 600 metres. The Charles River follows Cambridge GIS Water Bodies and Bridges polygons beyond the west and south edges, with gaps for islands and bridge decks. Buildings outside the survey appear in the aerial photograph only.

Run `python3 tools/geo_horizon.py` with Pillow, NumPy and Shapely 2 to rebuild the WebP and river outlines. The simulator loads both locally. Imagery courtesy of MassGIS (Bureau of Geographic Information), Commonwealth of Massachusetts EOTSS. Vector layers from the City of Cambridge GIS open data collection, PDDL 1.0.

## Light at walking height

We exported the actual modeled buildings, including their porches and staircases, then used Blender to trace light toward the sky. Eight height layers cover the Yard and River Houses, from 35 cm above the pavement to 60 m. The result encodes where the sky is open and where a wall, arch or neighboring wing shelters a surface. Covered passages receive less diffuse daylight than an open lawn. The sun casts a separate directional shadow as Cambridge time changes. The precomputed field is sampled in the existing material pass and applies to both the ground and the buildings.

At close range, variations in the masonry respond to the angle of the light. The brick sample comes from Daderot’s Eliot House courtyard photograph. Widener’s stair cheek supplies the stone study, and the shadowed side of Mather’s concrete tower supplies the cast concrete study. These samples supply fine surface variation on comparable materials. The larger features, including sills, portals and stone bands, have their own geometry. [Eliot and Mather photograph records](../assets/references/houses/sources.json) · [Widener stone photograph and CC BY-SA 4.0 credit](../assets/references/yard-closeup/sources.json) · [Window and reflection studies](glazing.md)

## Daylight and evening

[Compare 14 in-game views](changes.html) in daylight. Both captures in each pair share a camera position, heading, pitch and a 69° vertical field of view. The first six use revision `06d2ae2` for the earlier view. The eight street-level comparisons beginning at [Smith Campus Center](changes.html#smith-center) use revision `148dc4c`. Choose **Open this view** to start at the matching spot in the simulator.

The newer comparisons show how the openings change from building to building. Compare the five fanlights at [Malkin](changes.html#malkin) with the glass atrium of the [Northwest Building](changes.html#northwest) and the open tower of [Rosovsky Hall](changes.html#hillel). At Quincy House, compare the sashes around [Stone Hall’s arch](changes.html#stone) with the broad guarded windows at [New Quincy](changes.html#new-quincy). At [Beren Hall](changes.html#beren-hall), the final view moves up to the [Winthrop Grille windows](changes.html#grille) to show the room beyond the glass.

The sun now covers a wider area as you fly up. On the ground, it uses a smaller area to preserve the detail of shadows from narrow railings, branches and cornices. Distant crowns contribute their overhead or side silhouettes to the shadow map. The tree renderer skips branches outside the camera's view when drawing the scene and restores them for shadows.

The daylight preset uses an afternoon sun. Cambridge time still uses the calculated solar position. In the evening, a small light field derived from the modeled lamps adds illumination to the path and the lower floors of nearby buildings. Lamps above the bridge decks are excluded from this ground calculation. Distant light spill and window interiors are artistic approximations.

On supported desktop displays the renderer uses scene depth to shade narrow gaps under trim and between steps. It also softens bright highlights. The extra shading is skipped during the lowest moving quality level. Compact devices, unsupported render targets and buffers over 4.2 million pixels use the direct renderer.

## Survey and photo checks

[Campus field studies](architecture.html) pair the in-game views with their reference photographs. Street façades with independently measured window rhythms retain those layouts. On surrounding blocks, the simulator fits repeated window bays within the ends of the measured wall. The rooms, curtains and lit windows suggest occupancy and do not reproduce private interiors.

The Memorial Church bell stage and south porch use the [Finegold Alexander photographs](https://www.faainc.com/project/harvard-memorial-church) and the [Harvard Planning record](https://harvardplanning.emuseum.com/sites/305/memorial-church-appleton-chapel). Cambridge geometry supplies the spire. The Widener entrance uses the granite and bronze details in the [close-up archive](../assets/references/yard-closeup/sources.json) and [monument photographs](../assets/references/yard-monuments/sources.json). The stone and metal profiles, like small reliefs on other façades, are estimates from the photographs.

Cambridge survey objects 17389 and 17395 supplied the arch spans, piers and crowns on Weeks and Anderson bridges. The approaches grade into the simulator’s streets. Reflections of the arches use the bridge profiles and a ripple field. The renderer does not trace every building in the water.
