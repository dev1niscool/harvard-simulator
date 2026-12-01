# Harvard Simulator

[Walk through Harvard](https://dev1niscool.github.io/harvard-simulator/)

A continuous first-person 3D walk from Harvard Yard through Harvard Square to the nine River Houses and the Charles. Choose a courtyard on the home screen or a specific landmark in the campus map. Walk with WASD, drag to look, and hold Shift to move faster. Arrow keys and on-screen touch controls are also available.

## Campus data

The local scene combines measured Cambridge building geometry, street and path polygons, spring 2025 orthophotography, and inventoried trees. Architectural photo references informed the custom facades and prominent landmarks. The research inventory covers 29 Yard buildings, 35 views of the nine River Houses, 47 street entries, and 195 address-matched exterior photographs from the Cambridge assessor. Façade detail and the number of photographed elevations vary by building. See [research](research/) and [image and data credits](credits.html).

## Run locally

Use any static HTTP server, for example `python3 -m http.server 8000`, then open `http://localhost:8000/`. Three.js and scene assets are included in the repository. The walk requires WebGL 2. No API keys or paid map services are required.

GitHub Pages serves the application from this repository. The Pages workflow publishes the static assets on pushes to main.
