# What makes a campus walk recognizable

On December 1, 2026, we opened the five public games in Chromium with Playwright. We tried their start screens, movement controls and maps, and used touch-emulated screens to inspect what remains visible with a thumb on the glass. The following are observations of those sessions. The Harvard ideas are design decisions.

| Campus | What the player experiences | A Harvard application |
| --- | --- | --- |
| Berkeley | The first named view is Sather Gate. After entering the campus, switching from walking to flying changed the speed display from 4 to 56 mph. Opening the map gave nearby destinations in walking-distance order. Ludwig’s Fountain, the gate and the Mario Savio Steps each have their own entries, alongside entire buildings. | Treat a gate, a fence, a set of steps and a sculpture as places worth looking at. Compose the starting view so the landmark and the approach read together. [Berkeley Simulator](https://berkeley-simulator.pages.dev/) |
| Yale | From the landing page, Play and then Explore campus opened Old Campus. Walking and cycling left the place name on screen. The mobile directory pairs a short architectural description with Travel and Guide actions. The HUD offered a ten-stop tour and kept a separate count of 38 discoverable places. | Give an optional walk a sequence of actual sights. Write clues about something the visitor can see, and put the source photograph within reach of that same stop. [Yale Simulator](https://yale-walk-flow.base44.app/) |
| Columbia | The opening screen offers autumn or winter, afternoon or night, detail level and audio. The public tour describes an owl tucked into Alma Mater’s robes. We entered at the same iron gate in autumn afternoon and winter night. The autumn view framed a yellow canopy with two stone piers. In winter the scene changed to bare branches and lit building windows. | Pick a real architectural detail as a destination. Seasonal color and sound can make that moment feel different on a return visit. [Find the Owl](https://www.findtheowl.dev/) |
| Vanderbilt | The opening frames Kirkland Hall and identifies its 170-foot clock tower. After Play, the arrival names Nashville and the season. On foot, a short card connects the red brick, cream crenellations and tower to the building in view. On a phone the map identifies discovered landmarks and missions with different symbols. | Describe a feature while the player is actually facing it. At the Lampoon that can be the paired stone eyes, and at Kirkland it can be the fence line by the annex. [Vanderbilt Simulator](https://vanderbiltsimulator.com/) |
| UT Dallas | Its opening frames a long walk between buildings and names the Campus Mall, Reflection Pools and Plinth together. The title shows Dallas local time. On entering campus, the HUD identified Chess Plaza as an outdoor chess area, counted the discovery and offered a separate Comet Dash activity. | A named view can span several things an alumnus remembers together. Keep an optional activity available from the walk while giving the whole width of the view to the campus. [UT Dallas Simulator](https://utdsimulator.vercel.app/) |

[Compare the five games in captured play](peer-walkthroughs.webp).

## Capture scope

Playwright operated the public interfaces. The companion Reverse Engineer Anything analysis inspected recorded HTTP archives of the opening page loads. Its retained capture identifiers are below. These establish which shipped resources the browser requested. The interaction observations above come from the running games. The four complete page-load samples and the Berkeley timing-valid subset describe these visits only.

| Site | Opening requests examined | REA capture identifier |
| --- | ---: | --- |
| Berkeley | 23 | `ev_2b6f80972ae9ade9ad448b96262ea25526907886e8f2bc59cddf66b4b59901a6` |
| Yale | 12 | `ev_aa611cf4c21324f1a9916c57c7b2316554d15b474e882d0af88fdb6b67019933` |
| Columbia | 4 | `ev_c2945baa319f65d324cca1d90e21ff46ebe31b9b465ded9d1e1e7521682f133b` |
| Vanderbilt | 7 | `ev_abc6f7722bfeb4ef830981ea2926d7fbaf9753463344e9c029fd20e92322bf08` |
| UT Dallas | 14 | `ev_d0ff93f406801e7c18280f0782bf55c6094c2fa4b5d2af330c99679eaff78bba` |

Berkeley’s opening capture also had 17 responses with missing phase timing. Its original browser log contained 40 responses in total. The [capture ledger](peer-walkthrough-evidence.json) records the archive digests, interaction checks and examples of first-party resources. We used software graphics on a cloud machine for these sessions.
