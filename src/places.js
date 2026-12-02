import {foodStorefrontPlaces} from './food-storefront-places.js';
import {squareShopPlaces} from './square-shop-places.js';
import {storefrontPlaces} from './storefront-places.js';

// Start points follow Cambridge GIS pedestrian centerlines. Headings are clockwise from true north.
export const places = [
  {
    id: 'yard', name: 'Harvard Yard', group: 'Yard',
    lat: 42.3740712, lon: -71.1163114, heading: 10, pitch: 12,
    description: 'Face the white steeple of Memorial Church across Tercentenary Theatre. Widener Library stands behind you, and the paths on your left lead into the Old Yard.',
    source: 'https://memorialchurch.harvard.edu/',
  },
  {
    id: 'adams', name: 'Adams House', group: 'River Houses',
    lat: 42.3716696, lon: -71.1175290, heading: 31, pitch: 11,
    description: 'Look across Bow Street at Randolph Hall. Shaped brick gables and tall chimneys repeat along its roofline above a grey stone base.',
    source: 'https://harvardplanning.emuseum.com/sites/details/910C/adams-house--randolph-hall',
  },
  {
    id: 'dunster', name: 'Dunster House', group: 'River Houses',
    lat: 42.3685103, lon: -71.1164854, heading: 65, pitch: 16,
    description: 'Dunster’s crimson dome rises above the white clock tower. The brick wings open toward Memorial Drive and the Charles River.',
    source: 'https://news.harvard.edu/gazette/story/2016/03/dunster-house-renewed/',
  },
  {
    id: 'eliot', name: 'Eliot House', group: 'River Houses',
    lat: 42.3701852, lon: -71.1217146, heading: 70, pitch: 18,
    description: 'From the riverside courtyard, look for the round clock set into a square brick tower. A white lantern and small green dome crown it.',
    source: 'https://www.thecrimson.com/flyby/image/2014/3/12/eliot-house-courtyard-2014/',
  },
  {
    id: 'kirkland', name: 'Kirkland House', group: 'River Houses',
    lat: 42.3710319, lon: -71.1209635, heading: 123, pitch: 10,
    description: 'Face the white balcony above the Dunster Street passage. Tall round-headed dining-room windows line the court on your right. A second vaulted passage behind you leads toward JFK Street.',
    source: 'https://harvardplanning.emuseum.com/sites/details/930C/kirkland-house--smith-hall',
  },
  {
    id: 'leverett', name: 'Leverett House', group: 'River Houses',
    lat: 42.3691151, lon: -71.1167017, heading: 40, pitch: 17,
    description: 'Two pale concrete towers flank this lawn near the river. The low library stands to the west, with brick McKinlock Hall across DeWolfe Street.',
    source: 'https://www.leverett.harvard.edu/house-history',
  },
  {
    id: 'lowell', name: 'Lowell House', group: 'River Houses',
    lat: 42.3711023, lon: -71.1187050, heading: 86, pitch: 24,
    description: 'From Lowell’s western courtyard, look up to the white arcades and blue dome of the bell tower. A second courtyard lies beyond the dividing wing.',
    source: 'https://college.harvard.edu/about/campus/lowell-house',
  },
  {
    id: 'mather', name: 'Mather House', group: 'River Houses',
    lat: 42.36874534, lon: -71.11520909, heading: 199.7013, pitch: 3,
    description: 'Enter from Cowperthwaite Street through the open iron gate. Follow the paving beneath the concrete residential wing into the courtyard, where mature zelkovas shade the lawn.',
    source: 'https://www.thecrimson.com/flyby/article/2024/3/6/harvard-mather-housing-day-2024/',
  },
  {
    id: 'quincy', name: 'Quincy House', group: 'River Houses',
    lat: 42.3704837, lon: -71.1171937, heading: 69, pitch: 13,
    description: 'New Quincy faces the courtyard with a grid of brick, concrete and recessed windows. Turn around to see Stone Hall’s dormers and arched passage.',
    source: 'https://quincy.harvard.edu/house-life',
  },
  {
    id: 'winthrop', name: 'Winthrop House', group: 'River Houses',
    lat: 42.3699992, lon: -71.1187813, heading: 23, pitch: 13,
    description: 'Gore Hall’s limestone columns face the river across the lawn. Standish Hall encloses a second courtyard to the west.',
    source: 'https://winthrop.harvard.edu/courtyards',
  },
  ...storefrontPlaces,
  ...squareShopPlaces,
  ...foodStorefrontPlaces,
];
