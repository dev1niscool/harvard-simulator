// Clockwise trace of the red stroke in the supplied 590 x 1,280 map image.
// Each group styles the outgoing edges at its points. The last edge closes at
// the first point. See research/sightseeing-boundary.md for the registration.
const sections = [
  // Across the northern edge of the Science Center
  ['fence', [[290, 339], [311, 338], [348, 338], [357, 340]]],
  // Oxford and Kirkland streets
  ['barricade', [[365, 344], [377, 355], [391, 369]]],
  // Return toward Quincy Street
  ['fence', [[408, 384], [418, 392], [425, 395], [436, 396]]],
  // Turn onto Quincy Street
  ['barricade', [[474, 396], [468, 399]]],
  // Along the east side of the Yard
  ['fence', [[465, 407]]],
  // Cambridge Street crossing
  ['barricade', [[461, 431]]],
  // Museum block
  ['fence', [[458, 450]]],
  // Broadway crossing
  ['barricade', [[454, 471], [448, 493]]],
  // Eastern Yard frontage
  ['fence', [[443, 508], [440, 523], [439, 545], [439, 573], [438, 602], [438, 625], [440, 643], [445, 663], [452, 673]]],
  // Prescott and Harvard streets
  ['barricade', [[462, 682], [472, 688], [476, 693]]],
  // East of Harvard Square
  ['fence', [[476, 704], [473, 713], [465, 728], [459, 742]]],
  // Crossing Massachusetts Avenue
  ['barricade', [[458, 750], [462, 759]]],
  // Toward the eastward point
  ['fence', [[473, 771]]],
  // Remington Street crossing
  ['barricade', [[482, 777], [493, 782]]],
  // Point and return around the block
  ['fence', [[501, 791], [513, 808]]],
  // Massachusetts Avenue and Putnam Avenue
  ['barricade', [[529, 829], [520, 826]]],
  // Inside the narrow point
  ['fence', [[505, 818], [491, 809], [482, 806], [474, 805], [455, 805]]],
  // Mount Auburn Street crossing
  ['barricade', [[450, 807], [449, 813]]],
  // Down the Banks Street frontage
  ['fence', [[449, 847]]],
  // Surrey Street and Fallon Place
  ['barricade', [[449, 897], [449, 951], [448, 975]]],
  // Southwest turn at the river houses
  ['fence', [[445, 992]]],
  // Flagg Street crossing
  ['barricade', [[440, 1004], [434, 1012]]],
  // South of the houses
  ['fence', [[426, 1018], [416, 1021], [407, 1022], [382, 1022], [367, 1021]]],
  // Around the Charles bend and along Memorial Drive
  ['railing', [[354, 1016], [343, 1010], [332, 1001], [323, 990], [317, 978], [312, 961], [305, 941], [296, 922], [287, 907], [277, 892], [264, 881], [253, 873], [239, 867], [220, 862], [196, 860], [171, 859], [134, 859], [99, 860], [73, 859], [60, 857]]],
  // JFK Street near the river
  ['barricade', [[43, 852], [27, 847]]],
  // From JFK Park back toward the Square
  ['fence', [[21, 844], [20, 839], [22, 829], [28, 816], [37, 799], [48, 780], [58, 761]]],
  // Eliot Street crossing
  ['barricade', [[68, 739]]],
  // Western frontage
  ['fence', [[78, 715]]],
  // Winthrop Street and Mount Auburn Street
  ['barricade', [[89, 693], [101, 673], [114, 655]]],
  // Toward Brattle Street
  ['fence', [[133, 633]]],
  // Brattle Street crossing
  ['barricade', [[152, 612]]],
  // The bend west of the Yard
  ['fence', [[172, 591], [189, 571], [202, 556]]],
  // Massachusetts Avenue crossing
  ['barricade', [[211, 542], [217, 529]]],
  // Toward Dawes Island
  ['fence', [[220, 516]]],
  // Garden, Peabody and Cambridge streets
  ['barricade', [[223, 496], [227, 477], [235, 455], [244, 435], [254, 418], [258, 405]]],
  // Northern turn and closure
  ['fence', [[262, 383], [266, 364], [271, 351], [276, 344], [282, 340]]],
];

const originPixel = [315.3, 774.6];
const pixelsPerMetre = 0.66154;
const toMetres = (pixel, origin) => Math.round((pixel - origin) / pixelsPerMetre * 10) / 10;

const vertices = sections.flatMap(([, pixels]) => pixels.map(([u, v]) => [
  toMetres(u, originPixel[0]), toMetres(v, originPixel[1])
]));

// World X is east, Z is south. Edge i joins vertex i to vertex i + 1.
export const sightseeingOutline = [...vertices, [...vertices[0]]];
export const sightseeingEdgeStyles = sections.flatMap(([style, pixels]) => pixels.map(() => style));
