// Starting points use the pedestrian approaches to the two reconstructed landmarks.

const detailPoint=(id,name,group,[x,z],heading,pitch,description,source)=>({id,name,group,
  lon:-71.117+x/82100,lat:42.371-z/111132,heading,pitch,description,source});
export const landmarkPlaces = [
  detailPoint('kirkland-annex','Kirkland annex fence','River Houses',[-254.75,-.62],301,2,
    'Look along the granite and iron boundary at 87 Dunster Street. The narrow garden path separates the annex from Smith Halls.',
    'https://harvardplanning.emuseum.com/sites/details/930C/kirkland-house--smith-hall'),
  detailPoint('eliot-river-gate','Eliot House river gate','River Houses',[-355.5,141],6.7,9,
    'The stone portal and its shell niches face Memorial Drive. The reconstruction follows the permanent entrance documented before the renewal works.',
    'https://eliot.harvard.edu/'),
  detailPoint('winthrop-mill-gate','Winthrop Gate, Mill Street','River Houses',[-187.85,39.2],184.5,9,
    'Stand on the Mill Street side of Winthrop Gate. Beyond its brick piers, the other end of the walk opens onto Memorial Drive.',
    'https://winthrop.harvard.edu/courtyards'),
  detailPoint('winthrop-fly-gate','Fly Club Gate, Memorial Drive','River Houses',[-193.9,107],5.05,9,
    'The wrought-iron crest spans the river entrance between limestone-trimmed brick piers. The side walls curve back toward the courtyard.',
    'https://winthrop.harvard.edu/courtyards'),
  detailPoint('john-harvard','John Harvard statue','Yard',[-24,-386.5],102,10,
    'Look for the bronze shoe and book on the seated figure outside University Hall. Daniel Chester French sculpted the statue in 1884.',
    'https://ask.library.harvard.edu/faq/81910'),
  {
    id:'lampoon', name:'Harvard Lampoon Castle', group:'Harvard Square',
    lat:42.3715471, lon:-71.1175690, heading:79, pitch:12,
    description:'From Mount Auburn Street, the Lampoon’s yellow-and-crimson door faces Freedom Square. The copper ibis stands above the restored clay-tile dome. Follow the stepped gables east to the balcony on Plympton Street.',
    source:'https://www.artarchitects.com/projects/harvard-lampoon/'
  },
  {
    id:'kirkland-jfk', name:'Kirkland House, JFK entrance', group:'River Houses',
    lat:42.3712043, lon:-71.1212950, heading:123, pitch:12,
    description:'The western arch passes through Smith Halls into Kirkland’s courtyard. The white bay and balcony distinguish it from the limestone entrance across the court on Dunster Street.',
    source:'https://commons.wikimedia.org/?curid=26641486'
  },
  {
    id:'johnston-gate', name:'Johnston Gate', group:'Yard',
    lat:42.3747040, lon:-71.1186230, heading:104, pitch:10,
    description:'Enter the Old Yard between the tall brick piers on Massachusetts Avenue. The carved tablets face the street, and the iron gates open onto the path between Harvard and Massachusetts halls.',
    source:'https://commons.wikimedia.org/wiki/File:Johnston_Gate_(Harvard_Yard)_-_IMG_8974.JPG'
  }
]
