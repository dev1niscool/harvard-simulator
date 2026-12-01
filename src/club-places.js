// Fronts are registered to Cambridge’s 3D city survey. Viewpoints lie on mapped sidewalks.
export const clubhouses = [
  {
    key: "owl", id: "club-owl", name: "The Owl Club", building: "424-1",
    front: [-144.36, -60.41, -0.912, -0.411, 20.3, 8.9],
    lat: 42.3715805, lon: -71.1188694, heading: 114, pitch: 10,
    description: "The two-story Holyoke Street facade has a central columned porch and a broken roofline over its Palladian window.",
    source: "https://www.thecrimson.com/article/2020/4/2/gentlemens-agreement/",
  },
  {
    key: "fox", id: "club-fox", name: "The Fox Club", building: "405-6",
    front: [-260.052, -153.68, -0.847, -0.531, 22.2, 8.7],
    lat: 42.3724966, lon: -71.120459, heading: 118, pitch: 10,
    description: "The pale front wall, dark shutters and projecting central pediment face JFK Street. The assessor lists the corner parcel at 46 JFK Street.",
    source: "https://www.thecrimson.com/article/2020/4/2/gentlemens-agreement/",
  },
  {
    key: "delphic", id: "club-delphic", name: "The Delphic Club", building: "389-12",
    front: [-35.288, -153.252, 0.945, 0.328, 20.6, 7.8],
    lat: 42.3722826, lon: -71.11735, heading: 329, pitch: 13,
    description: "Look for the recessed columned entrance between two brick pavilions. A limestone band crosses both wings. The Bee and Delphic ended their joint arrangement in 2020.",
    source: "https://www.thecrimson.com/article/2020/4/2/gentlemens-agreement/",
  },
  {
    key: "ad", id: "club-ad", name: "The A.D. Club", building: "395-1",
    front: [32.424, -182.792, 0.345, -0.939, 15.6, 17.5],
    lat: 42.3728222, lon: -71.1165168, heading: 200, pitch: 14,
    description: "The clubhouse occupies the upper floors above the rusticated banking frontage on Massachusetts Avenue. The club entrance faces Plympton Street.",
    source: "https://www.thecrimson.com/article/2020/4/2/gentlemens-agreement/",
  },
  {
    key: "porcellian", id: "club-porcellian", name: "The Porcellian Club", building: "389-4",
    front: [-60.202, -217.357, 0.339, -0.941, 17.2, 14.3],
    lat: 42.3731505, lon: -71.1176382, heading: 200, pitch: 14,
    description: "A narrow arched doorway beside the shopfront leads upstairs. Look above it for a round-headed window beneath the projecting cornice.",
    source: "https://www.thecrimson.com/article/2020/4/2/gentlemens-agreement/",
  },
  {
    key: "fly", id: "club-fly", name: "The Fly Club", building: "424-5",
    front: [-75.0, -59.988, -0.904, -0.428, 5.4, 7.7],
    lat: 42.3716233, lon: -71.1179813, heading: 149, pitch: 12,
    description: "A tall white portico, pediment and four columns project from the brick facade facing Holyoke Place.",
    source: "https://www.thecrimson.com/article/2020/4/2/gentlemens-agreement/",
  },
  {
    key: "phoenix", id: "club-phoenix", name: "The Phoenix S.K. Club", building: "424-4",
    front: [-108.797, -86.879, 0.427, -0.904, 16.1, 8.9],
    lat: 42.3719545, lon: -71.1182214, heading: 204, pitch: 10,
    description: "Four round-headed upper windows punctuate the brick front. The entrance sits beneath the first arch, and iron balconies line the others.",
    source: "https://www.thecrimson.com/article/2020/4/2/gentlemens-agreement/",
  },
  {
    key: "spee", id: "club-spee", name: "The Spee Club", building: "405-15",
    front: [-157.62, -110.81, 0.472, -0.882, 13.8, 10.2],
    lat: 42.3720965, lon: -71.1187581, heading: 230, pitch: 10,
    description: "Two neighboring pedimented doorways lead up from the sidewalk. Pale rectangular reliefs alternate along the brick parapet.",
    source: "https://www.thecrimson.com/article/2020/4/2/gentlemens-agreement/",
  },
  {
    key: "hasty", id: "club-hasty", name: "Hasty Pudding Institute", building: "405-9",
    front: [-203.754, -128.098, 0.921, 0.39, 17.3, 7.7],
    lat: 42.3722562, lon: -71.1192504, heading: 245, pitch: 11,
    description: "The Hasty Pudding Institute moved into this former Bee clubhouse in 2018. Its street front has dark shutters and a rounded hood above the door.",
    source: "https://www.thecrimson.com/article/2018/9/19/hasty-pudding-clubhouse/",
  },
  {
    key: "bee", id: "club-bee", name: "The Bee Club", building: "407-4",
    front: [120.954, -83.319, -0.94, 0.341, 10.5, 5.3],
    lat: 42.3716926, lon: -71.1156865, heading: 64, pitch: 10,
    description: "The Bee purchased this former home of Café Pamplona in 2021. The narrow red clapboard front has white shutters and a gabled roof.",
    source: "https://www.thecrimson.com/article/2021/9/24/bee-purchases-cafe-pamplona/",
  },
  {
    key: "sab", id: "club-sab", name: "The Sab Club", building: "439-8",
    front: [240.365, 16.847, 0.5, -0.866, 7.4, 8.3],
    lat: 42.3709338, lon: -71.1139071, heading: 235, pitch: 12,
    description: "A 2024 photograph identifies the Sab Club at this address. Dark projecting bays rise through the red-brick rowhouse to a steep mansard roof.",
    source: "https://commons.wikimedia.org/wiki/File:1130-MassAve.jpg",
  },
];

export const clubPlaces = clubhouses.map(({key,id,name,lat,lon,heading,pitch,description,source}) => ({
  id, name, lat, lon, heading, pitch, description, source,
  group: key === "hasty" ? "Historic clubhouses" : "Final clubs",
}));
