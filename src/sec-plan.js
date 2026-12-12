// North-up Allston plan in SEC metres. The entrance and stair landings
// follow sec-scene, sec-atrium and sec-east. Keep the static artwork intact
// while walking; only the pointer, level and shuttle readout need updates.
import {secFootprint} from './sec-envelope.js'

const css=`
#sec-plan{display:none;position:absolute;right:23px;bottom:23px;width:200px;padding:0;
  border:1px solid #fff8;border-radius:9px;overflow:hidden;background:#25302eed;
  box-shadow:0 3px 15px #14281b48;color:#fffdf3;touch-action:manipulation;
  cursor:pointer;font:600 12px var(--sans);letter-spacing:0}
#walk.in-sec:not(.photo-mode):not(.on-shuttle) #sec-plan{display:block}
#sec-plan:is(:hover,:focus-visible){border-color:#fff;box-shadow:0 0 0 2px #fff8,0 4px 16px #14281b55}
#sec-plan .floorplan{display:block;width:100%;height:auto;background:#efeade;font:600 8.6px var(--sans)}
#sec-plan .plan-meta{display:flex;justify-content:space-between;align-items:center;gap:4px;padding:7px 9px;white-space:nowrap}
#sec-plan .plan-level{color:var(--marker);display:flex;align-items:center;gap:5px}
#sec-plan .plan-level:before{content:'';width:6px;height:6px;border-radius:50%;background:currentColor}
#sec-plan .plan-open{flex:none;width:14px;height:14px;stroke:#ffe7c7;stroke-width:1.7;fill:none}
#sec-plan [data-floor]{display:none}
#sec-plan[data-level="0"]{--marker:#ffbaaa}
#sec-plan[data-level="1"]{--marker:#ffdc91}
#sec-plan[data-level="-1"]{--marker:#99e7da}
#sec-plan[data-level="0"] [data-floor="0"],#sec-plan[data-level="1"] [data-floor="1"],
#sec-plan[data-level="-1"] [data-floor="-1"]{display:block}
#sec-plan[data-level="-1"] .above{display:none}
#sec-plan .you{fill:#0c576e;stroke:white;stroke-width:1.7;stroke-linejoin:round}
@media(max-width:780px),(pointer:coarse),(max-height:440px){
  #sec-plan{right:max(10px,env(safe-area-inset-right));bottom:calc(55px + env(safe-area-inset-bottom));
    width:135px;font-size:10px;border-radius:7px}
  #sec-plan .plan-meta{padding:5px 6px;gap:2px}
  #sec-plan .plan-open{width:11px;height:11px}
  #sec-plan .plan-level{gap:3px}
  #sec-plan .plan-level:before{width:5px;height:5px}
  #sec-plan .floorplan{font-size:11px}
  #sec-plan .minor{display:none}
}
@media(pointer:coarse){
  #walk.in-sec .quick-modes{right:calc(151px + env(safe-area-inset-right))}
}
@media(max-height:365px),(max-width:365px){
  #sec-plan{width:112px}
  #sec-plan .plan-open{display:none}
  #sec-plan .plan-meta{padding:5px}
  #walk.in-sec .quick-modes{right:calc(128px + env(safe-area-inset-right))}
  #sec-plan[data-level="0"] .plan-level:before{display:none}
}
@media(max-width:695px) and (max-height:710px){
  #walk.in-sec.at-stop #sec-plan{top:calc(76px + env(safe-area-inset-top));bottom:auto}
  #walk.in-sec.at-stop .quick-modes{right:max(12px,env(safe-area-inset-right))}
}
@media(max-width:510px) and (max-height:470px){
  #walk.in-sec.at-stop #sec-plan{bottom:calc(46px + env(safe-area-inset-bottom));top:auto}
  #walk.in-sec.at-stop #board{bottom:calc(154px + env(safe-area-inset-bottom))}
  #walk.in-sec.at-stop .quick-modes{right:calc(151px + env(safe-area-inset-right))}
}`

const shuttle=`<circle r="9" fill="#a13043" stroke="#fff" stroke-width="1.3"/>
  <rect x="-4.5" y="-5.7" width="9" height="10" rx="1.9" fill="#fff"/>
  <rect x="-3.3" y="-3.6" width="6.6" height="4" rx=".7" fill="#a13043"/>
  <path d="M-3 3v3m6-3v3" stroke="#fff" stroke-width="1.7"/>
  <path d="M-3.3 2.4h1.9m2.8 0h1.9" stroke="#a13043" stroke-width="1.1"/>`

const plan=`
<svg class="floorplan" viewBox="-26 -34 196 128" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <g class="above">
    <path d="M-26 57L15 56L22 94H-26ZM38 94L47 60L71 49L105 51L119 75L105 94Z" fill="#bed2b1"/>
    <path d="M36 94L51 61L72 43L95 65L119 74M70 46L78 94M-26 68L28 71" stroke="#fbf8ed" stroke-width="3.5" fill="none"/>
    <path d="M-26 -21.5H170" stroke="#aaa99e" stroke-width="12"/>
    <path d="M-26 -21.5H170" stroke="#efeadc" stroke-width="1.3" stroke-dasharray="6 4"/>
    <g fill="#8ea88b">
      <circle cx="-10" cy="-6" r="3.2"/><circle cx="21" cy="-6" r="3.2"/>
      <circle cx="39" cy="-6" r="3.2"/><circle cx="91" cy="-6" r="3.2"/>
      <circle cx="114" cy="-6" r="3.2"/><circle cx="10" cy="62" r="3.2"/>
      <circle cx="88" cy="77" r="3.2"/><circle cx="94" cy="56" r="3.2"/>
    </g>
    <polygon points="${secFootprint.join(' ')}" stroke="#736f62" stroke-width="1.3" fill="#faf7ef"/>
    <g data-floor="0">
      <path fill="#debaac" d="M12 2H55V19H12ZM-14 25H0V48H-14ZM9 25H26V48H9ZM30 25H55V45L41 51H30Z
        M74 2H110L114 6V14H74ZM99 30H124L135 49L125 60L108 43H99Z"/>
      <path fill="#b8d0cb" stroke="#558078" stroke-width=".7" d="M65 26H96V42H65Z"/>
      <path fill="none" stroke="#6b4d35" stroke-width="3.3" d="M65 30.5H77M93 37.5H80M119 13.5L110 22.5"/>
      <path fill="none" stroke="#f7ebcf" stroke-width="3.4" stroke-dasharray=".9 1.2" d="M65 30.5H77M93 37.5H80M119 13.5L110 22.5"/>
      <path d="M4 8V22H122V5M64 22V4M64 22V42.5H72" fill="none" stroke="#a13043" stroke-width="1" stroke-dasharray="2 2"/>
      <path fill="#a13043" d="M0 5H8L4 11ZM60 0H68L64 6ZM118 2H126L122 8ZM68 46H76L72 40Z"/>
      <text x="33" y="13" text-anchor="middle" fill="#543830">Labs</text>
      <text class="minor" x="93" y="11" text-anchor="middle" fill="#543830">Atrium</text>
      <text class="minor" x="111" y="40" text-anchor="middle" fill="#543830">Mark I</text>
    </g>
    <g data-floor="1">
      <path fill="#efd296" d="M-14 19H-1L10 3H54V49H-14ZM97 29H115V45H97ZM73 1H111V6H73Z"/>
      <path fill="#beccc6" stroke="#587268" stroke-width=".8" d="M63 24H92V40H63ZM104 7H126V27H116V23.4H111L109 21.6H104Z"/>
      <path d="M93 37.5H80M119 13.5L110 22.5" fill="none" stroke="#8e6434" stroke-width="4"/>
      <path d="M93 37.5H80M119 13.5L110 22.5" fill="none" stroke="#ffebca" stroke-width="4" stroke-dasharray="1 1.3"/>
      <g fill="#573713" text-anchor="middle">
        <text x="110" y="55">Library</text><text x="76" y="17" class="minor">Gallery</text>
      </g>
    </g>
    <text x="16" y="-19" text-anchor="middle" fill="#44443e" stroke="#efeadc" stroke-width="2.5" paint-order="stroke" class="minor">Western Ave</text>
    <path d="M64 4V-10L57 -17.45" stroke="#a13043" stroke-width="2.5" fill="none" stroke-dasharray="3 2"/>
    <g transform="translate(57 -17.45)">${shuttle}</g>
    <text x="70" y="-17" fill="#772436" stroke="#efeade" stroke-width="2.8" paint-order="stroke">Shuttle</text>
    <text x="77" y="83" text-anchor="middle" fill="#455543" class="minor">Engineering Yard</text>
  </g>
  <g data-floor="-1">
    <rect x="-14" y="-8" width="155" height="80" rx="2" fill="#b9d9d3" stroke="#367067" stroke-width="1.6"/>
    <path d="M-14 6.5H46V51H-14" fill="#eed8b8" stroke="#a78251" stroke-width="1.2"/>
    <path d="M-10 7V51M-2 7V51M6 7V51M14 7V51M22 7V51M30 7V51M38 7V51" stroke="#a78251"/>
    <path d="M43 14H0L7 7M0 14L7 21" stroke="#783247" stroke-width="2.6" fill="none"/>
    <path d="M-3 14V-16H13" stroke="#783247" stroke-width="1.6" stroke-dasharray="3 2" fill="none"/>
    <text x="15" y="-15" fill="#80253a">Up to shuttle</text>
    <text x="92" y="39" text-anchor="middle" fill="#264f49">Lower atrium</text>
  </g>
  <g transform="translate(154 -18)" fill="#27382f">
    <circle r="12" fill="#fffdf6" stroke="#827d6f" stroke-width="1"/>
    <path d="M0 -10L4 -1L0 -3L-4 -1Z"/>
    <text x="0" y="8" text-anchor="middle" font-size="8" font-weight="800">N</text>
  </g>
  <g class="plan-marker">
    <circle r="9.4" fill="#0d4b5a" fill-opacity=".16"/>
    <path class="you" d="M0 -10L6.8 6L0 3.4L-6.8 6Z"/>
  </g>
</svg>
<span class="plan-meta"><span class="plan-level"></span><span class="plan-route"></span>
<svg class="plan-open" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6V2H6M10 2H14V6M14 10V14H10M6 14H2V10"/></svg></span>`

export function createSecPlan(section){
  const doc=section.ownerDocument
  if(!section.querySelector('#sec-plan-style')){
    const style=doc.createElement('style')
    style.id='sec-plan-style'
    style.textContent=css
    section.append(style)
  }
  section.querySelector('#sec-plan')?.remove()
  const button=doc.createElement('button')
  button.id='sec-plan'
  button.type='button'
  button.dataset.action='map'
  button.title='Open campus map'
  button.innerHTML=plan
  const pin=button.querySelector('.plan-marker')
  const levelText=button.querySelector('.plan-level')
  const route=button.querySelector('.plan-route')
  section.append(button)
  let prevLevel,prevPose,prevRoute
  return ({x,y,z},yaw,atStop)=>{
    // Coordinates are eye heights. Switch at the intermediate landings,
    // with a little hysteresis for motion on the edge of a stair tread.
    const level=y<(prevLevel===-1?-.42:-.65)?-1:y>(prevLevel===1?4.23:4.56)?1:0
    const changed=level!==prevLevel
    if(changed){
      button.dataset.level=level
      levelText.textContent=level===-1?'LL1':level===1?'Level 2':'Ground'
      prevLevel=level
    }
    // The ground floor and gallery share their footprint. LL1 zooms in on
    // the 31 x 16 m lower atrium instead of showing the rooms above it.
    const u=level===-1?(x-65)*5-14:x,v=level===-1?(z-26)*5-8:z
    const X=Math.max(-16,Math.min(160,u)),Z=Math.max(-24,Math.min(84,v))
    const pose='translate('+X.toFixed(1)+' '+Z.toFixed(1)+') rotate('+Math.round(-yaw*180/Math.PI)+')'
    if(pose!==prevPose){pin.setAttribute('transform',pose);prevPose=pose}
    const range=Math.hypot(x-57,z+17.45),distance=Math.round(range)
    const label=level===-1?'Stairs ↑':level===1?'Stairs ↓':atStop?'Shuttle stop':'Shuttle '+distance+' m'
    if(changed||label!==prevRoute){
      route.textContent=label
      const cue=level===-1?'Take the stairs up':level===1?'Take the stairs down':atStop?'Shuttle stop':'Shuttle '+distance+' metres away'
      button.setAttribute('aria-label','SEC '+levelText.textContent+'. '+cue+'. Open campus map')
      prevRoute=label
    }
  }
}
