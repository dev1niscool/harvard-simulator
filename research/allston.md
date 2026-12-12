# Allston and the Harvard shuttle

[Board outside Kirkland House](https://dev1niscool.github.io/harvard-simulator/?play=1&camera=first&light=day&spot=-364.65,-18.15,70,6,1.76,walk) · [Open the Harvard Square guide](https://dev1niscool.github.io/harvard-simulator/research/square.html)

The shuttle runs between the JFK Street entrance of Kirkland House and the Science and Engineering Complex. Hold **E** on foot, or tap the boarding prompt. The camera follows the bus along JFK Street and over Anderson Bridge. A short cut brings the bus onto Western Avenue. The trip links two separately rendered areas and compresses the road distance. Choose **Skip ride** for a direct transfer. The simulator also respects the browser’s reduced motion preference.

![The Harvard shuttle parked on JFK Street in the simulator](allston-views/kirkland.webp)

## 150 Western Avenue

[Boston Planning’s Building Roofprints, layer 15](https://gis.bostonplans.org/hosting/rest/services/Boston_Building_Roofprints/FeatureServer/15) identifies the Science and Engineering Complex (SEC) as object `189793`, building part `B105758_P01`. The city lists a ground elevation of 14.4866 feet and a roof elevation of 146.5864 feet. Their difference gives the recorded height of 132.0998 feet, or **40.26 metres**. That figure sets the top of the rooftop equipment in the model. The roof outline also helps locate the setbacks relative to Western Avenue. The upper floors overhang parts of the plaza, so the ground-floor entrances follow the architect’s plan.

The local scene uses metres, with the street along the x axis and the Engineering Yard toward positive z. The team projected the city polygons into this frame, then checked the site against [OpenStreetMap way 761813506](https://www.openstreetmap.org/way/761813506) (© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)). The surrounding blocks in [sec-context.js](../src/sec-context.js) use the same city layer, with outlines simplified at 0.32 metres and heights rounded to centimetres. Their façades are representative. Boston’s roof data does not describe the arrangement of rooms or the shapes of individual windows.

## From the street to the Yard

[Behnisch Architekten’s project portfolio](https://behnisch.com/work/harvard-university-science-and-engineering-complex-sec) includes floor plans, sections and photographs. The team compared those drawings with the Harvard SEAS tours of the [exterior](https://seas.harvard.edu/tour/allston/1/science-and-engineering-complex-sec), [Main Atrium](https://seas.harvard.edu/tour/allston/4/main-atrium), [East Atrium](https://seas.harvard.edu/tour/allston/3/east-atrium), [Active Learning Labs](https://seas.harvard.edu/tour/allston/7/active-learning-labs), [classrooms](https://seas.harvard.edu/tour/allston/11/classrooms) and [Susan Wojcicki Library](https://seas.harvard.edu/tour/allston/9/susan-wojcicki-library). The drawings establish the large volumes and the turns of the plan. Photographs informed details such as folded sunshades, stair rails, seating and the [Mark I exhibit](https://news.harvard.edu/gazette/story/2021/07/harvards-mark-1-finds-its-new-home/). Floor heights, furniture positions and some room connections are estimates. The walkthrough covers selected spaces.

The [Engineering Yard gallery](https://seas.harvard.edu/tour/allston/10/engineering-yard) shows the angular lawn, parallel walks around the lower wings, bright red Adirondack chairs and café tables. The model uses 73 tree positions around the Yard and Western Avenue, chosen from visual references. Tree varieties, seasonal planting and the exact arrangement of the chairs are illustrative. The approach from the lawn to the south vestibule stays clear for walking. Run `node tools/check-sec-routes.mjs` to check that approach and the interior round trips at walking and running speeds.

## Shuttle

[Harvard Transportation](https://www.transportation.harvard.edu/harvard-shuttle) shows several generations of shuttle. The model combines the crimson shield, side lettering and roof trim in the [Annenberg photograph](https://www.transportation.harvard.edu/sites/g/files/omnuum12016/files/2024-08/Shuttle-Annenberg.jpg) with the low boarding step, paired glass doors and side glazing in the [electric shuttle profile](https://www.transportation.harvard.edu/sites/g/files/omnuum12016/files/2024-06/Transit_ElectricShuttle.jpg). The [charter bus photograph](https://www.transportation.harvard.edu/sites/g/files/omnuum12016/files/2025-07/CHARTER%20EV%20PIC%20%283%29_1.jpg) informed the curved windshield, lamp clusters, mirrors and folded bicycle rack. The roughly 40-foot body, wheel spacing and cabin layout are estimates. The graphics are drawn in the browser. The vehicle represents a composite of these references, and its trips and destination signs serve the simulation. See [Harvard’s shuttle tracker](https://shuttle.harvard.edu/) for actual service.


## Walking through the model

The images below show the browser model. These are selected public and teaching spaces across three playable levels. The upper research blocks use screened exterior geometry. The lower atrium combines details from two real lower floors. The model has no synchronized building services or working lab equipment.

| Western Avenue | Exterior detail |
| --- | --- |
| ![Three screened blocks above Western Avenue](allston-views/02-western.webp) | ![Shading folds viewed from below](allston-views/03-shades.webp) |
| ![Welcome display and slatted ceiling](allston-views/entry.webp) | ![South entrance from the Engineering Yard](allston-views/04-yard.webp) |

| Main Atrium | East Atrium |
| --- | --- |
| ![Main Atrium gallery](allston-views/05-main.webp) | ![Oak stairs and mission wall](allston-views/08-east-stairs.webp) |
| ![Lower level seating and stair](allston-views/06-main-stairs.webp) | ![Harvard Mark I display](allston-views/09-mark-i.webp) |

| Food and study | Teaching |
| --- | --- |
| ![Café counter](allston-views/10-cafe.webp) | ![Fabrication benches and overhead services](allston-views/13-makers.webp) |
| ![Susan Wojcicki Library entrance](allston-views/11-library.webp) | ![Tiered auditorium seating](allston-views/15-auditorium.webp) |

The north-up minimap shows the current floor and straight-line distance to the stop. On the ground floor, walk north through the main vestibule to return. A shared location or campus map opened from Allston points to the Cambridge shuttle stop. This keeps the two coordinate systems separate.
