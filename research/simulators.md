# What the three campus simulators actually do

Checked December 1, 2026. Each public site returned its game page. The mechanics below come from the shipped pages and client assets. Frame rates and multiplayer reliability were not measured.

| Simulator | Campus-specific experience | How the published game builds the scene |
| --- | --- | --- |
| Stanford | Ride a bicycle around the Oval, climb Hoover Tower, and walk the Main Quad. The title screen offers character customization. | The page credits OpenStreetMap. The Three.js client loads separate compressed terrain, world, roof, and tree data. Dedicated campus and Main Quad modules add landmark geometry. [Game](https://stanfordsimulator.com/) · [Scene loader](https://stanfordsimulator.com/assets/stanford-E3QVAPDE.js) · [Quad geometry](https://stanfordsimulator.com/assets/landmarks-quad-23U5NUBL.js) |
| UW–Madison | Bike Lakeshore Path, climb Bascom Hill, and visit the Memorial Union Terrace. The client also includes Bascom Hill sledding. | The site advertises multiplayer and live Madison weather. Its Three.js client loads a campus data manifest, terrain, trees and furniture. It credits OpenStreetMap and contains an Open-Meteo weather fallback. [Game](https://uwmadisonsimulator.com/) · [Published client](https://uwmadisonsimulator.com/assets/index-DweapGDh.js) |
| Berkeley | Walk through Sather Gate, ride up the Campanile, or hike to the Big C. The map lets players filter unvisited landmarks and travel to a selected place. | The Three.js client's credits name USGS 3DEP LiDAR, USDA NAIP aerial imagery and OpenStreetMap. It loads terrain and aerial imagery at several distances, plus separate building, roof and landmark data. [Game](https://berkeley-simulator.pages.dev/) · [Published client](https://berkeley-simulator.pages.dev/assets/index-B7mobtp9.js) |

## What the creator said about photos

Berkeley creator Rikhil Tanugula said the biggest improvement came from giving Claude photographs of actual places and buildings and asking it to recreate them. His reply does not identify a camera technique, a photo count, or an automatic 3D reconstruction tool. The combination visible in the finished game is geographic data for layout and relief, with individual landmarks refined separately. [Creator’s reply](https://x.com/rikh1l/status/2127561451896483942) · [Readable copy of the thread](https://www.teapawt.org/rikh1l/status/2127561451896483942)

Stanford creator Matthew Yu named Opus 5.5 when asked what he used to build his simulator. The photo workflow above comes from Tanugula’s Berkeley account. [Yu’s reply](https://x.com/matthewyuart/status/2127221666937967087) · [Readable copy](https://www.teapawt.org/matthewyuart/status/2127221666937967087)

## Application to Harvard

Start with one route a student can recognize from eye level. For example, walking from Johnston Gate to the steps of Widener Library tests whether the gate opening, paths, trees, and library scale make sense together. Use measured footprints and terrain to place the buildings. For each landmark, give the model a straight façade view, an oblique view showing depth, and a street-level approach with scale cues. Mark which side each image shows and ask for editable geometry with the correct roofline, window spacing, and entrance position. Compare a render from the same angle against a held-back photo, paying particular attention to the silhouette, entrance, and sightline from the route. This is a proposed Harvard workflow informed by the examples.

A visitor can recognize a campus from a few distinctive approaches before every building has bespoke geometry. A custom gate or library portico takes more work than an extruded footprint, so spend that time on landmarks the first walking route passes. Madison's sledding and Berkeley's tower ride also suggest how one action tied to a real place can give visitors a reason to explore.

## Yashvir’s Harvard Simulator

The published game was inspected on December 1, 2026, using touch-emulated Chromium at a 412 × 839 viewport. A first touch on the left half creates movement input, while a second touch on the right half looks around. The map supports panning, pinch zoom, travel, satellite imagery, discovery tracking and a location link. Its controls expose movement speed, look sensitivity, field of view, first- and third-person cameras and a customizable name tag. The public 18-second trailer shows a figure on Widener’s steps, the Memorial Church skyline, illuminated windows and seasonal changes. [Reference game](https://harvard.yashvir.me/) · [Creator’s trailer](https://x.com/yashv1r/status/2127587744830345333)

This project implements panorama and map controls, body-volume collision physics, photographic street stops and opt-in rooms. The [Harvard College virtual tour](https://college.harvard.edu/admissions/explore-harvard/virtual-tour) supplies 23 panoramic photographs for direct comparisons inside the field guide. [Exterior evidence and measured corrections](official-tour-exteriors.csv)
