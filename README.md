# Harvard Simulator

[Play Harvard Simulator](https://dev1niscool.github.io/harvard-simulator/)

Explore Harvard Yard, the nine River Houses, Harvard Square, and the three Quad Houses on a continuous 3D map of Cambridge. Select **Play** to start opposite Memorial Church, or choose a destination. Open the field guide to compare buildings with their reference photographs.

## Controls

| Action | Desktop |
| --- | --- |
| Walk and strafe | W, A, S, D |
| Turn or walk | Arrow keys |
| Look around | Click and drag |
| Run | Hold Shift while walking |
| Switch between walking and web swinging | F |
| Shoot a web at a building | Hold Space or the right mouse button |
| Release the web and coast | Let go |
| Open the map or field guide | M or G |
| Return to the title | Esc |

On a touchscreen, drag to look around and use the directional pad to move. Tap the web icon to switch modes and hold the Web button to swing.

## Campus data

The local scene uses Cambridge roof surveys, street and path polygons, MassGIS aerial imagery, mapped lawn panels and an inventory of tree locations. Exterior reconstructions combine photographs, custom geometry and architectural drawings. The extent of photographic coverage varies by elevation. The [field guide](https://dev1niscool.github.io/harvard-simulator/?guide=Harvard%20Lampoon%20Castle), [architectural records](research/) and [credits](https://dev1niscool.github.io/harvard-simulator/credits.html) identify the sources. Coordinate checks cover all 12 undergraduate Houses and 17 first-year residences. The corridor audit includes 235 individually matched address photographs and 358 registered aerial roof views. The field guide links verified Street View cameras for Kirkland and the Lampoon.

## Run locally

Serve the repository with a static HTTP server such as `python3 -m http.server 8000`. Open `http://localhost:8000/` in a WebGL 2 browser. The 3D map works without external API keys. Run `npm test` to verify the dataset, authored starting points and pedestrian routes.

GitHub Pages publishes the site from this repository on pushes to main.
