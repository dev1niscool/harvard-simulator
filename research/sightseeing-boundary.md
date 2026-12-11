# Sightseeing walk perimeter

The tour follows the hand-drawn red stroke in the supplied 590 × 1,280 map screenshot. Starting north of the Science Center and moving clockwise, it descends beside Quincy Street, turns east near Harvard Street, follows the pointed detour south of BerryLine, and doubles back toward Banks Street. At Flagg Street it rounds the river houses, follows the Charles bend toward JFK Park, and turns back through the Square toward Dawes Island. The trace has 115 segments, encloses about 0.40 km² and measures about 3.13 km around. This perimeter applies to the optional sightseeing walk.

## Registration

Five street intersections tied the screenshot to the simulator’s existing Cambridge street survey. They were Mellen at Massachusetts Avenue, Mellen at Oxford, Oxford at Kirkland, Banks at Mount Auburn and Banks at Flagg. Fitting the intersections put the simulator’s map origin at approximately (315.3, 774.6) screenshot pixels, with 0.66154 pixels per ground metre. The image is effectively north-up at this scale. The small fitted rotation would shift the trace by less than half a pixel and was omitted.

The red line’s centre was sampled more densely around bends and corners. One screenshot pixel represents roughly 1.5 m. The original stroke covers several metres on the ground, so the positions show the approximate limits of the tour. Edge materials distinguish street crossings, land frontages and the river edge. [Perimeter vertices and materials](../src/sightseeing-outline.js) · [Cambridge GIS source](https://github.com/cambridgegis/cambridgegis_data)

## Coverage checks

The closed polygon has no self-intersections. The saved visitor arrivals for Harvard Yard, the Science Center, Memorial Hall and all nine River Houses lie inside it. The three Quad House arrivals lie outside, as shown by the northern edge of the screenshot.

## Mount Auburn Street

Freestanding crowd barriers close the roadway. Each has a striped reflector and splayed feet, and the visitor can walk right up to it. [Visit this crossing](https://dev1niscool.github.io/harvard-simulator/?tour=freewalk&play=1&spot=-289.22%2C-189.84%2C328.84%2C3.0%2C1.76%2Cwalk&camera=first&light=day)

![Street-level view of the striped pedestrian barricades on Mount Auburn Street](sightseeing-barricades.webp)

## Charles River

On the promenade the boundary uses open metal rails so the river stays in view. [Visit the river railing](https://dev1niscool.github.io/harvard-simulator/?tour=freewalk&play=1&spot=5.95,299.42,271.53,3,1.76,walk&camera=first&light=day)

![Promenade rails with a view of the Charles River](sightseeing-river.webp)
