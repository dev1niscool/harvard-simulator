function stop(id,name,x,z,heading,pitch,description,source) {
  return {id,name,group:'Harvard Square shops',lat:42.371-z/111132,lon:-71.117+x/82100,heading,pitch,description,source}
}

export const squareShopPlaces=[
  stop('pinocchios','Pinocchio’s Pizza & Subs',-260.1,-115.70,246,8,
    'A red domed awning marks the little doorway at 74 Winthrop Street. The hanging pizza sign and red-framed window face down Winthrop toward JFK Street.',
    'https://www.pinocchiospizza.net/'),
  stop('felipes','Felipe’s Taqueria',-289.20,-261.45,9,8,
    'Look for the green Felipe’s sign, three curved lamps and metal canopy at 21 Brattle Street. Four tall display panels stand to the left of its recessed doorway.',
    'https://www.felipesboston.com/'),
  stop('cardullos','Cardullo’s Gourmet Shoppe',-236,-270.15,48,7,
    'The red awning and black valance face the plaza at 6 Brattle Street. The number 6 is on the narrow pier between the shop’s glass entrances.',
    'https://cardullos.com/'),
  stop('grendels','Grendel’s Den',-308.5,-147.2,336,8,
    'The round sign identifies the basement restaurant at 89 Winthrop Street. Its entrance and outdoor tables sit below the pale columns and latticework beside Winthrop Park.',
    'https://grendelsden.com/'),
]
