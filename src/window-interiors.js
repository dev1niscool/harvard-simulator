// The physical rooms, photographed elevations and individually modelled Yard
// panes all sample one copy of the same twelve Harvard interiors per scene.
const atlases=new WeakMap()
export function interiorAtlas(T,scene){
  if(!atlases.has(scene)){
    const rooms=new T.TextureLoader().load(new URL('../assets/environment/harvard-window-interiors.webp',import.meta.url).href)
    rooms.colorSpace=T.SRGBColorSpace;rooms.anisotropy=2
    atlases.set(scene,rooms)
  }
  return atlases.get(scene)
}

// A single room sample per pane. The fabric is near the glass, so a moving
// observer sees the desk or bookcase pass behind it rather than glued to it.
// Input coordinates are aperture-relative and shared by every light of a sash.
export const roomLighting=`
  uniform sampler2D campusInteriors;
  vec3 campusRoomLight(vec2 tile,vec2 wall,vec2 curtain,vec2 footprint,
    float jamb,float seed,float variant,float arrangement,float lamp,float dusk) {
    vec3 furnishings=texture2D(campusInteriors,(tile+clamp(wall,.014,.986))/vec2(4.,3.)).rgb;
    vec3 daylight=mix(vec3(.19,.24,.28),vec3(.42,.39,.32),seed);
    vec3 lit=mix(vec3(.93,.52,.25),vec3(1.04,.78,.49),variant);
    vec2 pool=(wall-vec2(.18+.65*variant,.56))*vec2(1.42,1.0);
    float bounce=1./(1.+7.*dot(pool,pool));
    vec3 light=lit*lamp*(.085+.36*bounce);
    vec3 room=furnishings*mix(daylight*(1.-dusk*.83),lit,lamp)+light;
    room*=1.-.54*jamb;

    // The two textile layouts match the curtains and shades on the physical
    // near-field geometry. Fade out the fine folds as they become subpixel.
    float linen=step(1.5,arrangement)*(1.-step(2.5,arrangement));
    float shades=step(2.5,arrangement);
    vec2 dist=min(curtain,1.-curtain);
    vec2 aa=clamp(footprint*.60,.004,.14);
    float fabric=linen*(1.-smoothstep(.155+.12*seed-aa.x,.155+.12*seed+aa.x,dist.x));
    float drop=.17+.26*variant;
    float blind=shades*smoothstep(1.-drop-aa.y,1.-drop+aa.y,curtain.y);
    float pleat=abs(fract(dist.x*18.)-.5);
    float slats=abs(fract((1.-curtain.y)*17.)-.5);
    float fold=(pleat-.25)*max(0.,1.-footprint.x*21.)*.62;
    float tape=(slats-.25)*max(0.,1.-footprint.y*20.)*.46;
    vec3 linenColor=mix(vec3(.22,.20,.17),vec3(.13,.17,.18),variant);
    vec3 cotton=linenColor*(1.-.77*dusk)+lit*lamp*.37;
    room=mix(room,cotton*(.8+fold),fabric);
    return mix(room,cotton*(.87+tape),blind);
  }
`
